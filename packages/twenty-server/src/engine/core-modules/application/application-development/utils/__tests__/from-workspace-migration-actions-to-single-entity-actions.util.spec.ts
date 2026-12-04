import { FieldMetadataType } from 'twenty-shared/types';

import { fromWorkspaceMigrationActionsToSingleEntityActions } from 'src/engine/core-modules/application/application-development/utils/from-workspace-migration-actions-to-single-entity-actions.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { buildUniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-view-field.test-util';

describe('fromWorkspaceMigrationActionsToSingleEntityActions', () => {
  it('should return one create per entity with its own id', () => {
    const [firstViewField, secondViewField] = ['a', 'b'].map(
      (universalIdentifier) =>
        buildUniversalFlatViewField({ universalIdentifier }),
    );

    expect(
      fromWorkspaceMigrationActionsToSingleEntityActions([
        {
          type: 'create',
          metadataName: 'viewField',
          flatEntities: [firstViewField, secondViewField],
          createdEntityIdByUniversalIdentifier: { a: 'id-a', b: 'id-b' },
        },
      ]),
    ).toEqual([
      {
        type: 'create',
        metadataName: 'viewField',
        flatEntity: firstViewField,
        id: 'id-a',
      },
      {
        type: 'create',
        metadataName: 'viewField',
        flatEntity: secondViewField,
        id: 'id-b',
      },
    ]);
  });

  it('should keep a relation field pair in one create with the related field inline', () => {
    const [field, relatedField] = ['source', 'target'].map(
      (universalIdentifier) =>
        getFlatFieldMetadataMock({
          universalIdentifier,
          objectMetadataId: 'object-metadata-id',
          type: FieldMetadataType.RELATION,
        }),
    );

    expect(
      fromWorkspaceMigrationActionsToSingleEntityActions([
        {
          type: 'create',
          metadataName: 'fieldMetadata',
          flatEntities: [field, relatedField],
          createdEntityIdByUniversalIdentifier: {
            source: 'id-source',
            target: 'id-target',
          },
        },
      ]),
    ).toEqual([
      {
        type: 'create',
        metadataName: 'fieldMetadata',
        flatEntity: field,
        id: 'id-source',
        relatedUniversalFlatFieldMetadata: relatedField,
        relatedFieldId: 'id-target',
      },
    ]);
  });
});
