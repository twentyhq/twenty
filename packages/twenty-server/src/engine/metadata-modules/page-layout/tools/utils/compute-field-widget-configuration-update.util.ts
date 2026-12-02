import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type PageLayoutWidgetViewToolContext } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { getFieldWidgetDisplayModeOptions } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-display-mode-options.util';
import { computeWidgetViewState } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-state.util';
import { isRestorableFieldWidgetView } from 'src/engine/metadata-modules/page-layout/tools/utils/is-restorable-field-widget-view.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';

const buildInvalidWidgetDataException = (message: string) =>
  new PageLayoutWidgetException(
    message,
    PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
  );

const assertFieldDisplayModeAllowedOrThrow = ({
  fieldDisplayMode,
  context,
}: {
  fieldDisplayMode: FieldDisplayMode;
  context: Pick<
    PageLayoutWidgetViewToolContext,
    'flatWidget' | 'widgetViewState' | 'flatEntityMaps'
  >;
}) => {
  const { flatWidget, widgetViewState, flatEntityMaps } = context;

  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    throw buildInvalidWidgetDataException(
      'fieldDisplayMode only applies to Related Records and field widgets (type FIELD).',
    );
  }

  const { configuration } = flatWidget;

  if (
    isDefined(configuration.nestedRelationFieldMetadataId) &&
    fieldDisplayMode !== FieldDisplayMode.TABLE
  ) {
    throw buildInvalidWidgetDataException(
      'Nested relation widgets only support the embedded view layouts; fieldDisplayMode must be TABLE.',
    );
  }

  const fieldWidgetDisplayModeOptions = getFieldWidgetDisplayModeOptions({
    fieldMetadataId: configuration.fieldMetadataId,
    flatFieldMetadataMaps: flatEntityMaps.flatFieldMetadataMaps,
  });

  if (!isDefined(fieldWidgetDisplayModeOptions)) {
    throw buildInvalidWidgetDataException(
      `The field shown by widget "${flatWidget.title}" no longer exists.`,
    );
  }

  const { flatFieldMetadata, availableDisplayModes } =
    fieldWidgetDisplayModeOptions;

  if (
    !isDefined(configuration.nestedRelationFieldMetadataId) &&
    !availableDisplayModes.includes(fieldDisplayMode)
  ) {
    throw buildInvalidWidgetDataException(
      `Field "${flatFieldMetadata.name}" (${flatFieldMetadata.type}) can be displayed as: ${availableDisplayModes.join(', ')}.`,
    );
  }

  if (
    fieldDisplayMode !== FieldDisplayMode.TABLE ||
    isDefined(configuration.nestedRelationFieldMetadataId)
  ) {
    return;
  }

  if (widgetViewState?.status === 'VISIBLE') {
    return;
  }

  const storedWidgetViewState = isNonEmptyString(configuration.viewId)
    ? computeWidgetViewState({ viewId: configuration.viewId, flatEntityMaps })
    : undefined;

  if (
    !isRestorableFieldWidgetView({
      storedWidgetViewState,
      relationFlatFieldMetadata: flatFieldMetadata,
      flatViewFilterMaps: flatEntityMaps.flatViewFilterMaps,
    })
  ) {
    throw buildInvalidWidgetDataException(
      `Widget "${flatWidget.title}" has no embedded view to show. Ask the user to pick Layout > Table once in Edit Layout.`,
    );
  }
};

const assertIsUIEditableAllowedOrThrow = ({
  fieldDisplayMode,
  flatWidget,
}: {
  fieldDisplayMode: FieldDisplayMode | undefined;
  flatWidget: PageLayoutWidgetViewToolContext['flatWidget'];
}) => {
  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    return;
  }

  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    throw buildInvalidWidgetDataException(
      'isUIEditable only applies to Related Records (FIELD) and record table widgets.',
    );
  }

  const targetFieldDisplayMode =
    fieldDisplayMode ?? flatWidget.configuration.fieldDisplayMode;

  if (targetFieldDisplayMode !== FieldDisplayMode.TABLE) {
    throw buildInvalidWidgetDataException(
      `isUIEditable only applies to a Related Records widget showing its embedded view (fieldDisplayMode TABLE); widget "${flatWidget.title}" is ${targetFieldDisplayMode}.`,
    );
  }
};

export const computeFieldWidgetConfigurationUpdate = ({
  fieldDisplayMode,
  isUIEditable,
  context,
}: {
  fieldDisplayMode: FieldDisplayMode | undefined;
  isUIEditable: boolean | undefined;
  context: Pick<
    PageLayoutWidgetViewToolContext,
    'flatWidget' | 'widgetViewState' | 'flatEntityMaps'
  >;
}): AllPageLayoutWidgetConfiguration => {
  const { flatWidget } = context;

  if (isDefined(fieldDisplayMode)) {
    assertFieldDisplayModeAllowedOrThrow({ fieldDisplayMode, context });
  }

  if (isDefined(isUIEditable)) {
    assertIsUIEditableAllowedOrThrow({ fieldDisplayMode, flatWidget });
  }

  return {
    ...flatWidget.configuration,
    ...(isDefined(fieldDisplayMode) && { fieldDisplayMode }),
    ...(isDefined(isUIEditable) && { isUIEditable }),
  };
};
