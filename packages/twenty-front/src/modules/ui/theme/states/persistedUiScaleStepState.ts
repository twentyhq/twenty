import { UI_SCALE_VALUES } from 'twenty-shared/constants';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type UiScale } from '@/ui/theme/types/UiScale';
import { doNotTranslate } from 'twenty-shared/i18n';

export const persistedUiScaleStepState = createAtomState<UiScale>({
  key: 'persistedUiScaleStepState',
  defaultValue: doNotTranslate('Default'),
  useLocalStorage: true,
  validateInitFn: (step) =>
    UI_SCALE_VALUES.some((uiScaleValue) => uiScaleValue === step),
});
