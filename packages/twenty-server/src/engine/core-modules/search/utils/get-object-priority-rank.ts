import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import {
  CUSTOM_OBJECT_PRIORITY_RANK,
  STANDARD_OBJECTS_BY_PRIORITY_RANK,
} from 'src/engine/core-modules/search/constants/standard-objects-by-priority-rank';

const STANDARD_OBJECT_NAME_SINGULARS = new Set(Object.keys(STANDARD_OBJECTS));

export const getObjectPriorityRank = (objectNameSingular: string): number =>
  STANDARD_OBJECTS_BY_PRIORITY_RANK.get(objectNameSingular) ??
  (STANDARD_OBJECT_NAME_SINGULARS.has(objectNameSingular)
    ? 0
    : CUSTOM_OBJECT_PRIORITY_RANK);
