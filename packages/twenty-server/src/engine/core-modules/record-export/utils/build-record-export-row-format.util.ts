import { TOTAL_COUNT_GQL_FIELD_NAME } from 'twenty-shared/constants';
import { RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type GraphqlFieldSelection } from 'src/engine/api/graphql/workspace-resolver-builder/types/graphql-field-selection.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export type RecordExportRowFormat = {
  fieldSelections: GraphqlFieldSelection[];
  connectionResponseKeys: string[];
};

const toSelection = (fieldName: string): GraphqlFieldSelection => ({
  responseKey: fieldName,
  fieldName,
  arguments: {},
  selections: [],
});

// Columns read fields by name, so only a relation loaded with arguments keeps the alias that tells it apart
const keyByFieldName = (
  fieldSelection: GraphqlFieldSelection,
): GraphqlFieldSelection => ({
  ...fieldSelection,
  responseKey:
    Object.keys(fieldSelection.arguments).length > 0
      ? fieldSelection.responseKey
      : fieldSelection.fieldName,
  selections: fieldSelection.selections.map(keyByFieldName),
});

const hasSelection = ({
  fieldSelections,
  fieldName,
}: {
  fieldSelections: GraphqlFieldSelection[];
  fieldName: string;
}) => fieldSelections.some((selection) => selection.fieldName === fieldName);

const withTotalCount = (
  fieldSelection: GraphqlFieldSelection,
): GraphqlFieldSelection =>
  hasSelection({
    fieldSelections: fieldSelection.selections,
    fieldName: TOTAL_COUNT_GQL_FIELD_NAME,
  })
    ? fieldSelection
    : {
        ...fieldSelection,
        selections: [
          ...fieldSelection.selections,
          toSelection(TOTAL_COUNT_GQL_FIELD_NAME),
        ],
      };

// Rows are shaped by findMany's own formatter; every row starts with its id, and a list cell ends with the count it leaves out
export const buildRecordExportRowFormat = ({
  nodeSelections,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  nodeSelections: GraphqlFieldSelection[];
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): RecordExportRowFormat => {
  const { fieldIdByName } = buildFieldMapsFromFlatObjectMetadata(
    flatFieldMetadataMaps,
    flatObjectMetadata,
  );
  const isOneToManyRelation = ({
    fieldName,
  }: Pick<GraphqlFieldSelection, 'fieldName'>) => {
    const field = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldIdByName[fieldName],
      flatEntityMaps: flatFieldMetadataMaps,
    });

    return (
      isDefined(field) &&
      isMorphOrRelationFlatFieldMetadata(field) &&
      field.settings.relationType === RelationType.ONE_TO_MANY
    );
  };
  const fieldSelections = nodeSelections
    .map(keyByFieldName)
    .map((selection) =>
      isOneToManyRelation(selection) &&
      hasSelection({
        fieldSelections: selection.selections,
        fieldName: 'edges',
      })
        ? withTotalCount(selection)
        : selection,
    );

  return {
    fieldSelections: hasSelection({ fieldSelections, fieldName: 'id' })
      ? fieldSelections
      : [toSelection('id'), ...fieldSelections],
    connectionResponseKeys: fieldSelections
      .filter(isOneToManyRelation)
      .map(({ responseKey }) => responseKey),
  };
};
