// What a city is filled with and how much of it (cities/<id>/catalog.json): the vehicles
// and their colours, and the traffic, the parked cars and the people of each
// neighbourhood by the hour. No page and no three.js: the tests and the server use it too.
import { pointInRing } from './geom2d.js';

export const KINDS = ['traffic', 'parked', 'people'];
/** Which limits apply: a phone or a tablet, a computer on light settings, or any other. */
export const limitsFor = (catalog, { phone, low }) => catalog.limits[phone ? 'phone' : low ? 'light' : 'computer'];

/** The hour and the kind of day that the player sees: the city's own, or the chosen light's. */
export function clockOf(time, now = Date.now(), offset = -3) {
  if (time === 'day') return { hour: 12, weekend: false };
  if (time === 'dusk') return { hour: 19, weekend: false };
  if (time === 'night') return { hour: 23, weekend: false };
  const there = new Date(now + offset * 3600e3), day = there.getUTCDay();
  return { hour: there.getUTCHours() + there.getUTCMinutes() / 60, weekend: day === 0 || day === 6 };
}

/** How busy the hour is, 0 to 1, going smoothly from one to the next. */
export function busy(catalog, { hour, weekend }) {
  const curve = catalog.hours[weekend ? 'weekend' : 'weekday'];
  const from = Math.floor(hour) % 24, t = hour - Math.floor(hour);
  return curve[from] + (curve[(from + 1) % 24] - curve[from]) * t;
}

/** Finds the neighbourhood of a point among `districts` ({name, polygons}), or null. */
export function createPlaces(districts = []) {
  const all = districts.map(({ name, polygons }) => {
    const rings = polygons.map(([outer]) => outer), points = rings.flat();
    const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
    return { name, rings, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] };
  });
  return (x, z) => all.find(({ rings, box: [x0, x1, z0, z1] }) =>
    x >= x0 && x <= x1 && z >= z0 && z <= z1 && rings.some((ring) => pointInRing(x, z, ring)))?.name ?? null;
}

/** How many of `kind` there are round a place at an hour. Parked cars stay whatever the hour. */
export function amount(catalog, limits, kind, place, clock) {
  const share = (catalog.places[place] ?? catalog.elsewhere)[kind];
  return Math.min(limits[kind], Math.round(limits[kind] * share * (kind === 'parked' ? 1 : busy(catalog, clock))));
}

const ROOM = 500; // m of street for each car: the centre at its busiest has some more
/** The most traffic that these streets take: a lonely road does not get the cars of a whole neighbourhood. */
export const roomFor = (edges) => Math.ceil(edges.reduce((sum, { road, length }) => sum + (/^(service|parking_aisle)$/.test(road.kind) ? 0 : length), 0) / ROOM);

/** The indexes of `shares`, each as many times as its share, and spread out: the same one
 * comes twice in a row only when it is more than half of all. */
export function sequence(shares) {
  const total = shares.reduce((a, b) => a + b, 0), credit = shares.map(() => 0), out = [];
  for (let n = 0; n < total; n++) {
    let best = -1;
    shares.forEach((share, i) => {
      credit[i] += share;
      if (share > 0 && (best < 0 || credit[i] > credit[best])) best = i;
    });
    credit[best] -= total;
    out.push(best);
  }
  return out;
}

/** What the game asks: how many of a kind there are round a point, now. */
export function createFilling({ catalog, limits, placeAt, time, now = Date.now }) {
  const clock = () => clockOf(time(), now());
  return {
    catalog, limits, placeAt, clock,
    /** The seconds of the day that the player sees. A chosen light stays at its hour, and its minutes pass. */
    seconds: () => clock().hour * 3600 + (time() === 'auto' ? ((now() / 1000) % 60) : (now() / 1000) % 3600),
    amount: (kind, x, z) => amount(catalog, limits, kind, placeAt(x, z), clock()),
    /** The part of `count` that this hour keeps, never less than a third. */
    share: (count) => Math.round(count * Math.max(1 / 3, busy(catalog, clock()))),
  };
}

export async function loadCatalog(city) {
  const response = await fetch(`./cities/${city.id}/catalog.json`);
  if (!response.ok) throw Error('Missing the catalogue of ' + city.id);
  return response.json();
}
