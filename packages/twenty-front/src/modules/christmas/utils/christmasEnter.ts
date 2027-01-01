import { CHRISTMAS_SESSION_STORAGE_KEY } from '@/christmas/constants/ChristmasSessionStorageKey';
import { reloadWindow } from '~/utils/reloadWindow';

export const christmasEnter = () => {
  try {
    sessionStorage.setItem(CHRISTMAS_SESSION_STORAGE_KEY, 'true');
  } catch {
    return;
  }

  reloadWindow();
};
