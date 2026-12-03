import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const metadataFreshnessCheckedVersionState = createAtomState<number>({
  key: 'metadataFreshnessCheckedVersionState',
  defaultValue: -1,
});
