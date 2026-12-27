import { tokenize } from './matching.normalizer.js';

/**
 * An explicit, reviewable dictionary: no model decides what a "dslr" is. Each group is one
 * kind of thing (so a lab coat is never "exact" for goggles). `related` links kinds that
 * are useful alternatives or companions: a tripod for a camera, a charger for a laptop.
 */
const GROUPS = [
  { id: 'calculator', label: 'calculator', category: 'Study Equipment', terms: ['calculator', 'calc', 'casio', 'graphing calculator'], related: ['geometry'] },
  { id: 'geometry', label: 'geometry set', category: 'Study Equipment', terms: ['ruler', 'compass', 'protractor', 'set square', 'geometry', 'divider', 'drafter'], related: ['calculator', 'drawing'] },
  { id: 'drawing', label: 'drawing supplies', category: 'Study Equipment', terms: ['drawing board', 'drafting', 'sketchbook', 'easel', 'sketch'], related: ['geometry'] },
  { id: 'textbook', label: 'textbook', category: 'Books', terms: ['textbook', 'book', 'novel', 'workbook', 'edition', 'manual', 'reference', 'guide'], related: [] },

  { id: 'camera', label: 'camera', category: 'Photography', terms: ['camera', 'dslr', 'mirrorless', 'gopro', 'camcorder', 'canon', 'nikon'], related: ['lens', 'tripod', 'lighting'] },
  { id: 'lens', label: 'camera lens', category: 'Photography', terms: ['lens', 'telephoto', 'zoom lens', 'wide angle'], related: ['camera', 'tripod'] },
  { id: 'tripod', label: 'tripod', category: 'Photography', terms: ['tripod', 'monopod', 'gimbal', 'stabilizer'], related: ['camera', 'lens'] },
  { id: 'lighting', label: 'lighting', category: 'Photography', terms: ['ring light', 'softbox', 'flash', 'strobe', 'reflector', 'lighting'], related: ['camera'] },

  { id: 'laptop', label: 'laptop', category: 'Electronics', terms: ['laptop', 'macbook', 'chromebook', 'ultrabook', 'computer'], related: ['charger'] },
  { id: 'charger', label: 'charger or cable', category: 'Electronics', terms: ['charger', 'adapter', 'adaptor', 'cable', 'powerbank', 'power bank', 'usb'], related: ['laptop', 'audio'] },
  { id: 'audio', label: 'headphones', category: 'Electronics', terms: ['headphone', 'earphone', 'earbud', 'headset', 'airpod', 'bluetooth'], related: ['charger', 'sound'] },

  { id: 'projector', label: 'projector', category: 'Event Equipment', terms: ['projector', 'beamer', 'hdmi', 'clicker', 'presentation'], related: ['laptop', 'sound'] },
  { id: 'sound', label: 'sound system', category: 'Event Equipment', terms: ['microphone', 'mic', 'speaker', 'amplifier', 'karaoke'], related: ['projector', 'audio'] },
  { id: 'decor', label: 'event decor', category: 'Event Equipment', terms: ['tent', 'banner', 'decoration', 'decor', 'backdrop', 'gazebo', 'canopy'], related: ['sound', 'lighting'] },

  { id: 'labcoat', label: 'lab coat', category: 'Lab Equipment', terms: ['lab coat', 'labcoat', 'apron', 'lab jacket'], related: ['goggles', 'glassware'] },
  { id: 'goggles', label: 'safety goggles', category: 'Lab Equipment', terms: ['goggle', 'safety glasses'], related: ['labcoat', 'glassware'] },
  { id: 'glassware', label: 'lab glassware', category: 'Lab Equipment', terms: ['beaker', 'pipette', 'burette', 'flask', 'test tube'], related: ['labcoat', 'goggles', 'microscope'] },
  { id: 'microscope', label: 'microscope', category: 'Lab Equipment', terms: ['microscope', 'specimen', 'dissection'], related: ['glassware'] },
  { id: 'meter', label: 'electronics meter', category: 'Lab Equipment', terms: ['oscilloscope', 'multimeter', 'voltmeter', 'ammeter'], related: ['microcontroller', 'soldering'] },
  { id: 'microcontroller', label: 'microcontroller kit', category: 'Lab Equipment', terms: ['arduino', 'raspberry pi', 'microcontroller', 'breadboard', 'esp32'], related: ['meter', 'soldering'] },
  { id: 'soldering', label: 'soldering kit', category: 'Lab Equipment', terms: ['solder', 'soldering', 'soldering iron'], related: ['meter', 'microcontroller'] },

  { id: 'racket', label: 'racket', category: 'Sports', terms: ['racket', 'racquet', 'badminton', 'tennis', 'shuttlecock', 'squash'], related: ['ball'] },
  { id: 'ball', label: 'ball sports gear', category: 'Sports', terms: ['football', 'cricket', 'basketball', 'volleyball', 'hockey', 'rugby', 'soccer', 'cricket bat'], related: ['racket', 'fitness'] },
  { id: 'fitness', label: 'fitness gear', category: 'Sports', terms: ['dumbbell', 'yoga mat', 'yoga', 'skipping rope', 'kettlebell', 'resistance band'], related: ['ball'] },
  { id: 'cycling', label: 'bicycle', category: 'Sports', terms: ['bicycle', 'bike', 'cycle', 'helmet'], related: ['fitness'] },
];

/** Terms go through the same tokenizer as listings, so "Power Banks" and "power bank" are one term. */
export const SYNONYM_GROUPS = GROUPS.map((group) => ({
  ...group,
  phrases: group.terms.map((term) => tokenize(term).join(' ')),
}));

const GROUPS_BY_ID = new Map(SYNONYM_GROUPS.map((group) => [group.id, group]));

export const getGroup = (id) => GROUPS_BY_ID.get(id);

/**
 * Which kinds of thing a piece of text mentions, and the term that proved it. Matches whole
 * words or whole phrases only, so "book" never fires inside "notebook".
 */
export function findConcepts(text) {
  const haystack = ` ${tokenize(text).join(' ')} `;
  const found = [];
  for (const group of SYNONYM_GROUPS) {
    const phrase = group.phrases.find((candidate) => candidate && haystack.includes(` ${candidate} `));
    if (phrase) found.push({ id: group.id, term: phrase });
  }
  return found;
}
