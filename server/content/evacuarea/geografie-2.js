import { capitals, countries, lands, list, startsWith } from './liste.js';

const ALL = 'eafnso';
const seas = (names) => list(names).map((x) => `Marea ${x}|${x}`);

export default [
  // ușor
  ['Geografie', 1, 'Un județ din Moldova', list('Bacău, Botoșani, Galați, Iași, Neamț, Suceava, Vaslui, Vrancea')],
  ['Geografie', 1, 'Un județ de la granița României', list('Satu Mare, Bihor, Arad, Timiș, Caraș-Severin, Mehedinți, Dolj, Olt, Teleorman, Giurgiu, Călărași, Constanța, Tulcea, Galați, Vaslui, Iași, Botoșani, Suceava, Maramureș')],
  ['Geografie', 1, 'Un județ din Transilvania (fără Banat, Crișana și Maramureș)', list('Alba, Bistrița-Năsăud|Bistrița, Brașov, Cluj, Covasna, Harghita, Hunedoara, Mureș, Sălaj, Sibiu')],
  ['Geografie', 1, 'Un județ care începe cu litera „B”', list('Bacău, Bihor, Bistrița-Năsăud|Bistrița, Botoșani, Brașov, Brăila, Buzău')],
  ['Geografie', 1, 'Un vecin al României', [...lands('Bulgaria, Serbia, Ungaria, Ucraina, Moldova'), 'Marea Neagră']],
  ['Geografie', 1, 'Un continent', list('Europa, Asia, Africa, America de Nord|America, America de Sud, Antarctica|Antarctida, Australia|Oceania')],
  ['Geografie', 1, 'Un ocean', list('Pacific|Oceanul Pacific, Atlantic|Oceanul Atlantic, Indian|Oceanul Indian, Arctic|Oceanul Arctic|Oceanul Înghețat de Nord|Înghețat|Înghețatul de Nord, Antarctic|Oceanul Antarctic|Oceanul de Sud|Oceanul Sudic|Austral')],
  ['Geografie', 1, 'O planetă din Sistemul Solar', list('Mercur, Venus, Pământ|Terra|Pământul, Marte, Jupiter, Saturn, Uranus, Neptun')],
  ['Geografie', 1, 'O regiune istorică a României', list('Transilvania|Ardeal, Moldova, Muntenia|Țara Românească|Valahia, Oltenia, Dobrogea, Banat, Bucovina, Maramureș, Crișana, Basarabia')],
  ['Geografie', 1, 'O stațiune sau o localitate de pe litoralul românesc', list('Mamaia, Eforie Nord|Eforie, Eforie Sud, Costinești, Neptun, Olimp, Jupiter, Cap Aurora, Venus, Saturn, Mangalia, 2 Mai|Doi Mai, Vama Veche|Vama, Năvodari, Constanța, Corbu, Tuzla, Agigea, Sulina, Gura Portiței, Sfântu Gheorghe, Vadu, Techirghiol')],
  ['Geografie', 1, 'Un cartier sau o zonă din București', list('Militari, Drumul Taberei, Titan, Dristor, Berceni, Rahova, Ferentari, Pantelimon, Colentina, Tei, Obor, Floreasca, Dorobanți, Primăverii, Aviației, Băneasa, Crângași, Giulești, Cotroceni, Grozăvești, Regie, Vitan, Balta Albă, Tineretului, Văcărești, Giurgiului, Progresul, Ghencea, 13 Septembrie, Grivița, Bucureștii Noi, Pajura, Dămăroaia, Pipera, Victoriei|Piața Victoriei, Universitate, Unirii|Piața Unirii, Cișmigiu, Iancului, Moșilor, Centrul Vechi|Lipscani, Ștefan cel Mare, Domenii, 1 Mai, Kiseleff, Muncii, Baba Novac, Pallady|Theodor Pallady, Apărătorii Patriei, Timpuri Noi, Eroilor, Uranus, Sălăjan|Nicolae Grigorescu, Andronache, Fundeni, Romană|Piața Romană, Gara de Nord, Herăstrău, Vatra Luminoasă, Sebastian, Trafic Greu, Plaza România|Plaza, Lujerului, Gorjului, Odăi, Străulești, Brâncoveanu|Constantin Brâncoveanu, Armenească')],
  ['Geografie', 1, 'Un oraș din SUA', list('New York, Los Angeles|LA, Chicago, Miami, Las Vegas, San Francisco, Washington|Washington DC, Boston, Seattle, Houston, Dallas, Philadelphia, Atlanta, Detroit, Denver, Phoenix, San Diego, Orlando, New Orleans, Austin, San Antonio, Portland, Nashville, Memphis, Cleveland, Minneapolis, Tampa, Baltimore, Pittsburgh, Sacramento, Salt Lake City, Kansas City, Indianapolis, Charlotte, Cincinnati, Milwaukee, San Jose, Oklahoma City, St. Louis|Saint Louis, Honolulu, Anchorage, Buffalo, Jacksonville, Columbus, El Paso, Albuquerque, Tucson, Omaha, Oakland, Louisville, Richmond, Long Beach, Santa Monica, Beverly Hills, Springfield, Newark, Santa Fe, Boise, Reno, Fort Worth, Tulsa, Savannah, Charleston')],
  ['Geografie', 1, 'O țară care începe cu litera „C”', startsWith(countries(ALL), 'c')],
  ['Geografie', 1, 'O țară care începe cu litera „M”', startsWith(countries(ALL), 'm')],
  ['Geografie', 1, 'O țară din Uniunea Europeană', lands('Austria, Belgia, Bulgaria, Cehia, Cipru, Croația, Danemarca, Estonia, Finlanda, Franța, Germania, Grecia, Irlanda, Italia, Letonia, Lituania, Luxemburg, Malta, Olanda, Polonia, Portugalia, România, Slovacia, Slovenia, Spania, Suedia, Ungaria')],
  ['Geografie', 1, 'O țară cu ieșire la Marea Neagră', lands('România, Bulgaria, Turcia, Georgia, Rusia, Ucraina')],

  // mediu
  ['Geografie', 2, 'Un județ prin care trece sau pe lângă care curge Dunărea', list('Caraș-Severin, Mehedinți, Dolj, Olt, Teleorman, Giurgiu, Călărași, Constanța, Ialomița, Brăila, Galați, Tulcea')],
  ['Geografie', 2, 'Un județ din Muntenia', list('Argeș, Brăila, Buzău, Călărași, Dâmbovița, Giurgiu, Ialomița, Ilfov, Prahova, Teleorman')],
  ['Geografie', 2, 'Un județ din Oltenia', list('Dolj, Gorj, Mehedinți, Olt, Vâlcea')],
  ['Geografie', 2, 'Un județ care începe cu litera „S” sau „T”', list('Satu Mare, Sălaj, Sibiu, Suceava, Teleorman, Timiș, Tulcea')],
  ['Geografie', 2, 'O localitate de pe Valea Prahovei', list('Sinaia, Bușteni, Azuga, Predeal, Breaza, Comarnic, Câmpina, Poiana Țapului, Ploiești, Cornu, Florești, Bănești')],
  ['Geografie', 2, 'Un oraș românesc de la Dunăre', list('Orșova, Drobeta-Turnu Severin|Turnu Severin|Drobeta|Severin, Calafat, Corabia, Turnu Măgurele, Zimnicea, Giurgiu, Oltenița, Călărași, Fetești, Cernavodă, Hârșova, Brăila, Galați, Măcin, Isaccea, Tulcea, Sulina, Moldova Nouă, Bechet')],
  ['Geografie', 2, 'Un oraș din Republica Moldova', list('Chișinău, Bălți, Tiraspol, Tighina|Bender, Cahul, Ungheni, Orhei, Soroca, Comrat, Hâncești, Edineț, Strășeni, Ialoveni, Drochia, Căușeni, Florești, Fălești, Sângerei, Râbnița, Dubăsari, Ceadâr-Lunga, Leova, Cantemir, Călărași, Nisporeni, Telenești, Rezina, Briceni, Ocnița, Dondușeni, Glodeni, Șoldănești, Criuleni, Anenii Noi, Cimișlia, Basarabeasca, Taraclia, Ștefan Vodă, Vulcănești, Slobozia, Otaci')],
  ['Geografie', 2, 'O țară prin care trece sau pe lângă care curge Dunărea', lands('Germania, Austria, Slovacia, Ungaria, Croația, Serbia, România, Bulgaria, Moldova, Ucraina')],
  ['Geografie', 2, 'O capitală aflată pe Dunăre', list('Viena, Bratislava, Budapesta, Belgrad')],
  ['Geografie', 2, 'O țară vecină cu Germania', lands('Danemarca, Polonia, Cehia, Austria, Elveția, Franța, Luxemburg, Belgia, Olanda')],
  ['Geografie', 2, 'O țară vecină cu Ungaria', lands('Austria, Slovacia, Ucraina, România, Serbia, Croația, Slovenia')],
  ['Geografie', 2, 'O țară din America de Sud', countries('s')],
  ['Geografie', 2, 'O țară nordică', lands('Danemarca, Norvegia, Suedia, Finlanda, Islanda')],
  ['Geografie', 2, 'O țară al cărei nume se termină în „stan”', lands('Afganistan, Pakistan, Kazahstan, Uzbekistan, Turkmenistan, Tadjikistan, Kârgâzstan')],
  ['Geografie', 2, 'O mare', [...seas('Mediterană, Neagră, Roșie, Baltică, Nordului, Adriatică, Egee, Ionică, Tireniană, Ligurică, Azov, Caspică, Moartă, Japoniei, Galbenă, Chinei de Sud, Chinei de Est, Ohotsk, Bering, Barents, Albă, Kara, Laptev, Arabiei, Irlandei, Norvegiei, Tasman, Coralilor, Sargaselor, Filipinelor, Timor, Java, Aral, Beaufort, Weddell, Ross, Labrador, Groenlandei, Andaman, Cretei'), 'Marea Marmara|Marmara|Marea de Marmara', 'Marea Caraibilor|Caraibilor|Marea Caraibelor|Caraibe', 'Marea Galileei|Marea Tiberiadei']],
  ['Geografie', 2, 'O țară cu ieșire la Marea Mediterană', lands('Spania, Franța, Monaco, Italia, Malta, Slovenia, Croația, Bosnia, Muntenegru, Albania, Grecia, Turcia, Cipru, Siria, Liban, Israel, Palestina, Egipt, Libia, Tunisia, Algeria, Maroc')],
  ['Geografie', 2, 'O insulă grecească', list('Creta, Rodos, Corfu, Santorini, Mykonos, Zakynthos|Zante, Kos, Thassos, Lefkada, Kefalonia|Cefalonia, Paros, Naxos, Skiathos, Skopelos, Samos, Lesbos, Hios|Chios, Itaca|Ithaca|Ithaki, Milos, Ios, Evia|Eubeea, Samotrace|Samothraki, Limnos|Lemnos, Karpathos, Patmos, Hydra, Egina|Aegina, Syros, Tinos, Andros, Delos, Folegandros, Sifnos, Amorgos, Alonissos, Skyros, Paxos, Ammouliani, Salamina, Kalymnos, Symi, Leros, Kythira, Spetses, Poros')],
  ['Geografie', 2, 'O capitală care începe cu litera „B”', startsWith(capitals(ALL), 'b')],
  ['Geografie', 2, 'O țară în care se vorbește oficial spaniola', lands('Spania, Mexic, Guatemala, Honduras, El Salvador, Nicaragua, Costa Rica, Panama, Cuba, Republica Dominicană, Venezuela, Columbia, Ecuador, Peru, Bolivia, Chile, Argentina, Uruguay, Paraguay, Guineea Ecuatorială')],

  // greu
  ['Geografie', 3, 'O țară vecină cu Serbia', lands('Ungaria, România, Bulgaria, Macedonia de Nord, Kosovo, Muntenegru, Bosnia, Croația')],
  ['Geografie', 3, 'O țară vecină cu Ucraina', lands('Rusia, Belarus, Polonia, Slovacia, Ungaria, România, Moldova')],
  ['Geografie', 3, 'O țară vecină pe uscat cu China', lands('Rusia, Mongolia, Kazahstan, Kârgâzstan, Tadjikistan, Afganistan, Pakistan, India, Nepal, Bhutan, Myanmar, Laos, Vietnam, Coreea de Nord')],
  ['Geografie', 3, 'O țară vecină pe uscat cu Rusia', lands('Norvegia, Finlanda, Estonia, Letonia, Lituania, Polonia, Belarus, Ucraina, Georgia, Azerbaidjan, Kazahstan, Mongolia, China, Coreea de Nord')],
  ['Geografie', 3, 'O țară sau un teritoriu vecin cu Brazilia', [...lands('Argentina, Uruguay, Paraguay, Bolivia, Peru, Columbia, Venezuela, Guyana, Surinam'), 'Guyana Franceză']],
  ['Geografie', 3, 'O monarhie sau un principat din Europa', lands('Marea Britanie, Spania, Olanda, Belgia, Luxemburg, Danemarca, Suedia, Norvegia, Monaco, Liechtenstein, Andorra, Vatican')],
  ['Geografie', 3, 'O țară prin care trec Alpii', lands('Franța, Italia, Elveția, Austria, Germania, Slovenia, Liechtenstein, Monaco')],
  ['Geografie', 3, 'O țară cu ieșire la Marea Baltică', lands('Suedia, Finlanda, Rusia, Estonia, Letonia, Lituania, Polonia, Germania, Danemarca')],
  ['Geografie', 3, 'O țară de la Golful Persic', lands('Iran, Irak, Kuweit, Arabia Saudită, Bahrain, Qatar, Emiratele Arabe Unite, Oman')],
  ['Geografie', 3, 'O țară traversată de Ecuator', lands('Ecuador, Columbia, Brazilia, Gabon, Congo, Republica Democrată Congo, Uganda, Kenya, Somalia, Indonezia, Sao Tome, Maldive, Kiribati')],
  ['Geografie', 3, 'Un stat din SUA care începe cu litera „M”', list('Maine, Maryland, Massachusetts, Michigan, Minnesota, Mississippi, Missouri, Montana')],
  ['Geografie', 3, 'Unul dintre Marile Lacuri din America de Nord', list('Superior, Michigan, Huron, Erie, Ontario')],
  ['Geografie', 3, 'O insulă din arhipelagul Canare', list('Tenerife, Gran Canaria, Lanzarote, Fuerteventura, La Palma, La Gomera|Gomera, El Hierro|Hierro, La Graciosa|Graciosa')],
  ['Geografie', 3, 'O regiune din Italia', list('Lombardia, Toscana, Lazio, Sicilia, Sardinia, Veneto, Piemont, Puglia|Apulia, Campania, Calabria, Liguria, Umbria, Emilia-Romagna|Emilia, Marche, Abruzzo|Abruzzi, Molise, Basilicata, Friuli|Friuli-Venezia Giulia, Trentino|Trentino-Alto Adige|Tirolul de Sud, Valle d’Aosta|Aosta')],
  ['Geografie', 3, 'Un afluent al Dunării', list('Inn, Sava, Drava, Tisa, Morava, Olt, Jiu, Argeș, Ialomița, Siret, Prut, Cerna, Isar, Lech, Enns, Iskar, Nera, Timiș, Vedea, Timok, Vah, Hron, Ipel, Raba, Leitha, Naab, Regen, Altmühl, Iller, Traun, Lom, Iantra|Yantra, Ogosta, Desnățui, Călmățui, Mostiștea, Topolnița, Caraș')],
  ['Geografie', 3, 'O țară prin care trece Nilul sau un izvor al lui', lands('Egipt, Sudan, Sudanul de Sud, Etiopia, Uganda, Kenya, Tanzania, Rwanda, Burundi, Republica Democrată Congo, Eritreea')],
];
