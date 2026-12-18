import { renderHook } from '@testing-library/react';

import { dispatchMetadataOperationBrowserEvent } from '@/browser-event/utils/dispatchMetadataOperationBrowserEvent';
import { useOnFrontComponentUpdated } from '@/front-components/hooks/useOnFrontComponentUpdated';
import { useListenToEventsForQuery } from '@/sse-db-event/hooks/useListenToEventsForQuery';

jest.mock('@/sse-db-event/hooks/useListenToEventsForQuery');

const mockUpdateQuery = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ cache: { updateQuery: mockUpdateQuery } }),
}));

describe('useOnFrontComponentUpdated', () => {
  it('updates only the matching component without registering a stream query', () => {
    renderHook(() => {
      useOnFrontComponentUpdated({ frontComponentId: 'first' });
      useOnFrontComponentUpdated({ frontComponentId: 'second' });
    });

    dispatchMetadataOperationBrowserEvent({
      metadataName: 'frontComponent',
      operation: { type: 'update', updatedRecord: { id: 'second' } },
    });

    expect(useListenToEventsForQuery).not.toHaveBeenCalled();
    expect(mockUpdateQuery).toHaveBeenCalledTimes(1);
    expect(mockUpdateQuery).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: 'second' } }),
      expect.any(Function),
    );
  });
});
