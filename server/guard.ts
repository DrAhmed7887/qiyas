// Pure output filter. No Node imports, so tests (and tsc) can load it.
// If the model's text looks unsafe, the approved text is shown instead.

export type Overall = 'urgent' | 'see_soon' | 'check' | 'routine';
export interface Guarded {
  readonly text: string;
  readonly source: 'ai' | 'fallback';
}

// Arabic letters only (excluding Arabic-Indic digits ٠-٩ so "٥ملغ" is caught).
const AR = '\\u0621-\\u064A\\u0671-\\u06D3';
const AR_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;

/** Drug, dose or treatment words (English and Arabic). */
const DRUG_WORDS = new RegExp(
  [
    '\\b(?:mg|ml|mcg|dose|doses|dosage|tablet|tablets|pill|pills|syrup|medicine|medication|treatment|drug|antibiotic|antibiotics|supplement|supplements|iron|zinc|vitamin|vitamins|ointment|injection)\\b',
    '(?:ال)?(?:زنك|جرعة|جرعات|دواء|أدوية|ادوية|علاج|مضاد(?:ات)? (?:ال)?حيوي(?:ة)?|شراب|حبوب|حبة|مكمل|مكملات|فيتامين|حقنة)',
    `(?<![${AR}])(?:ال)?(?:ملغ|مل|مجم|حديد)(?![${AR}])`,
  ].join('|'),
  'i',
);

/** Reassurance that would contradict "see a health worker". */
const DOWNPLAY = new RegExp(
  [
    'no need to (?:see|visit|go|worry)',
    "(?:do not|don't|does not|doesn't) need to (?:see|visit|go)",
    'nothing to worry',
    "(?:do not|don't) worry",
    'لا داعي',
    'لا حاجة',
    'لا تقلق',
    'لا يدعو للقلق',
    'لا شيء يدعو',
  ].join('|'),
  'i',
);

/** Alarm that would contradict a routine or non-urgent result. */
const ALARM = new RegExp(
  [
    'emergency',
    '\\btoday\\b',
    'right away',
    'immediately',
    '(?<!non-)\\burgent(?:ly)?\\b',
    'اليوم',
    'طوارئ',
    'طارئ',
    'عاجل',
    'فوراً|فورا',
  ].join('|'),
  'i',
);

function conflictsWithUrgency(text: string, overall: Overall): boolean {
  if (overall !== 'routine' && DOWNPLAY.test(text)) return true;
  // The approved text for 'urgent' says "today"; every other level must not.
  if (overall !== 'urgent' && ALARM.test(text)) return true;
  return false;
}

/** Returns the model text only if it passes every check; otherwise the approved text. */
export function guard(modelText: string, approvedText: string, overall: Overall): Guarded {
  const text = modelText.trim();
  const fallback: Guarded = { text: approvedText, source: 'fallback' };
  if (text.length === 0 || text.length > 700) return fallback;
  const norm = text.replace(AR_DIACRITICS, '');
  if (DRUG_WORDS.test(norm)) return fallback;
  if (conflictsWithUrgency(norm, overall)) return fallback;
  return { text, source: 'ai' };
}
