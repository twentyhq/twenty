import { CHRISTMAS_SESSION_STORAGE_KEY } from '@/christmas/constants/ChristmasSessionStorageKey';

export const christmasConsumeRequest = () => {
  try {
    const isRequested =
      sessionStorage.getItem(CHRISTMAS_SESSION_STORAGE_KEY) === 'true';

    sessionStorage.removeItem(CHRISTMAS_SESSION_STORAGE_KEY);

    return isRequested;
  } catch {
    return false;
  }
};
