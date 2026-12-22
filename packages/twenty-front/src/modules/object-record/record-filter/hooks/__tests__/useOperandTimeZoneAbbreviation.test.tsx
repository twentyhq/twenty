import { renderHook } from '@testing-library/react';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useOperandTimeZoneAbbreviation } from '@/object-record/record-filter/hooks/useOperandTimeZoneAbbreviation';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const renderOperandTimeZoneAbbreviation = (timeZone: string) =>
  renderHook(() => useOperandTimeZoneAbbreviation(), {
    wrapper: getJestMetadataAndApolloMocksWrapper({
      apolloMocks: [],
      onInitializeJotaiStore: (store) =>
        store.set(currentWorkspaceMemberState.atom, {
          ...mockedWorkspaceMemberData,
          timeZone,
        }),
    }),
  }).result.current;

describe('useOperandTimeZoneAbbreviation', () => {
  it('names a time zone the user picked', () => {
    expect(renderOperandTimeZoneAbbreviation('Asia/Tokyo')).toBe('GMT+9');
  });

  it('stays silent when the user follows the system time zone', () => {
    expect(renderOperandTimeZoneAbbreviation('system')).toBeNull();
  });
});
