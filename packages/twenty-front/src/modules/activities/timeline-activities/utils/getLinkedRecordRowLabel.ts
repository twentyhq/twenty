import { isDefined } from 'twenty-shared/utils';

import { LINKED_RECORD_ROW_LABELS } from '@/activities/timeline-activities/constants/LinkedRecordRowLabels';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

export const getLinkedRecordRowLabel = ({
  linkedObjectMetadataItem,
  linkedRecord,
  isLinkedRecordLoading,
}: {
  linkedObjectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'universalIdentifier'
  > | null;
  linkedRecord: ObjectRecord | null | undefined;
  isLinkedRecordLoading: boolean;
}): string | null => {
  const rowLabel = isDefined(linkedObjectMetadataItem)
    ? LINKED_RECORD_ROW_LABELS[linkedObjectMetadataItem.universalIdentifier]
    : undefined;

  if (!isDefined(rowLabel)) {
    return null;
  }

  const isMissingFields = rowLabel.fieldNames.some(
    (fieldName) => linkedRecord?.[fieldName] === undefined,
  );

  if (isLinkedRecordLoading && isMissingFields) {
    // Blank while loading, so the row never swaps one wording for another
    return '';
  }

  return isDefined(linkedRecord) ? rowLabel.getLabel(linkedRecord) : null;
};
