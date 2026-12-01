import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useOptimisticWorkspaceUpdate } from '@/settings/workspace/hooks/useOptimisticWorkspaceUpdate';
import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const mockUpdateWorkspace = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useMutation: () => [mockUpdateWorkspace],
}));

jest.mock('~/utils/logError', () => ({ logError: jest.fn() }));

const renderOptimisticUpdate = () => {
  const store = createStore();

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    accentColor: 'blue',
    uiScale: 'Normal',
  });

  const { result } = renderHook(() => useOptimisticWorkspaceUpdate(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>{children}</JotaiProvider>
    ),
  });

  return {
    store,
    updateWorkspaceOptimistically: result.current.updateWorkspaceOptimistically,
  };
};

const pendingSave = () => {
  let settle: { resolve: () => void; reject: () => void } = {
    resolve: () => {},
    reject: () => {},
  };

  mockUpdateWorkspace.mockImplementationOnce(
    () =>
      new Promise((resolve, reject) => {
        settle = {
          resolve: () => resolve({}),
          reject: () => reject(new Error('Save failed')),
        };
      }),
  );

  return {
    succeed: () => settle.resolve(),
    fail: () => settle.reject(),
  };
};

const expectSavedInputs = (inputs: WorkspaceAppearance[]) => {
  expect(mockUpdateWorkspace).toHaveBeenCalledTimes(inputs.length);
  inputs.forEach((input, index) =>
    expect(mockUpdateWorkspace).toHaveBeenNthCalledWith(index + 1, {
      variables: { input },
    }),
  );
};

describe('useOptimisticWorkspaceUpdate', () => {
  afterEach(() => {
    mockUpdateWorkspace.mockReset();
  });

  it('sends a newer color only after the pending save settles', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const violetSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      void updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('violet');
    expectSavedInputs([{ accentColor: 'red' }]);

    await act(async () => {
      redSave.succeed();
    });

    expectSavedInputs([{ accentColor: 'red' }, { accentColor: 'violet' }]);

    await act(async () => {
      violetSave.succeed();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('violet');
  });

  it('merges picks made during a pending save into one request', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const queuedSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      void updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
      void updateWorkspaceOptimistically({
        update: { uiScale: 'Large' },
        rollback: { uiScale: 'Normal' },
      });
      void updateWorkspaceOptimistically({
        update: { accentColor: 'grass' },
        rollback: { accentColor: 'violet' },
      });
    });

    await act(async () => {
      redSave.succeed();
    });

    await act(async () => {
      queuedSave.succeed();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)).toMatchObject({
      accentColor: 'grass',
      uiScale: 'Large',
    });
    expectSavedInputs([
      { accentColor: 'red' },
      { accentColor: 'grass', uiScale: 'Large' },
    ]);
  });

  it('restores a color that saved before a later save failed', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const violetSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      void updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      redSave.succeed();
    });

    await act(async () => {
      violetSave.fail();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('red');
  });

  it('restores the last saved color when every save fails', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const violetSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      void updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      redSave.fail();
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('violet');

    await act(async () => {
      violetSave.fail();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('blue');
    expectSavedInputs([{ accentColor: 'red' }, { accentColor: 'violet' }]);
  });
});
