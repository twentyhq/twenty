import { type DragEvent, type ReactNode, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { AdvancedTextEditorDragPreview } from '@/advanced-text-editor/components/AdvancedTextEditorDragPreview';
import { ADVANCED_TEXT_EDITOR_EXTERNAL_DRAG_MIME_TYPE } from '@/advanced-text-editor/constants/AdvancedTextEditorExternalDragMimeType';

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
    event.dataTransfer.setData(
      ADVANCED_TEXT_EDITOR_EXTERNAL_DRAG_MIME_TYPE,
      text,
    );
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
