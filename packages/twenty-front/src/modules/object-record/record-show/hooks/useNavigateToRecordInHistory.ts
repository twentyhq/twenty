import { type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { isNavigationModifierPressed } from '@/ui/navigation/utils/isNavigationModifierPressed';

export const useNavigateToRecordInHistory = () => {
  const navigate = useNavigate();

  return ({
    event,
    historyDelta,
  }: {
    event: MouseEvent;
    historyDelta: number;
  }) => {
    if (isNavigationModifierPressed(event)) {
      return;
    }

    event.preventDefault();
    void navigate(historyDelta);
  };
};
