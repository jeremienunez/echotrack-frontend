// src/utils/tripPhrase.js
// Lit un trajet écrit en une phrase : « Nice Lyon 470 km en train hier à 8h, 4h30 ».
// Tout se passe dans le navigateur, avec des règles fixes : même phrase, même résultat.
// Ce qui n'est pas compris reste vide, on ne devine pas.

const END = '(?![\\p{L}\\d])';
const START = '(?<![\\p{L}\\d])';
const word = (pattern) => new RegExp(`${START}(?:${pattern})${END}`, 'iu');

const MODES = [
  ['BICYCLING', word('(?:[àa]\\s+|en\\s+)?(?:v[ée]lo|bici|bicyclette)')],
  ['WALKING', word('(?:[àa]\\s+pieds?|en\\s+marchant|marche)')],
  ['PLANE', word('(?:en\\s+|par\\s+)?(?:avion|vol)')],
  ['TRAIN', word('(?:en\\s+|par\\s+(?:le\\s+)?)?(?:train|tgv|ter)')],
  ['TRANSIT', word('(?:en\\s+)?(?:transports?(?:\\s+en\\s+commun)?|bus|m[ée]tro|tram(?:way)?|car)')],
  ['DRIVING', word('(?:en\\s+)?(?:voiture|auto|camion(?:nette)?|utilitaire)')],
];

const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = [
  'janvier', 'f[ée]vrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'ao[ûu]t', 'septembre', 'octobre', 'novembre', 'd[ée]cembre',
];

const DISTANCE = word('(\\d+(?:[.,]\\d+)?)\\s*(?:km|kms|kilom[èe]tres?)');
const CLOCK = word('(?:[àa]|vers|d[ée]part(?:\\s+[àa])?)\\s+(\\d{1,2})\\s*(?:h|:|heures?)\\s*(\\d{2})?');
const HOURS = word('(?:en\\s+|pendant\\s+)?(\\d{1,2})\\s*(?:h|heures?)\\s*(\\d{2})?(?:\\s*(?:min|minutes?))?');
const MINUTES = word('(?:en\\s+|pendant\\s+)?(\\d{1,3})\\s*(?:mn|min|minutes?)');
const NUMERIC_DATE = word('(?:le\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?');
const WRITTEN_DATE = word(`(?:le\\s+)?(\\d{1,2})(?:er)?\\s+(${MONTHS.join('|')})(?:\\s+(\\d{4}))?`);
const WEEKDAY = word(`(${WEEKDAYS.join('|')})(?:\\s+dernier)?`);
const RELATIVE_DAYS = [[2, word('avant[- ]hier')], [1, word('hier')], [0, word('aujourd[\'’]hui|ce\\s+(?:matin|soir|midi)')]];

const dayBefore = (now, days) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);

// Une date sans année est la plus récente déjà passée.
const pastDate = (now, day, month, year) => {
  const date = new Date(year ?? now.getFullYear(), month, day);
  if (date.getMonth() !== month) return null;
  if (year === undefined && date > now) date.setFullYear(date.getFullYear() - 1);
  return date;
};

const pad = (value) => String(value).padStart(2, '0');

// Format attendu par un champ datetime-local.
export const toFieldValue = (date) => (
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
);

const readPlaces = (rest) => {
  const text = rest.replace(/[.;!?]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:trajet|aller)\s+/i, '');
  const clean = (place) => place.replace(/^[\s,]+|[\s,]+$/g, '').replace(/^(?:de\s+|depuis\s+|du\s+|d['’])/i, '').trim();
  const separated = text.split(/\s*(?:→|->|–|—|,)\s*|\s+-\s+|\s+(?:à|a|vers|jusqu['’]à)\s+/i).map(clean).filter(Boolean);
  if (separated.length === 2) return separated;
  const words = clean(text).split(' ').filter(Boolean);
  return separated.length === 1 && words.length === 2 ? words : ['', ''];
};

export const parseTripPhrase = (phrase, now = new Date()) => {
  let rest = ` ${phrase} `;
  const take = (pattern) => {
    const match = rest.match(pattern);
    if (match) rest = `${rest.slice(0, match.index)} , ${rest.slice(match.index + match[0].length)}`;
    return match;
  };

  const distance = take(DISTANCE);
  const travelMode = MODES.find(([, pattern]) => take(pattern))?.[0];

  // La date se lit avant les heures : « 12 mai » n'est pas une durée.
  let day = null;
  const written = take(WRITTEN_DATE);
  const numeric = !written && take(NUMERIC_DATE);
  if (written) {
    const month = MONTHS.findIndex((name) => new RegExp(`^${name}$`, 'iu').test(written[2]));
    day = pastDate(now, Number(written[1]), month, written[3] && Number(written[3]));
  } else if (numeric) {
    day = pastDate(now, Number(numeric[1]), Number(numeric[2]) - 1, numeric[3] && Number(numeric[3]));
  } else {
    const relative = RELATIVE_DAYS.find(([, pattern]) => take(pattern));
    const weekday = !relative && take(WEEKDAY);
    if (relative) day = dayBefore(now, relative[0]);
    if (weekday) day = dayBefore(now, ((now.getDay() - WEEKDAYS.indexOf(weekday[1].toLowerCase()) + 6) % 7) + 1);
  }

  const clock = take(CLOCK);
  const hours = take(HOURS);
  const minutes = !hours && take(MINUTES);
  let duration;
  if (hours) duration = Number(hours[1]) * 60 + Number(hours[2] ?? 0);
  if (minutes) duration = Number(minutes[1]);

  let startTime = '';
  const isImpossibleDate = Boolean(written || numeric) && !day;
  if (clock && !isImpossibleDate && Number(clock[1]) < 24 && Number(clock[2] ?? 0) < 60) {
    const start = day ?? dayBefore(now, 0);
    start.setHours(Number(clock[1]), Number(clock[2] ?? 0));
    startTime = toFieldValue(start);
  }

  const [origin, destination] = readPlaces(rest.replace(/(?:\s*,\s*)+/g, ' , ').replace(/^\s*,|,\s*$/g, ''));
  return {
    origin,
    destination,
    distance: distance ? distance[1].replace(',', '.') : '',
    duration: duration ? String(duration) : '',
    startTime,
    travelMode: travelMode ?? 'DRIVING',
    hasTravelMode: Boolean(travelMode),
  };
};
