import { TOTAL_COUNT_GQL_FIELD_NAME } from 'twenty-shared/constants';
import { RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findSelectionsOfField } from 'src/engine/api/graphql/direct-execution/utils/build-common-selected-fields.util';
import { type GraphqlFieldSelection } from 'src/engine/api/graphql/workspace-resolver-builder/types/graphql-field-selection.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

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

const withSelection = ({
  fieldSelections,
  fieldName,
}: {
  fieldSelections: GraphqlFieldSelection[];
  fieldName: string;
}) =>
  hasSelection({ fieldSelections, fieldName })
    ? fieldSelections
    : [...fieldSelections, toSelection(fieldName)];

// The columns come from what the query selects; the export also reads each row's id and, after a list cell, the count it leaves out
export const buildRecordExportNodeSelections = ({
  fieldSelections,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  fieldSelections: GraphqlFieldSelection[];
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): {
  nodeSelections: GraphqlFieldSelection[];
  readNodeSelections: GraphqlFieldSelection[];
} => {
  const { fieldIdByName } = buildFieldMapsFromFlatObjectMetadata(
    flatFieldMetadataMaps,
    flatObjectMetadata,
  );
  const isOneToManyRelation = (fieldName: string) => {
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
  // Aliases can select edges and node more than once
  const nodeSelections = findSelectionsOfField({
    fieldSelections: findSelectionsOfField({
      fieldSelections,
      fieldName: 'edges',
    }),
    fieldName: 'node',
  }).map(keyByFieldName);

  return {
    nodeSelections,
    readNodeSelections: [
      ...(hasSelection({ fieldSelections: nodeSelections, fieldName: 'id' })
        ? []
        : [toSelection('id')]),
      ...nodeSelections.map((selection) =>
        isOneToManyRelation(selection.fieldName) &&
        hasSelection({
          fieldSelections: selection.selections,
          fieldName: 'edges',
        })
          ? {
              ...selection,
              selections: withSelection({
                fieldSelections: selection.selections,
                fieldName: TOTAL_COUNT_GQL_FIELD_NAME,
              }),
            }
          : selection,
      ),
    ],
  };
};
