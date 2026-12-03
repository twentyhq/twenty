import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  getFieldWidgetDisplayModeConfig,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';

const buildFieldConfigurationValidationException = ({
  message,
  userFriendlyMessage,
  widgetTitle,
}: {
  message: string;
  userFriendlyMessage: MessageDescriptor;
  widgetTitle?: string | null;
}): PageLayoutWidgetException => {
  const prefix = isDefined(widgetTitle) ? `Widget "${widgetTitle}": ` : '';

  return new PageLayoutWidgetException(
    prefix + message,
    PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
    { userFriendlyMessage },
  );
};

// Junction fields are also ONE_TO_MANY but render through a dedicated junction path, so they are not valid nested hops
const isPlainOneToManyRelationFlatFieldMetadata = (
  field: FlatFieldMetadata,
): boolean =>
  isFlatFieldMetadataOfType(field, FieldMetadataType.RELATION) &&
  field.settings.relationType === RelationType.ONE_TO_MANY &&
  !isNonEmptyString(field.settings.junctionTargetFieldId);

// A many-to-one first hop scopes the terminal view by the single record it points at
const isPlainRelationFlatFieldMetadata = (field: FlatFieldMetadata): boolean =>
  isFlatFieldMetadataOfType(field, FieldMetadataType.RELATION) &&
  (field.settings.relationType === RelationType.ONE_TO_MANY ||
    field.settings.relationType === RelationType.MANY_TO_ONE) &&
  !isNonEmptyString(field.settings.junctionTargetFieldId);

export const validateFieldConfigurationOrThrow = ({
  widgetConfiguration,
  previousConfiguration,
  widgetObjectMetadataId,
  widgetTitle,
  flatFieldMetadataMaps,
}: {
  widgetConfiguration?: AllPageLayoutWidgetConfiguration | null;
  previousConfiguration?: AllPageLayoutWidgetConfiguration | null;
  widgetObjectMetadataId?: string | null;
  widgetTitle?: string | null;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): void => {
  if (
    !isDefined(widgetConfiguration) ||
    widgetConfiguration.configurationType !== WidgetConfigurationType.FIELD
  ) {
    return;
  }

  const { fieldMetadataId, nestedRelationFieldMetadataId, fieldDisplayMode } =
    widgetConfiguration;

  const isNestedRelation = isDefined(nestedRelationFieldMetadataId);
  if (
    !isNestedRelation &&
    (fieldDisplayMode === FieldDisplayMode.VIEW ||
      (previousConfiguration?.configurationType ===
        WidgetConfigurationType.FIELD &&
        previousConfiguration.fieldMetadataId === fieldMetadataId &&
        previousConfiguration.fieldDisplayMode === fieldDisplayMode &&
        !isDefined(previousConfiguration.nestedRelationFieldMetadataId)))
  ) {
    return;
  }

  const invalidConfiguration = (
    message: string,
    userFriendlyMessage: MessageDescriptor,
  ) =>
    buildFieldConfigurationValidationException({
      message,
      userFriendlyMessage,
      widgetTitle,
    });

  const sourceField = findActiveFlatFieldMetadataById(
    fieldMetadataId,
    flatFieldMetadataMaps,
  );

  if (!isDefined(sourceField)) {
    throw invalidConfiguration(
      `fieldMetadataId "${fieldMetadataId}" not found.`,
      msg`The field configured for this widget could not be found.`,
    );
  }

  if (
    isDefined(widgetObjectMetadataId) &&
    sourceField.objectMetadataId !== widgetObjectMetadataId
  ) {
    throw invalidConfiguration(
      `fieldMetadataId "${fieldMetadataId}" does not belong to the widget object.`,
      msg`${sourceField.label} does not belong to this widget's object.`,
    );
  }

  if (!isNestedRelation) {
    const { availableDisplayModes } = getFieldWidgetDisplayModeConfig({
      fieldType: sourceField.type,
      relationType: isFlatFieldMetadataOfType(
        sourceField,
        FieldMetadataType.RELATION,
      )
        ? sourceField.settings.relationType
        : undefined,
    });
    if (!availableDisplayModes.includes(fieldDisplayMode)) {
      throw invalidConfiguration(
        `Field "${sourceField.name}" supports these display modes: ${availableDisplayModes.join(', ')}.`,
        msg`This display mode is unavailable for the selected field.`,
      );
    }
    return;
  }

  // Inline display modes would render the first hop's relation field instead of the nested view
  if (fieldDisplayMode !== FieldDisplayMode.TABLE) {
    throw invalidConfiguration(
      `nestedRelationFieldMetadataId requires fieldDisplayMode "${FieldDisplayMode.TABLE}", got "${fieldDisplayMode}".`,
      msg`A nested relation widget must use the table layout.`,
    );
  }

  if (!isPlainRelationFlatFieldMetadata(sourceField)) {
    throw invalidConfiguration(
      `nestedRelationFieldMetadataId requires "${sourceField.label}" to be a one-to-many or many-to-one relation field.`,
      msg`${sourceField.label} must be a one-to-many or many-to-one relation field.`,
    );
  }

  const nestedField = findActiveFlatFieldMetadataById(
    nestedRelationFieldMetadataId,
    flatFieldMetadataMaps,
  );

  if (!isDefined(nestedField)) {
    throw invalidConfiguration(
      `nestedRelationFieldMetadataId "${nestedRelationFieldMetadataId}" not found.`,
      msg`The nested relation field configured for this widget could not be found.`,
    );
  }

  if (!isPlainOneToManyRelationFlatFieldMetadata(nestedField)) {
    throw invalidConfiguration(
      `nestedRelationFieldMetadataId "${nestedField.label}" must be a one-to-many relation field.`,
      msg`${nestedField.label} must be a one-to-many relation field.`,
    );
  }

  if (
    nestedField.objectMetadataId !== sourceField.relationTargetObjectMetadataId
  ) {
    throw invalidConfiguration(
      `nestedRelationFieldMetadataId "${nestedField.label}" does not belong to the relation target of "${sourceField.label}".`,
      msg`${nestedField.label} does not belong to the object ${sourceField.label} points to.`,
    );
  }
};
