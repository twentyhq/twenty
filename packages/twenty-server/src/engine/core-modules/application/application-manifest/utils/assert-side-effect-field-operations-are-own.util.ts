import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatEntityOperationRecord } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';

export const assertSideEffectFieldOperationsAreOwn = ({
  submittedFieldOperations,
  expandedFieldOperations,
  applicationUniversalIdentifier,
}: {
  submittedFieldOperations?: FlatEntityOperationRecord<'fieldMetadata'>;
  expandedFieldOperations?: FlatEntityOperationRecord<'fieldMetadata'>;
  applicationUniversalIdentifier: string;
}): void => {
  if (!isDefined(expandedFieldOperations)) {
    return;
  }

  for (const operation of [
    'flatEntityToUpdate',
    'flatEntityToDelete',
  ] as const) {
    for (const flatFieldMetadata of Object.values(
      expandedFieldOperations[operation],
    ).filter(isDefined)) {
      const isSubmitted = isDefined(
        submittedFieldOperations?.[operation][
          flatFieldMetadata.universalIdentifier
        ],
      );

      if (
        isSubmitted ||
        flatFieldMetadata.applicationUniversalIdentifier ===
          applicationUniversalIdentifier
      ) {
        continue;
      }

      throw new ApplicationException(
        `Syncing application ${applicationUniversalIdentifier} cannot change field ${flatFieldMetadata.name} (${flatFieldMetadata.universalIdentifier}) owned by application ${flatFieldMetadata.applicationUniversalIdentifier}`,
        ApplicationExceptionCode.FORBIDDEN,
      );
    }
  }
};
