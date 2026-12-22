import { useLayoutEffect } from 'react';

import { previewedUiScalePercentageState } from '@/ui/theme/states/previewedUiScalePercentageState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type UiScalePreviewEffectProps = {
  percentage: number;
};

export const UiScalePreviewEffect = ({
  percentage,
}: UiScalePreviewEffectProps) => {
  const setPreviewedUiScalePercentage = useSetAtomState(
    previewedUiScalePercentageState,
  );

  useLayoutEffect(() => {
    setPreviewedUiScalePercentage(percentage);
  }, [percentage, setPreviewedUiScalePercentage]);

  useLayoutEffect(
    () => () => setPreviewedUiScalePercentage(null),
    [setPreviewedUiScalePercentage],
  );

  return null;
};
