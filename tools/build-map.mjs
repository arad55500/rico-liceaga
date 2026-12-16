// Generates the West Michigan map SVG and injects it into index.html
// between the <!-- MAP:START --> and <!-- MAP:END --> markers.
//
//   node tools/build-map.mjs
//
// Coordinates are [lat, lon]. The projection is a simple equirectangular
// projection scaled by cos(43°), which is accurate enough at this size.
// Listing pins are NOT drawn here: js/main.js places them from the
// data-lat / data-lon attributes on each closing in index.html, using the
// same projection constants written onto the <svg> element below.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const LON_MIN = -86.75, LON_MAX = -85.35;
const LAT_MIN = 42.22, LAT_MAX = 43.72;
const K = Math.cos((43 * Math.PI) / 180);
const S = 560;
const W = Math.round((LON_MAX - LON_MIN) * K * S);
const H = Math.round((LAT_MAX - LAT_MIN) * S);

const P = ([lat, lon]) => [(lon - LON_MIN) * K * S, (LAT_MAX - lat) * S];
const r1 = (n) => Math.round(n * 10) / 10;

// Catmull-Rom spline through the points, emitted as cubic Béziers.
function smooth(latlons, closed = false) {
  const p = latlons.map(P);
  const n = p.length;
  const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${r1(p[0][0])} ${r1(p[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

// Lake Michigan's eastern shore, north to south. Extends past the map box
// so the coastline can bleed off the edges of the section.
const shore = [
  [44.62, -86.24], [44.4, -86.26], [44.25, -86.33], [44.12, -86.47], [44.06, -86.51],
  [43.96, -86.46], [43.86, -86.43], [43.78, -86.445], [43.72, -86.5], [43.665, -86.54],
  [43.6, -86.525], [43.53, -86.495], [43.47, -86.47], [43.4, -86.435], [43.35, -86.415],
  [43.29, -86.38], [43.228, -86.345], [43.18, -86.305], [43.12, -86.272], [43.058, -86.252],
  [43.0, -86.238], [42.93, -86.222], [42.85, -86.212], [42.773, -86.213], [42.72, -86.215],
  [42.665, -86.217], [42.6, -86.222], [42.55, -86.229], [42.48, -86.255], [42.403, -86.285],
  [42.32, -86.335], [42.25, -86.39], [42.18, -86.44], [42.11, -86.49], [42.02, -86.54],
  [41.94, -86.59],
];

const inlandLakes = {
  'Muskegon Lake': [[43.256, -86.33], [43.259, -86.3], [43.253, -86.27], [43.246, -86.246], [43.236, -86.251], [43.229, -86.28], [43.226, -86.314], [43.233, -86.336]],
  'White Lake': [[43.406, -86.352], [43.411, -86.331], [43.401, -86.321], [43.386, -86.358], [43.376, -86.398], [43.372, -86.424], [43.381, -86.426], [43.393, -86.39]],
  'Lake Macatawa': [[42.793, -86.206], [42.798, -86.17], [42.796, -86.122], [42.786, -86.11], [42.779, -86.14], [42.777, -86.18], [42.781, -86.206]],
  'Spring Lake': [[43.082, -86.214], [43.106, -86.196], [43.121, -86.181], [43.112, -86.176], [43.093, -86.196], [43.075, -86.222]],
};

const rivers = {
  'Grand River': [[42.93, -85.3], [42.936, -85.35], [42.951, -85.44], [42.958, -85.5], [42.984, -85.6], [42.99, -85.652], [42.966, -85.675], [42.936, -85.7], [42.913, -85.752], [42.906, -85.8], [42.93, -85.862], [42.965, -85.92], [42.995, -85.97], [43.02, -86.03], [43.04, -86.1], [43.055, -86.16], [43.066, -86.21], [43.058, -86.248]],
  'Muskegon River': [[43.6, -85.4], [43.52, -85.53], [43.46, -85.63], [43.432, -85.72], [43.418, -85.8], [43.39, -85.862], [43.355, -85.93], [43.33, -86.01], [43.3, -86.09], [43.27, -86.16], [43.252, -86.22], [43.247, -86.246]],
  'Kalamazoo River': [[42.27, -85.3], [42.29, -85.55], [42.35, -85.6], [42.44, -85.645], [42.462, -85.7], [42.53, -85.852], [42.58, -85.95], [42.64, -86.05], [42.655, -86.13], [42.662, -86.2], [42.676, -86.216]],
  'White River': [[43.62, -85.85], [43.55, -86.02], [43.48, -86.17], [43.43, -86.28], [43.408, -86.33]],
};

const roads = {
  'I-96': [[43.205, -86.205], [43.13, -86.15], [43.08, -86.07], [43.06, -85.93], [43.03, -85.83], [43.0, -85.75], [42.99, -85.68], [42.97, -85.55], [42.94, -85.42], [42.92, -85.3]],
  'US-131': [[43.78, -85.48], [43.39, -85.47], [43.22, -85.55], [43.12, -85.58], [42.98, -85.675], [42.89, -85.672], [42.67, -85.65], [42.44, -85.65], [42.29, -85.6], [42.15, -85.6]],
  'US-31': [[43.8, -86.42], [43.69, -86.36], [43.6, -86.37], [43.41, -86.33], [43.3, -86.25], [43.2, -86.21], [43.06, -86.2], [42.93, -86.13], [42.8, -86.09], [42.7, -86.17], [42.55, -86.2], [42.4, -86.25], [42.15, -86.4]],
  'I-196': [[42.98, -85.675], [42.9, -85.77], [42.87, -85.87], [42.81, -86.0], [42.8, -86.09]],
  'M-37': [[43.0, -85.72], [43.16, -85.71], [43.24, -85.75], [43.42, -85.8], [43.55, -85.775], [43.85, -85.77]],
};

// Context towns (listing towns are labelled too, so every pin has a name).
const places = [
  { name: 'Grand Rapids', at: [42.963, -85.668], size: 'lg', dx: 9, dy: -6 },
  { name: 'Holland', at: [42.788, -86.109], dx: 8, dy: 4 },
  { name: 'Grand Haven', at: [43.063, -86.228], dx: 8, dy: -6 },
  { name: 'Kalamazoo', at: [42.292, -85.587], dx: 8, dy: 4 },
  { name: 'South Haven', at: [42.403, -86.274], dx: 7, dy: 14 },
  { name: 'Allegan', at: [42.529, -85.855], dx: 8, dy: 4 },
  { name: 'Fremont', at: [43.467, -85.942], dx: -8, dy: -6, anchor: 'end' },
  { name: 'Whitehall', at: [43.41, -86.349], dx: 6, dy: -8 },
  { name: 'Muskegon', at: [43.234, -86.248], listing: true, dx: 16, dy: -10 },
  { name: 'Twin Lake', at: [43.366, -86.166], listing: true, dx: 12, dy: -8 },
  { name: 'Newaygo', at: [43.42, -85.8], listing: true, dx: 12, dy: -8 },
  { name: 'White Cloud', at: [43.55, -85.772], listing: true, dx: 12, dy: -8 },
  { name: 'Grand Junction', at: [42.403, -86.059], listing: true, dx: 12, dy: 4 },
];

const office = { name: 'Grandville office', at: [42.9, -85.745] };

// ---- assemble -------------------------------------------------------------

const shorePath = smooth(shore);
const first = P(shore[0]);
const last = P(shore[shore.length - 1]);
const landPath = `${shorePath}L${r1(last[0])} 1700L2800 1700L2800 -900L${r1(first[0])} -900Z`;

const contours = [10, 24, 44, 72, 110]
  .map((dx, i) => `<g transform="translate(-${dx} 0)" style="opacity:${[0.55, 0.42, 0.3, 0.2, 0.12][i]}"><path d="${shorePath}"/></g>`)
  .join('\n      ');

const grid = [];
for (const lat of [42.5, 43, 43.5]) {
  const [, y] = P([lat, LON_MIN]);
  grid.push(`<line x1="-600" y1="${r1(y)}" x2="2800" y2="${r1(y)}"/>`);
}
for (const lon of [-86.5, -86, -85.5]) {
  const [x] = P([LAT_MAX, lon]);
  grid.push(`<line x1="${r1(x)}" y1="-900" x2="${r1(x)}" y2="1700"/>`);
}

const gridLabels = [
  ...[42.5, 43, 43.5].map((lat) => {
    const [, y] = P([lat, LON_MIN]);
    return `<text class="map-grid-label map-grid-label--lake" x="6" y="${r1(y - 6)}">${lat.toFixed(1)}°N</text>`;
  }),
  ...[-86, -85.5].map((lon) => {
    const [x] = P([LAT_MAX, lon]);
    return `<text class="map-grid-label" x="${r1(x + 6)}" y="${H - 10}">${Math.abs(lon).toFixed(1)}°W</text>`;
  }),
];

const placeEls = places
  .map(({ name, at, dx = 8, dy = 4, anchor = 'start', size, listing }) => {
    const [x, y] = P(at);
    const cls = ['map-place', size === 'lg' ? 'map-place--lg' : '', listing ? 'map-place--listing' : ''].filter(Boolean).join(' ');
    const dot = listing ? '' : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${size === 'lg' ? 3.6 : 2.4}"/>`;
    return `<g class="${cls}">${dot}<text x="${r1(x + dx)}" y="${r1(y + dy)}" text-anchor="${anchor}">${name}</text></g>`;
  })
  .join('\n      ');

const [ox, oy] = P(office.at);
const officeEl = `<g class="map-office" transform="translate(${r1(ox)} ${r1(oy)})">
        <circle class="map-office-ping" r="10"/>
        <circle class="map-office-ping map-office-ping--late" r="10"/>
        <rect x="-7" y="-7" width="14" height="14" rx="2" transform="rotate(45)"/>
        <text x="13" y="17">${office.name}</text>
      </g>`;

const lakeLabel = (() => {
  const [x, y] = P([42.98, -86.62]);
  return `<text class="map-lake-label" x="${r1(x)}" y="${r1(y)}" transform="rotate(-90 ${r1(x)} ${r1(y)})" text-anchor="middle">Lake Michigan</text>`;
})();

const svg = `<svg class="map" viewBox="0 0 ${W} ${H}" overflow="visible"
      data-lon-min="${LON_MIN}" data-lat-max="${LAT_MAX}" data-k="${K.toFixed(6)}" data-s="${S}"
      data-office-x="${r1(ox)}" data-office-y="${r1(oy)}"
      role="img" aria-labelledby="map-title map-desc">
      <title id="map-title">Map of West Michigan with Rico's recent closings</title>
      <desc id="map-desc">Lake Michigan's shoreline from South Haven to Pentwater, with pins in Muskegon, Twin Lake, Newaygo, White Cloud and Grand Junction, and Rico's office in Grandville.</desc>
      <g class="map-contours" aria-hidden="true">
      ${contours}
      </g>
      <path class="map-land" d="${landPath}"/>
      <path class="map-shore" d="${shorePath}"/>
      <g class="map-grid" aria-hidden="true">${grid.join('')}</g>
      <g class="map-lakes" aria-hidden="true">${Object.values(inlandLakes).map((pts) => `<path d="${smooth(pts, true)}"/>`).join('')}</g>
      <g class="map-roads" aria-hidden="true">${Object.values(roads).map((pts) => `<path d="${smooth(pts)}"/>`).join('')}</g>
      <g class="map-rivers" aria-hidden="true">${Object.values(rivers).map((pts) => `<path d="${smooth(pts)}"/>`).join('')}</g>
      <g aria-hidden="true">
      ${lakeLabel}
      ${gridLabels.join('\n      ')}
      </g>
      <g class="map-places" aria-hidden="true">
      ${placeEls}
      ${officeEl}
      </g>
      <g class="map-arcs" id="map-arcs" aria-hidden="true"></g>
      <g class="map-pins" id="map-pins"></g>
    </svg>`;

const file = join(root, 'index.html');
const html = readFileSync(file, 'utf8');
const re = /(<!-- MAP:START -->)[\s\S]*?(<!-- MAP:END -->)/;
if (!re.test(html)) throw new Error('MAP markers not found in index.html');
writeFileSync(file, html.replace(re, `$1\n    ${svg}\n    $2`));
console.log(`Map written: ${W}×${H}`);
