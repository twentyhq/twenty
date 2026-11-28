import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useOptimisticWorkspaceUpdate } from '@/settings/workspace/hooks/useOptimisticWorkspaceUpdate';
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

const failingSave = () => {
  let fail: () => void = () => {};

  mockUpdateWorkspace.mockImplementationOnce(
    () =>
      new Promise((_resolve, reject) => {
        fail = () => reject(new Error('Save failed'));
      }),
  );

  return () => fail();
};

describe('useOptimisticWorkspaceUpdate', () => {
  afterEach(() => {
    mockUpdateWorkspace.mockReset();
  });

  it('restores the last saved color when two pending saves both fail', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    const failRed = failingSave();
    const failViolet = failingSave();

    let redSave: Promise<void> = Promise.resolve();
    let violetSave: Promise<void> = Promise.resolve();

    act(() => {
      redSave = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      violetSave = updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      failRed();
      await redSave;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('violet');

    await act(async () => {
      failViolet();
      await violetSave;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('blue');
  });

  it('restores a color that saved before a later save failed', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();

    mockUpdateWorkspace.mockResolvedValueOnce({});
    const failViolet = failingSave();

    await act(async () => {
      await updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
    });

    let violetSave: Promise<void> = Promise.resolve();

    act(() => {
      violetSave = updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      failViolet();
      await violetSave;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('red');
  });

  it('settles on a color that saved after a newer save failed', async () => {
    const { store, updateWorkspaceOptimistically } = renderOptimisticUpdate();
    let saveRed: () => void = () => {};

    mockUpdateWorkspace.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          saveRed = () => resolve({});
        }),
    );
    const failViolet = failingSave();

    let redSave: Promise<void> = Promise.resolve();
    let violetSave: Promise<void> = Promise.resolve();

    act(() => {
      redSave = updateWorkspaceOptimistically({
        update: { accentColor: 'red' },
        rollback: { accentColor: 'blue' },
      });
      violetSave = updateWorkspaceOptimistically({
        update: { accentColor: 'violet' },
        rollback: { accentColor: 'red' },
      });
    });

    await act(async () => {
      failViolet();
      await violetSave;
    });

    await act(async () => {
      saveRed();
      await redSave;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('red');
  });
});
