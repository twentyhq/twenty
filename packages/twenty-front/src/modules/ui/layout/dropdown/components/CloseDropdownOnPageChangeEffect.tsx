import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';

export const CloseDropdownOnPageChangeEffect = () => {
  const { pathname } = useLocation();
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();

  useEffect(() => {
    closeAnyOpenDropdown();
  }, [pathname, closeAnyOpenDropdown]);

  return null;
};
