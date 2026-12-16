import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';

import { useResetLocationHash } from '@/ui/navigation/hooks/useResetLocationHash';

const wrapper = ({ children }: { children: ReactNode }) => (
  <MemoryRouter
    initialEntries={['/object/dashboard/id?pageLayoutFilter=x#tab']}
  >
    {children}
  </MemoryRouter>
);

describe('useResetLocationHash', () => {
  it('should remove the hash and keep the search', () => {
    const { result } = renderHook(
      () => ({ ...useResetLocationHash(), location: useLocation() }),
      { wrapper },
    );

    act(() => result.current.resetLocationHash());

    expect(result.current.location).toMatchObject({
      pathname: '/object/dashboard/id',
      search: '?pageLayoutFilter=x',
      hash: '',
    });
  });
});
