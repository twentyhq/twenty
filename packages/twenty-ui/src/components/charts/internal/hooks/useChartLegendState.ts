import { useState } from 'react';

export const useChartLegendState = ({
  itemIds,
  isInteractive,
}: {
  itemIds: string[];
  isInteractive: boolean;
}) => {
  const [storedHiddenIds, setStoredHiddenIds] = useState<string[]>([]);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const hasStaleIds = storedHiddenIds.some((id) => !itemIds.includes(id));
  const hiddenIds = !isInteractive || hasStaleIds ? [] : storedHiddenIds;

  const toggle = (itemId: string) => {
    if (!isInteractive) {
      return;
    }

    if (hiddenIds.includes(itemId)) {
      setStoredHiddenIds(hiddenIds.filter((id) => id !== itemId));
      return;
    }

    if (itemIds.length - hiddenIds.length <= 1) {
      return;
    }

    setStoredHiddenIds([...hiddenIds, itemId]);
  };

  const highlight = (itemId: string | null) => {
    if (isInteractive) {
      setHighlightedId(itemId);
    }
  };

  return {
    hiddenIds,
    highlightedId: isInteractive ? highlightedId : null,
    toggle,
    highlight,
  };
};
