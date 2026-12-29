# Bairam la Bloc

Jocuri de petrecere în română, pe modelul „un ecran mare + telefoanele prietenilor”. Deschizi o cameră pe televizor sau laptop, prietenii intră de pe telefon cu un cod de 4 litere și gata. Nimeni nu instalează nimic.

| Joc | Jucători | Pe scurt |
|---|---|---|
| **Replica** | 3–8 | Doi jucători răspund la aceeași provocare, restul votează replica mai bună. |
| **Gogoși** | 2–8 | Un fapt adevărat cu un cuvânt lipsă. Inventezi o minciună credibilă și cauți adevărul. |
| **Mâzgăleala** | 3–8 | Desenezi ceva absurd pe telefon, ceilalți inventează titluri și îl caută pe cel adevărat. |

Cine vine după ce camera e plină sau jocul a început intră în public și votează de pe margine.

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
- Dacă se închide ecranul mare, jocul intră pe pauză până revine.
- Întrebările jucate sunt ținute minte în browserul de pe ecranul mare, ca să nu se repete seara următoare.
- Naratorul apare doar dacă browserul are o voce în română (Microsoft Edge are de obicei).

## Adaugă întrebările voastre

Sunt liste simple de text în `server/content/`:

- `replica.js`: provocările; `{nume}` devine numele unui jucător din cameră
- `gogosi.js`: fapte, cu `____` unde e golul
- `mazgaleala.js`: ce e de desenat

După modificare rulează `npm test`, care verifică și conținutul.
