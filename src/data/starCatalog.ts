export type ConstellationId = 'pisces' | 'capricornus' | 'aquarius' | 'pegasus';

export interface StarEntry {
  id: string;
  name: string;
  bayer: string;
  constellationId: ConstellationId;
  constellationName: string;
  /** Relative offset inside the constellation's local angular frame (yaw, pitch in radians) */
  yaw: number;
  pitch: number;
  magnitude: number;
  distanceLy: number;
  spectral: string;
  color: string;
  ra: string;
  dec: string;
  isPrimary?: boolean;
  summary: string;
}

export interface ConstellationArtPath {
  points: Array<[number, number]>; // [yaw, pitch] in world sky angles
  closed?: boolean;
  dashed?: boolean;
  emphasis?: number; // 0..1 stroke weight multiplier
}

export interface ConstellationDef {
  id: ConstellationId;
  name: string;
  latinSubtitle: string;
  centerYaw: number;
  centerPitch: number;
  accentColor: string;
  description: string;
  edges: Array<[string, string]>;
  artPaths: ConstellationArtPath[];
}

export interface BackgroundStar {
  yaw: number;
  pitch: number;
  radius: number;
  alpha: number;
  color: string;
  twinkleSpeed: number;
  twinklePhase: number;
  isBand?: boolean;
}

// Primary showcase centers match the world-locked sky frame:
// Pisces flanking left (-0.38 rad), Capricornus flanking right (+0.38 rad)
export const PISCES_CENTER_YAW = -0.38;
export const CAPRICORN_CENTER_YAW = 0.38;
export const BASE_SHOWCASE_PITCH = 0.14;

