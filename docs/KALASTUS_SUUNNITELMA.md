# Kalastuksen uudistus (v3.28–) – suunnitelma ja työstöprompti

Tila: **toteutettu v3.27** (25.11.2026, `js/fishphys.js` + fish.js, tackle.js, fishbook.js). Uudet kalastusmuutokset kirjataan tänne ja kehitysmuistioon.. Käyttäjän toiveet 25.11.2026, kirjoitettu selkeäksi työohjeeksi. Avoimet kysymykset ovat lopussa:
kun käyttäjä vastaa, päivitä vastaus kohtaan "Päätetty" ja poista kysymys. Pohjana on v3.27 (commit `c053d40`), jossa on jo
yksilökalat (paino ja pituus), kala kädessä, loinen, värillinen saalisilmoitus ja pohjaan vajoava viehe.

---

## Työstöprompti tekoälylle (kopioi sellaisenaan)

> Lue `CLAUDE.md`, `docs/KEHITYSMUISTIO.md` (Koodausmuistiinpanot), `docs/KORJAUKSET.md` ja tämä tiedosto.
> Uudista Hiidenmaan kalastus alla olevan määrittelyn mukaan **neljänä eränä** (A–D). Jokaisen erän jälkeen:
> syntaksitarkistus, `tools/tarkistus.mjs` (uusi tarkistusrivi erän ominaisuuksille), full157 (`MAPS=0,3`), muistiot, commit.
> Lopuksi versionnosto, push ja PR. Älä generoi ääniä: lisää vain paikkamerkit kansioon `sounds2/kalastus/` (`tkSnd`).
> Tiedostot: `js/fish.js` (tilakone `FS`, onki, saalis), `js/tackle.js` (virveli, vavan osat, pakki), `js/fishbook.js`
> (kirja, ilmoitus), `js/items.js` (`FISH_DEF`, `TK_*`), `js/state.js` (reppu, pinot), `js/player.js` (asennot),
> `js/models.js` (vavan malli, kalan malli kädessä), `js/ui.js` (ilmoituslappu, minipeli), `js/save.js` (vanhan muodon muunnos).
> Kaikki pelin tekstit suomeksi ja oikeinkirjoitettuina. Älä riko vanhoja tallennuksia.

### Erä A – heitto ja fysiikka (molemmat vavat)
1. **Heiton voi tehdä aina**, mihin suuntaan tahansa (myös maalle). Ei enää "katso vedenpintaa X–Y m päähän" -estoa.
2. **Ballistinen heitto:** koho tai viehe lähtee vavan kärjestä nopeudella `v0`, suunta = kameran katse.
   Painovoima + pieni ilmanvastus. Lentomatka on pisin, kun katse osoittaa noin **+35°** horisontin yläpuolelle.
   Ilmanvastus siirtää optimin 45°:sta noin 35°:een; säädä vastus niin, että maksimi osuu 33–37°:een.
   Alaspäin osoittaminen = lyhyt heitto jalkoihin.
3. **Vapa vaikuttaa heittoon:** `v0` vavan mukaan (onki < kuparivapa < hiidenvapa; kela lisää). Nykyiset `cast`-arvot
   muunnetaan `v0`:ksi niin, että 35°:n heitto antaa nykyisen maksimimatkan.
4. **Lasku maalle:** koho tai viehe jää maahan. Kelaus vetää sen maata pitkin. Maata pitkin kelatessa siima katkeaa
   hieman todennäköisemmin (oma riski / m). Jos siima katkeaa ja päässä oli **viehe**, viehe jää maahan
   katkeamiskohtaan poimittavaksi esineeksi (`spawnDrop`, säilyy tallennuksessa kuten muut pudotukset).
5. **Lasku veteen:** kalastus jatkuu normaalisti (onki: koho + odotus; virveli: kelaus).
6. Siima piirretään taipuvana kaarena (riippuu painovoimasta, kiristyy kelatessa), ei suorana viivana.

### Erä B – virveli: viehe, pohja ja animaatio
1. **Vieheessä ei ole kohoa.** Vedessä viehe vajoaa hitaasti (`TK_SINK`, lajikohtainen kerroin). Kelatessa se nousee
   kohti pintaa (`TK_RISE`). Pintavaappu kelluu (nykyinen poikkeus säilyy).
2. **Pohjakosketus:** kun viehe on pohjassa, se jää kiinni **20 % / sekunti** pohjassa (jatkuva riski, `1-(1-0.2)^dt`).
   Kiinni jäänyt viehe: siima katkeaa ja viehe menetetään (nykyinen `tkSnag`).
3. **Tärppitodennäköisyys syvyyden mukaan:** pintaa pitkin (ylin 0,25 m) **−5 %**, pohjaa pitkin (alin 0,25 m) **−30 %**,
   välissä normaali. Kerroin kertoo nykyisen tärppiriskin (`hazard / s`).
4. **Kelaus loppuun asti:** viehe kelataan vedestä ylös **vavan kärkeen asti**, ei pysähdy rantaan. Rannassa se nousee
   pinnasta ilmaan ja roikkuu kärjessä; sitten voi heittää uudelleen.
5. **Virvelin oma asento (`player.js`):** vapa on **vasemmassa kädessä**. Oikea käsi pyörittää kelan kampea
   ympyrää IK:lla (`armIK`), kun vasen nappi on pohjassa. Kelan rumpu ja kampi (vipu) pyörivät kädenliikkeen tahdissa.
   Pyörimisnopeus = kelausnopeus. Onki pysyy oikeassa kädessä kuten nyt.

