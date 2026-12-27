import { getTriggerSettingsApplicationIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/get-trigger-settings-application-ids.util';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

const OBJECT_APPLICATION_ID = '00000000-0000-4000-8000-000000000001';
const FIELD_APPLICATION_ID = '00000000-0000-4000-8000-000000000002';
const OBJECT = '00000000-0000-4000-8000-000000000003';
const FIELD = '00000000-0000-4000-8000-000000000004';

const getApplicationIds = (
  flatTrigger: Pick<UniversalFlatTrigger, 'type' | 'universalSettings'>,
) =>
  getTriggerSettingsApplicationIds({
    triggerOperations: {
      flatEntityToCreate: { trigger: flatTrigger as UniversalFlatTrigger },
      flatEntityToUpdate: {},
      flatEntityToDelete: {},
    },
    flatObjectMetadataMaps: {
      byUniversalIdentifier: {
        [OBJECT]: { applicationId: OBJECT_APPLICATION_ID },
      },
    },
    flatFieldMetadataMaps: {
      byUniversalIdentifier: {
        [FIELD]: { applicationId: FIELD_APPLICATION_ID },
      },
    },
  });

describe('getTriggerSettingsApplicationIds', () => {
  it('includes the applications of the object and the watched fields of a trigger', () => {
    expect(
      getApplicationIds({
        type: 'DATABASE_EVENT',
        universalSettings: {
          objectMetadataUniversalIdentifier: OBJECT,
          action: 'updated',
          watchedFieldMetadataUniversalIdentifiers: [FIELD],
        },
      }),
    ).toEqual([OBJECT_APPLICATION_ID, FIELD_APPLICATION_ID]);
  });

  it('ignores wildcards, unresolved references and other trigger types', () => {
    expect(
      getApplicationIds({ type: 'DATABASE_EVENT', universalSettings: {} }),
    ).toEqual([]);
    expect(
      getApplicationIds({
        type: 'DATABASE_EVENT',
        universalSettings: {
          objectMetadataUniversalIdentifier: null,
          watchedFieldMetadataUniversalIdentifiers: [null, 'unknown-field'],
        },
      }),
    ).toEqual([]);
    expect(
      getApplicationIds({
        type: 'CRON',
        universalSettings: { pattern: '0 9 * * 1' },
      }),
    ).toEqual([]);
  });

  it('returns nothing without trigger operations', () => {
    expect(
      getTriggerSettingsApplicationIds({
        triggerOperations: undefined,
        flatObjectMetadataMaps: undefined,
        flatFieldMetadataMaps: undefined,
      }),
    ).toEqual([]);
  });
});
