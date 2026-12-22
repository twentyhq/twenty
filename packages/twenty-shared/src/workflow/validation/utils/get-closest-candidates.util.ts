import { getEditDistance } from '@/workflow/validation/utils/get-edit-distance.util';

const MAX_CLOSEST_CANDIDATES = 3;
const MAX_COMPARED_CHARACTER_PAIRS = 5_000_000;

export const getClosestCandidates = (
  target: string,
  candidates: string[],
): string[] => {
  const candidatesLength = candidates.reduce(
    (totalLength, candidate) => totalLength + candidate.length,
    0,
  );

  if (target.length * candidatesLength > MAX_COMPARED_CHARACTER_PAIRS) {
    return [];
  }

  return candidates
    .map((candidate) => ({
      candidate,
      distance: getEditDistance(
        target,
        candidate,
        Math.ceil(candidate.length / 2),
      ),
    }))
    .filter(({ distance }) => Number.isFinite(distance))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_CLOSEST_CANDIDATES)
    .map(({ candidate }) => candidate);
};
