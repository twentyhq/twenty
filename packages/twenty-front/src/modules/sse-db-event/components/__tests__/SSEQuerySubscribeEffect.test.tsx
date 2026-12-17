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

const flushAfter = async (callback: () => void = () => {}) => {
  await act(async () => {
    callback();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

const setup = ({
  queryListeners = [],
}: {
  queryListeners?: ReturnType<typeof buildQueryListener>[];
} = {}) => {
  const store = createStore();

  store.set(sseEventStreamIdState.atom, 'event-stream-1');
  store.set(sseEventStreamReadyState.atom, true);
  store.set(requiredQueryListenersState.atom, queryListeners);
  store.set(activeQueryListenersState.atom, queryListeners);

  render(
    <Provider store={store}>
      <SSEQuerySubscribeEffect />
    </Provider>,
  );

  return { store };
};

describe('SSEQuerySubscribeEffect', () => {
  beforeEach(() => {
    mockSentMutations.length = 0;
  });

  it('registers pending listeners in a single request and keeps existing listeners', async () => {
    const existing = buildQueryListener('existing');
    const additions = [
      buildQueryListener('table'),
      buildQueryListener('panel'),
    ];
    const { store } = setup({ queryListeners: [existing] });

    await flushAfter(() =>
      store.set(requiredQueryListenersState.atom, [existing, ...additions]),
    );

    expect(mockSentMutations.map(({ input }) => input)).toEqual([
      {
        eventStreamId: 'event-stream-1',
        queriesToAdd: additions,
        queryIdsToRemove: [],
      },
    ]);
    expect(store.get(activeQueryListenersState.atom)).toEqual([existing]);

    await flushAfter(() => mockSentMutations[0].resolve());

    expect(store.get(activeQueryListenersState.atom)).toEqual([
      existing,
      ...additions,
    ]);
  });

  it('registers new listeners as soon as the previous registration settles', async () => {
    const { store } = setup();
    const first = buildQueryListener('record-table');
    const second = buildQueryListener('workflow-run');

    await flushAfter(() =>
      store.set(requiredQueryListenersState.atom, [first]),
    );
    await flushAfter(() =>
      store.set(requiredQueryListenersState.atom, [first, second]),
    );

    expect(mockSentMutations).toHaveLength(1);

    await flushAfter(() => mockSentMutations[0].resolve());

    expect(mockSentMutations.map(({ input }) => input.queriesToAdd)).toEqual([
      [first],
      [second],
    ]);

    await flushAfter(() => mockSentMutations[1].resolve());

    expect(store.get(activeQueryListenersState.atom)).toEqual([first, second]);
  });

  it('batches removals after the in-flight registration settles', async () => {
    const { store } = setup({
      queryListeners: [
        buildQueryListener('closed-panel'),
        buildQueryListener('closed-table'),
      ],
    });
    const openedPanel = buildQueryListener('opened-panel');

    await flushAfter(() =>
      store.set(requiredQueryListenersState.atom, [openedPanel]),
    );

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 250));
    });

    expect(mockSentMutations).toHaveLength(1);

    await flushAfter(() => mockSentMutations[0].resolve());

    expect(mockSentMutations[1].input).toEqual({
      eventStreamId: 'event-stream-1',
      queriesToAdd: [],
      queryIdsToRemove: ['closed-panel', 'closed-table'],
    });

    await flushAfter(() => mockSentMutations[1].resolve());

    expect(store.get(activeQueryListenersState.atom)).toEqual([openedPanel]);
  });

  it('registers listeners on a replacement stream and ignores the old response', async () => {
    const { store } = setup();
    const listener = buildQueryListener('record-table');

    await flushAfter(() =>
      store.set(requiredQueryListenersState.atom, [listener]),
    );
    await flushAfter(() =>
      store.set(sseEventStreamIdState.atom, 'event-stream-2'),
    );

    expect(mockSentMutations.map(({ input }) => input.eventStreamId)).toEqual([
      'event-stream-1',
      'event-stream-2',
    ]);

    await flushAfter(() => mockSentMutations[0].resolve());

    expect(store.get(activeQueryListenersState.atom)).toEqual([]);

    await flushAfter(() => mockSentMutations[1].resolve());

    expect(store.get(activeQueryListenersState.atom)).toEqual([listener]);
  });

  it('restarts an expired stream without marking the batch active', async () => {
    const { store } = setup();

    await flushAfter(() =>
      store.set(requiredQueryListenersState.atom, [
        buildQueryListener('panel'),
      ]),
    );
    await flushAfter(() => mockSentMutations[0].resolve(false));

    expect(store.get(shouldDestroyEventStreamState.atom)).toBe(true);
    expect(store.get(activeQueryListenersState.atom)).toEqual([]);
  });
});
