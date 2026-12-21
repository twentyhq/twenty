import { type RefObject, useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { paneWidthFamilyState } from '@/pane-page/states/paneWidthFamilyState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

type PaneWidthEffectProps = {
  paneRef: RefObject<HTMLDivElement | null>;
  panePosition: PanePosition;
};

export const PaneWidthEffect = ({
  paneRef,
  panePosition,
}: PaneWidthEffectProps) => {
  const setPaneWidth = useSetAtomFamilyState(
    paneWidthFamilyState,
    panePosition,
  );

  // A layout effect measures before the first paint, so the page never renders for the wrong width
  useLayoutEffect(() => {
    const paneElement = paneRef.current;

    if (!isDefined(paneElement)) {
      return;
    }

    const measurePaneWidth = () =>
      setPaneWidth(paneElement.getBoundingClientRect().width / getUiZoom());

    measurePaneWidth();

    const resizeObserver = new ResizeObserver(measurePaneWidth);

    resizeObserver.observe(paneElement);

    return () => resizeObserver.disconnect();
  }, [paneRef, setPaneWidth]);

  return null;
};
