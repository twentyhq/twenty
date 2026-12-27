export const computeAvailableFreeCallRecordingMinutes = ({
  minutes,
  freeMinutes,
  usedMinutes,
}: {
  minutes: number;
  freeMinutes: number;
  usedMinutes: number;
}): number => Math.min(minutes, Math.max(0, freeMinutes - usedMinutes));
