import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useOptimisticWorkspaceUpdate } from '@/settings/workspace/hooks/useOptimisticWorkspaceUpdate';
import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const mockUpdateWorkspace = jest.fn();
const mockEnqueueToast = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useMutation: () => [mockUpdateWorkspace],
}));

jest.mock('twenty-ui/components/feedback', () => ({
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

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
    mockEnqueueToast.mockReset();
  });

  it('sends picks made during a pending save once it settles', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const queuedSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateWorkspaceOptimistically({ accentColor: 'red' });
      void updateWorkspaceOptimistically({ accentColor: 'violet' });
      void updateWorkspaceOptimistically({ uiScale: 'Large' });
    });

    expect(store.get(currentWorkspaceState.atom)).toMatchObject({
      accentColor: 'violet',
      uiScale: 'Large',
    });
    expectSavedInputs([{ accentColor: 'red', uiScale: 'Normal' }]);

    await act(async () => {
      redSave.succeed();
    });

    await act(async () => {
      queuedSave.succeed();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)).toMatchObject({
      accentColor: 'violet',
      uiScale: 'Large',
    });
    expectSavedInputs([
      { accentColor: 'red', uiScale: 'Normal' },
      { accentColor: 'violet', uiScale: 'Large' },
    ]);
    expect(mockEnqueueToast).not.toHaveBeenCalled();
  });

  it('restores the last saved appearance and warns when a save fails', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const violetSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateWorkspaceOptimistically({ accentColor: 'red' });
      void updateWorkspaceOptimistically({ accentColor: 'violet' });
    });

    await act(async () => {
      redSave.succeed();
    });

    await act(async () => {
      violetSave.fail();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('red');
    expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
  });

  it('drops queued picks when the first save fails', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const redSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateWorkspaceOptimistically({ accentColor: 'red' });
      void updateWorkspaceOptimistically({ accentColor: 'violet' });
    });

    await act(async () => {
      redSave.fail();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('blue');
    expectSavedInputs([{ accentColor: 'red', uiScale: 'Normal' }]);
    expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
  });
});
