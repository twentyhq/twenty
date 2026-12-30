import { CHRISTMAS_SESSION_STORAGE_KEY } from '@/christmas/constants/ChristmasSessionStorageKey';
import { christmasConsumeRequest } from '@/christmas/utils/christmasConsumeRequest';

describe('christmasConsumeRequest', () => {
  afterEach(() => {
    sessionStorage.clear();
  });

  it('honors a request once so the next refresh drops Christmas', () => {
    sessionStorage.setItem(CHRISTMAS_SESSION_STORAGE_KEY, 'true');

    expect(christmasConsumeRequest()).toBe(true);
    expect(christmasConsumeRequest()).toBe(false);
  });
});