export const STARS: StarEntry[] = [
  // ── PISCES (centered near yaw = -0.38, pitch = +0.14) ──────────────────────
  {
    id: 'psc-alrescha',
    name: 'Alrescha',
    bayer: 'α Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW + 0.04,
    pitch: BASE_SHOWCASE_PITCH - 0.17,
    magnitude: 3.82,
    distanceLy: 139,
    spectral: 'A0p SiSr',
    color: '#d8ecff',
    ra: '02h 02m 02.8s',
    dec: '+02° 45′ 49″',
    isPrimary: true,
    summary: 'Known as "the cord," this tight binary star binds the ribbons of the two celestial fish together at the southeastern vertex of Pisces.',
  },
  {
    id: 'psc-eta',
    name: 'Alpherg',
    bayer: 'η Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW + 0.15,
    pitch: BASE_SHOWCASE_PITCH + 0.09,
    magnitude: 3.62,
    distanceLy: 350,
    spectral: 'G7 IIIa',
    color: '#ffe8b8',
    ra: '01h 31m 29.0s',
    dec: '+15° 20′ 45″',
    isPrimary: true,
    summary: 'The brightest star in Pisces, a luminous yellow giant anchoring the northern ribbon leading toward the upper fish.',
  },
  {
    id: 'psc-omikron',
    name: 'Torcular',
    bayer: 'ο Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW + 0.09,
    pitch: BASE_SHOWCASE_PITCH - 0.05,
    magnitude: 4.26,
    distanceLy: 280,
    spectral: 'G8 III',
    color: '#ffe3ad',
    ra: '01h 45m 23.6s',
    dec: '+09° 09′ 28″',
    summary: 'A warm orange-yellow giant marking the turn along the northern cord just above Alrescha.',
  },
  {
    id: 'psc-pi',
    name: 'Pi Piscium',
    bayer: 'π Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW + 0.12,
    pitch: BASE_SHOWCASE_PITCH + 0.02,
    magnitude: 5.54,
    distanceLy: 108,
    spectral: 'F0 V',
    color: '#f2f5ff',
    ra: '01h 37m 05.9s',
    dec: '+12° 08′ 29″',
    summary: 'A pale white main-sequence star tracing the ascent toward Alpherg in the northern cord.',
  },
  {
    id: 'psc-upsilon',
    name: 'Upsilon Piscium',
    bayer: 'υ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW + 0.18,
    pitch: BASE_SHOWCASE_PITCH + 0.22,
    magnitude: 4.74,
    distanceLy: 311,
    spectral: 'A3 V',
    color: '#e6f0ff',
    ra: '01h 19m 28.0s',
    dec: '+27° 15′ 51″',
    summary: 'Marks the eastern flank of the Northern Fish swimming upward toward Andromeda.',
  },
  {
    id: 'psc-tau',
    name: 'Tau Piscium',
    bayer: 'τ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW + 0.12,
    pitch: BASE_SHOWCASE_PITCH + 0.28,
    magnitude: 4.51,
    distanceLy: 170,
    spectral: 'K0.5 IIIb',
    color: '#ffd6a1',
    ra: '01h 11m 39.6s',
    dec: '+30° 05′ 23″',
    summary: 'The northernmost amber giant capping the triangular head of the Northern Fish.',
  },
  {
    id: 'psc-phi',
    name: 'Phi Piscium',
    bayer: 'φ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW + 0.08,
    pitch: BASE_SHOWCASE_PITCH + 0.20,
    magnitude: 4.67,
    distanceLy: 378,
    spectral: 'K0 III',
    color: '#ffdca8',
    ra: '01h 13m 44.9s',
    dec: '+24° 35′ 02″',
    summary: 'A binary giant forming the western brow of the Northern Fish.',
  },
  {
    id: 'psc-nu',
    name: 'Nu Piscium',
    bayer: 'ν Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.04,
    pitch: BASE_SHOWCASE_PITCH - 0.10,
    magnitude: 4.45,
    distanceLy: 371,
    spectral: 'K3 III',
    color: '#ffca8e',
    ra: '01h 41m 25.9s',
    dec: '+05° 29′ 15″',
    summary: 'An amber giant stepping westward from Alrescha along the western cord.',
  },
  {
    id: 'psc-mu',
    name: 'Mu Piscium',
    bayer: 'μ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.10,
    pitch: BASE_SHOWCASE_PITCH - 0.06,
    magnitude: 4.84,
    distanceLy: 294,
    spectral: 'K4 III',
    color: '#ffc17d',
    ra: '01h 30m 11.1s',
    dec: '+06° 08′ 38″',
    summary: 'A cool orange giant lying near the ecliptic path in central Pisces.',
  },
  {
    id: 'psc-epsilon',
    name: 'Kaht',
    bayer: 'ε Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.16,
    pitch: BASE_SHOWCASE_PITCH - 0.01,
    magnitude: 4.28,
    distanceLy: 182,
    spectral: 'K0 III',
    color: '#ffd9a3',
    ra: '01h 02m 56.6s',
    dec: '+07° 53′ 24″',
    summary: 'A golden giant along the long cord stretching west toward the Circlet asterism.',
  },
  {
    id: 'psc-delta',
    name: 'Delta Piscium',
    bayer: 'δ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.21,
    pitch: BASE_SHOWCASE_PITCH + 0.01,
    magnitude: 4.44,
    distanceLy: 310,
    spectral: 'K4 III',
    color: '#ffc280',
    ra: '00h 48m 41.0s',
    dec: '+07° 35′ 06″',
    summary: 'Marks the approach to the distinctive polygonal Circlet of the Western Fish.',
  },
  {
    id: 'psc-omega',
    name: 'Omega Piscium',
    bayer: 'ω Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.26,
    pitch: BASE_SHOWCASE_PITCH + 0.05,
    magnitude: 4.03,
    distanceLy: 104,
    spectral: 'F4 IV',
    color: '#f7f4e8',
    ra: '23h 59m 18.7s',
    dec: '+06° 51′ 48″',
    summary: 'The bright northeastern corner of the iconic Circlet of Pisces.',
  },
  {
    id: 'psc-iota',
    name: 'Iota Piscium',
    bayer: 'ι Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.30,
    pitch: BASE_SHOWCASE_PITCH + 0.11,
    magnitude: 4.13,
    distanceLy: 45,
    spectral: 'F7 V',
    color: '#fff4dc',
    ra: '23h 39m 57.0s',
    dec: '+05° 37′ 35″',
    summary: 'A nearby solar-type star crowning the northern rim of the Circlet.',
  },
  {
    id: 'psc-theta',
    name: 'Theta Piscium',
    bayer: 'θ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.36,
    pitch: BASE_SHOWCASE_PITCH + 0.09,
    magnitude: 4.27,
    distanceLy: 149,
    spectral: 'K1 III',
    color: '#ffd399',
    ra: '23h 27m 58.1s',
    dec: '+06° 22′ 44″',
    summary: 'Traces the upper western arc of the Western Fish head.',
  },
  {
    id: 'psc-gamma',
    name: 'Gamma Piscium',
    bayer: 'γ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.38,
    pitch: BASE_SHOWCASE_PITCH + 0.02,
    magnitude: 3.70,
    distanceLy: 138,
    spectral: 'G9 III',
    color: '#ffe4b0',
    ra: '23h 17m 09.9s',
    dec: '+03° 16′ 56″',
    isPrimary: true,
    summary: 'The second-brightest star in Pisces, anchoring the western prow of the Circlet asterism.',
  },
  {
    id: 'psc-kappa',
    name: 'Kappa Piscium',
    bayer: 'κ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.33,
    pitch: BASE_SHOWCASE_PITCH - 0.04,
    magnitude: 4.95,
    distanceLy: 162,
    spectral: 'A0p SiSr',
    color: '#d9ebff',
    ra: '23h 26m 55.9s',
    dec: '+01° 15′ 20″',
    summary: 'A blue-white chemically peculiar star defining the southern belly of the Circlet.',
  },
  {
    id: 'psc-lambda',
    name: 'Lambda Piscium',
    bayer: 'λ Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.27,
    pitch: BASE_SHOWCASE_PITCH - 0.02,
    magnitude: 4.49,
    distanceLy: 101,
    spectral: 'A7 V',
    color: '#edf3ff',
    ra: '23h 42m 02.8s',
    dec: '+01° 46′ 48″',
    summary: 'Closes the elegant heptagonal ring of the Western Fish.',
  },
  {
    id: 'psc-beta',
    name: 'Fumalsamakah',
    bayer: 'β Piscium',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    yaw: PISCES_CENTER_YAW - 0.44,
    pitch: BASE_SHOWCASE_PITCH + 0.04,
    magnitude: 4.53,
    distanceLy: 410,
    spectral: 'B6 Ve',
    color: '#c2ddff',
    ra: '23h 03m 52.6s',
    dec: '+03° 49′ 12″',
    summary: 'From Arabic meaning "mouth of the fish," a rapidly rotating hot blue-white star beyond the Circlet.',
  },

  // ── CAPRICORNUS (centered near yaw = +0.38, pitch = +0.14) ─────────────────
  {
    id: 'cap-delta',
    name: 'Deneb Algedi',
    bayer: 'δ Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW - 0.16,
    pitch: BASE_SHOWCASE_PITCH + 0.08,
    magnitude: 2.81,
    distanceLy: 38.7,
    spectral: 'A7m III',
    color: '#eef5ff',
    ra: '21h 47m 02.4s',
    dec: '−16° 07′ 38″',
    isPrimary: true,
    summary: 'The brightest star in Capricornus, an eclipsing multiple system meaning "tail of the goat" on the eastern corner.',
  },
  {
    id: 'cap-gamma',
    name: 'Nashira',
    bayer: 'γ Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW - 0.10,
    pitch: BASE_SHOWCASE_PITCH + 0.06,
    magnitude: 3.69,
    distanceLy: 139,
    spectral: 'F0p',
    color: '#f7f8ff',
    ra: '21h 40m 05.5s',
    dec: '−16° 39′ 44″',
    isPrimary: true,
    summary: 'Meaning "bearer of good tidings," this luminous giant lies immediately beside Deneb Algedi in the sea-goat’s tail.',
  },
  {
    id: 'cap-iota',
    name: 'Iota Capricorni',
    bayer: 'ι Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW - 0.01,
    pitch: BASE_SHOWCASE_PITCH + 0.02,
    magnitude: 4.28,
    distanceLy: 197,
    spectral: 'G8 III',
    color: '#ffe8b8',
    ra: '21h 22m 14.8s',
    dec: '−16° 50′ 04″',
    summary: 'An active yellow giant stepping westward along the graceful dorsal spine of Capricornus.',
  },
  {
    id: 'cap-theta',
    name: 'Theta Capricorni',
    bayer: 'θ Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW + 0.08,
    pitch: BASE_SHOWCASE_PITCH + 0.03,
    magnitude: 4.07,
    distanceLy: 162,
    spectral: 'A1 V',
    color: '#dcebff',
    ra: '21h 05m 56.8s',
    dec: '−17° 13′ 58″',
    summary: 'A bright white star forming the central arch of the constellation’s upper ridge.',
  },
  {
    id: 'cap-alpha',
    name: 'Algedi',
    bayer: 'α² Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW + 0.22,
    pitch: BASE_SHOWCASE_PITCH + 0.14,
    magnitude: 3.58,
    distanceLy: 109,
    spectral: 'G8 IIIb',
    color: '#ffe5af',
    ra: '20h 18m 03.3s',
    dec: '−12° 32′ 41″',
    isPrimary: true,
    summary: 'A famed naked-eye optical double ("the goat") crowning the sharp western horn of the sea-goat.',
  },
  {
    id: 'cap-beta',
    name: 'Dabih',
    bayer: 'β Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW + 0.21,
    pitch: BASE_SHOWCASE_PITCH + 0.05,
    magnitude: 3.05,
    distanceLy: 328,
    spectral: 'K0 II / B8 V',
    color: '#ffdba2',
    ra: '20h 21m 00.7s',
    dec: '−14° 46′ 53″',
    isPrimary: true,
    summary: 'A complex multi-star system shining with warm gold and sapphire hues in binoculars, just beneath Algedi.',
  },
  {
    id: 'cap-psi',
    name: 'Psi Capricorni',
    bayer: 'ψ Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW + 0.11,
    pitch: BASE_SHOWCASE_PITCH - 0.16,
    magnitude: 4.13,
    distanceLy: 47.9,
    spectral: 'F5 V',
    color: '#fff6e0',
    ra: '20h 46m 05.7s',
    dec: '−25° 16′ 15″',
    summary: 'Marks the lower western bend of the sea-goat’s chest curving sharply down toward the southern tip.',
  },
  {
    id: 'cap-omega',
    name: 'Omega Capricorni',
    bayer: 'ω Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW + 0.03,
    pitch: BASE_SHOWCASE_PITCH - 0.20,
    magnitude: 4.11,
    distanceLy: 630,
    spectral: 'M0 III',
    color: '#ffba7c',
    ra: '20h 51m 49.3s',
    dec: '−26° 55′ 09″',
    summary: 'A deep-orange red giant anchoring the lowest southern belly point of Capricornus.',
  },
  {
    id: 'cap-zeta',
    name: 'Marakk',
    bayer: 'ζ Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW - 0.07,
    pitch: BASE_SHOWCASE_PITCH - 0.11,
    magnitude: 3.74,
    distanceLy: 386,
    spectral: 'G4 Ib',
    color: '#ffe6ae',
    ra: '21h 26m 40.0s',
    dec: '−22° 24′ 41″',
    summary: 'A rare barium-rich yellow supergiant defining the sweeping lower flank toward the tail.',
  },
  {
    id: 'cap-b',
    name: '36 Capricorni',
    bayer: 'b Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW - 0.01,
    pitch: BASE_SHOWCASE_PITCH - 0.09,
    magnitude: 4.50,
    distanceLy: 241,
    spectral: 'G8 III',
    color: '#ffe5b0',
    ra: '21h 28m 43.3s',
    dec: '−21° 48′ 26″',
    summary: 'Bridges the lower keel between Omega and Zeta Capricorni.',
  },
  {
    id: 'cap-epsilon',
    name: 'Castra',
    bayer: 'ε Capricorni',
    constellationId: 'capricornus',
    constellationName: 'Capricornus',
    yaw: CAPRICORN_CENTER_YAW - 0.12,
    pitch: BASE_SHOWCASE_PITCH - 0.04,
    magnitude: 4.51,
    distanceLy: 660,
    spectral: 'B2.5 Vpe',
    color: '#b8d7ff',
    ra: '21h 37m 04.8s',
    dec: '−19° 27′ 58″',
    summary: 'A hot blue shell star completing the rising tail fin back up toward Nashira and Deneb Algedi.',
  },

  // ── AQUARIUS (quietly bridging between Pisces & Capricornus) ───────────────
  {
    id: 'aqr-alpha',
    name: 'Sadalmelik',
    bayer: 'α Aquarii',
    constellationId: 'aquarius',
    constellationName: 'Aquarius',
    yaw: 0.0,
    pitch: BASE_SHOWCASE_PITCH + 0.05,
    magnitude: 2.94,
    distanceLy: 520,
    spectral: 'G2 Ib',
    color: '#ffebb8',
    ra: '22h 05m 47.0s',
    dec: '−00° 19′ 11″',
    isPrimary: true,
    summary: 'A rare yellow supergiant meaning "luck of the king," standing between Pisces and Capricornus.',
  },
  {
    id: 'aqr-beta',
    name: 'Sadalsuud',
    bayer: 'β Aquarii',
    constellationId: 'aquarius',
    constellationName: 'Aquarius',
    yaw: 0.10,
    pitch: BASE_SHOWCASE_PITCH - 0.02,
    magnitude: 2.87,
    distanceLy: 540,
    spectral: 'G0 Ib',
    color: '#fff0c4',
    ra: '21h 31m 33.5s',
    dec: '−05° 34′ 16″',
    isPrimary: true,
    summary: 'The brightest star in Aquarius, a luminous supergiant shining over the eastern flank of Capricornus.',
  },
  {
    id: 'aqr-gamma',
    name: 'Sadachbia',
    bayer: 'γ Aquarii',
    constellationId: 'aquarius',
    constellationName: 'Aquarius',
    yaw: -0.07,
    pitch: BASE_SHOWCASE_PITCH + 0.09,
    magnitude: 3.84,
    distanceLy: 164,
    spectral: 'A0 V',
    color: '#dcecff',
    ra: '22h 21m 39.4s',
    dec: '−01° 23′ 14″',
    summary: 'A crisp blue-white star marking one rim of the Water Jar asterism.',
  },
  {
    id: 'aqr-zeta',
    name: 'Sadaltager',
    bayer: 'ζ Aquarii',
    constellationId: 'aquarius',
    constellationName: 'Aquarius',
    yaw: -0.10,
    pitch: BASE_SHOWCASE_PITCH + 0.04,
    magnitude: 3.65,
    distanceLy: 92,
    spectral: 'F3 III-IV',
    color: '#f9f6ea',
    ra: '22h 28m 49.9s',
    dec: '−00° 01′ 12″',
    summary: 'A classic double star resting at the exact center of the Water Jar Y-asterism.',
  },
  {
    id: 'aqr-delta',
    name: 'Skat',
    bayer: 'δ Aquarii',
    constellationId: 'aquarius',
    constellationName: 'Aquarius',
    yaw: -0.11,
    pitch: BASE_SHOWCASE_PITCH - 0.14,
    magnitude: 3.27,
    distanceLy: 160,
    spectral: 'A3 V',
    color: '#e5f0ff',
    ra: '22h 54m 39.0s',
    dec: '−15° 49′ 15″',
    summary: 'A white star anchoring the lower stream of the water-bearer.',
  },
  {
    id: 'aqr-theta',
    name: 'Ancha',
    bayer: 'θ Aquarii',
    constellationId: 'aquarius',
    constellationName: 'Aquarius',
    yaw: -0.02,
    pitch: BASE_SHOWCASE_PITCH - 0.07,
    magnitude: 4.17,
    distanceLy: 191,
    spectral: 'G8 III-IV',
    color: '#ffe5ad',
    ra: '22h 16m 50.0s',
    dec: '−07° 46′ 60″',
    summary: 'Marks the hip of Aquarius along the gentle ecliptic curve.',
  },

  // ── PEGASUS (Great Square gracefully above Pisces) ─────────────────────────
  {
    id: 'peg-alpha',
    name: 'Markab',
    bayer: 'α Pegasi',
    constellationId: 'pegasus',
    constellationName: 'Pegasus',
    yaw: -0.56,
    pitch: BASE_SHOWCASE_PITCH + 0.34,
    magnitude: 2.48,
    distanceLy: 133,
    spectral: 'B9 III',
    color: '#d4e9ff',
    ra: '23h 04m 45.7s',
    dec: '+15° 12′ 19″',
    isPrimary: true,
    summary: 'Marks the southwestern corner of the Great Square of Pegasus floating above the Circlet of Pisces.',
  },
  {
    id: 'peg-beta',
    name: 'Scheat',
    bayer: 'β Pegasi',
    constellationId: 'pegasus',
    constellationName: 'Pegasus',
    yaw: -0.55,
    pitch: BASE_SHOWCASE_PITCH + 0.56,
    magnitude: 2.42,
    distanceLy: 196,
    spectral: 'M2.5 II-III',
    color: '#ffb77a',
    ra: '23h 03m 46.5s',
    dec: '+28° 04′ 58″',
    isPrimary: true,
    summary: 'A striking red giant variable star illuminating the upper western corner of the Great Square.',
  },
  {
    id: 'peg-gamma',
    name: 'Algenib',
    bayer: 'γ Pegasi',
    constellationId: 'pegasus',
    constellationName: 'Pegasus',
    yaw: -0.27,
    pitch: BASE_SHOWCASE_PITCH + 0.33,
    magnitude: 2.84,
    distanceLy: 390,
    spectral: 'B2 IV',
    color: '#bad8ff',
    ra: '00h 13m 14.2s',
    dec: '+15° 11′ 01″',
    isPrimary: true,
    summary: 'A hot pulsating blue subgiant anchoring the southeastern edge of Pegasus above Pisces.',
  },
  {
    id: 'peg-alpheratz',
    name: 'Alpheratz',
    bayer: 'α And / δ Peg',
    constellationId: 'pegasus',
    constellationName: 'Pegasus',
    yaw: -0.25,
    pitch: BASE_SHOWCASE_PITCH + 0.56,
    magnitude: 2.06,
    distanceLy: 97,
    spectral: 'B8 IVpMnHg',
    color: '#cee5ff',
    ra: '00h 08m 23.3s',
    dec: '+29° 05′ 26″',
    isPrimary: true,
    summary: 'The bright shared corner linking the Great Square of Pegasus to Andromeda.',
  },
];

