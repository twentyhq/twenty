import { type RecordChipData } from '@/object-record/record-field/ui/types/RecordChipData';
import { AvatarDisplay } from '@/ui/field/display/components/AvatarDisplay';
import { isDefined } from 'twenty-shared/utils';
import { Avatar, type AvatarSize } from 'twenty-ui/primitives/data-display';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type RecordAvatarProps = {
  recordChipData: Pick<
    RecordChipData,
    'recordId' | 'name' | 'avatarShape' | 'avatarUrl' | 'avatarGlyph'
  >;
  size?: AvatarSize;
};

export const RecordAvatar = ({
  recordChipData,
  size = 'sm',
}: RecordAvatarProps) => {
  const { avatarGlyph } = recordChipData;

  if (isDefined(avatarGlyph)) {
    return (
      <AvatarDisplay
        iconName={avatarGlyph.iconName}
        iconColor={avatarGlyph.iconColor}
        emoji={avatarGlyph.emoji}
        backgroundColor={avatarGlyph.backgroundColor}
        size={size === 'lg' || size === 'xl' || size === 'xxl' ? 'lg' : 'md'}
      />
    );
  }

  return (
    <Avatar
      size={size}
      name={recordChipData.name}
      colorSeed={recordChipData.recordId}
      shape={recordChipData.avatarShape}
      src={getAbsoluteImageUrl(recordChipData.avatarUrl ?? '')}
    />
  );
};
