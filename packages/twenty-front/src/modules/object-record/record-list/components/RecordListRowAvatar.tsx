import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useRecordChipData } from '@/object-record/hooks/useRecordChipData';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

type RecordListRowAvatarProps = {
  record: ObjectRecord;
};

export const RecordListRowAvatar = ({ record }: RecordListRowAvatarProps) => {
  const { objectNameSingular } = useRecordIndexContextOrThrow();
  const { recordChipData } = useRecordChipData({ objectNameSingular, record });

  return <RecordAvatar recordChipData={recordChipData} />;
};