### Erä C – saaliin saanti, ilmoituslappu ja koukun irrotus
1. **Kala näkyy jo vedossa:** kun kala tarttuu, sen malli (`tkFishMesh`, koko painon mukaan) häivytetään näkyviin
   siiman päähän **jo kelausvaiheessa**. Vedessä ja maalla se raahautuu **kyljellään** painovoiman mukaan.
2. Kun kala nousee veden tai maan pinnasta, se roikkuu vavan kärjessä ja **rimpuilee** (nykyinen `tkDangle`, `hold`).
3. Kala roikkuu, kunnes pelaaja **klikkaa** → kala irrotetaan ja siirtyy reppuun. Vasta sen jälkeen voi heittää uudelleen.
4. **Ilmoitus tulee vasta irrotuksessa.** Uusi **saalislappu**: vasemmasta reunasta liukuva lappu (puu-/pergamenttiteema),
   "kurkistaa" sisään noin 0,35 s:ssa, pysyy **6 s** ja liukuu samalla animaatiolla pois. Sisältö: kalan esinekuva
   (`fishArt` / `icon`) ja alla värilliset tekstit (muu teksti harmaa, laji valkoinen, paino ja arvoluokka arvoluokan
   värillä – nykyinen `fbCatch().html`). Useampi lappu jonossa allekkain.
5. **Syvälle niellyt koukut (minipeli):** joskus (ks. kysymykset) koukku on kalan kurkussa. Irrotuksessa avautuu mittari:
   punainen alue liikkuu hitaasti, pelaajan viiva liikkuu hiirellä paljon nopeammin, ja viiva pidetään punaisella
   alueella. Onnistuminen irrottaa kalan, epäonnistuminen (ks. kysymykset) vahingoittaa kalaa tai vie koukun.

### Erä D – kalat repussa, kädessä, naulakossa ja pakissa
1. **Paino- ja kokojakauma:** jokaisella lajilla on **yleiset koot**, joihin suurin osa saaliista osuu. Ne pyöristetään
   karkeasti (esim. 0,05 kg / 1 cm), jolloin samanlaisia kaloja tulee usein. **Harvinaiset** hyvin pienet ja hyvin
   suuret kalat arvotaan laajemmalla jakaumalla ja tarkemmin (0,01 kg).
2. **Pinoutuminen:** saman lajin kalat, joilla on **sama paino ja sama pituus**, pinoutuvat automaattisesti.
3. **Käsin pinoaminen:** pelaaja voi raahata saman lajin eriarvoisia kaloja samaan pinoon. Pino säilyttää jokaisen
   kalan omat tiedot listana **lisäysjärjestyksessä** (`fl:[{kg,cm},…]`). Otto pinosta, jakaminen, syöminen,
   pudottaminen ja ripustus käyttävät listan päällimmäistä kalaa (viimeksi lisätty). Kuvake ja tiedot näyttävät
   päällimmäisen kalan, ja tooltip listaa pinon sisällön.
4. **Ei monistusta:** jakaminen siirtää täsmälleen ne yksilöt, joita siirretään (ei kopiota). `n === fl.length` aina.
   Tarkistusrivi testaa jaon, yhdistämisen, pudotuksen, tallennuksen ja latauksen sekä naulakon vaihdon niin, että
   kalojen määrä ja painojen summa pysyvät samoina.
5. **Tallennus:** vanhat paikat `{kg,cm}` muunnetaan `fl`-listaksi latauksessa. Jos muoto muuttuu, nosta `v`.
6. **Naulakko:**
   - E ripustaa **kädessä olevan kalan**. Malli on sen lajin oikean muotoinen (`tkFishMesh`), koko painon mukaan.
   - Alla on **kultainen laatta**, jossa näyttää olevan kaiverrettua tekstiä.
   - Lähelle mentäessä ja laattaa katsottaessa ruudulle tulee tieto: kalastajan nimi, päivä ja kellonaika
     (pelin päivä), laji, paino, pituus ja arvoluokka.
   - **Vaihto:** uuden kalan ripustus palauttaa vanhan kalan reppuun (täysi reppu → maahan). Naulakon purku pudottaa
     kalan maahan. Kalaa ei koskaan menetetä eikä tule lisää.
7. **Kalastuspakki:** kun pakissa on vieheitä tai syöttejä, niistä roikkuu **koristeena** pieniä malleja pakin kyljissä
   (enintään 4 kummallakin puolella). Ne näkyvät maassa, pöydällä ja kädessä.

---

## Päätetty (käyttäjä 25.11., kysymykset 1–23)
Nämä menevät yllä olevan määrittelyn edelle, jos ne ovat ristiriidassa sen kanssa.

**Heitto (erä A)**
1. **Virveli:** voima ladataan pitämällä vasenta pohjassa 0,2–1,2 s (voimapalkki). **Tavallinen onki:** ei latausta,
   voima aina sama, mutta katseen kulma vaikuttaa (+35° pisin, alas katsominen lyhyt).
2. Maksimimatkat +35°:ssa täydellä voimalla: onki 16 m, kuparivapa 20 m, hiidenvapa 24 m; virveli kuparikelalla 22 m,
   hiisikelalla 30 m.
3. Maalle laskeutunut koho tai viehe kelataan vain takaisin (maalta ei saa kalaa).
4. Maata pitkin kelatessa siima katkeaa noin **5 % / 10 m**; viehe jää katkeamiskohtaan poimittavaksi.
19. Tuuli siirtää heittoa, kohoa ja vieheen lentoa kevyesti (kova tuuli ja myrsky selvästi, tyynellä ei).

**Virveli (erä B)**
5. Pohjassa 0,5 s armonaika, sen jälkeen 20 % / s kiinnijäämisriski.

