import { recordTableWidthComponentState } from '@/object-record/record-table/states/recordTableWidthComponentState';
import { resizablePanelWidthChangeSourcesState } from '@/ui/layout/resizable-panel/states/resizablePanelWidthChangeSourcesState';
import { useScrollWrapperHTMLElement } from '@/ui/utilities/scroll/hooks/useScrollWrapperHTMLElement';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import { useEffect } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const RecordTableWidthEffect = () => {
  const setRecordTableWidth = useSetAtomComponentState(
    recordTableWidthComponentState,
  );

  const isResizablePanelWidthChanging = isNonEmptyArray(
    useAtomStateValue(resizablePanelWidthChangeSourcesState),
  );

  const { scrollWrapperHTMLElement } = useScrollWrapperHTMLElement();

  useEffect(() => {
    const tableWidth = scrollWrapperHTMLElement?.clientWidth ?? 0;

    if (!isResizablePanelWidthChanging) {
      if (tableWidth > 0) {
        setRecordTableWidth(tableWidth);
      }

      const tableResizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.target === scrollWrapperHTMLElement) {
            const newWidth = scrollWrapperHTMLElement.clientWidth;
            setRecordTableWidth(newWidth);
          }
        }
      });

      if (isDefined(scrollWrapperHTMLElement)) {
        tableResizeObserver.observe(scrollWrapperHTMLElement);
      }

      return () => {
        tableResizeObserver.disconnect();
      };
    }
  }, [
    setRecordTableWidth,
    scrollWrapperHTMLElement,
    isResizablePanelWidthChanging,
  ]);

  return null;
};
