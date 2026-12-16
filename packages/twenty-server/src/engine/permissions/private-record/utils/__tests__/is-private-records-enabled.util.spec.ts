import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';

import { isPrivateRecordsEnabled } from 'src/engine/permissions/private-record/utils/is-private-records-enabled.util';

const ORDINARY_OBJECT = {
  universalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
};

describe('isPrivateRecordsEnabled', () => {
  it('should be off on an ordinary object with both flags off', () => {
    expect(
      isPrivateRecordsEnabled({
        flatObjectMetadata: ORDINARY_OBJECT,
        featureFlagsMap: {},
      }),
    ).toBe(false);
  });

  it('should be on with the private records flag', () => {
    expect(
      isPrivateRecordsEnabled({
        flatObjectMetadata: ORDINARY_OBJECT,
        featureFlagsMap: { [FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED]: true },
      }),
    ).toBe(true);
  });

  it('should stay off when only record sharing is on', () => {
    expect(
      isPrivateRecordsEnabled({
        flatObjectMetadata: ORDINARY_OBJECT,
        featureFlagsMap: {
          [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED]: true,
        },
      }),
    ).toBe(false);
  });

  it.each([
    STANDARD_OBJECTS.inboxThread.universalIdentifier,
    STANDARD_OBJECTS.inboxThreadParticipant.universalIdentifier,
  ])(
    'should stay off for AI chat object %s with both flags on',
    (universalIdentifier) => {
      expect(
        isPrivateRecordsEnabled({
          flatObjectMetadata: { universalIdentifier },
          featureFlagsMap: {
            [FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED]: true,
            [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED]: true,
          },
        }),
      ).toBe(false);
    },
  );
});
