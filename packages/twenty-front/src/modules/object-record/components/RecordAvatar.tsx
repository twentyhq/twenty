import { type RecordChipData } from '@/object-record/record-field/ui/types/RecordChipData';
import { Avatar, type AvatarSize } from 'twenty-ui/primitives/data-display';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type RecordAvatarProps = {
  recordChipData: Pick<
    RecordChipData,
    'recordId' | 'name' | 'avatarShape' | 'avatarUrl'
  >;
  size?: AvatarSize;
};

export const RecordAvatar = ({
  recordChipData,
  size = 'sm',
}: RecordAvatarProps) => (
  <Avatar
    size={size}
    name={recordChipData.name}
    colorSeed={recordChipData.recordId}
    shape={recordChipData.avatarShape}
    src={getAbsoluteImageUrl(recordChipData.avatarUrl ?? '')}
  />
);
