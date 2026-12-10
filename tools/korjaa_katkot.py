#!/usr/bin/env python3
"""v3.67 Näytöntallennuksen katkojen korjaus (KORJAUKSET 138).

Kun kappale nauhoitetaan näytöntallennuksella (esim. selain + Game DVR) ja kone on kuormittunut, äänipuskuri jää välillä
toimittamatta: tallenteeseen tulee tasan yhden puskurin (10 ms = 441 näytettä 44,1 kHz:llä) tai kahden mittainen hiljainen aukko,
jonka reunoilla naksahtaa. Sointujen vaihe jatkuu aukon jälkeen kuin aikaa olisi kulunut → ääni on KADONNUT (ei viivettä), joten
aukkoa ei poisteta vaan se täytetään.

Korjaus käyttää vain kappaleen omaa ääntä: jokaiselle aukolle haetaan kappaleesta (±6 s) kohta, jonka ympäristö (12 ms ennen ja
jälkeen, molemmat kanavat) vastaa aukon ympäristöä parhaiten, ja se liitetään paikalleen 2 ms:n kosinihäivytyksin (taso sovitetaan
kanavittain ympäristön energian mukaan, v3.68). Testi (keinotekoiset aukot ehjissä kohdissa): spektriero alkuperäiseen ~4 dB (aukko 15 dB, AR-interpolointi 6 dB).

v3.68: toimii tiedoston omalla näytetaajuudella (44,1/48 kHz), puskuri 10 ms.

Käyttö:
  python3 tools/korjaa_katkot.py SYÖTE [TULOS]      # ilman TULOSta vain raportti
  --pois s1,s2   ohita kohdat (raw-sekunnit), --lisaa a:b,…  korjattavat lisäalueet (s), --raja K (oletus 0,15)
Riippuvuudet: numpy + ffmpeg. Tulos on MP3 (VBR ~245 kb/s), jotta process_sounds.py:n jatkokäsittely ei heikennä laatua.
"""
import sys, subprocess, argparse
import numpy as np

SR = 44100
B = 441        # 10 ms puskuri
C = int(.012 * SR)   # vertailuympäristö kummallakin puolella
X = int(.002 * SR)   # ristihäivytys
SW = int(6 * SR)     # hakualue


def setup(sr):
    """v3.68: vakiot tiedoston omalla näytetaajuudella (Game DVR tallentaa 44,1 tai 48 kHz; puskuri aina 10 ms)"""
    global SR, B, C, X, SW
    SR = int(sr)
    B = SR // 100
    C = int(.012 * SR)
    X = int(.002 * SR)
    SW = int(6 * SR)


def ns(n44):
    """44,1 kHz:lle mitoitettu näytemäärä tämän tiedoston taajuudelle"""
    return max(1, int(round(n44 * SR / 44100)))


def load(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', path],
                       capture_output=True, text=True, check=True)
    setup(int(r.stdout.strip().split()[0]))
    r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', path, '-map', '0:a:0', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def save(path, y):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-',
                        '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '0', path], input=np.clip(y, -1, 1).astype(np.float32).tobytes())
    if p.returncode:
        sys.exit('ffmpeg-virhe tallennuksessa')


def rmed(v, k):
    """liukuva mediaani (k pariton)"""
    h = k // 2
    p = np.pad(v, h, mode='edge')
    w = np.lib.stride_tricks.sliding_window_view(p, k)
    return np.median(w, axis=1)


