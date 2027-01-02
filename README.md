# Bairam la Bloc

Jocuri de petrecere în română, pe modelul „un ecran mare + telefoanele prietenilor”. Deschizi o cameră, prietenii intră de pe telefon cu un link sau un cod de 4 litere și gata. Nimeni nu instalează nimic.

| Joc | Jucători | Pe scurt |
|---|---|---|
| **Evacuarea** | 2–8 | Cultură generală: scrii un răspuns corect, dar altfel decât ceilalți. Merge și doar de pe telefoane. |
| **Replica** | 3–8 | Doi jucători răspund la aceeași provocare, restul votează replica mai bună. |
| **Gogoși** | 2–8 | Un fapt adevărat cu un cuvânt lipsă. Inventezi o minciună credibilă și cauți adevărul. |
| **Mâzgăleala** | 3–8 | Desenezi ceva absurd pe telefon, ceilalți inventează titluri și îl caută pe cel adevărat. |

Cine vine după ce camera e plină sau jocul a început intră în public și votează de pe margine.

## Evacuarea: regulile

- Toți primesc aceeași întrebare (sport, geografie, istorie, alimente, fructe, legume, oameni) și scriu răspunsul.
- Corect și diferit de al celorlalți: un punct. Greșit, lipsă sau identic cu al altcuiva: un X și niciun punct.
- „vf moldoveanu”, „Moldoveanu” și „moldveanu” sunt același răspuns, scris corect.
- La 3 X ești evacuat. Administratorul poate alege 1, 2 sau 3 înainte de start.
- Când iese cineva, se trece la nivelul următor: ușor, mediu, greu. Se trece și după 5 întrebări la același nivel.
- **Finala:** când rămân doi, ultimul evacuat devine „departajarea” și scrie și el. Finaliștii iau X doar dacă scriu ca el, nu și dacă greșesc, nu răspund sau scriu la fel între ei. X-urile de până atunci rămân, iar jocul ține până ajunge unul la limită. Dacă rămâne direct un singur jucător, a câștigat, fără finală.
- Dacă majoritatea apasă **Skip**, se schimbă întrebarea și nu pierde nimeni nimic.
- Dacă ar ieși toți odată, nu iese nimeni. După trei astfel de baraje la rând e egalitate (nu și în finala cu departajare).
- Administratorul poate accepta un răspuns corect pe care jocul nu l-a recunoscut.

Ca să joci fără televizor, apasă **Fă o cameră nouă** pe prima pagină, apoi **Invită prieteni**.

### Verificarea cu AI (opțională, gratuită)

Jocul are liste mari de răspunsuri și recunoaște greșelile de scriere. Dacă îi dai o cheie gratuită, răspunsurile care nu sunt în liste sunt verificate de un model AI.

1. Intră pe [openrouter.ai/keys](https://openrouter.ai/keys) cu contul de Google sau GitHub. Nu îți trebuie card.
2. Apasă **Create Key**, dă-i un nume și copiază cheia. Începe cu `sk-or-`.
3. În Render, deschide serviciul, intră la **Environment**, adaugă `OPENROUTER_API_KEY` cu cheia ta și apasă **Save, rebuild, and deploy**.

Merge și o cheie de la [Groq](https://console.groq.com/keys) (începe cu `gsk_`), pusă la fel.

Ca să vezi dacă merge, deschide adresa jocului cu `/ai` la sfârșit: pagina îți spune dacă AI-ul răspunde și, dacă nu, ce e de făcut.

Nu pune cheia în cod: depozitul e public. Spre AI pleacă doar întrebarea și răspunsurile scrise, fără nume. Planul gratuit are o limită de verificări pe zi (la OpenRouter, 50), așa că serverul ține minte ce a verificat deja. Când se termină sau când AI-ul nu răspunde în câteva secunde, hotărăsc listele.

## Pornire acasă (toți pe același Wi-Fi)

Ai nevoie de [Node.js](https://nodejs.org) 20 sau mai nou.

```bash
npm install
```

```bash
npm start
```

Deschide `http://localhost:3000/ecran` pe calculatorul legat la televizor. Prietenii scanează codul QR. Dacă telefoanele nu se conectează, verifică dacă firewall-ul calculatorului lasă Node să primească conexiuni.

## Online, cu un link permanent (gratuit)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/CiupituStefan/jacbox.tv)

1. Apasă butonul și conectează-te cu GitHub.
2. Scrie un nume oarecare la **Blueprint Name** și apasă **Deploy Blueprint**.
3. După câteva minute primești o adresă de forma `https://….onrender.com`.

Pe planul gratuit serverul adoarme când nu îl folosește nimeni, deci prima deschidere poate dura cam un minut. Camerele stau în memorie: dacă serverul repornește, se pierd.

## Când nu sunteți în aceeași cameră

Apasă **Copiază invitația** pe ecranul mare și trimite linkul prietenilor. Ca să vadă toți jocul, împarte ecranul pe Discord sau Meet. Altfel, fiecare apasă pe telefon **Nu vezi ecranul mare?** sau deschide `/ecran?cod=ABCD` (cu codul vostru) pe laptop.

## Bine de știut

- Primul intrat este **administratorul scării**: alege jocul și îl pornește de pe telefon.
- Dacă se blochează telefonul sau se închide pagina, jucătorul revine la locul lui când o redeschide.
- Dacă se închide ecranul mare, jocul intră pe pauză până revine (Evacuarea continuă pe telefoane).
- Întrebările jucate sunt ținute minte în browserul de pe ecranul mare, ca să nu se repete seara următoare.
- Naratorul apare doar dacă browserul are o voce în română (Microsoft Edge are de obicei).

## Adaugă întrebările voastre

Sunt liste simple de text în `server/content/`:

- `evacuarea/`: întrebările pe domenii și niveluri; `|` desparte formele acceptate ale aceluiași răspuns; `litere.js` face singur variantele cu o literă („un oraș care începe cu B”)
- `replica.js`: provocările; `{nume}` devine numele unui jucător din cameră
- `gogosi.js`: fapte, cu `____` unde e golul
- `mazgaleala.js`: ce e de desenat

După modificare rulează `npm test`, care verifică și conținutul.

## Drepturi de autor

© 2026-2027 [Ciupitu Stefan](https://ciupitustefan.com/). Toate drepturile rezervate. Poți rula jocul gratuit, pentru tine și prietenii tăi, dar mențiunea autorului trebuie să rămână vizibilă, iar publicarea cere acord scris. Detalii în [LICENSE](LICENSE).