export const CONSTELLATIONS: ConstellationDef[] = [
  {
    id: 'pisces',
    name: 'Pisces',
    latinSubtitle: 'The Fishes',
    centerYaw: PISCES_CENTER_YAW - 0.08,
    centerPitch: BASE_SHOWCASE_PITCH + 0.05,
    accentColor: '#93c5fd',
    description: 'Two shimmering fish linked at Alrescha by a sweeping luminous cord spanning the vernal equinox.',
    edges: [
      // Northern fish & cord
      ['psc-tau', 'psc-upsilon'],
      ['psc-upsilon', 'psc-phi'],
      ['psc-phi', 'psc-tau'],
      ['psc-upsilon', 'psc-eta'],
      ['psc-eta', 'psc-pi'],
      ['psc-pi', 'psc-omikron'],
      ['psc-omikron', 'psc-alrescha'],
      // Western cord
      ['psc-alrescha', 'psc-nu'],
      ['psc-nu', 'psc-mu'],
      ['psc-mu', 'psc-epsilon'],
      ['psc-epsilon', 'psc-delta'],
      ['psc-delta', 'psc-omega'],
      // Circlet (Western fish)
      ['psc-omega', 'psc-iota'],
      ['psc-iota', 'psc-theta'],
      ['psc-theta', 'psc-gamma'],
      ['psc-gamma', 'psc-kappa'],
      ['psc-kappa', 'psc-lambda'],
      ['psc-lambda', 'psc-omega'],
      ['psc-gamma', 'psc-beta'],
    ],
    artPaths: [
      // Delicate engraved silhouette: Western Fish around Circlet
      {
        points: [
          [PISCES_CENTER_YAW - 0.45, BASE_SHOWCASE_PITCH + 0.03],
          [PISCES_CENTER_YAW - 0.39, BASE_SHOWCASE_PITCH + 0.13],
          [PISCES_CENTER_YAW - 0.28, BASE_SHOWCASE_PITCH + 0.14],
          [PISCES_CENTER_YAW - 0.20, BASE_SHOWCASE_PITCH + 0.02],
          [PISCES_CENTER_YAW - 0.28, BASE_SHOWCASE_PITCH - 0.08],
          [PISCES_CENTER_YAW - 0.39, BASE_SHOWCASE_PITCH - 0.07],
        ],
        closed: true,
        emphasis: 0.9,
      },
      // Delicate tail fin of Western Fish
      {
        points: [
          [PISCES_CENTER_YAW - 0.20, BASE_SHOWCASE_PITCH + 0.02],
          [PISCES_CENTER_YAW - 0.14, BASE_SHOWCASE_PITCH + 0.07],
          [PISCES_CENTER_YAW - 0.16, BASE_SHOWCASE_PITCH + 0.00],
          [PISCES_CENTER_YAW - 0.13, BASE_SHOWCASE_PITCH - 0.06],
          [PISCES_CENTER_YAW - 0.20, BASE_SHOWCASE_PITCH + 0.02],
        ],
        emphasis: 0.7,
      },
      // Northern Fish body curve
      {
        points: [
          [PISCES_CENTER_YAW + 0.12, BASE_SHOWCASE_PITCH + 0.33],
          [PISCES_CENTER_YAW + 0.22, BASE_SHOWCASE_PITCH + 0.24],
          [PISCES_CENTER_YAW + 0.18, BASE_SHOWCASE_PITCH + 0.14],
          [PISCES_CENTER_YAW + 0.09, BASE_SHOWCASE_PITCH + 0.16],
          [PISCES_CENTER_YAW + 0.04, BASE_SHOWCASE_PITCH + 0.24],
        ],
        closed: true,
        emphasis: 0.9,
      },
      // Graceful billowing ribbon tying both fish to Alrescha
      {
        points: [
          [PISCES_CENTER_YAW - 0.20, BASE_SHOWCASE_PITCH + 0.02],
          [PISCES_CENTER_YAW - 0.12, BASE_SHOWCASE_PITCH - 0.08],
          [PISCES_CENTER_YAW - 0.02, BASE_SHOWCASE_PITCH - 0.14],
          [PISCES_CENTER_YAW + 0.04, BASE_SHOWCASE_PITCH - 0.17],
          [PISCES_CENTER_YAW + 0.11, BASE_SHOWCASE_PITCH - 0.04],
          [PISCES_CENTER_YAW + 0.16, BASE_SHOWCASE_PITCH + 0.08],
          [PISCES_CENTER_YAW + 0.18, BASE_SHOWCASE_PITCH + 0.14],
        ],
        dashed: true,
        emphasis: 0.65,
      },
    ],
  },
  {
    id: 'capricornus',
    name: 'Capricornus',
    latinSubtitle: 'The Sea-Goat',
    centerYaw: CAPRICORN_CENTER_YAW + 0.03,
    centerPitch: BASE_SHOWCASE_PITCH - 0.02,
    accentColor: '#e9c278',
    description: 'An ancient winged sea-goat forming a sweeping triangular crest along the southern ecliptic.',
    edges: [
      ['cap-delta', 'cap-gamma'],
      ['cap-gamma', 'cap-iota'],
      ['cap-iota', 'cap-theta'],
      ['cap-theta', 'cap-alpha'],
      ['cap-alpha', 'cap-beta'],
      ['cap-beta', 'cap-psi'],
      ['cap-psi', 'cap-omega'],
      ['cap-omega', 'cap-b'],
      ['cap-b', 'cap-zeta'],
      ['cap-zeta', 'cap-epsilon'],
      ['cap-epsilon', 'cap-delta'],
      ['cap-gamma', 'cap-epsilon'],
    ],
    artPaths: [
      // Graceful curved horn & back of the Sea-Goat
      {
        points: [
          [CAPRICORN_CENTER_YAW + 0.25, BASE_SHOWCASE_PITCH + 0.22],
          [CAPRICORN_CENTER_YAW + 0.23, BASE_SHOWCASE_PITCH + 0.15],
          [CAPRICORN_CENTER_YAW + 0.25, BASE_SHOWCASE_PITCH + 0.03],
          [CAPRICORN_CENTER_YAW + 0.16, BASE_SHOWCASE_PITCH - 0.12],
          [CAPRICORN_CENTER_YAW + 0.04, BASE_SHOWCASE_PITCH - 0.24],
          [CAPRICORN_CENTER_YAW - 0.08, BASE_SHOWCASE_PITCH - 0.15],
          [CAPRICORN_CENTER_YAW - 0.18, BASE_SHOWCASE_PITCH - 0.02],
          [CAPRICORN_CENTER_YAW - 0.23, BASE_SHOWCASE_PITCH + 0.12],
          [CAPRICORN_CENTER_YAW - 0.13, BASE_SHOWCASE_PITCH + 0.10],
          [CAPRICORN_CENTER_YAW - 0.01, BASE_SHOWCASE_PITCH + 0.06],
          [CAPRICORN_CENTER_YAW + 0.12, BASE_SHOWCASE_PITCH + 0.07],
          [CAPRICORN_CENTER_YAW + 0.23, BASE_SHOWCASE_PITCH + 0.15],
        ],
        closed: false,
        emphasis: 0.9,
      },
      // Second sweeping horn curve
      {
        points: [
          [CAPRICORN_CENTER_YAW + 0.22, BASE_SHOWCASE_PITCH + 0.14],
          [CAPRICORN_CENTER_YAW + 0.19, BASE_SHOWCASE_PITCH + 0.23],
          [CAPRICORN_CENTER_YAW + 0.14, BASE_SHOWCASE_PITCH + 0.25],
        ],
        dashed: false,
        emphasis: 0.65,
      },
      // Tail fin flourish
      {
        points: [
          [CAPRICORN_CENTER_YAW - 0.16, BASE_SHOWCASE_PITCH + 0.08],
          [CAPRICORN_CENTER_YAW - 0.26, BASE_SHOWCASE_PITCH + 0.06],
          [CAPRICORN_CENTER_YAW - 0.22, BASE_SHOWCASE_PITCH + 0.14],
        ],
        closed: true,
        dashed: true,
        emphasis: 0.6,
      },
    ],
  },
  {
    id: 'aquarius',
    name: 'Aquarius',
    latinSubtitle: 'The Water-Bearer',
    centerYaw: -0.02,
    centerPitch: BASE_SHOWCASE_PITCH - 0.01,
    accentColor: '#7dd3fc',
    description: 'Bridges Pisces and Capricornus with the luminous Water Jar asterism and gentle ecliptic stream.',
    edges: [
      ['aqr-beta', 'aqr-alpha'],
      ['aqr-alpha', 'aqr-gamma'],
      ['aqr-gamma', 'aqr-zeta'],
      ['aqr-alpha', 'aqr-theta'],
      ['aqr-theta', 'aqr-delta'],
      ['aqr-zeta', 'aqr-theta'],
    ],
    artPaths: [
      {
        points: [
          [-0.14, BASE_SHOWCASE_PITCH + 0.09],
          [-0.08, BASE_SHOWCASE_PITCH + 0.13],
          [-0.01, BASE_SHOWCASE_PITCH + 0.09],
          [-0.04, BASE_SHOWCASE_PITCH - 0.04],
          [-0.12, BASE_SHOWCASE_PITCH - 0.18],
        ],
        dashed: true,
        emphasis: 0.55,
      },
    ],
  },
  {
    id: 'pegasus',
    name: 'Pegasus',
    latinSubtitle: 'The Great Square',
    centerYaw: -0.41,
    centerPitch: BASE_SHOWCASE_PITCH + 0.45,
    accentColor: '#a5b4fc',
    description: 'An unmistakable asterism of four bright stars floating just north of the Circlet of Pisces.',
    edges: [
      ['peg-alpha', 'peg-beta'],
      ['peg-beta', 'peg-alpheratz'],
      ['peg-alpheratz', 'peg-gamma'],
      ['peg-gamma', 'peg-alpha'],
    ],
    artPaths: [
      {
        points: [
          [-0.59, BASE_SHOWCASE_PITCH + 0.31],
          [-0.58, BASE_SHOWCASE_PITCH + 0.59],
          [-0.22, BASE_SHOWCASE_PITCH + 0.59],
          [-0.24, BASE_SHOWCASE_PITCH + 0.30],
        ],
        closed: true,
        dashed: true,
        emphasis: 0.5,
      },
    ],
  },
];