**Saalis (erä C)**
6. Kala vedossa: **taistelee painonsa ja kokonsa mukaan** (pieni kala lähes suoraan, iso ui sivuille, vaihtaa suuntaa ja
   nykii siimaa).
7. Jos pelaaja kävelee pois tai vaihtaa esinettä kalan roikkuessa: kala **putoaa maahan ja pomppii** (fysiikka: painovoima,
   kimpoaminen, rinteessä vierii). Jos se päätyy veteen ja on vedessä 0,5 s, se kääntyy pehmeästi uintisuuntaan ja ui
   nopeasti pois, ja tulee viesti "Kala pääsi karkuun". (Maasta sen voi poimia, ennen kuin se pomppii veteen.)
8. Saalislappu vasempaan reunaan kohtaan, jossa ei ole muita HUD-elementtejä (tarkistetaan toteutuksessa kaikilla
   HUD-skaaloilla); kuvana kalakirjan piirros.
9. Laput allekkain, enintään 3 (uusin ylimpänä).
10. Syvälle nielty koukku **3–10 %** kalan arvon mukaan (arvokkaampi kala = useammin).
11. Minipeli: mittari täyttyy, kun viiva on punaisella alueella, ja tyhjenee, kun ei ole. Täysi mittari irrottaa koukun.
12. Epäonnistuminen: **uusi yritys**, jossa punainen alue liikkuu nopeammin.

**Kalat ja naulakko (erä D)**
13. 70 % kaloista on "tavallisen kokoisia", ja niiden pyöristys on karkeampi: **0,1 kg / 2 cm**. Loput 30 % arvotaan
    tarkemmin (0,01 kg / 1 cm) laajemmalla jakaumalla, ja ääripäät ovat harvinaisia.
14. Kalanaulakko 1 kalalle + uusi **iso palkintotaulu** 3 kalalle.
15. Kalastajan nimi kysytään ensimmäisellä ripustuksella, tallennetaan maailmaan, ja sitä voi vaihtaa asetuksista.
16. Pinon tooltip: kevyin, raskain ja keskiarvo + 5 päällimmäistä kalaa (paino, pituus, arvoluokan väri).
17. **Raaka kala pilaantuu 4 pelipäivässä** (paistettu ja savukala säilyvät). Tuoreus on jokaisella yksilöllä (`fl`:n kenttä
    = pyyntiaika). Pilaantunut kala muuttuu omaksi esineekseen (pilaantunut kala), joka sairastuttaa varmasti.
    Automaattinen pinoutuminen edellyttää saman painon ja pituuden; pinon tooltip näyttää myös tuoreimman ja vanhimman.
18. Vapautus (E, kala kädessä veden äärellä – **on jo pelissä v3.27:stä**): +1 XP ja seuraava tärppi samassa vedessä
    10 % nopeammin. Ilmoitus on **yksi vaihteleva repliikki**, esim. "Käy hakemassa isovanhempasi.", "Annetaan sen vielä
    kasvaa.", "Ei tuosta olisi syötävää ollut.", "Nämä isot ovat yleensä pahanmakuisia." (10–15 repliikkiä, osa
    koon mukaan: pikkukala / iso kala).
20. Kalakirjaan jokaisen lajin sivulle **palkintolaatta** lajin parhaasta kalasta (sama sisältö kuin naulakon laatassa).
22. Pakin kyljissä roikkuvat **vieheet ja koukut**, jos niitä on pakissa.

**Äänet ja toteutus**
21. Paikkamerkit kansioon `sounds2/kalastus/`: veivaus, kelan räikkä, kala rimpuilee, kala pomppii maassa, lapun liuku,
    koukun irrotus, viehe pohjaan, kala ui karkuun, vapautus. **Lisäksi musiikin paikkamerkki "ennätyskala"-teemalle**
    (`music/`-kansioon, soi uuden ennätyksen saalislapun kanssa). Ääniä ei generoida.
23. **Kaikki erät A–D yhteen PR:ään** (erät tehdään ja testataan silti erikseen, commit jokaisen jälkeen).

## Lisäykset ja toteutuksen päätökset (v3.27)
**Käyttäjän lisäykset kesken työn:**
- **Kohon syvyys 0–2 m** säädetään Kalastajan pöydällä (`rig.fd`, 0,1 m askel, oletus 0,8). Ongella voi kalastaa myös matalassa vedessä.
  Syötti pohjassa → nostossa koukku tarttuu **6 %** (paljon harvemmin kuin virvelin 20 % / s). Tällöin koukku ja mato menetetään.
- **Syvyys vaikuttaa lajeihin** (`FISH_Z`): pohjakalat ×1,8 pohjassa, muut viihtyvät lajikohtaisella syvyydellä. Lajien todennäköisyydet tarkistettiin realistisiksi ja
  monipuolisiksi kaikilla syvyyksillä; ruutana siirtyi välivesikalaksi (0,2–1,2 m). Kaikki tekijät on kirjattu kalakirjan sivulle "Mikä vaikuttaa saaliiseen".
- **Huhu vedeltä:** vedelle tullessa 20 % (enintään puolen päivän välein): "Kuulin huhun, että tästä vedestä voi saada lajia: X. Katso kalakirjasta." Laji paljastuu kirjaan ilman kuvaa.
- **Heittoanimaatiot:** onki = nopea kiskaisu ilman latausta (käsi taakse yläviistoon, piiskaus eteen, 0,5 s). Virveli: lataus nostaa kädet ja vavan taakse, heitto heilauttaa eteen.
  Kalastaessa käsi pysyy edessä ja vapa osoittaa veteen. Virveli on vasemmassa kädessä, ja oikea käsi on kammella.
