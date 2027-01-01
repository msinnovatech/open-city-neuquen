// The characters of a city (ADR-0046), with no page and no three.js: what one of their files
// may say, where they are at each hour and how a talk goes. A character is a file of
// cities/<city>/characters and nothing else: it asks for actions of this closed list, and the
// game does them (src/cast.js). How to write one: docs/characters.md.
import { TYPES } from './folk.js';

export const POSES = ['Idle', 'Phone', 'Sit', 'Mate'];
export const LIMITS = { say: 180, answer: 60, name: 24, what: 40, answers: 4, actions: 6, wait: 120, far: 120, who: 600, fact: 200, facts: 12 };
const PACE = 1.2, DAY = 86400; // m/s
const COLORS = ['skin', 'hair', 'top', 'bottom', 'shoes', 'extra'];

export class BadCharacter extends Error {}
const wrong = (where) => { throw new BadCharacter('bad character: ' + where); };
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export function cleanText(v, most, where) {
  const text = typeof v === 'string' ? v.trim() : '';
  return text && text.length <= most && !/[\p{Cc}\p{Cf}<>]/u.test(text) ? text : wrong(where);
}
const only = (v, keys, where) => (isObject(v) && Object.keys(v).every((k) => keys.includes(k)) ? v : wrong(where));

// Everything that a character can ask for. Each rule returns the action with only what is right.
export const ACTIONS = {
  /** Walk to one of its own places, and stay there `seconds`. */
  go: (a, { places }, at) => ({ do: 'go', to: Object.hasOwn(places, a.to) ? a.to : wrong(at), seconds: seconds(a.seconds ?? 15, at) }),
  /** Stay where they are. */
  wait: (a, _, at) => ({ do: 'wait', seconds: seconds(a.seconds, at) }),
  /** Turn to the player, or to one of its places. */
  look: (a, { places }, at) => ({ do: 'look', at: a.at === 'player' || Object.hasOwn(places, a.at) ? a.at : wrong(at) }),
  say: (a, _, at) => ({ do: 'say', text: cleanText(a.text, LIMITS.say, at) }),
  /** Offer one of the city's missions: the player decides. */
  mission: (a, { missions }, at) => ({ do: 'mission', id: typeof a.id === 'string' && (!missions || missions.includes(a.id)) ? a.id : wrong(at) }),
  /** Some pesos, once a day: how many is the wallet's (src/money.js). `again` is said on the next ones. */
  gift: (a, _, at) => ({ do: 'gift', again: cleanText(a.again, LIMITS.say, at) }),
};
const KEYS = { go: ['to', 'seconds'], wait: ['seconds'], look: ['at'], say: ['text'], mission: ['id'], gift: ['again'] };
const seconds = (v, at) => (Number.isFinite(v) && v >= 1 && v <= LIMITS.wait ? v : wrong(at));

/** One action, checked. `ctx`: {places, missions}, with `missions` the ids there are. */
export function cleanAction(a, ctx, at = 'action') {
  if (!isObject(a) || !Object.hasOwn(ACTIONS, a.do)) wrong(at);
  only(a, ['do', ...KEYS[a.do]], at);
  return ACTIONS[a.do](a, ctx, `${at}.${a.do}`);
}

/** One turn of a talk, checked: what they do, with something said, and the answers to choose
 * from. `turns` are the names of the turns that an answer can lead to. */
export function cleanTurn(node, { places, missions, turns }, at = 'turn') {
  only(node, ['do', 'answers'], at);
  if (!Array.isArray(node.do) || !node.do.length || node.do.length > LIMITS.actions) wrong(`${at}.do`);
  if (!Array.isArray(node.answers ?? []) || (node.answers ?? []).length > LIMITS.answers) wrong(`${at}.answers`);
  const turn = {
    do: node.do.map((a, i) => cleanAction(a, { places, missions }, `${at}.${i}`)),
    answers: (node.answers ?? []).map((a, i) => {
      only(a, ['text', 'go'], `${at}.answers.${i}`);
      if (a.go !== undefined && !turns.includes(a.go)) wrong(`${at}.answers.${i}.go`);
      return { text: cleanText(a.text, LIMITS.answer, `${at}.answers.${i}`), ...(a.go ? { go: a.go } : {}) };
    }),
  };
  return turn.do.some((a) => a.do === 'say') ? turn : wrong(`${at}: nothing is said`);
}

