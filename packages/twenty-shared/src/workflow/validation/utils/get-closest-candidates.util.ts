import { getEditDistance } from '@/workflow/validation/utils/get-edit-distance.util';

const MAX_CLOSEST_CANDIDATES = 3;

export const getClosestCandidates = (
  target: string,
  candidates: string[],
): string[] =>
  candidates
    .map((candidate) => ({
      candidate,
      distance: getEditDistance(target, candidate),
    }))
    .filter(
      ({ candidate, distance }) => distance <= Math.ceil(candidate.length / 2),
    )
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_CLOSEST_CANDIDATES)
    .map(({ candidate }) => candidate);
