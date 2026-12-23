import { type ChipGeneratorPerObjectNameSingularPerFieldName } from '@/object-metadata/types/ChipGeneratorPerObjectNameSingularPerFieldName';
import { type IdentifierChipGeneratorPerObject } from '@/object-metadata/types/IdentifierChipGeneratorPerObject';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAvatarGlyph } from '@/object-metadata/utils/getAvatarGlyph';
import { getAvatarShape } from '@/object-metadata/utils/getAvatarShape';
import { getAvatarUrl } from '@/object-metadata/utils/getAvatarUrl';
import { getImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getImageIdentifierFieldMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { getLabelIdentifierFieldValue } from '@/object-metadata/utils/getLabelIdentifierFieldValue';
import { isLabelIdentifierField } from '@/object-metadata/utils/isLabelIdentifierField';
import { isFieldIdentifierDisplay } from '@/object-record/record-field/ui/meta-types/display/utils/isFieldIdentifierDisplay';
import { type RecordChipData } from '@/object-record/record-field/ui/types/RecordChipData';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const getRecordChipGenerators = (
  objectMetadataItems: EnrichedObjectMetadataItem[],
  allowRequestsToTwentyIcons?: boolean,
) => {
  const chipGeneratorPerObjectPerField: ChipGeneratorPerObjectNameSingularPerFieldName =
    {};

  const identifierChipGeneratorPerObject: IdentifierChipGeneratorPerObject = {};

  for (const objectMetadataItem of objectMetadataItems) {
    const labelIdentifierFieldMetadataItem =
      getLabelIdentifierFieldMetadataItem(objectMetadataItem);

    const generatorPerField = Object.fromEntries<
      (record: ObjectRecord) => RecordChipData
    >(
      objectMetadataItem.fields
        .filter(
          (fieldMetadataItem) =>
            labelIdentifierFieldMetadataItem?.id === fieldMetadataItem.id ||
            fieldMetadataItem.type === FieldMetadataType.RELATION ||
            isFieldIdentifierDisplay(
              fieldMetadataItem,
              isLabelIdentifierField({
                fieldMetadataItem: fieldMetadataItem,
                objectMetadataItem,
              }),
            ),
        )
        .map((fieldMetadataItem) => {
          const isLabelIdentifier =
            labelIdentifierFieldMetadataItem?.id === fieldMetadataItem.id;

          const currentObjectNameSingular = objectMetadataItem.nameSingular;
          const fieldObjectNameSingular =
            fieldMetadataItem.relation?.targetObjectMetadata.nameSingular ??
            undefined;

          const objectNameSingularToFind = isLabelIdentifier
            ? currentObjectNameSingular
            : fieldObjectNameSingular;

          const objectMetadataItemToUse = objectMetadataItems.find(
            (objectMetadataItem) =>
              objectMetadataItem.nameSingular === objectNameSingularToFind,
          );

          if (
            !isDefined(objectMetadataItemToUse) ||
            !isDefined(objectNameSingularToFind)
          ) {
            return ['', () => ({}) as any];
          }

          const labelIdentifierFieldMetadataItemToUse =
            getLabelIdentifierFieldMetadataItem(objectMetadataItemToUse);

          const imageIdentifierFieldMetadataToUse =
            getImageIdentifierFieldMetadataItem(objectMetadataItemToUse);

          const avatarShape = getAvatarShape(objectMetadataItemToUse);

          return [
            fieldMetadataItem.name,
            (record: ObjectRecord) =>
              ({
                recordId: record.id,
                name: getLabelIdentifierFieldValue(
                  record,
                  labelIdentifierFieldMetadataItemToUse,
                ),
                avatarUrl: getAvatarUrl(
                  objectMetadataItemToUse.nameSingular,
                  record,
                  imageIdentifierFieldMetadataToUse,
                  allowRequestsToTwentyIcons,
                ),
                avatarGlyph: getAvatarGlyph({
                  record,
                  imageIdentifierFieldMetadataItem:
                    imageIdentifierFieldMetadataToUse,
                }),
                avatarShape,
                isLabelIdentifier,
                objectNameSingular: objectNameSingularToFind,
              }) satisfies RecordChipData,
          ];
        }),
    );

    chipGeneratorPerObjectPerField[objectMetadataItem.nameSingular] =
      generatorPerField;

    if (isDefined(labelIdentifierFieldMetadataItem)) {
      identifierChipGeneratorPerObject[objectMetadataItem.nameSingular] =
        chipGeneratorPerObjectPerField[objectMetadataItem.nameSingular]?.[
          labelIdentifierFieldMetadataItem.name
        ];
    }
  }

  return {
    chipGeneratorPerObjectPerField,
    identifierChipGeneratorPerObject,
  };
};
