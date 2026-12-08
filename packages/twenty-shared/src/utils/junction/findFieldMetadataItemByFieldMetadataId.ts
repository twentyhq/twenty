import { type JunctionField } from './JunctionMetadata';
import { doesFieldMetadataItemMatchFieldMetadataId } from './doesFieldMetadataItemMatchFieldMetadataId';

export const findFieldMetadataItemByFieldMetadataId = <
  TField extends JunctionField,
>({
  fieldMetadataItems,
  fieldMetadataId,
}: {
  fieldMetadataItems: TField[] | undefined;
  fieldMetadataId: string;
}): TField | undefined =>
  fieldMetadataItems?.find((fieldMetadataItem) =>
    doesFieldMetadataItemMatchFieldMetadataId({
      fieldMetadataItem,
      fieldMetadataId,
    }),
  );
