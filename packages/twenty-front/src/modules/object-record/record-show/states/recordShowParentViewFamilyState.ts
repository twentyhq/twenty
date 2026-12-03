import { type RecordShowParentView } from '@/object-record/record-show/types/RecordShowParentView';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const recordShowParentViewFamilyState = createAtomFamilyState<
  RecordShowParentView | undefined,
  string
>({
  key: 'recordShowParentViewFamilyState',
  defaultValue: undefined,
});
