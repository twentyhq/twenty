import { CronExpressionParser } from 'cron-parser';

const CHECKED_OCCURRENCE_COUNT = 50;

export const isCronPatternFiringMoreOftenThan = ({
  pattern,
  intervalMs,
}: {
  pattern: string;
  intervalMs: number;
}): boolean => {
  const occurrences = CronExpressionParser.parse(pattern)
    .take(CHECKED_OCCURRENCE_COUNT)
    .map((occurrence) => occurrence.getTime());

  return occurrences.some(
    (occurrence, index) =>
      index > 0 && occurrence - occurrences[index - 1] < intervalMs,
  );
};
