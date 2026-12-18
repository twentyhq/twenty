import { FieldMetadataType } from 'twenty-shared/types';

import { ApplicationException } from 'src/engine/core-modules/application/application.exception';
import { assertSideEffectFieldOperationsAreOwn } from 'src/engine/core-modules/application/application-manifest/utils/assert-side-effect-field-operations-are-own.util';
import { type FlatEntityOperationRecord } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';

const APPLICATION = 'application';

const ownField = getFlatFieldMetadataMock({
  universalIdentifier: 'own-field',
  objectMetadataId: 'object-id',
  type: FieldMetadataType.TEXT,
  applicationUniversalIdentifier: APPLICATION,
});

const foreignField = getFlatFieldMetadataMock({
  universalIdentifier: 'foreign-field',
  objectMetadataId: 'object-id',
  type: FieldMetadataType.TEXT,
  applicationUniversalIdentifier: 'other-application',
});

const buildFieldOperations = ({
  flatEntityToUpdate = {},
  flatEntityToDelete = {},
}: Partial<
  FlatEntityOperationRecord<'fieldMetadata'>
>): FlatEntityOperationRecord<'fieldMetadata'> => ({
  flatEntityToCreate: {},
  flatEntityToUpdate,
  flatEntityToDelete,
});

describe('assertSideEffectFieldOperationsAreOwn', () => {
  it.each(['flatEntityToUpdate', 'flatEntityToDelete'] as const)(
    'refuses a side effect in %s on a field owned by another application',
    (operation) => {
      expect(() =>
        assertSideEffectFieldOperationsAreOwn({
          submittedFieldOperations: buildFieldOperations({}),
          expandedFieldOperations: buildFieldOperations({
            [operation]: { [foreignField.universalIdentifier]: foreignField },
          }),
          applicationUniversalIdentifier: APPLICATION,
        }),
      ).toThrow(ApplicationException);
    },
  );

  it('accepts side effects on own fields and submitted operations', () => {
    expect(() =>
      assertSideEffectFieldOperationsAreOwn({
        submittedFieldOperations: buildFieldOperations({
          flatEntityToUpdate: {
            [foreignField.universalIdentifier]: foreignField,
          },
        }),
        expandedFieldOperations: buildFieldOperations({
          flatEntityToUpdate: {
            [foreignField.universalIdentifier]: foreignField,
          },
          flatEntityToDelete: { [ownField.universalIdentifier]: ownField },
        }),
        applicationUniversalIdentifier: APPLICATION,
      }),
    ).not.toThrow();
  });
});
