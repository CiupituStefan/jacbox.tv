// Liste comune din care se construiesc mai multe întrebări.
export const list = (text) => text.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

// Țară|alte nume;Capitală|alte nume;e=Europa a=Asia f=Africa n=America de Nord și Centrală s=America de Sud o=Oceania L=fără ieșire la mare I=insulă
const COUNTRIES = `
Albania;Tirana;e
Andorra;Andorra la Vella;eL
Austria;Viena;eL
Belarus|Bielorusia;Minsk;eL
Belgia;Bruxelles|Brussels|Bruxel;e
Bosnia și Herțegovina|Bosnia;Sarajevo;e
Bulgaria;Sofia;e
Cehia|Republica Cehă;Praga;eL
Cipru;Nicosia;eaI
Croația;Zagreb;e
Danemarca;Copenhaga;e
Elveția;Berna;eL
Estonia;Tallinn;e
Finlanda;Helsinki;e
Franța;Paris;e
Germania;Berlin;e
Grecia;Atena;e
Irlanda;Dublin;eI
Islanda;Reykjavik;eI
Italia;Roma;e
Kosovo;Priștina;eL
Letonia;Riga;e
Liechtenstein;Vaduz;eL
Lituania;Vilnius;e
Luxemburg;Luxemburg;eL
Macedonia de Nord|Macedonia;Skopje;eL
Malta;Valletta;eI
Moldova|Republica Moldova;Chișinău;eL
Monaco;Monaco;e
Muntenegru;Podgorica;e
Norvegia;Oslo;e
Olanda|Țările de Jos;Amsterdam;e
Polonia;Varșovia;e
Portugalia;Lisabona;e
Marea Britanie|Anglia|Regatul Unit|UK|Scoția|Țara Galilor;Londra;eI
România;București;e
Rusia;Moscova;ea
San Marino;San Marino;eL
Serbia;Belgrad;eL
Slovacia;Bratislava;eL
Slovenia;Ljubljana;e
Spania;Madrid;e
Suedia;Stockholm;e
Turcia;Ankara;ea
Ucraina;Kiev|Kyiv;e
Ungaria;Budapesta;eL
Vatican;Vatican;eL
Georgia;Tbilisi;ea
Armenia;Erevan;eaL
Azerbaidjan;Baku;eaL
Kazahstan;Astana;eaL
Afganistan;Kabul;aL
Arabia Saudită;Riad;a
Bahrain;Manama;aI
Bangladesh;Dhaka|Daca;a
Bhutan;Thimphu;aL
Brunei;Bandar Seri Begawan;a
Cambodgia;Phnom Penh;a
China;Beijing|Pekin;a
Coreea de Nord;Phenian|Pyongyang;a
Coreea de Sud|Coreea;Seul;a
Emiratele Arabe Unite|Emirate|Emiratele Arabe|Dubai;Abu Dhabi;a
Filipine;Manila;aI
India;New Delhi|Delhi;a
Indonezia;Jakarta;aI
Iordania;Amman;a
Irak;Bagdad;a
Iran;Teheran;a
Israel;Ierusalim;a
Japonia;Tokyo;aI
Kârgâzstan;Bișkek;aL
Kuweit;Kuweit;a
Laos;Vientiane;aL
Liban;Beirut;a
Malaezia;Kuala Lumpur;a
Maldive;Male;aI
Mongolia;Ulan Bator;aL
Myanmar|Birmania;Naypyidaw;a
Nepal;Kathmandu;aL
Oman;Muscat;a
Pakistan;Islamabad;a
Palestina;Ramallah;a
Qatar;Doha;a
Singapore;Singapore;aI
Siria;Damasc;a
Sri Lanka;Colombo|Sri Jayawardenepura Kotte;aI
Tadjikistan;Dușanbe;aL
Taiwan;Taipei;aI
Thailanda;Bangkok;a
Timorul de Est|Timor;Dili;aI
Turkmenistan;Așgabat;aL
Uzbekistan;Tașkent;aL
Vietnam;Hanoi;a
Yemen;Sanaa;a
Africa de Sud;Pretoria|Cape Town|Bloemfontein;f
Algeria;Alger;f
Angola;Luanda;f
Benin;Porto-Novo;f
Botswana;Gaborone;fL
Burkina Faso;Ouagadougou;fL
Burundi;Gitega|Bujumbura;fL
Camerun;Yaounde;f
Capul Verde;Praia;fI
Republica Centrafricană;Bangui;fL
Ciad;N'Djamena;fL
Comore;Moroni;fI
Congo|Republica Congo;Brazzaville;f
Republica Democrată Congo|RD Congo|Zair;Kinshasa;f
Coasta de Fildeș;Yamoussoukro|Abidjan;f
Djibouti;Djibouti;f
Egipt;Cairo;f
Eritreea;Asmara;f
Eswatini|Swaziland;Mbabane;fL
Etiopia;Addis Abeba;fL
Gabon;Libreville;f
Gambia;Banjul;f
Ghana;Accra;f
Guineea;Conakry;f
Guineea-Bissau;Bissau;f
Guineea Ecuatorială;Malabo;f
Kenya;Nairobi;f
Lesotho;Maseru;fL
Liberia;Monrovia;f
Libia;Tripoli;f
Madagascar;Antananarivo;fI
Malawi;Lilongwe;fL
Mali;Bamako;fL
Maroc;Rabat;f
Mauritania;Nouakchott;f
Mauritius;Port Louis;fI
Mozambic;Maputo;f
Namibia;Windhoek;f
Niger;Niamey;fL
Nigeria;Abuja;f
Rwanda;Kigali;fL
São Tomé și Príncipe|Sao Tome;Sao Tome;fI
Senegal;Dakar;f
Seychelles;Victoria;fI
Sierra Leone;Freetown;f
Somalia;Mogadishu;f
Sudan;Khartoum;f
Sudanul de Sud;Juba;fL
Tanzania;Dodoma|Dar es Salaam;f
Togo;Lome;f
Tunisia;Tunis;f
Uganda;Kampala;fL
Zambia;Lusaka;fL
Zimbabwe;Harare;fL
Antigua și Barbuda|Antigua;Saint John's;nI
Bahamas;Nassau;nI
Barbados;Bridgetown;nI
Belize;Belmopan;n
Canada;Ottawa;n
Costa Rica;San Jose;n
Cuba;Havana;nI
Dominica;Roseau;nI
Republica Dominicană;Santo Domingo;nI
El Salvador|Salvador;San Salvador;n
Grenada;St. George's;nI
Guatemala;Ciudad de Guatemala|Guatemala City;n
Haiti;Port-au-Prince;nI
Honduras;Tegucigalpa;n
Jamaica;Kingston;nI
Mexic;Ciudad de Mexico|Mexico City|Mexic;n
Nicaragua;Managua;n
Panama;Panama;n
Saint Kitts și Nevis|Saint Kitts;Basseterre;nI
Saint Lucia|Sfânta Lucia;Castries;nI
Saint Vincent și Grenadine|Saint Vincent;Kingstown;nI
Statele Unite|SUA|America|USA|Statele Unite ale Americii;Washington;n
Trinidad și Tobago|Trinidad;Port of Spain;nI
Argentina;Buenos Aires;s
Bolivia;La Paz|Sucre;sL
Brazilia;Brasilia;s
Chile;Santiago|Santiago de Chile;s
Columbia;Bogota;s
Ecuador;Quito;s
Guyana;Georgetown;s
Paraguay;Asuncion;sL
Peru;Lima;s
Surinam;Paramaribo;s
Uruguay;Montevideo;s
Venezuela;Caracas;s
Australia;Canberra;oI
Fiji;Suva;oI
Kiribati;Tarawa;oI
Insulele Marshall;Majuro;oI
Micronezia;Palikir;oI
Nauru;Yaren;oI
Noua Zeelandă;Wellington;oI
Palau;Ngerulmud;oI
Papua Noua Guinee;Port Moresby;oI
Samoa;Apia;oI
Insulele Solomon;Honiara;oI
Tonga;Nuku'alofa;oI
Tuvalu;Funafuti;oI
Vanuatu;Port Vila;oI`.trim().split('\n').map((l) => { const [name, capital, flags] = l.split(';'); return { name, capital, flags }; });

