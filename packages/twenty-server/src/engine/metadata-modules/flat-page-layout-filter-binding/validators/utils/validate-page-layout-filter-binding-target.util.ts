import { msg } from '@lingui/core/macro';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isRelationUniversalFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-relation-universal-flat-field-metadata-of-type.util';
import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { getPageLayoutFilterBindingRelationTargetMessage } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-relation-target-message.util';
import { getPageLayoutFilterBindingValidationMessage } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-validation-message.util';
import { buildPageLayoutFilterBindingValidationError } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/build-page-layout-filter-binding-validation-error.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { RECORD_FILTER_FIELD_PATH_FAILURE_REASON } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/record-filter-field-path-failure-reason.constant';
import { resolveRecordFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/resolve-record-filter-field-path.util';

export const validatePageLayoutFilterBindingTarget = ({
  binding,
  shouldIgnoreUnavailableTargets = false,
  flatEntityMaps: {
    flatFieldMetadataMaps,
    flatPageLayoutFilterMaps,
    flatPageLayoutTabMaps,
    flatPageLayoutWidgetMaps,
  },
}: {
  binding: Pick<
    UniversalFlatPageLayoutFilterBinding,
    | 'pageLayoutFilterUniversalIdentifier'
    | 'pageLayoutWidgetUniversalIdentifier'
    | 'fieldMetadataUniversalIdentifier'
    | 'relationTargetFieldMetadataUniversalIdentifier'
    | 'subFieldName'
  >;
  flatEntityMaps: Pick<
    MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'pageLayoutFilterBinding'>,
    | 'flatFieldMetadataMaps'
    | 'flatPageLayoutFilterMaps'
    | 'flatPageLayoutTabMaps'
    | 'flatPageLayoutWidgetMaps'
  >;
  shouldIgnoreUnavailableTargets?: boolean;
}): FlatEntityValidationError | undefined => {
  const filter =
    flatPageLayoutFilterMaps.byUniversalIdentifier[
      binding.pageLayoutFilterUniversalIdentifier
    ];
  const widget =
    flatPageLayoutWidgetMaps.byUniversalIdentifier[
      binding.pageLayoutWidgetUniversalIdentifier
    ];
  const field =
    flatFieldMetadataMaps.byUniversalIdentifier[
      binding.fieldMetadataUniversalIdentifier
    ];

  if (
    !isDefined(filter) ||
    isDefined(filter.deletedAt) ||
    !resolveEffectiveFlatEntityProperty({
      metadataName: 'pageLayoutFilter',
      flatEntity: filter,
      property: 'isActive',
    })
  ) {
    return shouldIgnoreUnavailableTargets
      ? undefined
      : buildPageLayoutFilterBindingValidationError(
          msg`Choose an active filter on this layout.`,
        );
  }

  const effectiveWidget = isDefined(widget)
    ? resolveEffectiveUniversalFlatEntity({
        metadataName: 'pageLayoutWidget',
        universalFlatEntity: widget,
      })
    : undefined;
  const tab = isDefined(effectiveWidget)
    ? flatPageLayoutTabMaps.byUniversalIdentifier[
        effectiveWidget.pageLayoutTabUniversalIdentifier
      ]
    : undefined;
  const isFieldActive =
    isDefined(field) &&
    resolveEffectiveFlatEntityProperty({
      metadataName: 'fieldMetadata',
      flatEntity: field,
      property: 'isActive',
    });
  const { relationTargetFieldMetadataUniversalIdentifier } = binding;
  let filterField = field;

  if (
    isDefined(relationTargetFieldMetadataUniversalIdentifier) &&
    isDefined(field) &&
    isFieldActive
  ) {
    const targetField = resolveRecordFilterFieldPath({
      flatFieldMetadata: field,
      objectMetadataUniversalIdentifier:
        field.objectMetadataUniversalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier,
      flatFieldMetadataMaps,
    });

    if ('failureReason' in targetField) {
      if (
        shouldIgnoreUnavailableTargets &&
        (targetField.failureReason ===
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.INACTIVE ||
          !isDefined(
            flatFieldMetadataMaps.byUniversalIdentifier[
              relationTargetFieldMetadataUniversalIdentifier
            ],
          ))
      ) {
        return undefined;
      }

      return buildPageLayoutFilterBindingValidationError(
        getPageLayoutFilterBindingRelationTargetMessage(
          targetField.failureReason,
        ),
      );
    }

    filterField = targetField.comparedFlatFieldMetadata;
  }

  const userFriendlyMessage = getPageLayoutFilterBindingValidationMessage({
    filter: {
      pageLayoutId: filter.pageLayoutUniversalIdentifier,
      type: filter.type,
      targetObjectMetadataId: filter.targetObjectMetadataUniversalIdentifier,
    },
    shouldIgnoreUnavailableTargets,
    widget: isDefined(effectiveWidget)
      ? {
          ...effectiveWidget,
          objectMetadataId: effectiveWidget.objectMetadataUniversalIdentifier,
        }
      : undefined,
    tab: isDefined(tab)
      ? {
          deletedAt: tab.deletedAt,
          pageLayoutId: tab.pageLayoutUniversalIdentifier,
          isActive: resolveEffectiveFlatEntityProperty({
            metadataName: 'pageLayoutTab',
            flatEntity: tab,
            property: 'isActive',
          }),
        }
      : undefined,
    subFieldName: binding.subFieldName,
    workspaceMemberObjectMetadataId:
      STANDARD_OBJECTS.workspaceMember.universalIdentifier,
    field:
      isDefined(field) && isDefined(filterField)
        ? {
            type: filterField.type,
            objectMetadataId: field.objectMetadataUniversalIdentifier,
            isActive: isFieldActive,
            isManyToOneRelation: isRelationUniversalFlatFieldMetadataOfType({
              flatFieldMetadata: filterField,
              relationType: RelationType.MANY_TO_ONE,
            }),
            relationTargetObjectMetadataId:
              filterField.relationTargetObjectMetadataUniversalIdentifier,
          }
        : undefined,
  });

  return isDefined(userFriendlyMessage)
    ? buildPageLayoutFilterBindingValidationError(userFriendlyMessage)
    : undefined;
};
