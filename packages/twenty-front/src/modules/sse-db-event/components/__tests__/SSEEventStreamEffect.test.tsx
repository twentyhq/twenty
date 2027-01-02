import { MockedProvider } from '@apollo/client/testing/react';
import { act, render } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { type Client } from 'graphql-sse';
import { createStore, Provider } from 'jotai';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { currentUserState } from '@/auth/states/currentUserState';
import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { returnToPathState } from '@/auth/states/returnToPathState';
import { rotateSessionGeneration } from '@/auth/utils/rotateSessionGeneration';
import { SSEEventStreamEffect } from '@/sse-db-event/components/SSEEventStreamEffect';
import { SSE_EVENT_STREAM_MIN_STABLE_LIFETIME_IN_MS } from '@/sse-db-event/constants/SseEventStreamMinStableLifetimeInMs';
import { shouldDestroyEventStreamState } from '@/sse-db-event/states/shouldDestroyEventStreamState';
import { sseClientState } from '@/sse-db-event/states/sseClientState';
import { mockedUserData } from '~/testing/mock-data/users';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';

const TEN_MINUTES_IN_MS = 10 * 60 * 1_000;

const UNAUTHENTICATED_ERROR = new GraphQLError('Missing authentication token', {
  extensions: { code: 'UNAUTHENTICATED', subCode: 'UNAUTHENTICATED' },
});

const SESSION_SUPERSEDED_ERROR = new GraphQLError(
  'Session was replaced by a newer sign-in.',
  {
    extensions: { code: 'UNAUTHENTICATED', subCode: 'SESSION_SUPERSEDED' },
  },
);

const FORBIDDEN_ERROR = new GraphQLError('Forbidden', {
  extensions: { code: 'FORBIDDEN' },
});

type EventStreamSink = {
  next: (result: { data?: null; errors?: GraphQLError[] }) => void;
  complete: () => void;
};
type Respond = (sink: EventStreamSink) => void;

const respondWithError =
  (error: GraphQLError): Respond =>
  (sink) => {
    sink.next({ errors: [error] });
    sink.complete();
  };

const CurrentPath = () => (
  <div data-testid="path">{useLocation().pathname}</div>
);

const setup = ({ respond }: { respond?: Respond }) => {
  const store = createStore();
  const sinks: EventStreamSink[] = [];

  const sseClient: Client = {
    subscribe: (_request, sink) => {
      sinks.push(sink);

      if (isDefined(respond)) {
        setTimeout(() => respond(sink), 10);
      }

      return () => {};
    },
    iterate: async function* () {},
    dispose: jest.fn(),
  };

  rotateSessionGeneration();
  store.set(isCookieAuthActiveState.atom, true);
  store.set(currentUserState.atom, mockedUserData);
  store.set(isMinimalMetadataReadyState.atom, true);
  store.set(sseClientState.atom, sseClient);
  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestEnrichedObjectMetadataItemsMock(),
  );

  const { getByTestId } = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/objects/companies?viewId=1']}>
        <MockedProvider>
          <SSEEventStreamEffect />
        </MockedProvider>
        <CurrentPath />
      </MemoryRouter>
    </Provider>,
  );

  return {
    store,
    sinks,
    getPath: () => getByTestId('path').textContent,
  };
};

const advance = async (durationInMs: number) => {
  for (let elapsed = 0; elapsed < durationInMs; elapsed += 1_000) {
    await act(() => jest.advanceTimersByTimeAsync(1_000));
  }
};

describe('SSEEventStreamEffect', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should sign out instead of recreating the stream when the session is gone', async () => {
    const { store, sinks, getPath } = setup({
      respond: respondWithError(UNAUTHENTICATED_ERROR),
    });

    await advance(TEN_MINUTES_IN_MS);

    expect(sinks).toHaveLength(1);
    expect(store.get(isCookieAuthActiveState.atom)).toBe(false);
    expect(store.get(currentUserState.atom)).toBeNull();
    expect(store.get(returnToPathState.atom)).toBe(
      '/objects/companies?viewId=1',
    );
    expect(getPath()).toBe(AppPath.SignInUp);
  });

  it('should stay signed in when the rejected stream belongs to a previous session', async () => {
    const { store, sinks } = setup({});

    rotateSessionGeneration();
    await act(async () => respondWithError(UNAUTHENTICATED_ERROR)(sinks[0]));
    await advance(1_000);

    expect(store.get(isCookieAuthActiveState.atom)).toBe(true);
    expect(sinks).toHaveLength(2);
  });

  it('should stay signed in when a newer sign-in superseded the session', async () => {
    const { store, sinks } = setup({});

    await act(async () => respondWithError(SESSION_SUPERSEDED_ERROR)(sinks[0]));
    await advance(1_000);

    expect(store.get(isCookieAuthActiveState.atom)).toBe(true);
    expect(sinks).toHaveLength(2);
  });

  it.each<[string, Respond]>([
    ['keeps returning an error', respondWithError(FORBIDDEN_ERROR)],
    ['completes immediately', (sink) => sink.complete()],
    [
      'completes right after its first event',
      (sink) => {
        sink.next({ data: null });
        sink.complete();
      },
    ],
  ])('should back off when the stream %s', async (_, respond) => {
    const { store, sinks } = setup({ respond });

    await advance(TEN_MINUTES_IN_MS);

    expect(store.get(isCookieAuthActiveState.atom)).toBe(true);
    expect(sinks.length).toBeGreaterThan(5);
    expect(sinks.length).toBeLessThan(20);
  });

  it('should immediately replace a stream that had been stable', async () => {
    const { sinks } = setup({});

    await advance(SSE_EVENT_STREAM_MIN_STABLE_LIFETIME_IN_MS);
    await act(async () => sinks[0].complete());

    expect(sinks).toHaveLength(2);
  });

  it('should recreate the stream when the shared client reconnects during the delay', async () => {
    const { store, sinks } = setup({});

    await act(async () => sinks[0].complete());
    await act(async () => store.set(shouldDestroyEventStreamState.atom, true));
    await advance(1_000);

    expect(sinks).toHaveLength(2);
    expect(store.get(shouldDestroyEventStreamState.atom)).toBe(false);
  });

  it('should ignore an error from a stream that was already replaced', async () => {
    const { store, sinks } = setup({});

    await act(async () => sinks[0].complete());
    await advance(1_000);
    await act(async () => sinks[0].next({ errors: [UNAUTHENTICATED_ERROR] }));
    await advance(5_000);

    expect(store.get(isCookieAuthActiveState.atom)).toBe(true);
    expect(sinks).toHaveLength(2);
  });

  it('should not carry the delay over to the next session', async () => {
    const { store, sinks } = setup({});

    for (const delayInMs of [1_000, 2_000, 4_000, 8_000]) {
      await act(async () => sinks[sinks.length - 1].complete());
      await advance(delayInMs);
    }
    await act(async () => sinks[sinks.length - 1].complete());
    const streamCount = sinks.length;

    await act(async () => store.set(isCookieAuthActiveState.atom, false));
    await act(async () => store.set(isCookieAuthActiveState.atom, true));

    expect(sinks).toHaveLength(streamCount + 1);
  });
});
