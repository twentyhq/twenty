import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';

import { dispatchMetadataOperationBrowserEvent } from '@/browser-event/utils/dispatchMetadataOperationBrowserEvent';
import { useOnFrontComponentUpdated } from '@/front-components/hooks/useOnFrontComponentUpdated';
import { requiredQueryListenersState } from '@/sse-db-event/states/requiredQueryListenersState';

const mockUpdateQuery = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ cache: { updateQuery: mockUpdateQuery } }),
}));

describe('useOnFrontComponentUpdated', () => {
  it('updates the matching component from a broadcast without registering a stream query', () => {
    const store = createStore();

    renderHook(
      () => {
        useOnFrontComponentUpdated({ frontComponentId: 'first' });
        useOnFrontComponentUpdated({ frontComponentId: 'second' });
      },
      {
        wrapper: ({ children }) => (
          <Provider store={store}>{children}</Provider>
        ),
      },
    );

    expect(store.get(requiredQueryListenersState.atom)).toEqual([]);

    dispatchMetadataOperationBrowserEvent({
      metadataName: 'frontComponent',
      operation: { type: 'update', updatedRecord: { id: 'second' } },
    });

    expect(mockUpdateQuery).toHaveBeenCalledTimes(1);
    expect(mockUpdateQuery).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: 'second' } }),
      expect.any(Function),
    );
  });
});
