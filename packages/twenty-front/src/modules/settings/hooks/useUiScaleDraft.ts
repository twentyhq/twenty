import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type SliderRootProps } from 'twenty-ui/primitives/input';
import { useDebouncedCallback } from 'use-debounce';

const KEYBOARD_COMMIT_DELAY_MS = 300;

type SliderChangeEventDetails = Parameters<
  NonNullable<SliderRootProps<number>['onValueChange']>
>[1];

type SliderCommitEventDetails = Parameters<
  NonNullable<SliderRootProps<number>['onValueCommitted']>
>[1];

type UiScaleDraft = {
  percentage: number;
  source: 'keyboard' | 'mouse' | 'touch';
};

export const useUiScaleDraft = (
  onPercentageChange: (percentage: number) => void,
) => {
  const [draft, setDraft] = useState<UiScaleDraft | null>(null);

  const commitPercentage = useDebouncedCallback((newPercentage: number) => {
    onPercentageChange(newPercentage);
    setDraft(null);
  }, KEYBOARD_COMMIT_DELAY_MS);

  useEffect(() => () => void commitPercentage.flush(), [commitPercentage]);

  const changeDraft = (
    percentage: number,
    { reason }: SliderChangeEventDetails,
  ) => {
    if (reason === 'keyboard') {
      setDraft({ percentage, source: 'keyboard' });
      return;
    }

    commitPercentage.cancel();
    setDraft({ percentage, source: 'touch' });
  };

  const commitDraft = (
    percentage: number,
    { reason }: SliderCommitEventDetails,
  ) => {
    commitPercentage(percentage);

    if (reason !== 'keyboard') {
      commitPercentage.flush();
    }
  };

  const discardDraft = () => {
    commitPercentage.cancel();
    setDraft(null);
  };

  const changeDraftWithMouse = (percentage: number) =>
    setDraft({ percentage, source: 'mouse' });

  const flushPendingCommit = () => void commitPercentage.flush();

  const commitMouseDraft = () => {
    if (isDefined(draft)) {
      commitPercentage(draft.percentage);
      commitPercentage.flush();
    }
  };

  return {
    draft,
    changeDraft,
    commitDraft,
    discardDraft,
    changeDraftWithMouse,
    flushPendingCommit,
    commitMouseDraft,
  };
};
