import { renderHook } from '@testing-library/react';
import { AppPath } from 'twenty-shared/types';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useNavigateApp } from '~/hooks/useNavigateApp';

it.each([
  { hash: 'details', expectedHash: '#details' },
  { hash: '#details', expectedHash: '#details' },
  { hash: '', expectedHash: '' },
])(
  'preserves the query when navigating with hash "$hash"',
  ({ hash, expectedHash }) => {
    const navigator = { push: jest.fn(), replace: jest.fn() };
    const { result } = renderHook(() => useNavigateApp(), {
      wrapper: ({ children }) => (
        <AppNavigatorContext.Provider value={navigator}>
          {children}
        </AppNavigatorContext.Provider>
      ),
    });

    result.current(
      AppPath.RecordIndexPage,
      { objectNamePlural: 'people' },
      { viewId: 'team' },
      { hash },
    );

    expect(navigator.push).toHaveBeenCalledWith(
      `/objects/people?viewId=team${expectedHash}`,
      undefined,
      { hash },
    );
  },
);
