import {
  DEFAULT_OBJECT_PRIORITY_RANK,
  STANDARD_OBJECTS_BY_PRIORITY_RANK,
} from 'src/engine/core-modules/search/constants/standard-objects-by-priority-rank';

export const getObjectPriorityRank = (objectNameSingular: string): number =>
  STANDARD_OBJECTS_BY_PRIORITY_RANK.get(objectNameSingular) ??
  DEFAULT_OBJECT_PRIORITY_RANK;
