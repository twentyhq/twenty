import {
  type SearchCursor,
  type SearchRanks,
} from 'src/engine/core-modules/search/types/search-cursor.type';
import { getObjectPriorityRank } from 'src/engine/core-modules/search/utils/get-object-priority-rank';

export type SearchCursorFilter =
  | { type: 'excludeObject' }
  | { type: 'includeAllRecords' }
  | {
      type: 'includeRecordsAfterRanks';
      lastRanks: SearchRanks;
      rankTies: 'include' | 'exclude' | { afterRecordId: string };
    };

// Mirrors compareSearchRecords: priority, then ranks, then object name, then record id.
export const computeSearchCursorFilter = ({
  cursor,
  objectNameSingular,
}: {
  cursor: SearchCursor;
  objectNameSingular: string;
}): SearchCursorFilter => {
  const priorityRankDifference =
    getObjectPriorityRank(objectNameSingular) -
    getObjectPriorityRank(cursor.lastObjectNameSingular);

  if (priorityRankDifference > 0) {
    return { type: 'excludeObject' };
  }

  if (priorityRankDifference < 0) {
    return { type: 'includeAllRecords' };
  }

  if (objectNameSingular === cursor.lastObjectNameSingular) {
    return {
      type: 'includeRecordsAfterRanks',
      lastRanks: cursor.lastRanks,
      rankTies: { afterRecordId: cursor.lastRecordId },
    };
  }

  return {
    type: 'includeRecordsAfterRanks',
    lastRanks: cursor.lastRanks,
    rankTies:
      objectNameSingular > cursor.lastObjectNameSingular
        ? 'include'
        : 'exclude',
  };
};
