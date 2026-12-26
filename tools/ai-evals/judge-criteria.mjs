import { RunError } from './files.mjs';

export function requirementList(rubric) {
  const segments = new Intl.Segmenter('en', {
    granularity: 'sentence',
  }).segment(rubric);
  const items = Array.from(segments, ({ segment }) => segment.trim()).filter(
    Boolean,
  );
  if (!items.length || items.length > 60)
    throw new RunError('Invalid criterion judgment');
  return items;
}
