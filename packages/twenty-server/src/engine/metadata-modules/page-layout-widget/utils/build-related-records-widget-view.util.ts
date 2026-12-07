import { t } from '@lingui/core/macro';
import { FieldMetadataType, RelationType, ViewType } from 'twenty-shared/types';
import {
  getCurrentRecordViewFilter,
  getDefaultRecordTableWidgetViewFields,
  getFieldWidgetRelationFilterPath,
  isDefined,
  isMorphRelationHead,
} from 'twenty-shared/utils';
import { v5 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { isMorphRelationTargetFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-relation-target-flat-field-metadata.util';
import { fromCreateViewInputToFlatViewToCreate } from 'src/engine/metadata-modules/flat-view/utils/from-create-view-input-to-flat-view-to-create.util';
import { fromCreateViewFieldInputToFlatViewFieldToCreate } from 'src/engine/metadata-modules/flat-view-field/utils/from-create-view-field-input-to-flat-view-field-to-create.util';
import { fromCreateViewFilterInputToFlatViewFilterToCreate } from 'src/engine/metadata-modules/flat-view-filter/utils/from-create-view-filter-input-to-flat-view-filter-to-create.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type FieldConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/field-configuration.dto';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';
import { findReverseJunctionTargetField } from 'src/engine/metadata-modules/page-layout-widget/utils/find-reverse-junction-target-field.util';

export const buildRelatedRecordsWidgetView = ({
  widgetId,
  sourceObjectMetadataId,
  createdByUserWorkspaceId,
  configuration,
  flatApplication,
  ...maps
}: {
  widgetId: string;
  sourceObjectMetadataId: string;
  createdByUserWorkspaceId?: string;
  configuration: FieldConfigurationDTO;
  flatApplication: FlatApplication;
} & Pick<
  AllFlatEntityMaps,
  | 'flatFieldMetadataMaps'
  | 'flatFieldMetadataOptionMaps'
  | 'flatObjectMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFilterGroupMaps'
  | 'flatViewFieldGroupMaps'
>) => {
  const findField = (id?: string | null) =>
    findActiveFlatFieldMetadataById(id, maps.flatFieldMetadataMaps);
  const invalidRelation = () =>
    new PageLayoutWidgetException(
      'Cannot create a related-records view without an unambiguous relation to the current record.',
      PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
    );
  const findObject = (id: string) => {
    const object = resolveEffectiveFlatEntity({
      metadataName: 'objectMetadata',
      flatEntity: findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: id,
        flatEntityMaps: maps.flatObjectMetadataMaps,
      }),
    });
    if (!object.isActive) {
      throw invalidRelation();
    }
    return object;
  };
  const source = findField(configuration.fieldMetadataId);
  if (
    !isDefined(source) ||
    source.objectMetadataId !== sourceObjectMetadataId ||
    !isFlatFieldMetadataOfType(source, FieldMetadataType.RELATION) ||
    !isDefined(source.relationTargetObjectMetadataId) ||
    !isDefined(source.relationTargetFieldMetadataId)
  ) {
    throw invalidRelation();
  }
  const intermediate = findObject(source.relationTargetObjectMetadataId);
  const inverse = findField(source.relationTargetFieldMetadataId);
  if (!isDefined(inverse) || inverse.objectMetadataId !== intermediate.id) {
    throw invalidRelation();
  }
  const intermediateFields = intermediate.fieldIds
    .map(findField)
    .filter(isDefined);
  const secondHopId =
    configuration.nestedRelationFieldMetadataId ??
    source.settings.junctionTargetFieldId;
  let secondHop = findField(secondHopId);
  if (isDefined(secondHopId)) {
    if (
      !isDefined(secondHop) ||
      secondHop.objectMetadataId !== intermediate.id ||
      secondHop.type !== FieldMetadataType.RELATION
    ) {
      throw invalidRelation();
    }
  } else {
    const reverseJunctionFields = intermediateFields.filter(
      (field) =>
        findReverseJunctionTargetField({
          ownerFieldId: field.relationTargetFieldMetadataId,
          inverseFieldId: inverse.id,
          flatFieldMetadataMaps: maps.flatFieldMetadataMaps,
        })?.id === field.id,
    );
    if (
      reverseJunctionFields.length > 1 ||
      (reverseJunctionFields.length === 0 &&
        findField(intermediate.labelIdentifierFieldMetadataId)?.type ===
          FieldMetadataType.UUID &&
        intermediateFields.some(isMorphRelationHead))
    ) {
      throw invalidRelation();
    }
    secondHop = reverseJunctionFields[0] ?? null;
  }

  if (
    isDefined(secondHop) &&
    !isDefined(configuration.nestedRelationFieldMetadataId) &&
    (!isFlatFieldMetadataOfType(secondHop, FieldMetadataType.RELATION) ||
      secondHop.settings.relationType !== RelationType.MANY_TO_ONE)
  ) {
    throw invalidRelation();
  }

  const sourceInverse =
    isDefined(secondHop) &&
    !isDefined(configuration.nestedRelationFieldMetadataId) &&
    isDefined(inverse.morphId)
      ? (intermediateFields.find(
          (field) =>
            isMorphRelationHead(field) && field.morphId === inverse.morphId,
        ) ?? inverse)
      : inverse;
  const path = getFieldWidgetRelationFilterPath({
    sourceField: { ...source, relationTargetFieldMetadataId: sourceInverse.id },
    sourceRelationType: source.settings.relationType,
    secondHop,
  });
  if (
    !isDefined(path.targetObjectMetadataId) ||
    !isDefined(path.inverseFieldMetadataId) ||
    (!isDefined(configuration.nestedRelationFieldMetadataId) &&
      source.settings.relationType !== RelationType.ONE_TO_MANY)
  ) {
    throw invalidRelation();
  }
  const object = findObject(path.targetObjectMetadataId);
  const fields = findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: object.fieldIds,
    flatEntityMaps: maps.flatFieldMetadataMaps,
  })
    .filter((field) => !isMorphRelationTargetFlatFieldMetadata(field))
    .map((field) =>
      resolveEffectiveFlatEntity({
        metadataName: 'fieldMetadata',
        flatEntity: field,
      }),
    );
  // Concurrent requests for the same widget must not create two backing views.
  const id = v5('related-records-view', widgetId);
  const { flatViewToCreate } = fromCreateViewInputToFlatViewToCreate({
    createViewInput: {
      id,
      name: t`${object.labelPlural} Table`,
      icon: object.icon ?? 'IconTable',
      objectMetadataId: object.id,
      type: ViewType.TABLE_WIDGET,
      isCompact: false,
    },
    flatApplication,
    createdByUserWorkspaceId,
    ...maps,
  });
  const flatViewMaps = {
    ...maps.flatViewMaps,
    universalIdentifierById: {
      ...maps.flatViewMaps.universalIdentifierById,
      [id]: flatViewToCreate.universalIdentifier,
    },
  };
  const context = { ...maps, flatApplication, flatViewMaps };
  const viewFields = getDefaultRecordTableWidgetViewFields(
    fields,
    object.labelIdentifierFieldMetadataId,
  ).map((field) =>
    fromCreateViewFieldInputToFlatViewFieldToCreate({
      ...context,
      createViewFieldInput: { ...field, viewId: id },
    }),
  );
  const filter = fromCreateViewFilterInputToFlatViewFilterToCreate({
    ...context,
    createViewFilterInput: {
      viewId: id,
      ...getCurrentRecordViewFilter(
        path.inverseFieldMetadataId,
        path.relationTargetFieldMetadataId,
      ),
    },
  });
  return {
    id,
    flatViewMaps,
    operations: {
      view: {
        flatEntityToCreate: [flatViewToCreate],
        flatEntityToUpdate: [],
        flatEntityToDelete: [],
      },
      viewField: {
        flatEntityToCreate: viewFields,
        flatEntityToUpdate: [],
        flatEntityToDelete: [],
      },
      viewFilter: {
        flatEntityToCreate: [filter],
        flatEntityToUpdate: [],
        flatEntityToDelete: [],
      },
    },
  };
};
