import { type DragEvent, type ReactNode, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { AdvancedTextEditorDragPreview } from '@/advanced-text-editor/components/AdvancedTextEditorDragPreview';
import { EMAIL_HTML_INSERT_DRAG_MIME_TYPE } from '@/activities/emails/editor/constants/EmailHtmlInsertDragMimeType';

type EmailHtmlDraggableInsertItemProps = {
  text: string;
  Icon: IconComponent;
  label: string;
  children: ReactNode;
};

export const EmailHtmlDraggableInsertItem = ({
  text,
  Icon,
  label,
  children,
}: EmailHtmlDraggableInsertItemProps) => {
  const dragPreviewRef = useRef<HTMLDivElement>(null);

  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    event.dataTransfer.setData(EMAIL_HTML_INSERT_DRAG_MIME_TYPE, text);
    event.dataTransfer.effectAllowed = 'copy';

    if (isDefined(dragPreviewRef.current)) {
      event.dataTransfer.setDragImage(
        dragPreviewRef.current,
        0,
        dragPreviewRef.current.offsetHeight / 2,
      );
    }
  };

  return (
    <div draggable onDragStart={handleDragStart}>
      {children}
      <AdvancedTextEditorDragPreview
        ref={dragPreviewRef}
        isInsertion
        Icon={Icon}
        label={label}
      />
    </div>
  );
};
