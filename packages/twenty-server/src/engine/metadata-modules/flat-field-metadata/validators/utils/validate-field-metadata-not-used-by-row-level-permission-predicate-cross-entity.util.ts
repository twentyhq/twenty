import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { findFlatFieldMetadatasSwitchedToComputedOnRead } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/find-flat-field-metadatas-switched-to-computed-on-read.util';
import { listFieldUniversalIdentifiersComparedByRowLevelPermissionPredicate } from 'src/engine/metadata-modules/flat-row-level-permission-predicate/utils/list-field-universal-identifiers-compared-by-row-level-permission-predicate.util';
import {
  type OrchestratorActionsReport,
  type OrchestratorFailureReport,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';

const groupWorkspaceMemberSidePredicatesByFieldUniversalIdentifier = (
  predicates: UniversalFlatRowLevelPermissionPredicate[],
): Map<string, string[]> => {
  const predicateUniversalIdentifiersByField = new Map<string, string[]>();

  for (const predicate of predicates) {
    for (const fieldUniversalIdentifier of [
      predicate.workspaceMemberRelationFieldMetadataUniversalIdentifier,
      predicate.workspaceMemberRelationFilterFieldMetadataUniversalIdentifier,
    ]) {
      if (isDefined(fieldUniversalIdentifier)) {
        predicateUniversalIdentifiersByField.set(fieldUniversalIdentifier, [
          ...(predicateUniversalIdentifiersByField.get(
            fieldUniversalIdentifier,
          ) ?? []),
          predicate.universalIdentifier,
        ]);
      }
    }
  }

  return predicateUniversalIdentifiersByField;
};

const buildFieldUsedByPredicatesError = ({
  type,
  fieldName,
  survivingPredicateCount,
}: {
  type: 'delete' | 'update';
  fieldName: string;
  survivingPredicateCount: number;
}): FlatFieldMetadataValidationError => {
  if (type === 'delete') {
    return {
      code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
      message: t`Field ${fieldName} is used by ${survivingPredicateCount} row-level permission predicate(s)`,
      userFriendlyMessage: msg`Remove the row-level permission rules that use this field before deleting it`,
    };
  }

  return {
    code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
    message: t`Formula field ${fieldName} cannot be computed on read while used by ${survivingPredicateCount} row-level permission predicate(s)`,
    userFriendlyMessage: msg`Remove the row-level permission rules that use this formula before computing it on read`,
  };
};

// The database would cascade or null the rule's reference, silently lifting its row restriction
export const validateFieldMetadataNotUsedByRowLevelPermissionPredicateCrossEntity =
  ({
    fromFlatFieldMetadataMaps,
    workspaceFlatRowLevelPermissionPredicateMaps,
    optimisticUniversalFlatMaps: {
      flatFieldMetadataMaps,
      flatRowLevelPermissionPredicateMaps,
    },
    orchestratorActionsReport,
  }: {
    fromFlatFieldMetadataMaps:
      | MetadataUniversalFlatEntityMaps<'fieldMetadata'>
      | undefined;
    workspaceFlatRowLevelPermissionPredicateMaps:
      | Pick<
          MetadataUniversalFlatEntityMaps<'rowLevelPermissionPredicate'>,
          'byUniversalIdentifier'
        >
      | undefined;
    optimisticUniversalFlatMaps: Pick<
      AllUniversalFlatEntityMaps,
      'flatFieldMetadataMaps' | 'flatRowLevelPermissionPredicateMaps'
    >;
    orchestratorActionsReport: Pick<
      OrchestratorActionsReport,
      'fieldMetadata'
    > &
      Record<
        'rowLevelPermissionPredicate' | 'role' | 'objectMetadata',
        { delete: { universalIdentifier: string }[] }
      >;
  }): Pick<OrchestratorFailureReport, 'fieldMetadata'> => {
    const validationErrors: Pick<OrchestratorFailureReport, 'fieldMetadata'> = {
      fieldMetadata: [],
    };

    const fieldActionsToValidate = [
      ...orchestratorActionsReport.fieldMetadata.delete.map(
        ({ universalIdentifier }) => ({
          type: 'delete' as const,
          universalIdentifier,
        }),
      ),
      ...findFlatFieldMetadatasSwitchedToComputedOnRead({
        fromFlatFieldMetadataMaps,
        flatFieldMetadataMaps,
        orchestratorActionsReport,
      }).map(({ universalIdentifier }) => ({
        type: 'update' as const,
        universalIdentifier,
      })),
    ];

    if (
      fieldActionsToValidate.length === 0 ||
      !isDefined(fromFlatFieldMetadataMaps)
    ) {
      return validationErrors;
    }

    const deletedPredicateUniversalIdentifiers = new Set(
      orchestratorActionsReport.rowLevelPermissionPredicate.delete.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );
    const deletedRoleUniversalIdentifiers = new Set(
      orchestratorActionsReport.role.delete.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );
    const deletedObjectUniversalIdentifiers = new Set(
      orchestratorActionsReport.objectMetadata.delete.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );

    const predicateBeforeMigrationByUniversalIdentifier =
      workspaceFlatRowLevelPermissionPredicateMaps?.byUniversalIdentifier ?? {};
    const predicateAfterMigrationByUniversalIdentifier =
      flatRowLevelPermissionPredicateMaps.byUniversalIdentifier;
    const predicateByUniversalIdentifier = {
      ...predicateBeforeMigrationByUniversalIdentifier,
      ...predicateAfterMigrationByUniversalIdentifier,
    };
    const workspaceMemberSidePredicatesByField =
      groupWorkspaceMemberSidePredicatesByFieldUniversalIdentifier(
        [
          ...Object.values(predicateBeforeMigrationByUniversalIdentifier),
          ...Object.values(predicateAfterMigrationByUniversalIdentifier),
        ].filter(isDefined),
      );

    for (const { type, universalIdentifier } of fieldActionsToValidate) {
      const fromFlatFieldMetadata =
        fromFlatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier];

      if (
        !isDefined(fromFlatFieldMetadata) ||
        deletedObjectUniversalIdentifiers.has(
          fromFlatFieldMetadata.objectMetadataUniversalIdentifier,
        )
      ) {
        continue;
      }

      const survivingPredicateCount = new Set(
        [
          ...fromFlatFieldMetadata.rowLevelPermissionPredicateUniversalIdentifiers,
          ...fromFlatFieldMetadata.relationRowLevelPermissionPredicateUniversalIdentifiers,
          ...fromFlatFieldMetadata.workspaceMemberRowLevelPermissionPredicateUniversalIdentifiers,
          ...(workspaceMemberSidePredicatesByField.get(universalIdentifier) ??
            []),
        ].filter((predicateUniversalIdentifier) => {
          if (
            deletedPredicateUniversalIdentifiers.has(
              predicateUniversalIdentifier,
            )
          ) {
            return false;
          }

          const predicate =
            predicateByUniversalIdentifier[predicateUniversalIdentifier];

          if (!isDefined(predicate)) {
            return true;
          }

          const isMovedOffFormula =
            type === 'update' &&
            !listFieldUniversalIdentifiersComparedByRowLevelPermissionPredicate(
              predicate,
            ).includes(universalIdentifier);

          if (isMovedOffFormula) {
            return false;
          }

          // Predicates of a deleted role or object go with it through the database
          return !(
            deletedRoleUniversalIdentifiers.has(
              predicate.roleUniversalIdentifier,
            ) ||
            deletedObjectUniversalIdentifiers.has(
              predicate.objectMetadataUniversalIdentifier,
            )
          );
        }),
      ).size;

      if (survivingPredicateCount === 0) {
        continue;
      }

      const fieldName = fromFlatFieldMetadata.name;

      const failedValidation = getEmptyFlatEntityValidationError({
        flatEntityMinimalInformation: {
          universalIdentifier,
          name: fieldName,
          objectMetadataUniversalIdentifier:
            fromFlatFieldMetadata.objectMetadataUniversalIdentifier,
        },
        metadataName: 'fieldMetadata',
        type,
      });

      failedValidation.errors.push(
        buildFieldUsedByPredicatesError({
          type,
          fieldName,
          survivingPredicateCount,
        }),
      );

      validationErrors.fieldMetadata.push(failedValidation);
    }

    return validationErrors;
  };
