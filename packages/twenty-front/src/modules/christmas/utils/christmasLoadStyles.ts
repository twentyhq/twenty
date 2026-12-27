import { christmasIsActiveState } from '@/christmas/states/christmasIsActiveState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

export const christmasLoadStyles = async () => {
  if (!jotaiStore.get(christmasIsActiveState.atom)) {
    return;
  }

  await import('@/christmas/styles/christmas.css');
};
