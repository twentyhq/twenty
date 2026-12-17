import { TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS } from '@/application/constants/TwentyPublicAppUniversalIdentifiers';
import { isTwentyPublicApplication } from '@/application/isTwentyPublicApplication';

describe('isTwentyPublicApplication', () => {
  it('should accept a Twenty application', () => {
    expect(
      isTwentyPublicApplication(
        TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.CALL_RECORDER,
      ),
    ).toBe(true);
  });

  it('should reject any other application', () => {
    expect(
      isTwentyPublicApplication('0f8b2c71-5d3e-4a9b-8c6f-1e2d3a4b5c6d'),
    ).toBe(false);
  });
});
