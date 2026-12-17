import { FeatureFlagKey } from 'twenty-shared/types';

import { isPrivateRecordsEnabled } from 'src/engine/permissions/internal/private-record/utils/is-private-records-enabled.util';

describe('isPrivateRecordsEnabled', () => {
  it('should be off with both flags off', () => {
    expect(
      isPrivateRecordsEnabled({
        featureFlagsMap: {},
      }),
    ).toBe(false);
  });

  it('should be on with the private records flag', () => {
    expect(
      isPrivateRecordsEnabled({
        featureFlagsMap: { [FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED]: true },
      }),
    ).toBe(true);
  });

  it('should stay off when only record sharing is on', () => {
    expect(
      isPrivateRecordsEnabled({
        featureFlagsMap: {
          [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED]: true,
        },
      }),
    ).toBe(false);
  });
});
