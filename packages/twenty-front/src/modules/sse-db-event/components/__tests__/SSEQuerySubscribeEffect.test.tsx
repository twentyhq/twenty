import { act, render } from '@testing-library/react';
import { createStore, Provider } from 'jotai';

import { SSEQuerySubscribeEffect } from '@/sse-db-event/components/SSEQuerySubscribeEffect';
import { activeQueryListenersState } from '@/sse-db-event/states/activeQueryListenersState';
import { requiredQueryListenersState } from '@/sse-db-event/states/requiredQueryListenersState';
import { shouldDestroyEventStreamState } from '@/sse-db-event/states/shouldDestroyEventStreamState';
import { sseEventStreamIdState } from '@/sse-db-event/states/sseEventStreamIdState';
import { sseEventStreamReadyState } from '@/sse-db-event/states/sseEventStreamReadyState';
import { type UpdateEventStreamQueriesInput } from '~/generated-metadata/graphql';

const mockSentMutations: {
  input: UpdateEventStreamQueriesInput;
  resolve: (success?: boolean) => void;
}[] = [];

const mockUpdateEventStreamQueries = ({
  variables,
}: {
  variables: { input: UpdateEventStreamQueriesInput };
}) =>
  new Promise((resolve) => {
    mockSentMutations.push({
      input: variables.input,
      resolve: (success = true) =>
        resolve({ data: { updateEventStreamQueries: success } }),
    });
  });

jest.mock('@apollo/client/react', () => ({
  useMutation: () => [mockUpdateEventStreamQueries],
}));

const buildQueryListener = (queryId: string) => ({
  queryId,
  operationSignature: { objectNameSingular: 'workflowRun', variables: {} },
});

const setup = (...active: string[]) => {
  const store = createStore();
  const listeners = active.map(buildQueryListener);

  store.set(sseEventStreamIdState.atom, 'event-stream-1');
  store.set(sseEventStreamReadyState.atom, true);
  store.set(requiredQueryListenersState.atom, listeners);
  store.set(activeQueryListenersState.atom, listeners);

  render(
    <Provider store={store}>
      <SSEQuerySubscribeEffect />
    </Provider>,
  );

  return {
    store,
    setRequired: (...ids: string[]) =>
      act(async () =>
        store.set(
          requiredQueryListenersState.atom,
          ids.map(buildQueryListener),
        ),
      ),
    activeIds: () =>
      store.get(activeQueryListenersState.atom).map(({ queryId }) => queryId),
  };
};

describe('SSEQuerySubscribeEffect', () => {
  beforeEach(() => {
    mockSentMutations.length = 0;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('batches only pending listeners and activates them after acknowledgement', async () => {
    const { setRequired, activeIds } = setup('existing');

    await setRequired('existing', 'table', 'panel');

    expect(mockSentMutations.map(({ input }) => input)).toEqual([
      {
        eventStreamId: 'event-stream-1',
        queriesToAdd: ['table', 'panel'].map(buildQueryListener),
        queryIdsToRemove: [],
      },
    ]);
    expect(activeIds()).toEqual(['existing']);

    await act(async () => mockSentMutations[0].resolve());

    expect(activeIds()).toEqual(['existing', 'table', 'panel']);
  });

  it('registers new listeners as soon as the previous registration settles', async () => {
    const { setRequired } = setup();

    await setRequired('table');
    await setRequired('table', 'panel');

    expect(mockSentMutations).toHaveLength(1);

    await act(async () => mockSentMutations[0].resolve());

    expect(mockSentMutations[1].input.queriesToAdd).toEqual([
      buildQueryListener('panel'),
    ]);
  });

  it('batches removals after the in-flight registration settles', async () => {
    const { setRequired, activeIds } = setup('closed-panel', 'closed-table');

    await setRequired('opened-panel');
    await act(async () => {
      jest.advanceTimersByTime(200);
    });

    expect(mockSentMutations).toHaveLength(1);

    await act(async () => mockSentMutations[0].resolve());

    expect(mockSentMutations[1].input.queryIdsToRemove).toEqual([
      'closed-panel',
      'closed-table',
    ]);

    await act(async () => mockSentMutations[1].resolve());

    expect(activeIds()).toEqual(['opened-panel']);
  });

  it('registers immediately on a replacement stream and ignores the old response', async () => {
    const { store, setRequired, activeIds } = setup();

    await setRequired('table');
    await act(async () =>
      store.set(sseEventStreamIdState.atom, 'event-stream-2'),
    );

    expect(mockSentMutations[1].input.eventStreamId).toBe('event-stream-2');

    await act(async () => mockSentMutations[0].resolve());

    expect(activeIds()).toEqual([]);

    await act(async () => mockSentMutations[1].resolve());

    expect(activeIds()).toEqual(['table']);
  });

  it('drops queued work and restarts an expired stream without activating the batch', async () => {
    const { store, setRequired, activeIds } = setup();

    await setRequired('panel');
    await setRequired('panel', 'table');
    await act(async () => mockSentMutations[0].resolve(false));

    expect(mockSentMutations).toHaveLength(1);
    expect(store.get(shouldDestroyEventStreamState.atom)).toBe(true);
    expect(activeIds()).toEqual([]);
  });
});
