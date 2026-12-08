import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const isAppEventPropertyOptionsLogicFunction = ({
  flatLogicFunction,
  applicationFlatEventMetadatas,
}: {
  flatLogicFunction: Pick<FlatLogicFunction, 'universalIdentifier'>;
  applicationFlatEventMetadatas: Pick<FlatEventMetadata, 'schema'>[];
}): boolean =>
  applicationFlatEventMetadatas.some((flatEventMetadata) =>
    Object.values(flatEventMetadata.schema.properties ?? {}).some(
      (property) =>
        property.optionsLogicFunctionUniversalIdentifier ===
        flatLogicFunction.universalIdentifier,
    ),
  );