export const STAR_MAP: Record<string, StarEntry> = Object.fromEntries(
  STARS.map((s) => [s.id, s])
);

export const CONSTELLATION_MAP: Record<ConstellationId, ConstellationDef> = Object.fromEntries(
  CONSTELLATIONS.map((c) => [c.id, c])
) as Record<ConstellationId, ConstellationDef>;

/**
 * Deterministic seeded PRNG (Mulberry32) so the procedural starfield
 * and Milky Way dust never flicker or shift across renders.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SPECTRAL_PALETTE = [
  '#cfe5ff', // B/O
  '#e8f1ff', // A
  '#f7f8ff', // F
  '#fff6e5', // G
  '#ffdfad', // K
  '#ffc296', // M
];

export function generateBackgroundStars(count = 1150): BackgroundStar[] {
  const rand = mulberry32(20261226);
  const stars: BackgroundStar[] = [];

  for (let i = 0; i < count; i++) {
    const yaw = (rand() - 0.5) * Math.PI * 2;
    // Uniform sphere latitude distribution
    const sinP = rand() * 2 - 1;
    const pitch = Math.asin(sinP);
    const magRoll = Math.pow(rand(), 3.2);
    const radius = 0.45 + magRoll * 1.9;
    const alpha = 0.16 + magRoll * 0.72;
    const color = SPECTRAL_PALETTE[Math.floor(rand() * SPECTRAL_PALETTE.length)];
    stars.push({
      yaw,
      pitch,
      radius,
      alpha,
      color,
      twinkleSpeed: 0.6 + rand() * 2.2,
      twinklePhase: rand() * Math.PI * 2,
    });
  }

  // Add subtle concentrated dust stars along an inclined galactic band
  for (let i = 0; i < 380; i++) {
    const t = (rand() - 0.5) * Math.PI * 2;
    const gaussianSpread = (rand() + rand() + rand() - 1.5) * 0.24;
    const yaw = t;
    const pitch = Math.max(-1.45, Math.min(1.45, Math.sin(t + 0.65) * 0.62 + gaussianSpread));
    stars.push({
      yaw,
      pitch,
      radius: 0.4 + rand() * 0.85,
      alpha: 0.1 + rand() * 0.34,
      color: rand() > 0.35 ? '#dcebff' : '#ffe8c7',
      twinkleSpeed: 0.4 + rand() * 1.2,
      twinklePhase: rand() * Math.PI * 2,
      isBand: true,
    });
  }

  return stars;
}

export const BACKGROUND_STARS: BackgroundStar[] = generateBackgroundStars(1150);

/**
 * Generates smooth ecliptic curve points tilted slightly across Pisces, Aquarius, and Capricornus
 */
export const ECLIPTIC_POINTS: Array<[number, number]> = (() => {
  const pts: Array<[number, number]> = [];
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const yaw = -Math.PI + (i / steps) * Math.PI * 2;
    // Passes softly near Pisces (-0.38, +0.08) and Capricornus (+0.38, +0.04)
    const pitch = Math.sin(yaw - 0.15) * 0.22 + 0.08;
    pts.push([yaw, pitch]);
  }
  return pts;
})();
