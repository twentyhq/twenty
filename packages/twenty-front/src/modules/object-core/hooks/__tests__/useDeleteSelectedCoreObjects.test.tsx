import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';

import { EMPTY_CORE_OBJECTS_SELECTION } from '@/object-core/constants/EmptyCoreObjectsSelection';
import { useDeleteSelectedCoreObjects } from '@/object-core/hooks/useDeleteSelectedCoreObjects';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { coreLogicFunctionsSelectionState } from '@/object-core/logic-functions/states/coreLogicFunctionsSelectionState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { FindManyLogicFunctionsDocument } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const mockEnqueueToast = jest.fn();
const deleteOne = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

const Wrapper = getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] });

const renderDeleteSelected = (rowIds: string[]) => {
  const { result } = renderHook(
    () =>
      useDeleteSelectedCoreObjects({
        selectionState: coreLogicFunctionsSelectionState,
        filterSettingsState: coreLogicFunctionsFilterSettingsState,
        deleteOne,
        queryToRefetch: FindManyLogicFunctionsDocument,
        getSeveralFailuresMessage: ({ failedCount, selectedCount }) =>
          `${failedCount} of ${selectedCount} failed`,
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Wrapper>{children}</Wrapper>
      ),
    },
  );

  act(() =>
    jotaiStore.set(coreLogicFunctionsSelectionState.atom, {
      filterSettings: jotaiStore.get(
        coreLogicFunctionsFilterSettingsState.atom,
      ),
      rowIds,
    }),
  );

  return result;
};

describe('useDeleteSelectedCoreObjects', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    deleteOne.mockResolvedValue(undefined);
  });

  it('deletes every selected item and clears the selection', async () => {
    const result = renderDeleteSelected(['one', 'two']);

    let wereDeleted: boolean | undefined;
    await act(async () => {
      wereDeleted = await result.current.deleteSelected();
    });

    expect(wereDeleted).toBe(true);
    expect(deleteOne.mock.calls).toEqual([['one'], ['two']]);
    expect(jotaiStore.get(coreLogicFunctionsSelectionState.atom)).toEqual(
      EMPTY_CORE_OBJECTS_SELECTION,
    );
    expect(mockEnqueueToast).not.toHaveBeenCalled();
  });

  it('keeps deleting after a failure and reports how many failed', async () => {
    deleteOne
      .mockRejectedValueOnce(new Error('first'))
      .mockRejectedValueOnce(new Error('second'));
    const result = renderDeleteSelected(['one', 'two', 'three']);

    await act(async () => {
      expect(await result.current.deleteSelected()).toBe(false);
    });

    expect(deleteOne).toHaveBeenCalledTimes(3);
    expect(mockEnqueueToast).toHaveBeenCalledWith(
      expect.objectContaining({ children: '2 of 3 failed' }),
    );
  });

  it('does nothing without a selection', async () => {
    const result = renderDeleteSelected([]);

    await act(async () => {
      expect(await result.current.deleteSelected()).toBe(false);
    });

    expect(deleteOne).not.toHaveBeenCalled();
  });
});
