import { type FocusEvent, type PointerEvent, useState } from 'react';

const getPreviewId = (target: EventTarget | null) =>
  target instanceof Element
    ? target.closest<HTMLElement>(
        '[data-agent-preview-id]:not([aria-disabled="true"]):not(:disabled)',
      )?.dataset.agentPreviewId
    : undefined;

export const useAgentPickerPreview = () => {
  const [previewId, setPreviewId] = useState<string>();
  const clearPreview = () => setPreviewId(undefined);
  const previewEvents = {
    onPointerMove: (event: PointerEvent) =>
      setPreviewId(
        event.pointerType === 'touch' ? undefined : getPreviewId(event.target),
      ),
    onPointerLeave: clearPreview,
    onFocus: (event: FocusEvent) => setPreviewId(getPreviewId(event.target)),
    onBlur: clearPreview,
  };
  return { previewId, previewEvents };
};
