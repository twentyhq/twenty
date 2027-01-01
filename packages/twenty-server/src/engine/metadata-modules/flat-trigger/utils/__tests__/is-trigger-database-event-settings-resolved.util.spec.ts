import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';

describe('isTriggerDatabaseEventSettingsResolved', () => {
  it('should be resolved when the trigger listens to every object', () => {
    expect(isTriggerDatabaseEventSettingsResolved({})).toBe(true);
  });

  it('should be resolved when the object and the watched fields exist', () => {
    expect(
      isTriggerDatabaseEventSettingsResolved({
        objectMetadataUniversalIdentifier: 'company',
        watchedFieldMetadataUniversalIdentifiers: ['stage'],
      }),
    ).toBe(true);
  });

  it('should be unresolved when the object no longer exists', () => {
    expect(
      isTriggerDatabaseEventSettingsResolved({
        objectMetadataUniversalIdentifier: null,
      }),
    ).toBe(false);
  });

  it('should be unresolved when a watched field no longer exists', () => {
    expect(
      isTriggerDatabaseEventSettingsResolved({
        objectMetadataUniversalIdentifier: 'company',
        watchedFieldMetadataUniversalIdentifiers: ['stage', null],
      }),
    ).toBe(false);
  });
});
