import { FieldMetadataType } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type MetadataFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { fromUniversalTriggerSettingsToTriggerSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/trigger/services/utils/from-universal-trigger-settings-to-trigger-settings.util';

const flatObjectMetadataMaps: MetadataFlatEntityMaps<'objectMetadata'> = {
  ...createEmptyFlatEntityMaps(),
  byUniversalIdentifier: {
    company: getFlatObjectMetadataMock({
      id: 'company-id',
      universalIdentifier: 'company',
    }),
  },
};

const flatFieldMetadataMaps: MetadataFlatEntityMaps<'fieldMetadata'> = {
  ...createEmptyFlatEntityMaps(),
  byUniversalIdentifier: {
    stage: getFlatFieldMetadataMock({
      id: 'stage-id',
      universalIdentifier: 'stage',
      objectMetadataId: 'company-id',
      type: FieldMetadataType.TEXT,
    }),
  },
};

const convert = (
  universalSettings: Parameters<
    typeof fromUniversalTriggerSettingsToTriggerSettings
  >[0]['universalSettings'],
) =>
  fromUniversalTriggerSettingsToTriggerSettings({
    universalSettings,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

describe('fromUniversalTriggerSettingsToTriggerSettings', () => {
  it('should leave settings without object or field references untouched', () => {
    const universalSettings = {
      eventUniversalIdentifier: '7c1d2b0e-4a55-4c1b-9d6f-2f5b8a3e1c44',
    };

    expect(convert(universalSettings)).toEqual(universalSettings);
  });

  it('should translate object and watched field universal identifiers to ids', () => {
    expect(
      convert({
        objectMetadataUniversalIdentifier: 'company',
        action: 'updated',
        watchedFieldMetadataUniversalIdentifiers: ['stage'],
      }),
    ).toEqual({
      objectMetadataId: 'company-id',
      action: 'updated',
      watchedFieldMetadataIds: ['stage-id'],
    });
  });

  it('should keep a trigger on every object on every object', () => {
    expect(convert({ action: 'created' })).toEqual({ action: 'created' });
  });

  it.each([['deleted-object'], [null]])(
    'should refuse the object %s that cannot be resolved',
    (objectMetadataUniversalIdentifier) => {
      expect(() =>
        convert({ objectMetadataUniversalIdentifier, action: 'created' }),
      ).toThrow();
    },
  );

  it.each([['deleted-field'], [null]])(
    'should refuse the watched field %s that cannot be resolved',
    (watchedField) => {
      expect(() =>
        convert({
          objectMetadataUniversalIdentifier: 'company',
          action: 'updated',
          watchedFieldMetadataUniversalIdentifiers: [watchedField],
        }),
      ).toThrow();
    },
  );
});