- **"Kireitä siimoja"** siiman vaihdossa tulee nyt saalislapun tavoin vasemmalta.

**Päätin itse:**
- Virveli vaatii molemmat kädet: kun se otetaan käteen, toisen käden esine (kilpi, pakki, kirja) vapautetaan.
- Maalla oleva viehe tai koho: onki vetää sen klikkauksella 6 m/s, kelalla pidetään vasenta pohjassa.
- Kala vedossa: onki vetää itse, virvelillä pidetään vasenta pohjassa. Jos virvelillä ei kelaa 4 sekuntiin, kala irtoaa.
- Roikkuvan kalan pudottaa 3 m kävely, esineen vaihto, uinti tai kuolema.
- Kalastajan nimeä voi muuttaa Asetukset › Ohjaus › Kalastus (vain pelin aikana).
- Palkintotaulu: taso 6, puu 6 + rauta 2 + pihka 2. E ilman kalaa ottaa kalan alas.
- Pilaantuminen koskee reppua ja arkkuja (2 s välein). Naulakossa kala ei pilaannu, ja alas otettu kala säilyttää pyyntiaikansa.
- Saalislappu sijoittuu vasempaan reunaan 41 % korkeudelle, tila- ja chat-alueiden väliin.


---

## Erä v3.29 – TOTEUTETTU 26.11. (käyttäjä 25.11.)
**Kalastus:**
1. **Koho pois näkyvistä, kun kala on koukussa.** Nyt koho jää maahan tai veteen, kun kala tulee onkeen ja nousee kärkeen. Koho piilotetaan vedon ja roikkumisen ajaksi
   (`fishMeshes`/`FS.bob`: myös `hang`/`unhook`-tiloissa ja kun kala on siimassa), tai se seuraa siimaa kalan suun yläpuolella.
2. **Onki ei vedä kalaa rantaan, vaan nostaa vavan korkeammalle.** Ongen vedossa (`pull`) kala nousee vedestä ilmaan, kun vapa kallistuu ylös (`rodCastPose`, kallistus
   0,45 → noin 1,2 rad). Koukku ei ole enää vedessä, eikä kalaa raahata maata pitkin. Virveli kelaa edelleen kärkeen asti.
3. **Onki hieman pidemmäksi**, jotta nosto riittää kalan saamiseen vedestä (`ROD_LEN` 2,05 → noin 2,6 m ongelle; tarkista kärjen paikka, siima ja kuvake).
4. **"Kireitä siimoja" -ikkuna** (ensimmäisen ongen keskelle tuleva `tkWow`) pois: tilalle sama vasemmalta kurkistava lappu (`lappu`) kuin saaliissa.

**Muut (ei kalastus):**
5. **Seikkailijan nimi** asetuksiin kalastajan nimen tilalle: yleinen pelaajan nimi (Asetukset › Ohjaus), jota laatat ja kirja käyttävät (`flags.angler` → esim. `flags.pname`, vanha nimi siirretään).
   - v3.31: asetus siirretty Ohjaus-sivun ylimmäksi ja aina näkyviin (myös päävalikossa = oletusnimi kaikille maailmoille, `pNameDef`).
   - v3.30 (käyttäjä): nimen voi myös **pyyhkiä** (Asetukset › Seikkailija › 🗑 Pyyhi, `pNameClear`). Jo kaiverretut laatat säilyvät ennätyksinä; seuraava ripustus kysyy nimen uudelleen.
6. **Koko näyttö: valikon taustan vesi- ja sadeanimaatio käyttäytyy oudosti** (valikon taustakuva `menubg.js`, kuva käyttäjältä 25.11.: sade, lehdet ja vesi venyvät tai siirtyvät).
   Tarkista kaikki koko näytön asettelut ja piirrot (kankaan koko vs. `innerWidth`/`devicePixelRatio`, `resize`-tapahtuma, taustan skaalaus ja rajaus).
7. **Selaimen zoom (Ctrl + rulla / Ctrl ±) pois pelistä.** Pienempi zoom kasvattaa piirtoresoluutiota → peli hidastuu, ja zoom muuttaa HUD:ia.
   Ehdotettu ratkaisu:
   - pelissä Ctrl + rulla ja Ctrl + / − / 0 estetään (`preventDefault`, `wheel` `passive:false`);
   - jos zoom on silti muuttunut (selaimen valikosta), se kompensoidaan: piirtoresoluutio lasketaan fyysisistä pikseleistä (`renderer.setPixelRatio` rajattuna), ja HUD skaalataan
     käänteisesti (`--hudK` × 1 / zoom), jolloin HUD ja suorituskyky pysyvät samoina.
   - Selaimen omaa zoomia ei voi kokonaan poistaa – vain estää pikanäppäimet ja kompensoida.

### Lisäykset v3.29-suunnitelmaan (käyttäjä 25.11., toinen viesti)
8. **Ongen siima on kiinteästi kiinni (ei kelaa):** kala nostetaan vedestä nostamalla vapa ylös. Kalan voi myös **raahata pois vedestä kävelemällä taaksepäin**, eikä se irtoa.
   Kala irtoaa vain, jos **kädessä oleva esine vaihdetaan**, kun kala on raahattu maalle. (Korvaa v3.27:n säännön "3 m kävely pudottaa kalan".)
