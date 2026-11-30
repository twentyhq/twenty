import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { type RecordSummary } from '../../types/RecordSummary';
import { getRecordImageUrl } from './getRecordImageUrl';
import { getRecordLabel } from './getRecordLabel';

export const toRecordSummary = ({
  objectMetadata,
  record,
}: {
  objectMetadata: ObjectMetadata;
  record: Record<string, unknown>;
}): RecordSummary => ({
  objectName: objectMetadata.nameSingular,
  objectLabel: objectMetadata.labelSingular,
  id: String(record.id),
  label: getRecordLabel({ objectMetadata, record }),
  imageUrl: getRecordImageUrl(record),
});
