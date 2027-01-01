import { fromTriggerSettingsToUniversalTriggerSettings } from 'src/engine/metadata-modules/flat-trigger/utils/from-trigger-settings-to-universal-trigger-settings.util';

const UNIVERSAL_IDENTIFIER_MAPS = {
  objectMetadataUniversalIdentifierById: { 'company-id': 'company' },
  fieldMetadataUniversalIdentifierById: { 'stage-id': 'stage' },
};

describe('fromTriggerSettingsToUniversalTriggerSettings', () => {
  it('should leave settings without object or field references untouched', () => {
    const settings = { pattern: '0 9 * * 1', spreadMs: 120_000 };

    expect(
      fromTriggerSettingsToUniversalTriggerSettings({
        settings,
        ...UNIVERSAL_IDENTIFIER_MAPS,
      }),
    ).toEqual(settings);
  });

  it('should translate object and watched field ids to universal identifiers', () => {
    expect(
      fromTriggerSettingsToUniversalTriggerSettings({
        settings: {
          objectMetadataId: 'company-id',
          action: 'updated',
          watchedFieldMetadataIds: ['stage-id'],
          batchMode: true,
        },
        ...UNIVERSAL_IDENTIFIER_MAPS,
      }),
    ).toEqual({
      objectMetadataUniversalIdentifier: 'company',
      action: 'updated',
      watchedFieldMetadataUniversalIdentifiers: ['stage'],
      batchMode: true,
    });
  });

  it('should keep a trigger on every object on every object', () => {
    expect(
      fromTriggerSettingsToUniversalTriggerSettings({
        settings: { batchMode: true },
        ...UNIVERSAL_IDENTIFIER_MAPS,
      }),
    ).toEqual({ batchMode: true });
  });

  it('should mark an object that no longer exists as unresolved rather than listen to every object', () => {
    expect(
      fromTriggerSettingsToUniversalTriggerSettings({
        settings: { objectMetadataId: 'deleted-object-id', action: 'created' },
        ...UNIVERSAL_IDENTIFIER_MAPS,
      }),
    ).toEqual({ objectMetadataUniversalIdentifier: null, action: 'created' });
  });

  it('should mark a watched field that no longer exists as unresolved', () => {
    expect(
      fromTriggerSettingsToUniversalTriggerSettings({
        settings: {
          objectMetadataId: 'company-id',
          action: 'updated',
          watchedFieldMetadataIds: ['stage-id', 'deleted-field-id'],
        },
        ...UNIVERSAL_IDENTIFIER_MAPS,
      }),
    ).toEqual({
      objectMetadataUniversalIdentifier: 'company',
      action: 'updated',
      watchedFieldMetadataUniversalIdentifiers: ['stage', null],
    });
  });
});
