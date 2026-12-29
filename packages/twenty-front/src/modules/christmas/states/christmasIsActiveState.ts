import { christmasConsumeRequest } from '@/christmas/utils/christmasConsumeRequest';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const christmasIsActiveState = createAtomState<boolean>({
  key: 'christmasIsActiveState',
  defaultValue: christmasConsumeRequest(),
});
