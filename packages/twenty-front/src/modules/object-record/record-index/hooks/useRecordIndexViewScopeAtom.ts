import { atom } from 'jotai';

import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { type RecordIndexViewScope } from '@/object-record/record-index/types/RecordIndexViewScope';

const EMPTY_VIEW_SCOPE = atom<RecordIndexViewScope | undefined>(undefined);

export const useRecordIndexViewScopeAtom = () =>
  useRecordIndexContextOrUndefined()?.viewScopeAtom ?? EMPTY_VIEW_SCOPE;
