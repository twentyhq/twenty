import { ApolloLink } from '@apollo/client';
import { MockedProvider } from '@apollo/client/testing/react';
import { act, render } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { Observable } from 'rxjs';

import { SSEQuerySubscribeEffect } from '@/sse-db-event/components/SSEQuerySubscribeEffect';
import { activeQueryListenersState } from '@/sse-db-event/states/activeQueryListenersState';
import { requiredQueryListenersState } from '@/sse-db-event/states/requiredQueryListenersState';
import { shouldDestroyEventStreamState } from '@/sse-db-event/states/shouldDestroyEventStreamState';
import { sseEventStreamIdState } from '@/sse-db-event/states/sseEventStreamIdState';
import { sseEventStreamReadyState } from '@/sse-db-event/states/sseEventStreamReadyState';
import { type WorkspaceEventStreamQueryChangesInput } from '~/generated-metadata/graphql';

const requests: {
  input: WorkspaceEventStreamQueryChangesInput;
  resolve: (success?: boolean) => void;
}[] = [];

const link = new ApolloLink(
  ({ variables }) =>
    new Observable((observer) => {
      requests.push({
        input: variables.input,
        resolve: (success = true) => {
          observer.next({ data: { updateEventStreamQueries: success } });
          observer.complete();
        },
      });
    }),
);

const buildQueryListener = (queryId: string) => ({
  queryId,
  operationSignature: { objectNameSingular: 'workflowRun', variables: {} },
});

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
      <MockedProvider link={link}>
        <SSEQuerySubscribeEffect />
      </MockedProvider>
    </Provider>,
  );

  return { store };
};

describe('SSEQuerySubscribeEffect', () => {
  beforeEach(() => {
    requests.length = 0;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('batches pending registrations and waits for acknowledgement', async () => {
    const { store } = setup();
    const first = ['record-table', 'panel'].map(buildQueryListener);
    const next = buildQueryListener('workflow-run');

    await act(async () => store.set(requiredQueryListenersState.atom, first));
    await act(async () =>
      store.set(requiredQueryListenersState.atom, [...first, next]),
    );

    expect(requests).toHaveLength(1);
    expect(requests[0].input.queriesToAdd).toEqual(first);
    expect(store.get(activeQueryListenersState.atom)).toEqual([]);

    await act(async () => requests[0].resolve());

    expect(requests[1].input.queriesToAdd).toEqual([next]);
    await act(async () => requests[1].resolve());
    expect(store.get(activeQueryListenersState.atom)).toEqual([...first, next]);
  });

  it('should wait for an in-flight registration before removing a listener', async () => {
    const closedIds = ['closed-panel', 'closed-table'];
    const { store } = setup({
      queryListeners: closedIds.map(buildQueryListener),
    });
    const opened = [buildQueryListener('opened-panel')];

    await act(async () => store.set(requiredQueryListenersState.atom, opened));
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(requests).toHaveLength(1);

    await act(async () => requests[0].resolve());
    expect(requests[1].input.queryIdsToRemove).toEqual(closedIds);
    await act(async () => requests[1].resolve());
    expect(store.get(activeQueryListenersState.atom)).toEqual(opened);
  });

  it('should register listeners on a new stream while a request to the previous one is still pending', async () => {
    const { store } = setup();

    await act(async () =>
      store.set(requiredQueryListenersState.atom, [
        buildQueryListener('record-table'),
      ]),
    );

    await act(async () =>
      store.set(sseEventStreamIdState.atom, 'event-stream-2'),
    );

    expect(requests[1].input.eventStreamId).toBe('event-stream-2');
    await act(async () => requests[0].resolve());
    expect(store.get(activeQueryListenersState.atom)).toEqual([]);
    await act(async () => requests[1].resolve());
    expect(store.get(activeQueryListenersState.atom)).toEqual([
      buildQueryListener('record-table'),
    ]);
  });

  it('drops queued work and restarts an expired stream', async () => {
    const { store } = setup();
    const panel = buildQueryListener('panel');

    await act(async () => store.set(requiredQueryListenersState.atom, [panel]));
    await act(async () =>
      store.set(requiredQueryListenersState.atom, [
        panel,
        buildQueryListener('table'),
      ]),
    );
    await act(async () => requests[0].resolve(false));

    expect(requests).toHaveLength(1);
    expect(store.get(shouldDestroyEventStreamState.atom)).toBe(true);
    expect(store.get(activeQueryListenersState.atom)).toEqual([]);
  });
});
