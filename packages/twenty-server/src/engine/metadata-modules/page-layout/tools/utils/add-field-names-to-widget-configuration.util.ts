import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

const FIELD_NAME_KEY_BY_FIELD_METADATA_ID_KEY: Record<string, string> = {
  fieldMetadataId: 'fieldName',
  aggregateFieldMetadataId: 'aggregateFieldName',
  primaryAxisGroupByFieldMetadataId: 'primaryAxisGroupByFieldName',
  secondaryAxisGroupByFieldMetadataId: 'secondaryAxisGroupByFieldName',
  groupByFieldMetadataId: 'groupByFieldName',
};

const addFieldNames = (
  value: Record<string, unknown>,
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
): Record<string, unknown> => {
  const withFieldNames: Record<string, unknown> = { ...value };

  for (const [fieldMetadataIdKey, fieldNameKey] of Object.entries(
    FIELD_NAME_KEY_BY_FIELD_METADATA_ID_KEY,
  )) {
    const fieldMetadataId = value[fieldMetadataIdKey];

    if (typeof fieldMetadataId !== 'string') {
      continue;
    }

    const field = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (isDefined(field)) {
      withFieldNames[fieldNameKey] = field.name;
    }
  }

  return withFieldNames;
};

// Ids take precedence over names on save, so the output can be saved back unchanged
export const addFieldNamesToWidgetConfiguration = <
  TConfiguration extends object,
>({
  configuration,
  flatFieldMetadataMaps,
}: {
  configuration: TConfiguration;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): TConfiguration => {
  const withFieldNames = addFieldNames(
    configuration as Record<string, unknown>,
    flatFieldMetadataMaps,
  );
  const { ratioAggregateConfig, filter } = withFieldNames;

  if (isPlainObject(ratioAggregateConfig)) {
    withFieldNames.ratioAggregateConfig = addFieldNames(
      ratioAggregateConfig,
      flatFieldMetadataMaps,
    );
  }

  if (isPlainObject(filter) && Array.isArray(filter.recordFilters)) {
    withFieldNames.filter = {
      ...filter,
      recordFilters: filter.recordFilters.map((recordFilter: unknown) =>
        isPlainObject(recordFilter)
          ? addFieldNames(recordFilter, flatFieldMetadataMaps)
          : recordFilter,
      ),
    };
  }

  return withFieldNames as TConfiguration;
};