const minutes = (text, at) => {
  const [, h, m] = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text) ?? wrong(at);
  return (Number(h) * 60 + Number(m)) * 60;
};
const point = (v, at) => (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? [v[0], v[1]] : wrong(at));
const colour = (v, at) => (/^#[0-9a-f]{6}$/i.test(v) ? parseInt(v.slice(1), 16) : wrong(at));

/** A file as the game uses it, or a BadCharacter that says what is wrong. */
export function cleanCharacter(raw, { missions = null } = {}) {
  only(raw, ['id', 'name', 'what', 'look', 'places', 'routine', 'talk', 'mind'], 'keys');
  const id = /^[a-z][a-z0-9-]{1,30}$/.test(raw.id) ? raw.id : wrong('id');
  const places = Object.fromEntries(Object.entries(isObject(raw.places) ? raw.places : wrong('places')).map(([name, at]) => [name, point(at, `places.${name}`)]));
  const spots = Object.values(places);
  if (!spots.length || spots.some(([x, z]) => Math.hypot(x - spots[0][0], z - spots[0][1]) > LIMITS.far)) wrong('places: too far from one another');

  const l = only(raw.look, ['type', 'height', 'sleeves', 'trousers', ...COLORS], 'look'), type = Object.hasOwn(TYPES, l.type) ? l.type : wrong('look.type');
  const [skin, hair, top, bottom, shoes, extra] = COLORS.map((key) => colour(l[key], `look.${key}`));
  const height = l.height >= 0.55 && l.height <= 1.15 ? l.height : wrong('look.height');
  const cut = (v, key) => (['long', 'short'].includes(v ?? 'long') ? v === 'short' : wrong(`look.${key}`));
  const look = { type, height, dog: null, colors: [skin, hair, top, bottom, shoes, extra, cut(l.sleeves, 'sleeves') ? skin : top, cut(l.trousers, 'trousers') ? skin : bottom] };

  const place = (name, at) => (Object.hasOwn(places, name) ? name : wrong(at));
  if (!Array.isArray(raw.routine) || !raw.routine.length) wrong('routine');
  const routine = raw.routine.map((step, i) => {
    const at = `routine.${i}`;
    only(step, ['from', 'at', 'by', 'look', 'pose', 'away'], at);
    return {
      from: minutes(step.from, `${at}.from`), at: place(step.at, `${at}.at`), by: (step.by ?? []).map((name) => place(name, `${at}.by`)),
      look: step.look === undefined ? null : place(step.look, `${at}.look`), pose: POSES.includes(step.pose ?? 'Idle') ? step.pose ?? 'Idle' : wrong(`${at}.pose`),
      away: [true, undefined].includes(step.away) ? Boolean(step.away) : wrong(`${at}.away`),
    };
  });
  routine.forEach((step, i) => {
    if (i && step.from <= routine[i - 1].from) wrong(`routine.${i}: out of order`);
    const before = routine.at(i - 1);
    step.way = i === 0 && routine.length === 1 ? [places[step.at]] : [before.at, ...step.by, step.at].map((name) => places[name]);
    step.length = lengthOf(step.way);
  });

  const talk = {};
  if (!isObject(raw.talk) || !raw.talk.start) wrong('talk.start');
  const turns = Object.keys(raw.talk);
  for (const name of turns) talk[name] = cleanTurn(raw.talk[name], { places, missions, turns }, `talk.${name}`);
  const reached = new Set(['start']);
  for (const name of reached) for (const { go } of talk[name].answers) if (go) reached.add(go);
  for (const name of Object.keys(talk)) if (!reached.has(name)) wrong(`talk.${name}: nobody gets there`);
  return { id, name: cleanText(raw.name, LIMITS.name, 'name'), what: cleanText(raw.what, LIMITS.what, 'what'), look, places, routine, talk, mind: mindOf(raw.mind) };
}

/** What an AI is told to answer as them (ADR-0047), or null: then the talk is only the script. */
function mindOf(raw) {
  if (raw === undefined) return null;
  only(raw, ['who', 'knows'], 'mind');
  if (!Array.isArray(raw.knows) || raw.knows.length > LIMITS.facts) wrong('mind.knows');
  return { who: cleanText(raw.who, LIMITS.who, 'mind.who'), knows: raw.knows.map((fact, i) => cleanText(fact, LIMITS.fact, `mind.knows.${i}`)) };
}

const lengthOf = (way) => way.reduce((sum, [x, z], i) => (i ? sum + Math.hypot(x - way[i - 1][0], z - way[i - 1][1]) : 0), 0);

/** Where a character is at a second of the day: {x, z, walking, heading, pose, away, step}.
 * `away` once they have left. The same at the same hour, for everybody. */
export function whereAt({ routine, places }, clock) {
  const t = ((clock % DAY) + DAY) % DAY;
  let i = routine.length - 1;
  while (i > 0 && routine[i].from > t) i--;
  if (routine[i].from > t) i = routine.length - 1; // since yesterday
  const step = routine[i], since = (t - step.from + DAY) % DAY, [x, z] = places[step.at];
  let left = since * PACE;
  if (left < step.length) {
    for (let k = 1; k < step.way.length; k++) {
      const [ax, az] = step.way[k - 1], [bx, bz] = step.way[k], l = Math.hypot(bx - ax, bz - az);
      if (left < l) return { x: ax + ((bx - ax) * left) / l, z: az + ((bz - az) * left) / l, walking: true, heading: Math.atan2(bx - ax, bz - az), pose: 'Walk', away: false, step: i };
      left -= l;
    }
  }
  const to = step.look && places[step.look];
  return { x, z, walking: false, heading: to ? Math.atan2(to[0] - x, to[1] - z) : null, pose: step.pose, away: step.away, step: i };
}

/** A talk with the script of the file. `offered(id)` says whether a mission can start now: with
 * none to offer, the answer that leads to it is not there. Each turn is {do, answers}. */
export function createTalk({ talk }, { offered = () => true } = {}) {
  const can = (name) => talk[name].do.every((a) => a.do !== 'mission' || offered(a.id));
  let node = null;
  const enter = (name) => {
    node = { do: talk[name].do, answers: talk[name].answers.filter((a) => !a.go || can(a.go)) };
    return node;
  };
  return {
    start: () => enter('start'),
    /** The next turn, or null when that answer ends the talk. */
    answer(i) {
      const go = node?.answers[i]?.go;
      return go ? enter(go) : null;
    },
    /** To go on from a turn by its name, or from the beginning when it cannot be offered now. */
    enter: (name) => enter(Object.hasOwn(talk, name) && can(name) ? name : 'start'),
  };
}

/** Does this character ever give something? For the server, which checks who can. */
export const gives = (raw) => Object.values(raw?.talk ?? {}).some((node) => Array.isArray(node?.do) && node.do.some((a) => a?.do === 'gift'));
