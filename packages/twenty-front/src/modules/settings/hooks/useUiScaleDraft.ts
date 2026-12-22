import { type RefObject, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type SliderRootProps } from 'twenty-ui/primitives/input';
import { useDebouncedCallback } from 'use-debounce';

import { getUiZoom } from '@/ui/theme/utils/getUiZoom';

const KEYBOARD_COMMIT_DELAY_MS = 300;

type SliderChangeEventDetails = Parameters<
  NonNullable<SliderRootProps<number>['onValueChange']>
>[1];

type SliderCommitEventDetails = Parameters<
  NonNullable<SliderRootProps<number>['onValueCommitted']>
>[1];

type DragPlacement = {
  triggerRect: DOMRect;
  zoom: number;
};

type UseUiScaleDraftArgs = {
  triggerRef: RefObject<HTMLElement | null>;
  onPercentageChange: (percentage: number) => void;
};

export const useUiScaleDraft = ({
  triggerRef,
  onPercentageChange,
}: UseUiScaleDraftArgs) => {
  const [draftPercentage, setDraftPercentage] = useState<number | null>(null);
  // Previewing moves and resizes the page, so the panel holds still under the pointer until release
  const [dragPlacement, setDragPlacement] = useState<DragPlacement | null>(
    null,
  );

  const clearDraft = () => {
    setDraftPercentage(null);
    setDragPlacement(null);
  };

  const commitPercentage = useDebouncedCallback((newPercentage: number) => {
    onPercentageChange(newPercentage);
    clearDraft();
  }, KEYBOARD_COMMIT_DELAY_MS);

  const changeDraft = (
    newPercentage: number,
    { reason }: SliderChangeEventDetails,
  ) => {
    if (reason !== 'keyboard') {
      commitPercentage.cancel();

      if (!isDefined(dragPlacement) && isDefined(triggerRef.current)) {
        setDragPlacement({
          triggerRect: triggerRef.current.getBoundingClientRect(),
          zoom: getUiZoom(),
        });
      }
    }

    setDraftPercentage(newPercentage);
  };

  const commitDraft = (
    newPercentage: number,
    { reason }: SliderCommitEventDetails,
  ) => {
    commitPercentage(newPercentage);

    if (reason !== 'keyboard') {
      commitPercentage.flush();
    }
  };

  const flushDraft = () => {
    commitPercentage.flush();
    clearDraft();
  };

  const discardDraft = () => {
    commitPercentage.cancel();
    clearDraft();
  };

  return {
    draftPercentage,
    dragPlacement,
    changeDraft,
    commitDraft,
    flushDraft,
    discardDraft,
  };
};