const has = (flags, any) => [...any].some((c) => flags.includes(c));
export const countries = (any) => COUNTRIES.filter((c) => has(c.flags, any)).map((c) => c.name);
export const capitals = (any) => COUNTRIES.filter((c) => has(c.flags, any)).map((c) => c.capital);

const first = (s) => s.normalize('NFD').charAt(0).toLowerCase();
/** Răspunsurile care încep cu una dintre litere. Se păstrează doar formele cu litera cerută. */
export const startsWith = (items, letters) => items
  .map((x) => x.split('|').filter((name) => letters.includes(first(name.trim()))).join('|'))
  .filter(Boolean);

const tagged = (text) => {
  const items = list(text).map((x) => { const [name, tags = ''] = x.split(':'); return { name, tags }; });
  return (any) => items.filter((x) => !any || has(x.tags, any)).map((x) => x.name);
};

// r=crește în România x=exotic s=sâmbure mare c=citrice p=bace/fructe de pădure R=roșu G=galben sau portocaliu V=verde
export const fruits = tagged(`
măr|mere:rRGV, pară|pere:rGV, prună|prune:rs, cireașă|cireșe:rsR, vișină|vișine:rsR, caisă|caise:rsG, piersică|piersici:rsGR, nectarină|nectarine:rsR, zarzără|zarzăre:rsG, corcodușă|corcodușe:rsGR
gutuie|gutui:rG, strugure|struguri:rRV, căpșună|căpșuni|căpșune:rRp, zmeură|zmeure:rRp, mură|mure:rp, afină|afine:rp, coacăză|coacăze|coacăze roșii:rpR, coacăză neagră|coacăze negre:rp, agrișă|agrișe:rpV, fragă|fragi|frăguță:rpR, merișor|merișoare:rpR, cătină:rpG, soc|boabe de soc:rp, măceașă|măceșe:rpR, porumbă|porumbe|porumbar:rps, dudă|dude|agudă:rp, aronia|scoruș negru:rp, păducel:rpR, scorușă|scorușe|scoruș:rpR, goji:rpR, răchițică|răchițele:rpR
coarnă|coarne|corn:rsR, moșmoană|moșmoane|moșmon:r, pepene verde|pepene|pepene roșu|harbuz|lubeniță:rRV, pepene galben|cantalup|zămos:rG
banană|banane:xG, portocală|portocale:cxG, mandarină|mandarine:cxG, clementină|clementine:cxG, lămâie|lămâi:cxG, limetă|lime|lămâie verde:cxV, grepfrut|grapefruit|grep:cxGR, pomelo:cxVG, kumquat:cxG, bergamotă:cxV, tangerină|tangerine:cxG, chitră|citron:cxG, yuzu:cxG, satsuma:cxG, tangelo:cxG, minneola:cxG, mâna lui Buddha:cxG
kiwi:xrV, ananas:xG, mango:xsGRV, papaya:xG, avocado:xsV, nucă de cocos|cocos:x, curmală|curmale:xs, smochină|smochine:xr, rodie|rodii:xR, kaki|curmală japoneză|persimmon|sharon:xG, maracuja|fructul pasiunii|passion fruit:x, litchi|lychee:xsR, fructul dragonului|pitaya|pitahaya|dragon fruit:xR, carambola|fructul stea:xG, guava:xV, rambutan:xR, longan:x, mangustan|mangosteen:x, durian:xV, jackfruit:xV, physalis:xG, tamarind|tamarin:x, acai:xp, noni:xV, cherimoya:xV, nashi|pară asiatică:xG, feijoa:xV, salak:x, marula:x, ackee:xR, jujuba|curmală chinezească:xsR, loquat|moșmon japonez:xsG, măslină|măsline:xsV, graviola|soursop:xV, kiwano:xG, acerola:xsR, pepino:xG, babaco:x, sapote:x, fructul pâinii|breadfruit:xV, opuntia|fructul de cactus:xR, arbutus:xR, mur pitic|cloudberry:pG, boysenberry:p, tayberry:pR`);

