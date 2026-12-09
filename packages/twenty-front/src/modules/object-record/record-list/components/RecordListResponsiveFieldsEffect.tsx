import { recordListRowWidthComponentState } from '@/object-record/record-list/states/recordListRowWidthComponentState';
import { isResizablePanelDraggingState } from '@/ui/layout/resizable-panel/states/isResizablePanelDraggingState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

type RecordListResponsiveFieldsEffectProps = {
  containerElement: HTMLElement | null;
};

// Takes the element, not a ref: a parent's ref is still null in its children's layout effects on mount.
export const RecordListResponsiveFieldsEffect = ({
  containerElement,
}: RecordListResponsiveFieldsEffectProps) => {
  const setRecordListRowWidth = useSetAtomComponentState(
    recordListRowWidthComponentState,
  );

  const isResizablePanelDragging = useAtomStateValue(
    isResizablePanelDraggingState,
  );

  useLayoutEffect(() => {
    if (!isDefined(containerElement) || isResizablePanelDragging) {
      return;
    }

    // Measure the content box: clientWidth includes padding the rows never get.
    const updateDisplayedFields = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(containerElement);

      setRecordListRowWidth(
        containerElement.clientWidth -
          parseFloat(paddingLeft) -
          parseFloat(paddingRight),
      );
    };

    updateDisplayedFields();

    const resizeObserver = new ResizeObserver(updateDisplayedFields);

    resizeObserver.observe(containerElement);

    return () => resizeObserver.disconnect();
  }, [containerElement, isResizablePanelDragging, setRecordListRowWidth]);

  return null;
};
