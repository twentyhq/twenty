import omit from 'lodash.omit';
import { isPlainObject } from 'twenty-shared/utils';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { type SaveWidgetConfigurationInput } from 'src/engine/metadata-modules/page-layout/tools/schemas/widget.schema';

const FIELD_NAME_TO_ID_KEYS: Record<string, string> = {
  fieldName: 'fieldMetadataId',
  aggregateFieldName: 'aggregateFieldMetadataId',
  primaryAxisGroupByFieldName: 'primaryAxisGroupByFieldMetadataId',
  secondaryAxisGroupByFieldName: 'secondaryAxisGroupByFieldMetadataId',
  groupByFieldName: 'groupByFieldMetadataId',
};

// Keys the caller leaves out keep their stored value; a field given by name replaces the stored id
export const mergeWidgetConfiguration = ({
  storedConfiguration,
  configuration,
}: {
  storedConfiguration: AllPageLayoutWidgetConfiguration;
  configuration: SaveWidgetConfigurationInput;
}): Record<string, unknown> => {
  const replacedIdKeys = Object.entries(FIELD_NAME_TO_ID_KEYS)
    .filter(
      ([nameKey, idKey]) =>
        nameKey in configuration && !(idKey in configuration),
    )
    .map(([, idKey]) => idKey);
  const mergedConfiguration: Record<string, unknown> = {
    ...omit(storedConfiguration, replacedIdKeys),
    ...configuration,
  };

  if (
    storedConfiguration.configurationType ===
      WidgetConfigurationType.STANDALONE_RICH_TEXT &&
    isPlainObject(mergedConfiguration.body) &&
    mergedConfiguration.body.markdown === storedConfiguration.body?.markdown
  ) {
    mergedConfiguration.body = storedConfiguration.body;
  }

  return mergedConfiguration;
};