9. **Suorituskyky:** kalastukseen ja veteen liittyvät asiat optimoidaan (siima, koho, kala, roiskeet, lappu, veden varjostin ja aallot) niin, ettei ulkonäkö juuri kärsi.
10. **Saalisilmoitus (lappu) hieman ylemmäs.** Myös "Kireitä siimoja" -ilmoitus tulee jatkossa tällä tyylillä (kohta 4).
11. **Kala rimpuilee enemmän** maalla ja koukussa (roikkuessa).
12. **Täysi reppu:** kalat eivät putoa maahan esineinä, vaan tulee ilmoitus "Reppu on täynnä".
13. **Kala voi karata koukusta 10–30 sekunnissa:** se pomppaa irti maalle, josta se voi sätkiä takaisin veteen (sama pudotusfysiikka kuin v3.27:ssä).

### Kysytyt kysymykset (vastaukset alla)
- **Raahaus:** mitä tapahtuu, kun nostettua kalaa raahataan kävelemällä kauas? (Ehdotus: kala raahautuu maata pitkin, siima ei katkea, ei etäisyysrajaa.
  Vaihtoehdot: kala roikkuu aina ilmassa, tai yli 8 m raahaus voi katkaista siiman.)
- **Karkausajastin (10–30 s):** milloin se käy? (Ehdotus: vain kun kala roikkuu tai sitä raahataan, ei vedossa eikä väsytyksessä.
  Vaihtoehdot: koko ajan koukussa, tai vain täyden repun kanssa.)
- **Täysi reppu:** mitä kalalle tapahtuu, kun reppu on täynnä? (Ehdotus: ilmoitus "Reppu on täynnä", ja kala jää roikkumaan koukkuun, kunnes teet tilaa; karkausajastin käy.
  Vaihtoehdot: kala putoaa elävänä maahan sätkimään, tai se vapautuu veteen.)
- **Lapun korkeus:** kuinka paljon ylemmäs? (Ehdotus: 41 % → 33 %, tilarivin alapuolelle. Vaihtoehdot: 37 %, tai vasempaan yläkulmaan tavoitteen alle.)
- **Rimpuilu:** kuinka paljon enemmän? (Ehdotus: maalla hypyt noin 1,5× korkeammiksi ja tiheämmiksi, roikkuessa heilunta noin 2× ja pyrstö nopeammin.)
- **Virveli:** koskeeko kiinteä siima ja raahaus myös virveliä? (Ehdotus: ei – virveli kelaa kärkeen kuten nyt, mutta raahaus kävelemällä toimii myös sillä.)
- **Optimointi:** saako matalilla esiasetuksilla keventää näkyvästi (esim. roiskeet, siiman pisteet, kalan varjo)? (Ehdotus: Ultra ja High ennallaan, Medium ja Low kevyempiä.)
- **Pidempi onki:** riittääkö 2,6 m, vai koskeeko pidennys myös kupari- ja hiidenvapaa? (Ehdotus: kaikki vavat +0,5 m.)

### Vastaukset (käyttäjä 26.11.) – v3.29 toteutetaan näillä
- **Raahaus:** kala raahautuu maata pitkin, siima ei katkea, etäisyysrajaa ei ole.
- **Karkaus 10–30 s:** **vain täyden repun kanssa.** Kun reppu on täynnä, kala jää koukkuun ja tulee ilmoitus. Jos tilaa ei tule ajoissa, kala pomppaa irti maalle.
- **Täysi reppu:** "Reppu on täynnä" – kala jää roikkumaan koukkuun (ei pudoteta esineenä).
- **Lappu:** 41 % → 33 %.
- **Rimpuilu:** maalla 1,5×, koukussa 2×.
- **Virveli:** kelaa kuten nyt, ja lisäksi raahaus kävelemällä toimii.
- **Optimointi:** Ultra ja High ennallaan, Medium ja Low kevyempiä. Kalojen mallit ja tekstuurit sekä piirron toisto kevennetään matalilla esiasetuksilla. **Fysiikka ei saa muuttua.**
- **Vavat:** kaikki vavat +0,3 m (kuparivapa ja hiidenvapa 2,35 m), **onki 2,6 m**.

## Erä v3.33 – TOTEUTETTU 26.11. (käyttäjä 26.11.: siima kiinteä myös ennen tärppiä)
- **Ei kelausta eikä ilmoitusta liikkuessa.** Siiman pituus `FS.Lf` = kärki → koho/viehe laskeutuessa (virvelillä kelaus lyhentää). Kun pelaaja kävelee
  (maalla tai vedessä, myös uidessa) kauemmas, koho/viehe raahautuu perässä (`fpFreeTether`). Maalle raahattu koho → tila `land` (vasen vetää takaisin).
- **Katkeaminen vain pienellä todennäköisyydellä:** maata pitkin raahatessa `FP_LAND_SNAP` 0,5 % / m (sama kuin kelatessa), lisäksi entiset (iskun napsahdus, kireys, pohjaan tarttuminen).
- **Katkennut siima on poissa** (ei enää "solmit uudelleen, siima lyheni"). Uusi siima solmitaan **E:llä repusta** (kuten mato; paras siima repussa `tkLineInPack`).
  Pakissa oleva ei riitä (pakin hidas kenttävaihto estetään, kun vavassa ei ole siimaa). Kalastajan pöytä toimii kuten ennen.
- **Koho ei jää maahan saaliin jälkeen:** kärjessä roikkuessa (hang/unhook) koho/viehe on kalan siimassa ja katoaa, kun kala otetaan (`fishMeshUpd`).
- Esineen vaihto kelaa siiman hiljaa (ei ilmoitusta).

