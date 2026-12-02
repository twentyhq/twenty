import { MockedProvider } from '@apollo/client/testing/react';
import { DragDropManager } from '@dnd-kit/dom';
import { DragDropProvider } from '@dnd-kit/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { RecordTableComponentInstance } from '@/object-record/record-table/components/RecordTableComponentInstance';
import { RecordTableContextProvider } from '@/object-record/record-table/components/RecordTableContextProvider';
import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const RECORD_TABLE_ID = 'record-table-id';
const RECORD_ID = 'record-id';

describe('RecordTableRowSortable', () => {
  it('registers its row as a drop target on mount', () => {
    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );

    const manager = new DragDropManager();

    render(
      <JotaiProvider store={jotaiStore}>
        <MockedProvider>
          <RecordComponentInstanceContextsWrapper
            componentInstanceId={RECORD_TABLE_ID}
          >
            <RecordTableComponentInstance recordTableId={RECORD_TABLE_ID}>
              <RecordTableContextProvider
                recordTableId={RECORD_TABLE_ID}
                viewBarId="view-bar-id"
                objectNameSingular={StandardObjectNameSingular.Person}
                onRecordIdentifierClick={() => {}}
              >
                <DragDropProvider manager={manager}>
                  <RecordTableRowSortable
                    recordId={RECORD_ID}
                    index={0}
                    droppableId="droppable-id"
                  >
                    <div />
                  </RecordTableRowSortable>
                </DragDropProvider>
              </RecordTableContextProvider>
            </RecordTableComponentInstance>
          </RecordComponentInstanceContextsWrapper>
        </MockedProvider>
      </JotaiProvider>,
    );

    const droppableElements = Array.from(manager.registry.droppables).map(
      (droppable) => droppable.element,
    );

    expect(droppableElements).toEqual([
      screen.getByTestId(`row-id-${RECORD_ID}`),
    ]);
  });
});
