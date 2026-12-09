import { msg, t } from '@lingui/core/macro';
import {
  FieldMetadataType,
  ViewFilterOperand,
  ViewType,
} from 'twenty-shared/types';
import {
  getDefaultRecordTableWidgetViewFields,
  getFieldWidgetRelationFilterPath,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { isMorphRelationTargetFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-relation-target-flat-field-metadata.util';
import { resolveRelationFromFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/resolve-relation-from-flat-field-metadata.util';
import { fromCreateViewFieldInputToFlatViewFieldToCreate } from 'src/engine/metadata-modules/flat-view-field/utils/from-create-view-field-input-to-flat-view-field-to-create.util';
import { fromCreateViewFilterInputToFlatViewFilterToCreate } from 'src/engine/metadata-modules/flat-view-filter/utils/from-create-view-filter-input-to-flat-view-filter-to-create.util';
import { fromCreateViewInputToFlatViewToCreate } from 'src/engine/metadata-modules/flat-view/utils/from-create-view-input-to-flat-view-to-create.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type CreateViewInput } from 'src/engine/metadata-modules/view/dtos/inputs/create-view.input';
import { type FieldsConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/fields-configuration.dto';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type FieldConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/field-configuration.dto';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';

const buildUnsupportedFieldException = () =>
  new PageLayoutWidgetException(
    'Cannot create a related-records view for this field. Choose a Table layout in Edit Layout.',
    PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
    {
      userFriendlyMessage: msg`Cannot create a related-records view for this field. Choose a Table layout in Edit Layout.`,
    },
  );

export const buildPageLayoutWidgetViewOrThrow = ({
  configuration,
  objectMetadataId,
  flatApplication,
  flatFieldMetadataMaps,
  flatFieldMetadataOptionMaps,
  flatObjectMetadataMaps,
  flatViewMaps,
  flatViewFieldGroupMaps,
  flatViewFilterGroupMaps,
}: {
  configuration: FieldConfigurationDTO | FieldsConfigurationDTO;
  objectMetadataId?: string | null;
  flatApplication: FlatApplication;
} & Pick<
  AllFlatEntityMaps,
  | 'flatFieldMetadataMaps'
  | 'flatFieldMetadataOptionMaps'
  | 'flatObjectMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFieldGroupMaps'
  | 'flatViewFilterGroupMaps'
>) => {
  const buildView = (createViewInput: CreateViewInput) => {
    const { flatViewToCreate } = fromCreateViewInputToFlatViewToCreate({
      createViewInput,
      flatApplication,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatObjectMetadataMaps,
    });

    return {
      configuration: { ...configuration, viewId: flatViewToCreate.id },
      flatViewMaps: {
        ...flatViewMaps,
        universalIdentifierById: {
          ...flatViewMaps.universalIdentifierById,
          [flatViewToCreate.id]: flatViewToCreate.universalIdentifier,
        },
      },
      flatEntityOperations: {
        view: {
          flatEntityToCreate: [flatViewToCreate],
          flatEntityToUpdate: [],
          flatEntityToDelete: [],
        },
      },
    };
  };

  if (configuration.configurationType === WidgetConfigurationType.FIELDS) {
    if (!isDefined(objectMetadataId)) {
      throw new PageLayoutWidgetException(
        'A Fields widget requires a record page object.',
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      );
    }
    const object = resolveEffectiveFlatEntity({
      metadataName: 'objectMetadata',
      flatEntity: findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: objectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      }),
    });

    return buildView({
      name: t`${object.labelSingular} Fields`,
      icon: 'IconListDetails',
      objectMetadataId,
      type: ViewType.FIELDS_WIDGET,
    });
  }

  const sourceField = findActiveFlatFieldMetadataById(
    configuration.fieldMetadataId,
    flatFieldMetadataMaps,
  );

  if (
    !isDefined(sourceField) ||
    !isFlatFieldMetadataOfType(sourceField, FieldMetadataType.RELATION)
  ) {
    throw buildUnsupportedFieldException();
  }

  const secondHopFieldId =
    configuration.nestedRelationFieldMetadataId ??
    sourceField.settings.junctionTargetFieldId;
  const secondHopField = findActiveFlatFieldMetadataById(
    secondHopFieldId,
    flatFieldMetadataMaps,
  );
  const secondHopRelationField =
    isDefined(secondHopField) &&
    isFlatFieldMetadataOfType(secondHopField, FieldMetadataType.RELATION)
      ? secondHopField
      : undefined;

  if (isDefined(secondHopFieldId) && !isDefined(secondHopRelationField)) {
    throw buildUnsupportedFieldException();
  }

  const getRelationHop = (
    field: FlatFieldMetadata<FieldMetadataType.RELATION>,
  ) => {
    const relation = resolveRelationFromFlatFieldMetadata({
      sourceFlatFieldMetadata: field,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
    });

    return {
      relationTargetObjectMetadataId: relation?.targetObjectMetadata.id,
      relationTargetFieldMetadataId: relation?.targetFieldMetadata.id,
    };
  };

  const path = getFieldWidgetRelationFilterPath({
    sourceField: getRelationHop(sourceField),
    sourceRelationType: sourceField.settings.relationType,
    secondHop: isDefined(secondHopRelationField)
      ? getRelationHop(secondHopRelationField)
      : undefined,
  });
  const targetFlatObjectMetadata = isDefined(path.targetObjectMetadataId)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: path.targetObjectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      })
    : undefined;

  if (
    !isDefined(targetFlatObjectMetadata) ||
    !isDefined(path.inverseFieldMetadataId)
  ) {
    throw buildUnsupportedFieldException();
  }

  const targetObject = resolveEffectiveFlatEntity({
    metadataName: 'objectMetadata',
    flatEntity: targetFlatObjectMetadata,
  });
  const view = buildView({
    name: t`${targetObject.labelPlural} Table`,
    icon: targetObject.icon ?? 'IconTable',
    objectMetadataId: targetObject.id,
    type: ViewType.TABLE_WIDGET,
    isCompact: false,
  });
  const { viewId } = view.configuration;

  const targetFields = findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: targetObject.fieldIds,
    flatEntityMaps: flatFieldMetadataMaps,
  })
    .filter((field) => !isMorphRelationTargetFlatFieldMetadata(field))
    .map((field) =>
      resolveEffectiveFlatEntity({
        metadataName: 'fieldMetadata',
        flatEntity: field,
      }),
    );

  const flatViewFieldsToCreate = getDefaultRecordTableWidgetViewFields({
    fields: targetFields,
    labelIdentifierFieldMetadataId: targetObject.labelIdentifierFieldMetadataId,
  }).map((viewField) =>
    fromCreateViewFieldInputToFlatViewFieldToCreate({
      createViewFieldInput: { ...viewField, viewId },
      flatApplication,
      flatFieldMetadataMaps,
      flatViewMaps: view.flatViewMaps,
      flatViewFieldGroupMaps,
    }),
  );

  const flatViewFilterToCreate =
    fromCreateViewFilterInputToFlatViewFilterToCreate({
      createViewFilterInput: {
        viewId,
        fieldMetadataId: path.inverseFieldMetadataId,
        operand: ViewFilterOperand.IS,
        value: JSON.stringify({
          selectedRecordIds: [],
          isCurrentRecordSelected: true,
        }),
        relationTargetFieldMetadataId:
          path.relationTargetFieldMetadataId ?? undefined,
      },
      flatApplication,
      flatFieldMetadataMaps,
      flatViewMaps: view.flatViewMaps,
      flatViewFilterGroupMaps,
    });

  return {
    ...view,
    flatEntityOperations: {
      ...view.flatEntityOperations,
      viewField: {
        flatEntityToCreate: flatViewFieldsToCreate,
        flatEntityToUpdate: [],
        flatEntityToDelete: [],
      },
      viewFilter: {
        flatEntityToCreate: [flatViewFilterToCreate],
        flatEntityToUpdate: [],
        flatEntityToDelete: [],
      },
    },
  };
};
