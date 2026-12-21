import { getConditionalAvailabilityFieldApplicationIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/get-conditional-availability-field-application-ids.util';

const CUSTOM_APPLICATION_ID = '00000000-0000-4000-8000-000000000001';
const OTHER_APPLICATION_ID = '00000000-0000-4000-8000-000000000002';

const RULE_READING_OWNER_NAME = {
  type: 'COMPARISON' as const,
  operator: 'EQUAL' as const,
  left: {
    type: 'FIELD' as const,
    record: 'currentRecord',
    relationFieldUniversalIdentifier: 'owner-field',
    fieldUniversalIdentifier: 'name-field',
  },
  right: { type: 'LITERAL' as const, value: 'Tim' },
};

describe('getConditionalAvailabilityFieldApplicationIds', () => {
  it('includes the applications owning the fields a created or updated rule reads', () => {
    const applicationIds = getConditionalAvailabilityFieldApplicationIds({
      flatFieldMetadataMaps: {
        byUniversalIdentifier: {
          'owner-field': { applicationId: CUSTOM_APPLICATION_ID },
          'name-field': { applicationId: OTHER_APPLICATION_ID },
        },
      },
      conditionalAvailabilityOperations: [
        {
          flatEntityToCreate: {
            tab: { conditionalAvailability: RULE_READING_OWNER_NAME },
          },
          flatEntityToUpdate: {},
        },
        undefined,
      ],
    });

    expect(applicationIds).toEqual([
      OTHER_APPLICATION_ID,
      CUSTOM_APPLICATION_ID,
    ]);
  });

  it('ignores entities without a rule and fields that no longer exist', () => {
    const applicationIds = getConditionalAvailabilityFieldApplicationIds({
      flatFieldMetadataMaps: { byUniversalIdentifier: {} },
      conditionalAvailabilityOperations: [
        {
          flatEntityToCreate: { tab: { conditionalAvailability: null } },
          flatEntityToUpdate: {
            widget: { conditionalAvailability: RULE_READING_OWNER_NAME },
          },
        },
      ],
    });

    expect(applicationIds).toEqual([]);
  });
});
