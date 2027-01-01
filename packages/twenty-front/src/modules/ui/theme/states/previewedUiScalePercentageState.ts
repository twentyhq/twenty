import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const previewedUiScalePercentageState = createAtomState<number | null>({
  key: 'previewedUiScalePercentageState',
  defaultValue: null,
});
