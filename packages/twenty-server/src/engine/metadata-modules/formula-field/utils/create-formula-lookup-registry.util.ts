import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FormulaSqlLookup } from 'src/engine/metadata-modules/formula-field/types/formula-sql-lookup.type';
import { type WorkspaceComputedLookupShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

export const createFormulaLookupRegistry = ({
  flatFieldMetadataMaps,
}: {
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<OrmFlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
}): {
  registerLookup: (lookup: FormulaSqlLookup) => string | undefined;
  getLookupShapes: () => WorkspaceComputedLookupShape[];
} => {
  const lookupShapeByRelationFieldName = new Map<
    string,
    WorkspaceComputedLookupShape
  >();

  return {
    registerLookup: ({
      relationFieldName,
      recordIdExpression,
      targetFieldUniversalIdentifier,
    }) => {
      const registeredLookupShape =
        lookupShapeByRelationFieldName.get(relationFieldName);

      if (isDefined(registeredLookupShape)) {
        return registeredLookupShape.alias;
      }

      const targetObjectMetadataId =
        flatFieldMetadataMaps.byUniversalIdentifier[
          targetFieldUniversalIdentifier
        ]?.objectMetadataId;

      if (!isDefined(targetObjectMetadataId)) {
        return undefined;
      }

      const alias = `lookup${lookupShapeByRelationFieldName.size}`;

      lookupShapeByRelationFieldName.set(relationFieldName, {
        alias,
        targetObjectMetadataId,
        recordIdExpression,
      });

      return alias;
    },
    getLookupShapes: () => [...lookupShapeByRelationFieldName.values()],
  };
};
