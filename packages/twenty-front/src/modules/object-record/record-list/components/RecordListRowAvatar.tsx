import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useRecordChipData } from '@/object-record/hooks/useRecordChipData';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type AvatarSize } from 'twenty-ui/primitives/data-display';

type RecordListRowAvatarProps = {
  record: ObjectRecord;
  size: AvatarSize;
};

export const RecordListRowAvatar = ({
  record,
  size,
}: RecordListRowAvatarProps) => {
  const { objectNameSingular } = useRecordIndexContextOrThrow();
  const { recordChipData } = useRecordChipData({ objectNameSingular, record });

  return <RecordAvatar recordChipData={recordChipData} size={size} />;
};
