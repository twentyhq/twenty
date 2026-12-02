import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { getLabelIdentifierFieldValue } from '@/object-metadata/utils/getLabelIdentifierFieldValue';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';

type SplitViewTrailRecordNameProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectRecordId: string;
};

export const SplitViewTrailRecordName = ({
  objectMetadataItem,
  objectRecordId,
}: SplitViewTrailRecordNameProps) => {
  const labelIdentifierFieldMetadataItem =
    getLabelIdentifierFieldMetadataItem(objectMetadataItem);

  const { record } = useFindOneRecord({
    objectNameSingular: objectMetadataItem.nameSingular,
    objectRecordId,
    recordGqlFields: {
      [labelIdentifierFieldMetadataItem?.name ?? 'name']: true,
    },
  });

  if (!isDefined(record)) {
    return null;
  }

  return (
    <>
      {
        getChipLabel(
          getLabelIdentifierFieldValue(
            record,
            labelIdentifierFieldMetadataItem,
          ),
        ).content
      }
    </>
  );
};
