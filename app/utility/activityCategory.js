import { categoryColors } from 'app/config/theme';

// Maps a scheduler activity title onto one of the design's legend categories.
// Titles come from the backend, so this is keyword based; anything unknown
// falls into "other" (grey, dashed).
const RULES = [
  ['respiratory', /breath|respirat|lung|inhal|nebul|spirom/i],
  ['vitals', /vital|blood pressure|\bbp\b|temperature|pulse|glucose|weigh/i],
  ['physio', /physio|exercise|walk|stretch|mobility|rehab|therapy|massage/i],
  [
    'leisure',
    /game|music|art|craft|leisure|movie|tv|karaoke|garden|bingo|story|tablet|reading|cooking|outing|social|dance|sing|mahjong|puzzle/i,
  ],
];

export const activityCategory = (title = '') => {
  const text = String(title);
  // "Breathing exercise" must count as respiratory, so order matters.
  for (const [key, re] of RULES) {
    if (re.test(text)) return key;
  }
  return 'other';
};

export const activityColors = (title) =>
  categoryColors[activityCategory(title)] || categoryColors.other;

// Legend entries (other is not listed, per the design).
export const LEGEND_CATEGORIES = ['physio', 'respiratory', 'vitals', 'leisure'];
