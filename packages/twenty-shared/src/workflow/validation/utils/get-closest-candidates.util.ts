import { getEditDistance } from '@/workflow/validation/utils/get-edit-distance.util';

const MAX_CLOSEST_CANDIDATES = 3;
const MAX_COMPARED_CHARACTER_PAIRS = 5_000_000;

const getMaxDistance = (candidate: string): number =>
  Math.ceil(candidate.length / 2);

export const getClosestCandidates = (
  target: string,
  candidates: string[],
): string[] => {
  const comparableCandidates = candidates.filter(
    (candidate) =>
      Math.abs(candidate.length - target.length) <= getMaxDistance(candidate),
  );
  const comparedLength = comparableCandidates.reduce(
    (totalLength, candidate) => totalLength + candidate.length,
    0,
  );

  if (target.length * comparedLength > MAX_COMPARED_CHARACTER_PAIRS) {
    return [];
  }

  return comparableCandidates
    .map((candidate) => ({
      candidate,
      distance: getEditDistance(target, candidate, getMaxDistance(candidate)),
    }))
    .filter(({ distance }) => Number.isFinite(distance))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_CLOSEST_CANDIDATES)
    .map(({ candidate }) => candidate);
};