## Erä v3.34 – TOTEUTETTU 26.11. (käyttäjä: "1 siimakerällä saa uuden siiman 10 kertaa, sama kulumamittari kuin kilvellä")
- `TK_LINE_USES` 10, slotin `lu` = käytetyt siimat, `tkLineTake(id, säiliö)` (reppu tai pakin box; osittain käytetty ensin), palkki `slotBar`. Siimat `s:1`.
- Irrotettu siima ei palaa keräksi.
- Siimojen ulkonäkö (käyttäjä 26.11.): ei kirkkaita – läpikuultavia ja valon mukaan tummuvia (`tkLineLook`); hiidensiima hohtaa yöllä hieman vaaleansinisenä.
- Maalta veteen raahattu koho/viehe jatkaa kalastusta (`fpReenter`: tärppiaikataulu, vesistö, syvyys).

## Erä v3.35 – TOTEUTETTU 26.11. (käyttäjä: koukun irrotus)
- Alue ei nopeudu yrityksistä; nopeus vaihtelee pehmeästi ±16 % (`hgSpeed`), leveys vakio. Ilmoitus "Koukku/Uistin jäi pahasti kiinni – kiduksiin!".
- Hiiriohje (sivuttain liikkuva hiiren kuva), häipyy hiirtä liikutettaessa, 10 kertaa (`hiidenmaa_hgHint`).

## Erä v3.36 – TOTEUTETTU 26.11. (käyttäjä: "onki taas kelaa")
- Vapaan siiman pituus pelaajasta + 0,6 m löysää (`FP_SLACK`), ei vavan kärjestä → ei räikkää (koho ei hiivi sisään kääntyessä).
- v3.37 (käyttäjä): siimat läpinäkyvämpiä (28 %), pellava harmaa, muut omalla värillään himmeinä.

## Erä v3.38 – TOTEUTETTU 27.11.
- Kalastuksen ohjetekstit (vasen/oikea/E) vain ensimmäisellä kerralla 8 s (`tkHintOnce`/`fhint`); tiedot aina.

## Erä v3.39 – TOTEUTETTU 27.11.
- Kaikki kalastuksen tekstirivit kertaalleen, teksti alas (`#fishHud` bottom 108 px).
- Ongen vasen = nosto kaarena (`FS.arc`, `FP_LIFT_T` 0,55 s), ei kelausta ilman kelaa.

## Erä v3.40 – TOTEUTETTU 27.11.
- Pehmeä isku: koho nykäisee 0,55 m ja painuu, siima kiristyy 0,3 s, kala häivyttyy näkyviin ja rimpuilee (`FP_STRIKE_T`/`FP_STRIKE_J`).

## Erä v3.41 – TOTEUTETTU 27.11.
- Vapa nousee vain vasen pohjassa (ei itsestään); isku liikauttaa kalaa vain 0,55 m.

## Erä v3.42 – TOTEUTETTU 27.11.
- Koukun/vieheen `deep` (jää pahasti kalaan) → `fpDeepK` × irrotusminipelin todennäköisyys; ongen nykäisyliike ja kalan painon mukainen kaari; kala vasemmalla syödään.

---

## Erät v3.53–v3.55 – REALISTINEN ONGINTA JA UUSI VÄSYTYS "VAPA VASTAAN KALA" (käyttäjä 9.12.)
Käyttäjän pyyntö: "parempaa onkimisfysiikkaa – realistisin versio. Mieti oikean elämän onkimista ja simuloi se peliin (paitsi siima voi olla pidempi
ja siksi raahaaminen rantaan). Smoothia myös animaatioiden osalta. Kalan väsytyspeli (kaksi palkkia) uusittava, en ymmärrä sitä."
**Vastaukset (3 kysymystä):** uusitaan **väsytys** (koukun irrotus jää ennalleen) · malli **"Vapa vastaan kala"** · **suunnitelma + toteutus** heti erinä.

### Oikean elämän onginta, josta malli on otettu
- **Koho asettuu:** heiton jälkeen koho makaa ensin kyljellään ja nousee pystyyn, kun paino ja syötti vajoavat (noin sekunnissa). Jos syötti on pohjassa
  ennen säädettyä syvyyttä, koho jää vinoon tai makaamaan – kokenut onkija näkee siitä, että syvyys on väärin.
- **Koho elää aallon mukana** ja tuuli kuljettaa sitä hiljaa. Jokainen liike tekee **renkaita** veden pintaan.
- **Tärppi on lajin näköinen:** ahven nykäisee pari kertaa ja vetää kohon pinnan alle; särki ja muikku nykivät hermostuneesti; lahna **nostaa kohon**
  (paino nousee pohjasta) ja kaataa sen kyljelleen; hauki **lähtee kohon kanssa** vauhdilla sivulle ja alas; ruutana kuljettaa kohoa hitaasti ja upottaa sen vähitellen.
- **Vastaisku (isku) ajoitetaan:** liian aikaisin (pelkät näykkäykset) → kala ei ole ottanut syöttiä, isku menee ohi. Oikealla hetkellä (koho uppoaa / lähtee) → kala tarttuu.
  Myöhään → kala on ehtinyt **niellä syötin syvälle** (koukku syvällä → irrotus vaikeampi) tai lähtee syötin kanssa.
- **Väsytys:** kala syöksyy, ravistelee päätään ja lepää. Kalastaja pitää siiman kireänä, kääntää vavan **kalan liikkeen vastakkaiselle puolelle** (sivuvastus kääntää kalaa ja
  väsyttää sitä), nostaa ja laskee vapaa (pumppaus) ja antaa periksi, kun kala syöksyy – virvelissä jarru luistaa, ongessa annetaan vapaa ja kävellään kalaa kohti.
  Vavan osoittaminen suoraan kalaa kohti on virhe: vapa ei jousta, ja ravistus katkaisee siiman tai repäisee koukun irti. Löysä siima ravistuksen aikana päästää kalan irti.
