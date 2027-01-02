import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { type CurrentWorkspaceUpdate } from '@/settings/workspace/types/CurrentWorkspaceUpdate';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const mockUpdateWorkspace = jest.fn();
const mockEnqueueToast = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useMutation: () => [mockUpdateWorkspace, { loading: false }],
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

  const { result } = renderHook(() => useUpdateCurrentWorkspace(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>{children}</JotaiProvider>
    ),
  });

  return {
    store,
    updateCurrentWorkspace: result.current.updateCurrentWorkspace,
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

const expectSavedInputs = (inputs: CurrentWorkspaceUpdate[]) => {
  expect(mockUpdateWorkspace).toHaveBeenCalledTimes(inputs.length);
  inputs.forEach((input, index) =>
    expect(mockUpdateWorkspace).toHaveBeenNthCalledWith(index + 1, {
      variables: { input },
    }),
  );
};

describe('useUpdateCurrentWorkspace', () => {
  afterEach(() => {
    mockUpdateWorkspace.mockReset();
    mockEnqueueToast.mockReset();
  });

  it('sends picks made during a pending save once it settles', async () => {
    const { store, updateCurrentWorkspace } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const queuedSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateCurrentWorkspace({ accentColor: 'red' });
      void updateCurrentWorkspace({ accentColor: 'violet' });
      void updateCurrentWorkspace({ uiScale: 'Large' });
    });

    expect(store.get(currentWorkspaceState.atom)).toMatchObject({
      accentColor: 'violet',
      uiScale: 'Large',
    });
    expectSavedInputs([{ accentColor: 'red' }]);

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
      { accentColor: 'red' },
      { accentColor: 'violet', uiScale: 'Large' },
    ]);
    expect(mockEnqueueToast).not.toHaveBeenCalled();
  });

  it('restores the last saved workspace and warns when a save fails', async () => {
    const { store, updateCurrentWorkspace } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const violetSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateCurrentWorkspace({ accentColor: 'red' });
      void updateCurrentWorkspace({ accentColor: 'violet' });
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
    const { store, updateCurrentWorkspace } = renderOptimisticUpdate();
    const redSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateCurrentWorkspace({ accentColor: 'red' });
      void updateCurrentWorkspace({ accentColor: 'violet' });
    });

    await act(async () => {
      redSave.fail();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)?.accentColor).toBe('blue');
    expectSavedInputs([{ accentColor: 'red' }]);
    expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
  });

  it('still saves another setting queued behind a failed save', async () => {
    const { store, updateCurrentWorkspace } = renderOptimisticUpdate();
    const redSave = pendingSave();
    const scaleSave = pendingSave();

    let savesPromise: Promise<void> = Promise.resolve();

    act(() => {
      savesPromise = updateCurrentWorkspace({ accentColor: 'red' });
      void updateCurrentWorkspace({ uiScale: 'Large' });
    });

    await act(async () => {
      redSave.fail();
    });

    await act(async () => {
      scaleSave.succeed();
      await savesPromise;
    });

    expect(store.get(currentWorkspaceState.atom)).toMatchObject({
      accentColor: 'blue',
      uiScale: 'Large',
    });
    expectSavedInputs([{ accentColor: 'red' }, { uiScale: 'Large' }]);
    expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
  });
});
