import { useWorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/hooks/useWorkflowCodeFieldsDynamicEnumOptions';
import { act, renderHook, waitFor } from '@testing-library/react';

const mockExecuteOneLogicFunction = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useMutation: () => [mockExecuteOneLogicFunction],
}));
jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: () => [
    { id: 'list-channels-id', universalIdentifier: 'list-channels' },
  ],
}));

const renderDynamicEnumOptions = (teamId: string) =>
  renderHook(
    ({ stepInput }) =>
      useWorkflowCodeFieldsDynamicEnumOptions({
        optionsLogicFunctionUniversalIdentifier: 'list-channels',
        stepInput,
      }),
    { initialProps: { stepInput: { teamId } } },
  );

describe('useWorkflowCodeFieldsDynamicEnumOptions', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockExecuteOneLogicFunction.mockReset();
    mockExecuteOneLogicFunction.mockImplementation(({ variables }) =>
      Promise.resolve({
        data: {
          executeOneLogicFunction: {
            data: [`${variables.input.payload.teamId}-general`],
          },
        },
      }),
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should list the options returned for the current step input', async () => {
    const { result } = renderDynamicEnumOptions('sales');

    await waitFor(() =>
      expect(result.current).toEqual([
        { value: 'sales-general', label: 'sales-general' },
      ]),
    );
    expect(mockExecuteOneLogicFunction).toHaveBeenCalledWith({
      variables: {
        input: { id: 'list-channels-id', payload: { teamId: 'sales' } },
      },
    });
  });

  it('should reload the options once the step input settles', async () => {
    const { result, rerender } = renderDynamicEnumOptions('sales');

    rerender({ stepInput: { teamId: 'support' } });

    expect(mockExecuteOneLogicFunction).toHaveBeenCalledTimes(1);

    act(() => {
      jest.advanceTimersByTime(500);
    });

    await waitFor(() =>
      expect(result.current).toEqual([
        { value: 'support-general', label: 'support-general' },
      ]),
    );
  });

  it('should leave the options empty when the function fails', async () => {
    mockExecuteOneLogicFunction.mockRejectedValue(new Error('forbidden'));

    const { result } = renderDynamicEnumOptions('sales');

    await waitFor(() =>
      expect(mockExecuteOneLogicFunction).toHaveBeenCalledTimes(1),
    );
    expect(result.current).toEqual([]);
  });
});
