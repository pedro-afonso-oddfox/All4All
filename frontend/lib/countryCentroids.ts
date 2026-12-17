// Approximate country centres, used to place a pin when the AI geocoder is
// unavailable (no API key, timeout, error) or skips an item. Keys are lowercase
// names as they appear in headlines; aliases point to the same coordinates.

type LatLng = { lat: number; lng: number };

const C: Record<string, [number, number]> = {
  afghanistan: [33.9, 67.7], albania: [41.2, 20.2], algeria: [28.0, 1.7], angola: [-11.2, 17.9],
  argentina: [-38.4, -63.6], armenia: [40.1, 45.0], australia: [-25.3, 133.8], austria: [47.5, 14.6],
  azerbaijan: [40.1, 47.6], bahamas: [25.0, -77.4], bahrain: [26.0, 50.6], bangladesh: [23.7, 90.4],
  belarus: [53.7, 28.0], belgium: [50.5, 4.5], belize: [17.2, -88.5], benin: [9.3, 2.3],
  bhutan: [27.5, 90.4], bolivia: [-16.3, -63.6], 'bosnia and herzegovina': [43.9, 17.7], bosnia: [43.9, 17.7],
  botswana: [-22.3, 24.7], brazil: [-14.2, -51.9], bulgaria: [42.7, 25.5], 'burkina faso': [12.2, -1.6],
  burundi: [-3.4, 29.9], cambodia: [12.6, 104.9], cameroon: [7.4, 12.4], canada: [56.1, -106.3],
  'central african republic': [6.6, 20.9], chad: [15.5, 18.7], chile: [-35.7, -71.5], china: [35.9, 104.2],
  colombia: [4.6, -74.3], comoros: [-11.9, 43.9], congo: [-0.2, 15.8], 'republic of the congo': [-0.2, 15.8],
  'democratic republic of the congo': [-4.0, 21.8], 'dr congo': [-4.0, 21.8], drc: [-4.0, 21.8],
  'costa rica': [9.7, -83.8], "cote d'ivoire": [7.5, -5.5], 'ivory coast': [7.5, -5.5], croatia: [45.1, 15.2],
  cuba: [21.5, -77.8], cyprus: [35.1, 33.4], czechia: [49.8, 15.5], 'czech republic': [49.8, 15.5],
  denmark: [56.3, 9.5], djibouti: [11.8, 42.6], 'dominican republic': [18.7, -70.2], ecuador: [-1.8, -78.2],
  egypt: [26.8, 30.8], 'el salvador': [13.8, -88.9], 'equatorial guinea': [1.7, 10.3], eritrea: [15.2, 39.8],
  estonia: [58.6, 25.0], eswatini: [-26.5, 31.5], ethiopia: [9.1, 40.5], fiji: [-17.7, 178.1],
  finland: [61.9, 25.7], france: [46.2, 2.2], gabon: [-0.8, 11.6], gambia: [13.4, -15.3],
  georgia: [42.3, 43.4], germany: [51.2, 10.5], ghana: [7.9, -1.0], greece: [39.1, 21.8],
  guatemala: [15.8, -90.2], guinea: [9.9, -9.7], 'guinea-bissau': [11.8, -15.2], guyana: [4.9, -58.9],
  haiti: [18.97, -72.3], honduras: [15.2, -86.2], hungary: [47.2, 19.5], iceland: [64.96, -19.0],
  india: [20.6, 79.0], indonesia: [-0.8, 113.9], iran: [32.4, 53.7], iraq: [33.2, 43.7],
  ireland: [53.4, -8.2], israel: [31.0, 34.9], italy: [41.9, 12.6], jamaica: [18.1, -77.3],
  japan: [36.2, 138.3], jordan: [30.6, 36.2], kazakhstan: [48.0, 66.9], kenya: [-0.02, 37.9],
  kosovo: [42.6, 20.9], kuwait: [29.3, 47.5], kyrgyzstan: [41.2, 74.8], laos: [19.9, 102.5],
  latvia: [56.9, 24.6], lebanon: [33.9, 35.9], lesotho: [-29.6, 28.2], liberia: [6.4, -9.4],
  libya: [26.3, 17.2], lithuania: [55.2, 23.9], madagascar: [-18.8, 46.9], malawi: [-13.3, 34.3],
  malaysia: [4.2, 101.98], maldives: [3.2, 73.2], mali: [17.6, -4.0], mauritania: [21.0, -10.9],
  mexico: [23.6, -102.6], moldova: [47.4, 28.4], mongolia: [46.9, 103.8], montenegro: [42.7, 19.4],
  morocco: [31.8, -7.1], mozambique: [-18.7, 35.5], myanmar: [21.9, 95.96], burma: [21.9, 95.96],
  namibia: [-22.96, 18.5], nepal: [28.4, 84.1], netherlands: [52.1, 5.3], 'new zealand': [-40.9, 174.9],
  nicaragua: [12.9, -85.2], niger: [17.6, 8.1], nigeria: [9.1, 8.7], 'north korea': [40.3, 127.5],
  'north macedonia': [41.6, 21.7], norway: [60.5, 8.5], oman: [21.5, 55.9], pakistan: [30.4, 69.3],
  palestine: [31.9, 35.2], gaza: [31.4, 34.4], 'west bank': [31.9, 35.3], panama: [8.5, -80.8],
  'papua new guinea': [-6.3, 143.96], paraguay: [-23.4, -58.4], peru: [-9.2, -75.0], philippines: [12.9, 121.8],
  poland: [51.9, 19.1], portugal: [39.4, -8.2], qatar: [25.4, 51.2], romania: [45.9, 24.97],
  russia: [61.5, 105.3], rwanda: [-1.9, 29.9], 'saudi arabia': [23.9, 45.1], senegal: [14.5, -14.5],
  serbia: [44.0, 21.0], 'sierra leone': [8.5, -11.8], singapore: [1.35, 103.8], slovakia: [48.7, 19.7],
  slovenia: [46.2, 14.995], 'solomon islands': [-9.6, 160.2], somalia: [5.2, 46.2], 'south africa': [-30.6, 22.9],
  'south korea': [35.9, 127.8], 'south sudan': [6.9, 31.3], spain: [40.5, -3.7], 'sri lanka': [7.9, 80.8],
  sudan: [12.9, 30.2], suriname: [3.9, -56.0], sweden: [60.1, 18.6], switzerland: [46.8, 8.2],
  syria: [34.8, 39.0], taiwan: [23.7, 121.0], tajikistan: [38.9, 71.3], tanzania: [-6.4, 34.9],
  thailand: [15.9, 100.99], 'timor-leste': [-8.9, 125.7], 'east timor': [-8.9, 125.7], togo: [8.6, 0.8],
  'trinidad and tobago': [10.7, -61.2], tunisia: [33.9, 9.5], turkey: [38.96, 35.2], 'türkiye': [38.96, 35.2],
  turkiye: [38.96, 35.2], turkmenistan: [38.97, 59.6], uganda: [1.4, 32.3], ukraine: [48.4, 31.2],
  'united arab emirates': [23.4, 53.8], uae: [23.4, 53.8], 'united kingdom': [55.4, -3.4], uk: [55.4, -3.4],
  'united states': [37.1, -95.7], usa: [37.1, -95.7], uruguay: [-32.5, -55.8], uzbekistan: [41.4, 64.6],
  vanuatu: [-15.4, 166.96], venezuela: [6.4, -66.6], vietnam: [14.1, 108.3], 'viet nam': [14.1, 108.3],
  yemen: [15.6, 48.5], zambia: [-13.1, 27.8], zimbabwe: [-19.0, 29.2],
  // Regions that appear on their own in humanitarian headlines
  sahel: [14.5, 1.0], 'horn of africa': [8.0, 45.0], darfur: [13.5, 24.0], tigray: [14.0, 38.5],
  rohingya: [21.2, 92.2], "cox's bazar": [21.4, 92.0], kashmir: [34.1, 74.8], balochistan: [28.5, 65.1],
  'asia-pacific': [10.0, 115.0], 'asia–pacific': [10.0, 115.0], 'latin america': [-8.0, -60.0],
  caribbean: [18.0, -72.0], 'middle east': [29.0, 42.0], 'east africa': [1.0, 38.0], 'west africa': [11.0, -3.0],
};

// Longest names first so "south sudan" wins over "sudan" when both start at the same spot.
const NAMES = Object.keys(C).sort((a, b) => b.length - a.length);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERNS = NAMES.map((n) => [n, new RegExp(`(^|[^a-z])${escape(n)}([^a-z]|$)`)] as const);

function match(text: string | null | undefined): LatLng | null {
  if (!text) return null;
  const t = text.toLowerCase();
  // The place named first wins ("Afghanistan: Asia–Pacific …" → Afghanistan);
  // on a tie the longer name wins, since PATTERNS is sorted longest first.
  let best: { name: string; at: number } | null = null;
  for (const [name, re] of PATTERNS) {
    const m = re.exec(t);
    if (m && (best == null || m.index < best.at)) best = { name, at: m.index };
  }
  if (!best) return null;
  const [lat, lng] = C[best.name];
  return { lat, lng };
}

/** Best-effort coordinates from the location field first, then the headline, then the summary. */
export function fallbackCoords(
  location: string | null | undefined,
  headline?: string | null,
  summary?: string | null,
): LatLng | null {
  return match(location) ?? match(headline) ?? match(summary);
}
