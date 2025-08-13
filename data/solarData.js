// Basic solar system data (sizes and orbits). Distances are in AU for heliocentric orbits, km for satellites.
// Periods are in Earth days. Radii are in kilometers.

const AU_KM = 149_597_870.7;

const SOLAR_OBJECTS = [
  { id: 'sun', name: 'Güneş', type: 'star', color: '#fdb813', radiusKm: 696_340, orbit: null, info: 'Güneş Sistemi\'nin merkezindeki G tipi ana kol yıldız.' },

  // Planets
  { id: 'mercury', name: 'Merkür', type: 'planet', color: '#a6a49f', radiusKm: 2_439.7, orbit: { parentId: 'sun', aAu: 0.387, periodDays: 87.969, e: 0.2056, omegaDeg: 29 }, info: 'Güneş\'e en yakın gezegen.' },
  { id: 'venus', name: 'Venüs', type: 'planet', color: '#e3c97b', radiusKm: 6_051.8, orbit: { parentId: 'sun', aAu: 0.723, periodDays: 224.701, e: 0.0068, omegaDeg: 55 }, info: 'Yoğun bulutlarla kaplı, sıcak gezegen.' },
  { id: 'earth', name: 'Dünya', type: 'planet', color: '#5aa9e6', radiusKm: 6_371.0, orbit: { parentId: 'sun', aAu: 1.0, periodDays: 365.256, e: 0.0167, omegaDeg: 102.9 }, info: 'Yaşam barındıran mavi gezegen.' },
  { id: 'mars', name: 'Mars', type: 'planet', color: '#cf6a4a', radiusKm: 3_389.5, orbit: { parentId: 'sun', aAu: 1.524, periodDays: 686.98, e: 0.0934, omegaDeg: 336 }, info: 'Kızıl gezegen.' },
  { id: 'jupiter', name: 'Jüpiter', type: 'planet', color: '#d6c3a1', radiusKm: 69_911, orbit: { parentId: 'sun', aAu: 5.204, periodDays: 4332.59, e: 0.0489, omegaDeg: 275 }, info: 'Güneş Sistemi\'nin en büyük gezegeni.' },
  { id: 'saturn', name: 'Satürn', type: 'planet', color: '#e6d7a0', radiusKm: 58_232, orbit: { parentId: 'sun', aAu: 9.537, periodDays: 10759.22, e: 0.0565, omegaDeg: 339 }, info: 'Halkalarıyla ünlü gaz devi.' },
  { id: 'uranus', name: 'Uranüs', type: 'planet', color: '#9ddbd9', radiusKm: 25_362, orbit: { parentId: 'sun', aAu: 19.191, periodDays: 30688.5, e: 0.0472, omegaDeg: 96 }, info: 'Eğimli dönme ekseniyle dikkat çeker.' },
  { id: 'neptune', name: 'Neptün', type: 'planet', color: '#6aa7ff', radiusKm: 24_622, orbit: { parentId: 'sun', aAu: 30.07, periodDays: 60182, e: 0.0086, omegaDeg: 276 }, info: 'Uzak mavi gezegen.' },

  // Dwarf planets
  { id: 'ceres', name: 'Ceres', type: 'dwarf', color: '#b7b7b7', radiusKm: 473, orbit: { parentId: 'sun', aAu: 2.767, periodDays: 1680, e: 0.076, omegaDeg: 73 }, info: 'Asteroit Kuşağı\'ndaki cüce gezegen.' },
  { id: 'pluto', name: 'Plüton', type: 'dwarf', color: '#d9c2b0', radiusKm: 1188.3, orbit: { parentId: 'sun', aAu: 39.48, periodDays: 90560, e: 0.2488, omegaDeg: 113 }, info: 'Kuiper Kuşağı cüce gezegeni.' },
  { id: 'haumea', name: 'Haumea', type: 'dwarf', color: '#c9d4e1', radiusKm: 816, orbit: { parentId: 'sun', aAu: 43.335, periodDays: 103410, e: 0.19, omegaDeg: 240 }, info: 'Hızlı dönen, elipsoidal cüce gezegen.' },
  { id: 'makemake', name: 'Makemake', type: 'dwarf', color: '#e6b088', radiusKm: 715, orbit: { parentId: 'sun', aAu: 45.79, periodDays: 112900, e: 0.16, omegaDeg: 296 }, info: 'Kuiper Kuşağı cüce gezegeni.' },
  { id: 'eris', name: 'Eris', type: 'dwarf', color: '#cfd6df', radiusKm: 1163, orbit: { parentId: 'sun', aAu: 67.78, periodDays: 203600, e: 0.44, omegaDeg: 151 }, info: 'Plüton\'dan daha kütleli cüce gezegen.' },

  // Moons (major)
  { id: 'moon', name: 'Ay', type: 'moon', color: '#dcdcdc', radiusKm: 1737.4, orbit: { parentId: 'earth', aKm: 384_400, periodDays: 27.3217, e: 0.0549, omegaDeg: 0 }, info: 'Dünya\'nın doğal uydusu.' },
  { id: 'phobos', name: 'Phobos', type: 'moon', color: '#b9a69a', radiusKm: 11.27, orbit: { parentId: 'mars', aKm: 9_376, periodDays: 0.3189, e: 0.0151, omegaDeg: 0 }, info: 'Mars\'ın küçük uydusu.' },
  { id: 'deimos', name: 'Deimos', type: 'moon', color: '#b9a69a', radiusKm: 6.2, orbit: { parentId: 'mars', aKm: 23_463, periodDays: 1.263, e: 0.0005, omegaDeg: 0 }, info: 'Mars\'ın dış uydusu.' },

  // Galilean moons
  { id: 'io', name: 'Io', type: 'moon', color: '#e9d98c', radiusKm: 1821.6, orbit: { parentId: 'jupiter', aKm: 421_700, periodDays: 1.769, e: 0.0041, omegaDeg: 0 }, info: 'Jüpiter\'in volkanik uydusu.' },
  { id: 'europa', name: 'Europa', type: 'moon', color: '#cfd9e6', radiusKm: 1560.8, orbit: { parentId: 'jupiter', aKm: 671_100, periodDays: 3.551, e: 0.009, omegaDeg: 0 }, info: 'Buzlu yüzeyli uydu.' },
  { id: 'ganymede', name: 'Ganymede', type: 'moon', color: '#b7b0a7', radiusKm: 2634.1, orbit: { parentId: 'jupiter', aKm: 1_070_400, periodDays: 7.155, e: 0.0013, omegaDeg: 0 }, info: 'Güneş Sistemi\'nin en büyük uydusu.' },
  { id: 'callisto', name: 'Callisto', type: 'moon', color: '#9d8f84', radiusKm: 2410.3, orbit: { parentId: 'jupiter', aKm: 1_882_700, periodDays: 16.69, e: 0.007, omegaDeg: 0 }, info: 'Kraterli yüzey.' },

  // Saturnian moons
  { id: 'titan', name: 'Titan', type: 'moon', color: '#d8a86a', radiusKm: 2574.7, orbit: { parentId: 'saturn', aKm: 1_221_870, periodDays: 15.945, e: 0.0288, omegaDeg: 0 }, info: 'Kalın atmosferli büyük uydu.' },
  { id: 'enceladus', name: 'Enceladus', type: 'moon', color: '#dbe6f3', radiusKm: 252.1, orbit: { parentId: 'saturn', aKm: 237_948, periodDays: 1.37, e: 0.0047, omegaDeg: 0 }, info: 'Buz püskürten kriyovolkanizma.' },
  { id: 'rhea', name: 'Rhea', type: 'moon', color: '#cfd5df', radiusKm: 763.8, orbit: { parentId: 'saturn', aKm: 527_068, periodDays: 4.518, e: 0.001, omegaDeg: 0 }, info: 'Satürn\'ün ikinci büyük uydusu.' },
  { id: 'iapetus', name: 'Iapetus', type: 'moon', color: '#bfb6aa', radiusKm: 734.5, orbit: { parentId: 'saturn', aKm: 3_560_820, periodDays: 79.32, e: 0.028, omegaDeg: 0 }, info: 'İki tonlu yüzey.' },
  { id: 'dione', name: 'Dione', type: 'moon', color: '#cdd4dd', radiusKm: 561.4, orbit: { parentId: 'saturn', aKm: 377_396, periodDays: 2.737, e: 0.0022, omegaDeg: 0 }, info: 'Buzlu uydu.' },
  { id: 'mimas', name: 'Mimas', type: 'moon', color: '#c8ccd4', radiusKm: 198.2, orbit: { parentId: 'saturn', aKm: 185_539, periodDays: 0.942, e: 0.0196, omegaDeg: 0 }, info: 'Büyük krateri ile meşhur.' },

  // Uranian moons
  { id: 'titania', name: 'Titania', type: 'moon', color: '#cfd6df', radiusKm: 788.4, orbit: { parentId: 'uranus', aKm: 435_910, periodDays: 8.706, e: 0.0011, omegaDeg: 0 }, info: '' },
  { id: 'oberon', name: 'Oberon', type: 'moon', color: '#c9d0da', radiusKm: 761.4, orbit: { parentId: 'uranus', aKm: 583_520, periodDays: 13.463, e: 0.0014, omegaDeg: 0 }, info: '' },
  { id: 'umbriel', name: 'Umbriel', type: 'moon', color: '#c7cfd8', radiusKm: 584.7, orbit: { parentId: 'uranus', aKm: 266_000, periodDays: 4.144, e: 0.0039, omegaDeg: 0 }, info: '' },
  { id: 'ariel', name: 'Ariel', type: 'moon', color: '#cbd3dc', radiusKm: 578.9, orbit: { parentId: 'uranus', aKm: 190_900, periodDays: 2.52, e: 0.0012, omegaDeg: 0 }, info: '' },
  { id: 'miranda', name: 'Miranda', type: 'moon', color: '#d3dbe4', radiusKm: 235.8, orbit: { parentId: 'uranus', aKm: 129_900, periodDays: 1.413, e: 0.0013, omegaDeg: 0 }, info: '' },

  // Neptunian moon
  { id: 'triton', name: 'Triton', type: 'moon', color: '#d1d9e4', radiusKm: 1353.4, orbit: { parentId: 'neptune', aKm: 354_759, periodDays: 5.877, e: 0.0000, omegaDeg: 0 }, info: 'Geri hareketli yörünge.' },

  // Pluto system
  { id: 'charon', name: 'Charon', type: 'moon', color: '#d8c8bb', radiusKm: 606, orbit: { parentId: 'pluto', aKm: 17_507, periodDays: 6.387, e: 0.0002, omegaDeg: 0 }, info: 'Plüton\'un büyük uydusu.' },

  // Comet (example)
  { id: 'halley', name: 'Halley Kuyruklu Yıldızı', type: 'comet', color: '#8ad4ff', radiusKm: 5.5, orbit: { parentId: 'sun', aAu: 17.8, periodDays: 27475, e: 0.967, omegaDeg: 111 }, info: 'Yaklaşık 76 yılda bir iç Güneş Sisteminden geçer.' },

  // Belts as background fields (not clickable points, handled separately in app)
];

// Belt configs exported for app
const BELTS = {
  asteroid: { innerAu: 2.2, outerAu: 3.3, count: 1200 },
  kuiper: { innerAu: 30, outerAu: 50, count: 1800 }
};