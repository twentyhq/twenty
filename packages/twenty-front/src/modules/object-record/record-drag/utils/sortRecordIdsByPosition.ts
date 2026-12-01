import type { Store } from 'jotai/vanilla/store';

import { extractRecordPositions } from '@/object-record/record-drag/utils/extractRecordPositions';
import { sortByProperty } from '~/utils/array/sortByProperty';

export const sortRecordIdsByPosition = ({
  recordIds,
  store,
}: {
  recordIds: string[];
  store: Store;
}): string[] =>
  extractRecordPositions(recordIds, store)
    .sort(sortByProperty('position', 'asc'))
    .map((record) => record.id);
