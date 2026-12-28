import { RelationOnDeleteAction, RelationType } from 'twenty-shared/types';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { validateMorphOrRelationFlatFieldOnDelete } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-morph-or-relation-flat-field-on-delete.util';

describe('validateMorphOrRelationFlatFieldOnDelete', () => {
  it('should accept a known on delete action on a many to one relation', () => {
    expect(
      validateMorphOrRelationFlatFieldOnDelete({
        universalFlatFieldMetadata: {
          universalSettings: {
            relationType: RelationType.MANY_TO_ONE,
            onDelete: RelationOnDeleteAction.SET_NULL,
          },
        },
      }),
    ).toEqual([]);
  });

  it('should refuse an unknown on delete action instead of failing later', () => {
    const onDelete = 'SET NULL' as RelationOnDeleteAction;

    expect(
      validateMorphOrRelationFlatFieldOnDelete({
        universalFlatFieldMetadata: {
          universalSettings: {
            relationType: RelationType.MANY_TO_ONE,
            onDelete,
          },
        },
      }),
    ).toEqual([
      expect.objectContaining({
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message:
          'Invalid on delete action SET NULL, expected one of CASCADE, RESTRICT, SET_NULL, NO_ACTION',
        value: onDelete,
      }),
    ]);
  });
});