- **Väsynyt kala** kääntää kyljen pintaan. Pienen kalan voi nostaa suoraan, ison pitää **raahata rantaan** (pelin poikkeus: siima on pidempi kuin oikeassa ongessa).

### Erä 1 (v3.53) – koho ja tärppi
1. **Koho asettuu** (`FP_SET_T` 0,9 s): loiskahduksesta kallistus 90° → pystyyn, painuu hetkeksi. Syötti pohjassa → koho jää 65° vinoon (`FP_SET_BOT`).
2. **Aallot:** koho seuraa `waveAt`-aallonkorkeutta, keinuu (kallistus aallon rinteen mukaan). Kaikki kohon liike jousella (`kExp`), ei hyppäyksiä.
3. **Renkaat** (`RIP`): uudelleenkäytettävä 8 renkaan joukko (`RingGeometry`, läpinäkyvä, ei syvyyskirjoitusta). Leviää 1,4 s ja häipyy.
   Lähde: loiskahdus (iso), näykkäys (pieni), tärppi, isku, kalan ravistus pinnassa. Low–Medium (`FISH_LQ`) enintään 4.
4. **Lajikohtainen tärppi** `BITE_PAT` (laji → kuvio): `dive` (ahven, kiiski, kuha, turska, siika), `twitch` (särki, muikku, silakka), `lift` (lahna, made, kampela, suutari),
   `run` (hauki, lohi, meritaimen, toutain), `slow` (ruutana, suonsilmä). Laji arvotaan jo tärpin alussa (`FS.bsp`); roskat edelleen iskussa.
5. **Tärpin vaiheet** `FS.bph`: `nib` (1–4 näykkäystä kuvion mukaan) → `take` (koho uppoaa / lähtee / nousee ja kaatuu; ikkuna kuvion mukaan 0,8–1,6 s + koho/vapa `win`)
   → `late` (0,8 s: koho jää paikalleen, kala nielee) → kala lähtee (50 % vie syötin).
6. **Iskun ajoitus:** `nib` → 20 % tarttuu, muuten "Liian aikaisin" (30 % syötti lähtee, kala palaa 3–8 s:ssa); `take` → koukun `hk` + 0,15 (enintään 98 %);
   `late` → 90 % tarttuu, mutta syvälle nielty koukku ×3 (`FS.deepK`, `fpHookP`).

### Erä 2 (v3.54) – väsytys "vapa vastaan kala" (korvaa kahden palkin pelin, kaikki kalat samalla mallilla)
- **Kalan tila** `FS.fx`: suunta `h`, nopeus, tila `run` (syöksy), `shake` (ravistus), `rest` (lepo), `roll` (väsynyt, kylki pinnassa), voimat `sta` 1 → 0.
  Syöksyt suuntautuvat poispäin ja sivuille (30–110°), isommilla kaloilla pidempiä ja nopeampia (`fpStr`). Voimien loputtua (`FP_TIRED`) kala kääntää kyljen.
- **Siiman kireys** `FS.T` (1 = siiman kestävyys): siima kireällä, kun kala on siiman päässä. Kireyttä tekee kalan veto poispäin (paino^0,65, tila, voimat),
  ravistus (nykäykset), vavan nosto (vasen pohjassa) ja raahaus. Siiman kestävyys kg = `FP_LINE_KG` × vavan `ten` (siima, vapa, yhdistelmä).
- **Vapa vastaan kala:** vavan suunta = katseen suunta. Kun katse on kalan sivuttaisliikkeen **vastakkaisella** puolella (0,2–1,4 rad kalasta), kala kääntyy kohti rantaa,
  kireys ×0,7 ja voimat kuluvat ×2,2. Samalla puolella: kala karkaa ulommas, kireys ×1,2, voimat ×0,6. **Suoraan kalaa kohti** (< 0,17 rad): ravistuksen piikit ×1,6.
- **Antaminen:** virveli – jarru luistaa (`FP_DRAG_T` 0,8): siima liukuu ulos, räikkä soi, kelaus ei tuo kalaa. Onki – vasemman irrotus laskee vavan (antaa jopa 2,2 m),
  ja kalaa kohti kävely löysää. **Ylikuorma** (kireys > 1) kertyy (`FS.strain`) → siima katkeaa (tai koukku repeää irti 30 %, ei väkäkoukulla).
- **Löysä siima ravistuksen aikana** yli 1,2 s → 35 % kala irtoaa ("Pidä siima kireänä"), ei väkäkoukulla.
- **Tuominen:** virveli kelaa, kun kireys on jarrun alla; onki nostaa (2,2 m) ja kävelemällä taaksepäin raahataan (kuten v3.29–).
  **Nostoraja** `FP_LIFT_KG` × `ten`: painavampaa kalaa ei voi nostaa vedestä – vavan nosto vain kiristää ("Liian painava nostettavaksi – raahaa rantaan").
  Väsynyt kala seuraa raahausta kevyesti. Rannalla (maalla) kala nousee käteen kuten ennen.
- **Näyttö:** ei palkkeja. **Kireyskaari tähtäimen ympärillä** (`#fightArc`, SVG): kaaren pituus ja väri = kireys (vihreä → keltainen → punainen, sykkii ylikuormassa),
  sisempi ohut kaari = kalan voimat. Kaaren **vasen/oikea nuoli** hehkuu sille puolelle, jolle vapa pitää kääntää (vihreä, kun vapa on oikealla puolella).
  **Ei ohjetekstejä** (käyttäjä 9.12. kesken työn: "kaikki ylimääräiset pienet selostustekstit pois, paitsi 'tässä ei näytä olevan kaloja'") – kaari ja nuolet riittävät.
