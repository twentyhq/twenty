import { msg, t } from '@lingui/core/macro';
import { type ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { ViewType } from 'twenty-shared/types';
import { getViewLayoutFromViewType, isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { validateFlatViewCalendarFields } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-calendar-fields.util';
import { validateFlatViewListPinnedField } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-list-pinned-field.util';
import { validateFlatViewPresetFilter } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-view-preset-filter.util';
import { isAllowedFlatViewKanbanMainGroupByField } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/is-allowed-flat-view-kanban-main-group-by-field.util';

export const validateFlatViewUpdate = ({
  universalIdentifier,
  flatEntityUpdate,
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
    flatViewMaps: optimisticFlatViewMaps,
    flatFieldMetadataMaps,
  },
}: FlatEntityUpdateValidationArgs<
  typeof ALL_METADATA_NAME.view
>): FailedFlatEntityValidation<'view', 'update'> => {
  const existingFlatView = findFlatEntityByUniversalIdentifier({
    universalIdentifier,
    flatEntityMaps: optimisticFlatViewMaps,
  });

  const validationResult = getEmptyFlatEntityValidationError({
    flatEntityMinimalInformation: {
      universalIdentifier,
    },
    metadataName: 'view',
    type: 'update',
  });

  if (!isDefined(existingFlatView)) {
    validationResult.errors.push({
      code: ViewExceptionCode.INVALID_VIEW_DATA,
      message: t`View not found`,
      userFriendlyMessage: msg`View not found`,
    });

    return validationResult;
  }

  const updatedFlatView: UniversalFlatView = {
    ...existingFlatView,
    ...flatEntityUpdate,
  };

  const kanbanAggregateOperationFieldMetadataUniversalIdentifierUpdate =
    flatEntityUpdate.kanbanAggregateOperationFieldMetadataUniversalIdentifier;

  if (
    isDefined(kanbanAggregateOperationFieldMetadataUniversalIdentifierUpdate) &&
    kanbanAggregateOperationFieldMetadataUniversalIdentifierUpdate !== null &&
    !isDefined(
      findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          kanbanAggregateOperationFieldMetadataUniversalIdentifierUpdate,
        flatEntityMaps: flatFieldMetadataMaps,
      }),
    )
  ) {
    validationResult.errors.push({
      code: ViewExceptionCode.INVALID_VIEW_DATA,
      message: t`View kanban aggregate field metadata not found`,
      userFriendlyMessage: msg`View kanban aggregate field metadata not found`,
    });
  }

  const viewUpdates = [{ before: existingFlatView, after: updatedFlatView }];

  if (
    isDefined(existingFlatView.universalOverrides) ||
    isDefined(updatedFlatView.universalOverrides)
  ) {
    viewUpdates.push({
      before: resolveEffectiveUniversalFlatEntity({
        metadataName: 'view',
        universalFlatEntity: existingFlatView,
      }),
      after: resolveEffectiveUniversalFlatEntity({
        metadataName: 'view',
        universalFlatEntity: updatedFlatView,
      }),
    });
  }

  for (const { before, after } of viewUpdates) {
    const calendarErrors = validateFlatViewCalendarFields({
      flatView: after,
      flatFieldMetadataMaps,
    });

    if (calendarErrors.length > 0) {
      validationResult.errors.push(...calendarErrors);
      break;
    }

    const groupByFieldUniversalIdentifier =
      after.mainGroupByFieldMetadataUniversalIdentifier;
    const isKanban = getViewLayoutFromViewType(after.type) === ViewType.KANBAN;
    const becomesKanban =
      isKanban && getViewLayoutFromViewType(before.type) !== ViewType.KANBAN;

    if (
      before.mainGroupByFieldMetadataUniversalIdentifier ===
        groupByFieldUniversalIdentifier &&
      !becomesKanban
    ) {
      continue;
    }

    if (!isDefined(groupByFieldUniversalIdentifier)) {
      if (isKanban) {
        validationResult.errors.push({
          code: ViewExceptionCode.INVALID_VIEW_DATA,
          message: t`Kanban view must have a main group by field`,
          userFriendlyMessage: msg`Kanban view must have a main group by field`,
        });

        return validationResult;
      }

      continue;
    }

    const mainGroupByFieldMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier: groupByFieldUniversalIdentifier,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(mainGroupByFieldMetadata)) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`Kanban main group by field metadata not found`,
        userFriendlyMessage: msg`Kanban main group by field metadata not found`,
      });
      break;
    }

    if (
      mainGroupByFieldMetadata.objectMetadataUniversalIdentifier !==
      after.objectMetadataUniversalIdentifier
    ) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`Group by field must belong to the view object`,
        userFriendlyMessage: msg`Group by field must belong to the view object`,
      });
      break;
    }

    if (
      !isAllowedFlatViewKanbanMainGroupByField({ mainGroupByFieldMetadata })
    ) {
      validationResult.errors.push({
        code: ViewExceptionCode.INVALID_VIEW_DATA,
        message: t`Kanban main group by field must be a SELECT or a many-to-one relation field`,
        userFriendlyMessage: msg`Kanban main group by field must be a select or a many-to-one relation field`,
      });
      break;
    }
  }

  validationResult.errors.push(
    ...validateFlatViewListPinnedField({
      flatView: updatedFlatView,
      flatFieldMetadataMaps,
    }),
  );

  validationResult.errors.push(
    ...validateFlatViewPresetFilter({ flatView: updatedFlatView }),
  );

  return validationResult;
};
