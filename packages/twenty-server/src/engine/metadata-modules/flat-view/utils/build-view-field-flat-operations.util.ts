import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { DEFAULT_VIEW_FIELD_SIZE } from 'src/engine/metadata-modules/flat-view-field/constants/default-view-field-size.constant';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { fromCreateViewFieldInputToFlatViewFieldToCreate } from 'src/engine/metadata-modules/flat-view-field/utils/from-create-view-field-input-to-flat-view-field-to-create.util';
import { fromUpdateViewFieldInputToFlatViewFieldToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-field/utils/from-update-view-field-input-to-flat-view-field-to-update-or-throw.util';
import { isSameCanonicalViewField } from 'src/engine/metadata-modules/flat-view-field/utils/is-same-canonical-view-field.util';
import {
  type CompleteViewChildrenMaps,
  type CompleteViewFieldSpec,
} from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import { findViewChildren } from 'src/engine/metadata-modules/flat-view/utils/find-view-children.util';
import { takeFirstMatch } from 'src/engine/metadata-modules/flat-view/utils/take-first-match.util';
import { replaceFlatEntities } from 'src/engine/metadata-modules/overrides/utils/replace-flat-entities.util';

export const buildViewFieldFlatOperations = ({
  viewId,
  flatApplication,
  fields,
  flatFieldMetadataMaps,
  flatViewMaps,
  flatViewFieldMaps,
  flatViewFieldGroupMaps,
}: {
  viewId: string;
  flatApplication: FlatApplication;
  fields: CompleteViewFieldSpec[];
} & Pick<
  CompleteViewChildrenMaps,
  | 'flatFieldMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFieldMaps'
  | 'flatViewFieldGroupMaps'
>): FlatEntityToCreateDeleteUpdate<'viewField'> => {
  const unmatchedFlatViewFields = findViewChildren<FlatViewField>({
    metadataName: 'viewField',
    flatEntityMaps: flatViewFieldMaps,
    viewId,
  });

  const operations: FlatEntityToCreateDeleteUpdate<'viewField'> = {
    flatEntityToCreate: [],
    flatEntityToUpdate: [],
    flatEntityToDelete: [],
  };

  fields.forEach((field, position) => {
    const isCanonical = field.isCanonical ?? true;
    // A field has one canonical column; its extra columns match in order
    const existingFlatViewField = takeFirstMatch({
      candidates: unmatchedFlatViewFields,
      isMatch: (flatViewField) =>
        flatViewField.fieldMetadataId === field.fieldMetadataId &&
        flatViewField.isCanonical === isCanonical &&
        (isCanonical ||
          (flatViewField.relationTargetFieldMetadataId ?? undefined) ===
            field.relationTargetFieldMetadataId),
    });

    if (!isDefined(existingFlatViewField)) {
      operations.flatEntityToCreate.push(
        fromCreateViewFieldInputToFlatViewFieldToCreate({
          createViewFieldInput: {
            viewId,
            fieldMetadataId: field.fieldMetadataId,
            isVisible: field.isVisible ?? true,
            size: field.size ?? DEFAULT_VIEW_FIELD_SIZE,
            position,
            aggregateOperation: field.aggregateOperation ?? undefined,
            label: field.label ?? undefined,
            isCanonical,
            relationTargetFieldMetadataId: field.relationTargetFieldMetadataId,
            relationScope: field.relationScope ?? undefined,
          },
          flatApplication,
          flatFieldMetadataMaps,
          flatViewMaps,
          flatViewFieldGroupMaps,
        }),
      );

      return;
    }

    operations.flatEntityToUpdate.push(
      fromUpdateViewFieldInputToFlatViewFieldToUpdateOrThrow({
        updateViewFieldInput: {
          id: existingFlatViewField.id,
          update: {
            position,
            ...(isDefined(field.isVisible) && { isVisible: field.isVisible }),
            ...(isDefined(field.size) && { size: field.size }),
            ...(field.aggregateOperation !== undefined && {
              aggregateOperation: field.aggregateOperation,
            }),
            ...(field.label !== undefined && { label: field.label }),
            ...(field.relationScope !== undefined && {
              relationScope: field.relationScope,
            }),
          },
        },
        flatViewFieldMaps,
        flatViewFieldGroupMaps,
        flatFieldMetadataMaps,
        callerApplicationUniversalIdentifier:
          flatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          flatApplication.universalIdentifier,
      }),
    );
  });

  const replacement = replaceFlatEntities({
    metadataName: 'viewField',
    flatEntitiesToRemove: unmatchedFlatViewFields,
    flatEntitiesToCreate: operations.flatEntityToCreate,
    flatEntityMaps: flatViewFieldMaps,
    isSameElement: isSameCanonicalViewField,
    workspaceCustomApplicationUniversalIdentifier:
      flatApplication.universalIdentifier,
  });

  return {
    ...replacement,
    flatEntityToUpdate: [
      ...operations.flatEntityToUpdate,
      ...replacement.flatEntityToUpdate,
    ],
  };
};
