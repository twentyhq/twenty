import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type IframeMediaPermission } from 'twenty-shared/types';

export const iframeMediaApprovalsState = createAtomState<
  Record<string, IframeMediaPermission>
>({
  key: 'iframeMediaApprovalsState',
  defaultValue: {},
  useLocalStorage: true,
});
