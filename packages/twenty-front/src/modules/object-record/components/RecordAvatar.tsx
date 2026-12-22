import { type RecordChipData } from '@/object-record/record-field/ui/types/RecordChipData';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  getIconTileColorShades,
  TintedIconTile,
} from 'twenty-ui/components/data-display';
import { useIcons } from 'twenty-ui/icon/provider';
import { Avatar, type AvatarSize } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type RecordAvatarProps = {
  recordChipData: Pick<
    RecordChipData,
    'recordId' | 'name' | 'avatarShape' | 'avatarUrl' | 'avatarIcon'
  >;
  size?: AvatarSize;
};

export const RecordAvatar = ({
  recordChipData,
  size = 'sm',
}: RecordAvatarProps) => {
  const { getIcon } = useIcons();
  const theme = useTheme();
  const { avatarIcon } = recordChipData;

  if (!isDefined(avatarIcon)) {
    return (
      <Avatar
        size={size}
        name={recordChipData.name}
        colorSeed={recordChipData.recordId}
        shape={recordChipData.avatarShape}
        src={getAbsoluteImageUrl(recordChipData.avatarUrl ?? '')}
      />
    );
  }

  if (isNonEmptyString(avatarIcon.backgroundColor)) {
    return (
      <TintedIconTile
        backgroundColor={avatarIcon.backgroundColor}
        icon={
          <ColoredIcon
            Icon={getIcon(avatarIcon.name)}
            color={avatarIcon.color}
            size={theme.icon.size.sm}
            stroke={theme.icon.stroke.sm}
          />
        }
      />
    );
  }

  return (
    <AvatarOrIcon
      name={recordChipData.name}
      colorSeed={recordChipData.recordId}
      shape={recordChipData.avatarShape}
      src={getAbsoluteImageUrl(recordChipData.avatarUrl ?? '')}
      Icon={getIcon(avatarIcon.name)}
      IconColor={getIconTileColorShades(avatarIcon.color).iconColor}
    />
  );
};