- **v3.54 lisäys (käyttäjä):** kalastuksen kaikki pienet selostus- ja ohjetekstit pois (odotus, kelaus, nosto, kala siimassa/koukussa/kädessä, mato- ja siimavihjeet,
  virvelin tietorivi, "koho on kaukana", "iso kala", iskun "liian aikaisin"). Jää: "Täällä ei näytä olevan kaloja…" (aina), täyden repun varoitus, palkit ilman tekstiä.
- Mobiilissa sama: katse vedolla, nosto/kelaus Lyö-nappi pohjassa; kaari tähtäimen ympärillä. **Fysiikka on sama kaikilla alustoilla** (käyttäjä 9.12.).
- **Toteutus (v3.54, valmis):** vakiot `FPX` (fishphys.js), lopulliset arvot simulaation jälkeen: `DR` 0,05, `STRAIN_K` 2,8, `RES` 0,9 (tuore kala vastustaa raahausta/kelausta),
  kelaus × (1 − 0,7 × voimat × S), käännetty kala lopettaa syöksyn. Lisäksi: **kela + koho kelaa** väsytyksessä (ennen vain virveli) ja **rannalla vasen vetää kalan käsin** (`HAND_V` 2,4 m/s).
  Kestot (simulaation hyvä pelaaja): pikkukala 5–7 s, 1,5 kg 7–14 s, iso 17–29 s. Chat-ilmoitukset lyhennetty (käyttäjä: "lyhyemmäksi ja ytimekkäiksi").

### Erä 3 (v3.55) – sulavat animaatiot ja äänet
- **Vapa:** taipuma kireyden mukaan jousella (`rodBendTick`), ylikuormassa värinä; pumppaus nostaa ja laskee vapaa pehmeästi; ravistus nykäisee kärkeä.
- **Kalastaja:** nojaa taaksepäin kireyden mukaan (enintään 12°), kädet joustavat; virvelin kampi pyörii vain, kun siima oikeasti tulee sisään.
- **Kala:** ui pää edellä liikesuuntaan (ei aina pelaajaa kohti), pehmeä kääntyminen; syöksyssä syvemmällä ja vana pinnassa, ravistuksessa pinnassa roiskeet ja renkaat,
  väsyneenä kylki ylöspäin pinnalla.
- **Siima:** löysyys kireyden mukaan pehmeästi, kireänä suora ja värisee hieman.
- **Uudet äänipaikkamerkit** `sounds2/kalastus/raw/`: `siima_kiristyy` (narina ylikuormassa), `kala_loiskii` (ravistus pinnassa), `koho_nykii` (näykkäys), `jarru_luistaa`
  (virvelin jarru; varalla `kelan_raikka`). Ääniä ei generoida (AANILISTA.md).

- **Toteutus (v3.55, valmis):** kala `FS.fyaw`/`FS.froll` (fpFishUpd), vapa (rodBendTick: ravistus, ylikuorman värinä), kalastaja `fpBodyLean`, siima `FS.slS` + värinä,
  `FPX.STRAIN_MAX` 2. Pumppausta ei tehty erikseen: onki nostetaan/lasketaan vasemmalla (luonnollinen pumppaus), kelalla jarru hoitaa antamisen.

### v3.58 – vastaisku ja väsytys kävellen (käyttäjä 10.12.)
- Koho vedessä: nappi = **vastaisku** (puhelimella teksti "Vastaisku"). Koukussa **nappi ei tee mitään** (`FPX.BTN` 0): ei vavan nostoa eikä kelausta.
  Kala tuodaan kävelemällä (raahaus/löysäys) ja vapa käännetään katseella; kelan jarru luistaa itsestään. Rannalla kala vedetään luokse ja nousee käteen itsestään.
- Simulaation pelaajat päivitetty: hyvä = katse syöksyä vastaan + kävely kalaa kohti kireällä + raahaus löysällä; huono = katse suoraan + raahaa koko ajan.

### v3.59 – "kävele taaksepäin ja odota" (käyttäjä 10.12., korvaa v3.54:n vapa vastaan kala -mallin)
- Ainoa ohjaus: kävely taaksepäin. Ei kalaa kohti kävelyä, ei katseen puolta, ei löysän siiman irtoamista.
- Peli vain **haastavalla kalalla** = paino + koko lajinsa parhaat 15 % (`fishValue` pct ≥ 0,85). Tavallinen kala ei voi katkaista siimaa.
- Haastava kala: varoitus (kääntyy poispäin, tauko-merkki) → veto vie siimaa (odota; onki antaa enintään 5 m) → lepo (nuolet alas, kävele). Kävely vedon aikana tai juoksu tuoreen ison kalan kanssa = punainen → siima katkeaa.
- Merkki tähtäimen alla: nuolet alas = kävele, tauko = odota. Kaaret vain haastavalla kalalla.

### Tarkistus ja simulaatio
- `docs/testit/vasytys_sim.mjs`: väsytyksen laskentamalli ilman selainta – hyvä pelaaja (oikea puoli, hellittää punaisella) vs. huono pelaaja (pitää koko ajan, väärä puoli)
  eri painoille ja vavoille: kesto, katkeamiset. Tavoite: hyvä pelaaja saa kalat (pienet 2–6 s, 1 kg 8–20 s, iso 25–70 s), huono menettää isot.
- Tarkistusrivit v3.53, v3.54, v3.55; vanhat rivit, jotka testaavat poistettua kahden palkin peliä, päivitetään uuteen malliin.
