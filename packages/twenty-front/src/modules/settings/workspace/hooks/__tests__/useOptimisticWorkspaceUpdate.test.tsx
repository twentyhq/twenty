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

  it('restores the last saved color when two pending saves both fail', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const violetSave = pendingSave();

    let redPromise: Promise<void> = Promise.resolve();
    let violetPromise: Promise<void> = Promise.resolve();

    act(() => {
      redPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      violetPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      redSave.fail();
      await redPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('violet');

    await act(async () => {
      violetSave.fail();
      await violetPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('blue');
    expectSavedInputs([{ accentColor: 'red' }, { accentColor: 'violet' }]);
  });

  it('restores a color that saved before a later save failed', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();

    mockUpdateWorkspace.mockResolvedValueOnce({});
    const violetSave = pendingSave();

    await act(async () => {
      await updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
    });

    let violetPromise: Promise<void> = Promise.resolve();

    act(() => {
      violetPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      violetSave.fail();
      await violetPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('red');
    expectSavedInputs([{ accentColor: 'red' }, { accentColor: 'violet' }]);
  });

  it('settles on a color that saved after a newer save failed', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const violetSave = pendingSave();

    let redPromise: Promise<void> = Promise.resolve();
    let violetPromise: Promise<void> = Promise.resolve();

    act(() => {
      redPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      violetPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      violetSave.fail();
      await violetPromise;
    });

    await act(async () => {
      redSave.succeed();
      await redPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('red');
    expectSavedInputs([{ accentColor: 'red' }, { accentColor: 'violet' }]);
  });

  it('keeps a saved color when a later scale save confirms first', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const colorSave = pendingSave();
    const scaleSave = pendingSave();

    let colorPromise: Promise<void> = Promise.resolve();
    let scalePromise: Promise<void> = Promise.resolve();

    act(() => {
      colorPromise = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      scalePromise = updateWorkspaceOptimistically({
        update: { uiScale: 'Large' },
        rollback: { uiScale: 'Normal' },
      });
    });

    await act(async () => {
      scaleSave.succeed();
      await scalePromise;
    });

    await act(async () => {
      colorSave.succeed();
      await colorPromise;
    });

    expect(store.get(currentWorkspaceState.atom)).toMatchObject({
      accentColor: 'red',
      uiScale: 'Large',
    });
    expectSavedInputs([{ accentColor: 'red' }, { uiScale: 'Large' }]);
  });
});
