# Kalastus (v3.14) – äänien paikkamerkit

Ensimmäinen `sounds2/`-projekti. Paikkamerkit ovat hiljaisia mp3-tiedostoja (alle 3 kt). Korvaa paikkamerkki samalla nimellä
(lisäversiot `_2`, `_3` … sallittu). Peli kutsuu näitä avaimilla `kalastus/<nimi>` (`tkSnd` tackle.js → `plSnd('kalastus', nimi)`);
**v3.85: `tools/process_sounds.py` käsittelee tämän kansion.** Korvaa paikkamerkki `raw/`-kansiossa samalla nimellä (esim. `raw/perkaus.mp3`,
lisäversiot `raw/perkaus_2.mp3` …) ja aja `python3 tools/process_sounds.py` → valmiit `valmiit/kalastus_valmis/`, avaimet `p/kalastus/<nimi>_<n>`
manifestissa (`sounds/manifest.json`, polku `../sounds2/kalastus/…`), tila listassa `AANILISTA_KALASTUS.csv`. Niin kauan kuin paikalla on
paikkamerkki, peli käyttää vanhoja vastineita (esim. arkun avaus, onkimisen kelaus).

| Nimi | Milloin | Tyyli |
| --- | --- | --- |
| pakki_auki | kalastuspakki tai Kalastajan pöytä avataan | puulaatikon salvat + kansi |
| pakki_kiinni | pakki suljetaan / lasketaan maahan tai pöydälle | kansi kiinni, kolahdus |
| sivun_kaanto | kalakirjan sivun käännös (v3.15) | paperin kahahdus |
| perkaus | kalojen perkaus pöydällä | puukko + märkä läiske |
| virveli_kelaus | virvelin kelaus (toistuu 0,5 s välein) | kelan rattaiden surina |
| virveli_heitto | virvelin heitto | vavan vihellys + kelan sirinä |
| siiman_vaihto | siiman vaihto (pöytä tai kenttä) | siiman kiristys ja solmiminen |
| koukun_vaihto | koukun, kelan, kohon tai vieheen vaihto | pieni metallinen naksahdus |
| mato_koukkuun | mato laitetaan koukkuun (E) | pieni märkä ääni |
| kala_satkii | kala sätkii koukussa noston jälkeen (3 s) | pyrstön läpsytys |
| eka_onki | ensimmäisen ongen wow-ilmoitus (v3.86 hiljaisempi, alipäästö `FILT_EV`) | lyhyt juhlava aihe |
| veivaus | v3.86 saumaton silmukka kelatessa (`tkCrank`); korvaa myös onkiminen/kelaus ja virveli_kelaus | kelan kammen naksutus, rattaat |
| kelan_raikka | v3.27 kala vetää siimaa kelalta (väsytys) | kelan räikän surina |
| kala_rimpuilee | v3.27 kala sätkii maassa (hypähdys) | märkä läpsähdys |
| kala_pomppii | v3.27 pudonnut kala osuu maahan (v3.86 9 pätkää, hiljaisempi) | pehmeä märkä tömähdys |
| lappu_liuku | v3.27 saalislappu liukuu ruudulle vasemmalta | paperin suhahdus |
| koukun_irrotus | v3.27 syvälle niellyt koukku irtoaa (minipeli onnistuu) | pieni naksahdus + helpotus |
| koukku_syvalla | v3.27 koukku on syvällä kalan kurkussa (minipeli alkaa / uusi yritys) | jännittävä lyhyt aihe |
| viehe_pohjaan | v3.27 viehe koskettaa pohjaa | kumea kopsahdus veden alla |
| viehe_maahan | v3.27 koho tai viehe putoaa maalle | pieni tömähdys ruohikkoon |
| kala_karkuun | v3.27 pudonnut kala pomppii veteen ja ui pois (v3.86 hiljaa) | loiskaus + pyrstön isku |
| vapautus | v3.27 kala vapautetaan veteen (E) | pehmeä loiskaus |

Musiikki: `music/raw/tapahtumat/ennatyskala.mp3` (v3.27) – uuden ennätyskalan lyhyt teema (soi kerran).

**v3.53–v3.55 (realistinen onginta ja väsytys):**

| Nimi | Milloin | Tyyli |
| --- | --- | --- |
| koho_nykii | kala näykkii kohoa (pieni nykäys, renkaat) | pieni vesi-pluts |
| siima_kiristyy | siima on ylikuormassa väsytyksessä (toistuu) | siiman narina, vavan natina |
| kala_loiskii | kala ravistelee päätään pinnassa | pyrstön läiske, roiske |
| jarru_luistaa | v3.86 jarrun räikkä silmukkana, kun siima luistaa (`tkDrag`) | kelan jarrun surina |
| jarru_nykii | v3.86 räikän lyhyet purskeet (13 pätkää) luiston alkuun; korvaa kelan_raikka | räikän nykäys |
