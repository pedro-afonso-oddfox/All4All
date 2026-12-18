// Offline fallback geocoder: finds a country or well-known crisis region named in a
// piece of text and returns its approximate centre. Used when the AI geocoder is
// unavailable (no API key, no credit, rate limit), so the globe still gets pins.

type LatLng = { lat: number; lng: number };

// [names (first is canonical, the rest are aliases), lat, lng]
const PLACES: [string[], number, number][] = [
  // Regions and territories that appear in crisis news on their own
  [['Gaza', 'Gaza Strip'], 31.42, 34.36],
  [['West Bank'], 31.95, 35.25],
  [['Darfur'], 13.5, 24.0],
  [['Tigray'], 14.0, 38.5],
  [['Kashmir'], 34.1, 74.8],
  [['Donbas', 'Donbass'], 48.0, 38.0],
  [['Sahel'], 15.0, 2.0],
  [['Horn of Africa'], 8.0, 45.0],
  [['Rohingya', "Cox's Bazar"], 21.43, 92.0],
  [['Port-au-Prince', 'Carrefour'], 18.54, -72.34],
  [['Kharkiv'], 49.99, 36.23],
  [['Khartoum'], 15.5, 32.56],
  [['Goma', 'North Kivu'], -1.68, 29.22],
  [['Mogadishu'], 2.05, 45.32],
  [['Aleppo'], 36.2, 37.16],
  [['Kabul'], 34.53, 69.17],

  // Countries
  [['Afghanistan'], 33.9, 67.7],
  [['Albania'], 41.15, 20.17],
  [['Algeria'], 28.03, 1.66],
  [['Angola'], -11.2, 17.87],
  [['Argentina'], -38.42, -63.62],
  [['Armenia'], 40.07, 45.04],
  [['Australia'], -25.27, 133.78],
  [['Austria'], 47.52, 14.55],
  [['Azerbaijan'], 40.14, 47.58],
  [['Bangladesh'], 23.68, 90.36],
  [['Belarus'], 53.71, 27.95],
  [['Belgium'], 50.5, 4.47],
  [['Benin'], 9.31, 2.32],
  [['Bhutan'], 27.51, 90.43],
  [['Bolivia'], -16.29, -63.59],
  [['Bosnia and Herzegovina', 'Bosnia'], 43.92, 17.68],
  [['Botswana'], -22.33, 24.68],
  [['Brazil'], -14.24, -51.93],
  [['Bulgaria'], 42.73, 25.49],
  [['Burkina Faso'], 12.24, -1.56],
  [['Burundi'], -3.37, 29.92],
  [['Cambodia'], 12.57, 104.99],
  [['Cameroon'], 7.37, 12.35],
  [['Canada'], 56.13, -106.35],
  [['Central African Republic', 'CAR'], 6.61, 20.94],
  [['Chad'], 15.45, 18.73],
  [['Chile'], -35.68, -71.54],
  [['China'], 35.86, 104.2],
  [['Colombia'], 4.57, -74.3],
  [['Democratic Republic of the Congo', 'DR Congo', 'DRC', 'Congo-Kinshasa'], -4.04, 21.76],
  [['Republic of the Congo', 'Congo-Brazzaville', 'Congo'], -0.23, 15.83],
  [['Costa Rica'], 9.75, -83.75],
  [["Côte d'Ivoire", "Cote d'Ivoire", 'Ivory Coast'], 7.54, -5.55],
  [['Croatia'], 45.1, 15.2],
  [['Cuba'], 21.52, -77.78],
  [['Cyprus'], 35.13, 33.43],
  [['Czech Republic', 'Czechia'], 49.82, 15.47],
  [['Denmark'], 56.26, 9.5],
  [['Djibouti'], 11.83, 42.59],
  [['Dominican Republic'], 18.74, -70.16],
  [['Ecuador'], -1.83, -78.18],
  [['Egypt'], 26.82, 30.8],
  [['El Salvador'], 13.79, -88.9],
  [['Eritrea'], 15.18, 39.78],
  [['Ethiopia'], 9.15, 40.49],
  [['Fiji'], -17.71, 178.07],
  [['Finland'], 61.92, 25.75],
  [['France'], 46.23, 2.21],
  [['Gabon'], -0.8, 11.61],
  [['Gambia'], 13.44, -15.31],
  [['Georgia'], 42.32, 43.36],
  [['Germany'], 51.17, 10.45],
  [['Ghana'], 7.95, -1.02],
  [['Greece'], 39.07, 21.82],
  [['Guatemala'], 15.78, -90.23],
  [['Guinea-Bissau'], 11.8, -15.18],
  [['Guinea'], 9.95, -9.7],
  [['Haiti'], 18.97, -72.29],
  [['Honduras'], 15.2, -86.24],
  [['Hungary'], 47.16, 19.5],
  [['India'], 20.59, 78.96],
  [['Indonesia'], -0.79, 113.92],
  [['Iran'], 32.43, 53.69],
  [['Iraq'], 33.22, 43.68],
  [['Ireland'], 53.41, -8.24],
  [['Israel'], 31.05, 34.85],
  [['Italy'], 41.87, 12.57],
  [['Jamaica'], 18.11, -77.3],
  [['Japan'], 36.2, 138.25],
  [['Jordan'], 30.59, 36.24],
  [['Kazakhstan'], 48.02, 66.92],
  [['Kenya'], -0.02, 37.91],
  [['Kosovo'], 42.6, 20.9],
  [['Kyrgyzstan'], 41.2, 74.77],
  [['Laos'], 19.86, 102.5],
  [['Lebanon'], 33.85, 35.86],
  [['Lesotho'], -29.61, 28.23],
  [['Liberia'], 6.43, -9.43],
  [['Libya'], 26.34, 17.23],
  [['Madagascar'], -18.77, 46.87],
  [['Malawi'], -13.25, 34.3],
  [['Malaysia'], 4.21, 101.98],
  [['Mali'], 17.57, -4.0],
  [['Mauritania'], 21.01, -10.94],
  [['Mexico'], 23.63, -102.55],
  [['Moldova'], 47.41, 28.37],
  [['Mongolia'], 46.86, 103.85],
  [['Morocco'], 31.79, -7.09],
  [['Mozambique'], -18.67, 35.53],
  [['Myanmar', 'Burma'], 21.91, 95.96],
  [['Namibia'], -22.96, 18.49],
  [['Nepal'], 28.39, 84.12],
  [['Netherlands'], 52.13, 5.29],
  [['New Zealand'], -40.9, 174.89],
  [['Nicaragua'], 12.87, -85.21],
  [['Nigeria'], 9.08, 8.68],
  [['Niger'], 17.61, 8.08],
  [['North Korea'], 40.34, 127.51],
  [['North Macedonia'], 41.61, 21.75],
  [['Norway'], 60.47, 8.47],
  [['Oman'], 21.51, 55.92],
  [['Pakistan'], 30.38, 69.35],
  [['Palestine', 'Palestinian territories'], 31.95, 35.23],
  [['Panama'], 8.54, -80.78],
  [['Papua New Guinea'], -6.31, 143.96],
  [['Paraguay'], -23.44, -58.44],
  [['Peru'], -9.19, -75.02],
  [['Philippines'], 12.88, 121.77],
  [['Poland'], 51.92, 19.15],
  [['Portugal'], 39.4, -8.22],
  [['Romania'], 45.94, 24.97],
  [['Russia', 'Russian Federation'], 61.52, 105.32],
  [['Rwanda'], -1.94, 29.87],
  [['Saudi Arabia'], 23.89, 45.08],
  [['Senegal'], 14.5, -14.45],
  [['Serbia'], 44.02, 21.01],
  [['Sierra Leone'], 8.46, -11.78],
  [['Solomon Islands'], -9.65, 160.16],
  [['Somalia'], 5.15, 46.2],
  [['South Africa'], -30.56, 22.94],
  [['South Korea'], 35.91, 127.77],
  [['South Sudan'], 6.88, 31.31],
  [['Spain'], 40.46, -3.75],
  [['Sri Lanka'], 7.87, 80.77],
  [['Sudan'], 12.86, 30.22],
  [['Suriname'], 3.92, -56.03],
  [['Sweden'], 60.13, 18.64],
  [['Switzerland'], 46.82, 8.23],
  [['Syria'], 34.8, 38.99],
  [['Taiwan'], 23.7, 120.96],
  [['Tajikistan'], 38.86, 71.28],
  [['Tanzania'], -6.37, 34.89],
  [['Thailand'], 15.87, 100.99],
  [['Timor-Leste', 'East Timor'], -8.87, 125.73],
  [['Togo'], 8.62, 0.82],
  [['Tonga'], -21.18, -175.2],
  [['Tunisia'], 33.89, 9.54],
  [['Turkey', 'Türkiye', 'Turkiye'], 38.96, 35.24],
  [['Turkmenistan'], 38.97, 59.56],
  [['Uganda'], 1.37, 32.29],
  [['Ukraine'], 48.38, 31.17],
  [['United Arab Emirates', 'UAE'], 23.42, 53.85],
  [['United Kingdom', 'UK', 'Britain'], 55.38, -3.44],
  [['United States', 'USA', 'U.S.'], 37.09, -95.71],
  [['Uruguay'], -32.52, -55.77],
  [['Uzbekistan'], 41.38, 64.59],
  [['Vanuatu'], -15.38, 166.96],
  [['Venezuela'], 6.42, -66.59],
  [['Vietnam', 'Viet Nam'], 14.06, 108.28],
  [['Yemen'], 15.55, 48.52],
  [['Zambia'], -13.13, 27.85],
  [['Zimbabwe'], -19.02, 29.15],
];

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Longest names first, so "South Sudan" wins over "Sudan" and "Guinea-Bissau" over "Guinea".
const MATCHERS: { re: RegExp; at: LatLng; len: number }[] = PLACES.flatMap(([names, lat, lng]) =>
  names.map((name) => ({
    // Short all-caps aliases (UK, DRC, CAR…) must match case-sensitively, or "car" in a
    // sentence would land on the Central African Republic.
    re: new RegExp(`(^|[^\\p{L}])${escapeRe(name)}(?=$|[^\\p{L}])`, /^[A-Z.]{2,4}$/.test(name) ? 'u' : 'iu'),
    at: { lat, lng },
    len: name.length,
  }))
).sort((a, b) => b.len - a.len);

function findIn(text: string | null | undefined): LatLng | null {
  if (!text) return null;
  // Earliest mention wins; among mentions at the same spot, the longest name.
  let best: { idx: number; at: LatLng } | null = null;
  for (const m of MATCHERS) {
    const hit = m.re.exec(text);
    if (!hit) continue;
    const idx = hit.index + hit[1].length;
    if (!best || idx < best.idx) best = { idx, at: m.at };
  }
  return best?.at ?? null;
}

// Small, stable offset (up to ~1.2°) from the id, so several events in one country
// don't stack into a single pin.
function spread(at: LatLng, id: string): LatLng {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  const angle = ((h >>> 0) % 360) * (Math.PI / 180);
  const r = (((h >>> 9) % 100) / 100) * 1.2;
  return { lat: at.lat + r * Math.sin(angle), lng: at.lng + r * Math.cos(angle) };
}

/** Approximate centre of the first place named in location, then headline, then summary. */
export function fallbackGeocode(parts: {
  id: string;
  location?: string | null;
  headline?: string | null;
  summary?: string | null;
}): LatLng | null {
  const at = findIn(parts.location) ?? findIn(parts.headline) ?? findIn(parts.summary);
  return at ? spread(at, parts.id) : null;
}
