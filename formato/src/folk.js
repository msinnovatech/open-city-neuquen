// Who walks in the street (ADR-0044), with no page and no three.js: the types of person, and
// how one of them looks. A person has a number, and the same number is always the same person;
// what they wear follows the season and the hour. src/people.js draws them.
import { hashInt, mulberry32 } from './rng.js';
import { sequence } from './catalog.js';

// `height` and `speed` (m/s) go from the least to the most. `extra` colours what the type carries.
export const TYPES = {
  man: { height: [0.95, 1.05], speed: [1.15, 1.6], extra: [0x2b2f36, 0x4a3b2c] },
  woman: { height: [0.88, 0.98], speed: [1.1, 1.55], extra: [0x7a3f35, 0x2b2f36, 0xb58b55] },
  young: { height: [0.9, 1.03], speed: [1.2, 1.7], extra: [0x23446b, 0x7b2632, 0x2f5d46, 0x22252a] },
  old: { height: [0.86, 0.96], speed: [0.65, 0.95], extra: [0x5b4030] },
  child: { height: [0.6, 0.74], speed: [1, 1.4], extra: [0xd9483b, 0x2f7fc1, 0xf0b429, 0x7b4fa3] },
  worker: { height: [0.95, 1.04], speed: [1.1, 1.5], extra: [0xf4d21f, 0xf28a1c] },
  runner: { height: [0.92, 1.03], speed: [2.6, 3.3], extra: [0xf1efe9, 0x1c1e22, 0xe2574c] },
  walker: { height: [0.9, 1.02], speed: [0.95, 1.3], extra: [0x2b2f36] },
};
// What a colour is for, in the order src/people.js reads them.
export const SLOTS = ['skin', 'hair', 'top', 'bottom', 'shoes', 'extra', 'sleeve', 'shin'];
const SKIN = [0xf0c8a4, 0xe3b48c, 0xd2a07a, 0xb98660, 0x9a6b4a, 0x7a5238];
const HAIR = [0x1a1412, 0x2b1d14, 0x3d2817, 0x5a3b20, 0x8a6236, 0x6d2f1c];
const GREY = [0xc9c7c2, 0xa7a5a1, 0xe6e4df];
const TOPS = [0xe9e6dd, 0x23262b, 0x7f1f2a, 0x2f4d7a, 0x5a735a, 0xb7a277, 0x8a4b2f, 0x4b5057, 0xc98a9b, 0x3d7f86, 0xd9b23c, 0x6a4a86];
const TROUSERS = [0x23324d, 0x35496b, 0x1f2125, 0x5d5a52, 0x8a7b5f, 0x3f3a35];
const SHOES = [0xe8e6e0, 0x1b1b1d, 0x4a3324, 0x6b6e73];
const DOGS = [0x6b4a2f, 0xd8c3a0, 0x26211e, 0xb7a58e, 0xefe8dc];

/** Warm or cool: short sleeves from November to March, but not at night. `month` is 0 to 11. */
export const isWarm = (month, hour) => (month >= 10 || month <= 2) && hour >= 9 && hour < 22;

/** Chooses the type of each person by the shares of a catalogue. In a place of work, half of
 * them are workers while the day lasts. */
export function createChooser(catalog) {
  const list = (catalog.people ?? []).filter((p) => TYPES[p.type]), order = sequence(list.map((p) => p.share));
  const work = new Set(catalog.work ?? []);
  return (id, place = null, hour = 12) => {
    const n = hashInt(id);
    if (work.has(place) && hour >= 6 && hour < 19 && n % 2) return 'worker';
    return order.length ? list[order[(n >>> 1) % order.length]].type : 'man';
  };
}

/** How the person `id` looks: {type, colors: one for each of SLOTS, height, speed, dog}. */
export function lookOf(id, type, warm = true) {
  const rand = mulberry32(hashInt(id * 31 + 7)), pick = (list) => list[Math.floor(rand() * list.length)], within = ([a, b]) => a + (b - a) * rand();
  const kind = TYPES[type], skin = pick(SKIN), hair = type === 'old' ? pick(GREY) : pick(HAIR);
  let top = pick(TOPS), bottom = pick(TROUSERS);
  const shoes = pick(SHOES), extra = pick(kind.extra), short = rand();
  if (type === 'worker') [top, bottom] = [pick([0x2f4d7a, 0x5d6b4a, 0x23324d]), pick([0x23324d, 0x3f3a35])];
  if (type === 'runner') bottom = pick([0x1c1e22, 0x23324d, 0x7f1f2a]);
  const bare = type === 'runner' || (warm && type !== 'worker');
  return {
    type, height: within(kind.height), speed: within(kind.speed), dog: type === 'walker' ? pick(DOGS) : null,
    colors: [skin, hair, top, bottom, shoes, extra, bare ? skin : top, type === 'runner' || (bare && short < (type === 'child' ? 0.7 : 0.3)) ? skin : bottom],
  };
}
