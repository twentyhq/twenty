import { type RecordChipData } from '@/object-record/record-field/ui/types/RecordChipData';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type RecordAvatarProps = {
  recordChipData: Pick<
    RecordChipData,
    'recordId' | 'name' | 'avatarShape' | 'avatarUrl'
  >;
};

export const RecordAvatar = ({ recordChipData }: RecordAvatarProps) => (
  <AvatarOrIcon
    name={recordChipData.name}
    colorSeed={recordChipData.recordId}
    shape={recordChipData.avatarShape}
    src={getAbsoluteImageUrl(recordChipData.avatarUrl ?? '')}
  />
);
