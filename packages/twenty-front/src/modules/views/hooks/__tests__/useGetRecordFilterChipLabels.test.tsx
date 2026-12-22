import { renderHook } from '@testing-library/react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useGetRecordFilterChipLabels } from '@/views/hooks/useGetRecordFilterChipLabels';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

describe('useGetRecordFilterChipLabels', () => {
  it('shows the time zone of "is today" with the condition, without a value', () => {
    const { result } = renderHook(() => useGetRecordFilterChipLabels(), {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks: [],
        onInitializeJotaiStore: (store) =>
          store.set(currentWorkspaceMemberState.atom, {
            ...mockedWorkspaceMemberData,
            timeZone: 'Asia/Tokyo',
          }),
      }),
    });

    expect(
      result.current.getRecordFilterChipLabels({
        recordFilter: {
          id: 'record-filter',
          fieldMetadataId: 'field-metadata',
          type: 'DATE',
          label: 'Close date',
          operand: ViewFilterOperand.IS_TODAY,
          value: '',
          displayValue: '',
        },
      }),
    ).toEqual({ operandLabel: 'is today (GMT+9)', valueLabel: '' });
  });
});