def find_gaps(x, lim):
    """Etsii hiljaiset puskurit: kokeillaan kaikki ruudukon vaiheet, valitaan se, jolla aukot ovat tarkimmin puskurin kokoisia."""
    best = None
    for ph in range(0, B, 7):
        n = (len(x) - ph) // B
        b = x[ph:ph + n * B].reshape(n, B, 2)
        v = b[:, ns(20):-ns(20), :].std(1).max(1)
        loc = rmed(v, 21)
        hit = np.where((loc > .0005) & (v < lim * loc))[0]
        if len(hit) == 0:
            continue
        # tarkkuus: aukon reunat osuvat puskurin rajalle → puskurin sisäinen hajonta pienin
        sc = float(np.sum(v[hit] / loc[hit]))
        cand = (len(hit), -sc, ph, hit, loc)
        if best is None or cand[:2] > best[:2]:
            best = cand
    if best is None:
        return 0, []
    _, _, ph0, hit0, _ = best
    # hienosäätö: aukko on tasan puskurin mittainen → oikealla vaiheella aukkopuskurien KOKO energia on pienin
    def en(ph):
        return sum(float((x[ph + i * B:ph + (i + 1) * B] ** 2).sum()) for i in hit0)
    ph = min(range(max(0, ph0 - 12), ph0 + 13), key=en)
    n = (len(x) - ph) // B
    b = x[ph:ph + n * B].reshape(n, B, 2)
    v = b[:, ns(20):-ns(20), :].std(1).max(1)
    loc = rmed(v, 21)
    hit = list(np.where((loc > .0005) & (v < lim * loc))[0])
    spans = []
    for i in hit:
        if spans and spans[-1][1] == i:
            spans[-1][1] = i + 1
        else:
            spans.append([i, i + 1])
    return ph, [(ph + a * B, ph + e * B) for a, e in spans]


def post_extent(x, e, maxms=8):
    """aukon jälkeinen vääristymä: jatketaan, kunnes toisen derivaatan taso palaa ympäristön tasolle"""
    j = np.abs(x[2:] - 2 * x[1:-1] + x[:-2]).sum(1)
    ref = np.median(j[e + ns(400):e + ns(4000)]) if e + ns(4000) < len(j) else np.median(j)
    k = e
    lim = e + int(maxms * SR / 1000)
    run = 0
    while k < lim:
        seg = j[k:k + ns(22)]
        if seg.max() < 6 * ref:
            run += 1
            if run >= 3:
                break
        else:
            run = 0
        k += ns(22)
    return max(e + int(.002 * SR), k - ns(44))


