import { MockedProvider } from '@apollo/client/testing/react';
import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';

import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { UpdateTriggerDocument } from '~/generated-metadata/graphql';

const mockEnqueueToast = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MockedProvider
    mocks={[
      {
        request: {
          query: UpdateTriggerDocument,
          variables: {
            input: { id: 'trigger-1', update: { isActive: false } },
          },
        },
        error: new Error('Network down'),
      },
    ]}
  >
    {children}
  </MockedProvider>
);

describe('usePersistTrigger', () => {
  it('reports a failed save to the user instead of throwing', async () => {
    const { result } = renderHook(() => usePersistTrigger(), {
      wrapper: Wrapper,
    });

    await act(() =>
      result.current.updateTriggerIsActive({
        id: 'trigger-1',
        isActive: false,
      }),
    );

    expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
  });
});
