import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type ObjectRecord } from 'twenty-shared/types';

export const currentWorkspaceMemberRecordState =
  createAtomState<ObjectRecord | null>({
    key: 'currentWorkspaceMemberRecordState',
    defaultValue: null,
  });
