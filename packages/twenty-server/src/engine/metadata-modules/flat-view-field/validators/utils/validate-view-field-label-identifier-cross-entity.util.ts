import { msg, t } from '@lingui/core/macro';
import { ViewType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type OrchestratorFailureReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalDeleteViewFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field/types/workspace-migration-view-field-action.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';

export const validateViewFieldLabelIdentifierCrossEntity = ({
  optimisticUniversalFlatMaps,
  deletedViewFieldActions,
}: {
  optimisticUniversalFlatMaps: Pick<
    AllUniversalFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatViewMaps' | 'flatViewFieldMaps'
  >;
  deletedViewFieldActions: UniversalDeleteViewFieldAction[];
}): Pick<OrchestratorFailureReport, 'viewField'> => {
  const validationErrors: Pick<OrchestratorFailureReport, 'viewField'> = {
    viewField: [],
  };

  if (deletedViewFieldActions.length === 0) {
    return validationErrors;
  }

  const alreadyCheckedViewUniversalIdentifiers = new Set<string>();

  for (const deleteAction of deletedViewFieldActions) {
    const deletedViewField = deleteAction.flatEntity;

    if (!isDefined(deletedViewField)) {
      throw new FlatEntityMapsException(
        `View field delete action is missing its flat entity (universalIdentifier: ${deleteAction.universalIdentifier}), should never occur`,
        FlatEntityMapsExceptionCode.INTERNAL_SERVER_ERROR,
      );
    }

    const { viewUniversalIdentifier, fieldMetadataUniversalIdentifier } =
      deletedViewField;

    if (alreadyCheckedViewUniversalIdentifiers.has(viewUniversalIdentifier)) {
      continue;
    }

    const view = findFlatEntityByUniversalIdentifier({
      universalIdentifier: viewUniversalIdentifier,
      flatEntityMaps: optimisticUniversalFlatMaps.flatViewMaps,
    });

    if (!isDefined(view) || view.type === ViewType.FIELDS_WIDGET) {
      continue;
    }

    const objectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier: view.objectMetadataUniversalIdentifier,
      flatEntityMaps: optimisticUniversalFlatMaps.flatObjectMetadataMaps,
    });

    if (!isDefined(objectMetadata)) {
      continue;
    }

    const { labelIdentifierFieldMetadataUniversalIdentifier } = objectMetadata;

    if (!isDefined(labelIdentifierFieldMetadataUniversalIdentifier)) {
      continue;
    }

    if (
      !deletedViewField.isCanonical ||
      fieldMetadataUniversalIdentifier !==
        labelIdentifierFieldMetadataUniversalIdentifier
    ) {
      continue;
    }

    alreadyCheckedViewUniversalIdentifiers.add(viewUniversalIdentifier);

    const viewFieldUniversalIdentifiers =
      view.viewFieldUniversalIdentifiers ?? [];

    const hasLabelIdentifierViewField = viewFieldUniversalIdentifiers.some(
      (viewFieldUniversalIdentifier) => {
        const viewField = findFlatEntityByUniversalIdentifier({
          universalIdentifier: viewFieldUniversalIdentifier,
          flatEntityMaps: optimisticUniversalFlatMaps.flatViewFieldMaps,
        });

        return (
          isDefined(viewField) &&
          viewField.isCanonical &&
          viewField.fieldMetadataUniversalIdentifier ===
            labelIdentifierFieldMetadataUniversalIdentifier
        );
      },
    );

    if (!hasLabelIdentifierViewField) {
      const failedValidation = getEmptyFlatEntityValidationError({
        flatEntityMinimalInformation: {
          universalIdentifier: deleteAction.universalIdentifier,
          viewUniversalIdentifier,
          fieldMetadataUniversalIdentifier,
        },
        metadataName: 'viewField',
        type: 'delete',
      });

      failedValidation.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`Label identifier view field cannot be deleted`,
        userFriendlyMessage: msg`Label identifier view field cannot be deleted`,
      });

      validationErrors.viewField.push(failedValidation);
    }
  }

  return validationErrors;
};
