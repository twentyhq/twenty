import { RelationOnDeleteAction, RelationType } from 'twenty-shared/types';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { validateMorphOrRelationFlatFieldSettingsUpdate } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-morph-or-relation-flat-field-settings-update.util';

describe('validateMorphOrRelationFlatFieldSettingsUpdate', () => {
  it.each([
    {
      title: 'only onDelete',
      universalSettings: { onDelete: RelationOnDeleteAction.SET_NULL },
    },
    { title: 'null settings', universalSettings: null },
  ])('should refuse a settings update with $title', ({ universalSettings }) => {
    expect(
      validateMorphOrRelationFlatFieldSettingsUpdate({
        universalSettings,
        isSettingsUpdated: true,
      }),
    ).toEqual([
      expect.objectContaining({
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message: 'Relation settings must include relationType',
      }),
    ]);
  });

  it('should accept a settings update that keeps relationType', () => {
    expect(
      validateMorphOrRelationFlatFieldSettingsUpdate({
        universalSettings: {
          relationType: RelationType.MANY_TO_ONE,
          onDelete: RelationOnDeleteAction.SET_NULL,
        },
        isSettingsUpdated: true,
      }),
    ).toEqual([]);
  });

  it('should accept an update that leaves the settings untouched', () => {
    expect(
      validateMorphOrRelationFlatFieldSettingsUpdate({
        universalSettings: null,
        isSettingsUpdated: false,
      }),
    ).toEqual([]);
  });
});