def burst_end(x, b, maxms=10):
    """v3.68: aukon jälkeinen diskanttisärinä (MP3-pakkauksen jälki: kaista ≥ 4/8/12 kHz yli 4 × ympäristön) – jatketaan korjausta sen yli"""
    N, H = int(.0025 * SR), int(.0005 * SR)
    i0, i1 = b, min(len(x), b + int(.08 * SR))
    m = x[i0:i1].mean(1)
    if len(m) < N + int(.05 * SR):
        return b
    F = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(m, N)[::H] * np.hanning(N), axis=1)) ** 2
    fr = np.fft.rfftfreq(N, 1 / SR)
    c = i0 + np.arange(len(F)) * H + N // 2
    end = b
    for fmin in (4000, 8000, 12000):
        E = F[:, fr >= fmin].sum(1)
        ref = np.median(E[c > b + int(.025 * SR)]) + 1e-12
        k = np.where((E > 4 * ref) & (c <= b + int(maxms * SR / 1000)))[0]
        if len(k):
            end = max(end, int(c[k[-1]] + N // 2))
    return end


def fcorr(sig, tpl):
    F = 1 << int(np.ceil(np.log2(len(sig) + len(tpl))))
    return np.fft.irfft(np.fft.rfft(sig, F) * np.conj(np.fft.rfft(tpl, F)), F)[:len(sig) - len(tpl) + 1]


def repair(x, a, b, bad):
    y = x
    A, Bn = a - X - C, b + X + C
    lo, hi = max(0, A - SW), min(len(x), Bn + SW)
    S = x[lo:hi]
    pre, post = x[A:a], x[b:Bn]
    n = hi - lo - (Bn - A) + 1
    num = np.zeros(n)
    for ch in range(2):
        num += fcorr(S[:, ch], pre[:, ch])[:n]
        num += fcorr(S[:, ch], post[:, ch])[(b - A):(b - A) + n]
    e = np.concatenate([[0], np.cumsum((S ** 2).sum(1))])
    i = np.arange(n)
    es = (e[i + (a - A)] - e[i]) + (e[i + (b - A) + (Bn - b)] - e[i + (b - A)])
    et = (pre ** 2).sum() + (post ** 2).sum()
    r = num / np.sqrt(es * et + 1e-12)
    s0 = lo + i
    cb = np.concatenate([[0], np.cumsum(bad)])
    ok = ((cb[np.minimum(s0 + (Bn - A), len(x))] - cb[s0]) == 0) & (np.abs(s0 - A) > (Bn - A))
    r[~ok] = -1
    k = int(np.argmax(r))
    d = A - (lo + k)
    S2 = np.concatenate([x[A - d:a - d], x[b - d:Bn - d]])
    T2 = np.concatenate([pre, post])
    # v3.68 taso energian mukaan (ennen pienimmän neliösumman kerroin: tiheässä äänessä korjaus jäi 1–3 dB liian hiljaiseksi)
    g = np.clip(np.sqrt((T2 * T2).sum(0) / ((S2 * S2).sum(0) + 1e-12)), .7, 1.4)
    src = x[a - X - d:b + X - d] * g
    w = np.ones(b - a + 2 * X)
    ramp = .5 - .5 * np.cos(np.linspace(0, np.pi, X))
    w[:X] = ramp
    w[-X:] = ramp[::-1]
    y[a - X:b + X] = y[a - X:b + X] * (1 - w[:, None]) + src * w[:, None]
    return float(r[k]), -d / SR, g


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('dst', nargs='?')
    ap.add_argument('--pois', default='')
    ap.add_argument('--lisaa', default='')
    ap.add_argument('--raja', type=float, default=.15)
    o = ap.parse_args()
    x = load(o.src)
    ph, gaps = find_gaps(x, o.raja)
    skip = [float(v) for v in o.pois.split(',') if v]
    gaps = [g for g in gaps if not any(abs(g[0] / SR - s) < .05 for s in skip)]
    spans = [(a - int(.001 * SR), burst_end(x, post_extent(x, e))) for a, e in gaps]
    for ab in [v for v in o.lisaa.split(',') if v]:
        s, t = (float(q) for q in ab.split(':'))
        spans.append((int(s * SR), int(t * SR)))
    spans.sort()
    mg = []   # alle 40 ms:n välein olevat aukot yhdeksi korjaukseksi (väliin jää usein MP3-pakkauksen diskanttiaukko)
    for a, b in spans:
        if mg and a - mg[-1][1] < int(.04 * SR):
            mg[-1][1] = max(mg[-1][1], b)
        else:
            mg.append([a, b])
    spans = [tuple(v) for v in mg]
    print(f'{o.src}: {len(x) / SR:.2f} s, {SR} Hz, puskuriruudukon vaihe {ph}, katkoja {len(gaps)}')
    for a, e in gaps:
        print(f'  aukko {a / SR:9.4f} s  {round((e - a) / SR * 1000)} ms')
    if not o.dst:
        return
    bad = np.zeros(len(x), bool)
    for a, b in spans:
        bad[max(0, a - ns(400)):b + ns(400)] = True
    am = np.abs(x).max(1)
    nz = np.where(am > .003)[0]
    if len(nz):
        bad[:nz[0]] = True
        bad[nz[-1]:] = True
    y = x.copy()
    for a, b in spans:
        r, sh, g = repair(y, a, b, bad)
        print(f'  korjattu {a / SR:9.4f}–{b / SR:9.4f} s ({(b - a) / SR * 1000:.1f} ms): lähde {sh:+.3f} s, vastaavuus r {r:.3f}, taso {g[0]:.2f}/{g[1]:.2f}')
    save(o.dst, y)
    print(f'Tallennettu {o.dst}')


if __name__ == '__main__':
    main()
