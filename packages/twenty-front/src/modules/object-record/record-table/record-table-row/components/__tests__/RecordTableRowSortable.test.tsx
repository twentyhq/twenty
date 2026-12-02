import { DragDropManager } from '@dnd-kit/dom';
import { DragDropProvider } from '@dnd-kit/react';
import { render, screen } from '@testing-library/react';
import { useState } from 'react';

import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';

const RecordTableRowWithSortable = () => {
  const [rowElement, setRowElement] = useState<HTMLDivElement | null>(null);

  return (
    <div data-testid="row" ref={setRowElement}>
      <RecordTableRowSortable
        recordId="record-id"
        index={0}
        droppableId="droppable-id"
        rowElement={rowElement}
        handleElement={null}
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
