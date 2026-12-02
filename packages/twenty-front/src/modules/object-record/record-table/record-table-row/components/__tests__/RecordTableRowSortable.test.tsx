import { DragDropManager } from '@dnd-kit/dom';
import { DragDropProvider } from '@dnd-kit/react';
import { render, screen } from '@testing-library/react';
import { useRef } from 'react';

import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';

const RecordTableRowWithSortable = () => {
  const rowElementRef = useRef<HTMLDivElement>(null);
  const handleElementRef = useRef<Element>(null);

  return (
    <div data-testid="row" ref={rowElementRef}>
      <RecordTableRowSortable
        recordId="record-id"
        index={0}
        droppableId="droppable-id"
        rowElementRef={rowElementRef}
        handleElementRef={handleElementRef}
      />
    </div>
  );
};

describe('RecordTableRowSortable', () => {
  it('registers the row it is rendered in as a drop target on mount', () => {
    const manager = new DragDropManager();

    render(
      <DragDropProvider manager={manager}>
        <RecordTableRowWithSortable />
      </DragDropProvider>,
    );

    const droppableElements = Array.from(manager.registry.droppables).map(
      (droppable) => droppable.element,
    );

    expect(droppableElements).toEqual([screen.getByTestId('row')]);
  });
});