// c=ciorbă g=crește în pământ v=verde l=păstăi k=familia verzei m=la murat u=frunze
export const vegetables = tagged(`
roșie|roșii|tomată|tomate:cm, cartof|cartofi|barabulă|picioică:cg, ceapă|cepe:cgm, usturoi:cgm, morcov|morcovi:cgm, castravete|castraveți|cornișon:vm, ardei|ardei gras|ardei grași:cvm, ardei kapia|kapia:cm, ardei iute|chilli|chili|jalapeno:vm, gogoșar|gogoșari:cm, vânătă|vinete:, dovlecel|dovlecei|zucchini:cv, dovleac|dovleci|bostan:, patison:m
varză|verze|varză albă:ckmvu, varză roșie:kmu, varză creață|kale:kvu, varză de Bruxelles:kvu, varză chinezească|pak choi|bok choy:kvu, varză murată:kcu, conopidă:ckm, broccoli:ckv, gulie|gulii:ckm, romanesco:kv, nap|napi:kg, ridiche|ridichi:kg, ridiche neagră:kg, daikon|ridiche albă:kg, hrean:kgm, rucola:kvu, creson|năsturel:kvu, muștar|frunze de muștar:kvu, rapiță:k
țelină|țeline:cgm, păstârnac:cg, pătrunjel:cgvu, sfeclă|sfeclă roșie:cgm, sfeclă de zahăr:g, cartof dulce|batat|cartofi dulci:g, topinambur|nap porcesc:g, ghimbir:g, barba caprei|salsifi:g, manioc|cassava|yuca:g, yam|ignamă:g, taro:g, wasabi:kg
fasole:cl, fasole verde|fasole păstăi:clvm, fasole albă:cl, fasole roșie:cl, mazăre:clv, linte:cl, năut:cl, bob:l, soia:l, edamame:lv, fasole mung|mung:l, fasole neagră:l, lupin:l, arahide|alune de pământ|arahidă:lg
spanac:cvu, salată|salată verde|lăptuci|lăptucă:cvu, salată iceberg|iceberg:vu, ștevie:cvu, lobodă:cvu, urzică|urzici:cvu, măcriș:cvu, andive|andivă|cicoare:u, valeriană|fetică:vu, mangold|sfeclă elvețiană:vu, păpădie:vu, leurdă:cvu, untișor:vu
mărar:cvu, leuștean:cvu, praz:cv, ceapă verde:cv, usturoi verde:cv, arpagic:v, șalotă|eșalotă|hașmă:g, ceapă roșie:g
porumb:, sparanghel:v, anghinare:v, bame|okra|bamă:cv, fenicul:v, rubarbă|revent:, apio|țelină de pețiol:cv, lotus|rădăcină de lotus:g, muguri de bambus|bambus:, ciuperci|ciupercă|champignon:c, tomatillo:v, chayote:v, alge|algă|nori:v, germeni|germeni de soia:`);

/** Alege din `items` răspunsurile numite, cu tot cu celelalte forme ale lor. Ce nu e acolo rămâne cum e scris. */
export const take = (items, names) => [...new Set(list(names).map((name) => items.find((x) => x.split('|').includes(name)) ?? name))];
/** La fel, dar numai pentru țări; un nume scris greșit oprește jocul la pornire. */
export const lands = (names) => list(names).map((name) => {
  const land = COUNTRIES.find((c) => c.name.split('|').includes(name));
  if (!land) throw new Error(`Țară necunoscută în liste: ${name}`);
  return land.name;
});
