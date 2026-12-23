import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import {
  TintedIconTile,
  type TintedIconTileSize,
} from 'twenty-ui/components/data-display';
import { useIcons } from 'twenty-ui/icon/provider';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';

import { AVATAR_DISPLAY_TILE_EMOJI_SIZES } from '@/ui/field/display/constants/AvatarDisplayTileEmojiSizes';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledEmoji = styled.span<{ glyphSize: number }>`
  font-size: ${({ glyphSize }) => glyphSize}px;
  line-height: 1;
`;

type AvatarDisplayProps = {
  iconName?: string | null;
  iconColor?: string | null;
  emoji?: string | null;
  backgroundColor?: string | null;
  imageUrl?: string | null;
  size?: TintedIconTileSize;
};

export const AvatarDisplay = ({
  iconName,
  iconColor,
  emoji,
  backgroundColor,
  imageUrl,
  size = 'md',
}: AvatarDisplayProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();

  if (isNonEmptyString(imageUrl)) {
    return (
      <Avatar src={getAbsoluteImageUrl(imageUrl)} size={size} shape="circle" />
    );
  }

  const hasBackground = isNonEmptyString(backgroundColor);
  const glyphSizesByDisplaySize = hasBackground
    ? { md: theme.icon.size.sm, lg: theme.icon.size.md }
    : { md: theme.icon.size.md, lg: theme.icon.size.lg };
  const glyphSize = glyphSizesByDisplaySize[size];

  if (isNonEmptyString(iconName) && !hasBackground) {
    return (
      <ColoredIcon
        Icon={getIcon(iconName)}
        color={iconColor}
        size={glyphSize}
        stroke={theme.icon.stroke.sm}
      />
    );
  }

  if (isNonEmptyString(iconName)) {
    const Icon = getIcon(iconName);

    return (
      <TintedIconTile
        size={size}
        shape="circle"
        backgroundColor={backgroundColor}
        iconColor={iconColor}
        icon={<Icon size={glyphSize} stroke={theme.icon.stroke.sm} />}
      />
    );
  }

  if (!isNonEmptyString(emoji)) {
    return null;
  }

  if (!hasBackground) {
    return <StyledEmoji glyphSize={glyphSize}>{emoji}</StyledEmoji>;
  }

  return (
    <TintedIconTile
      size={size}
      shape="circle"
      backgroundColor={backgroundColor}
      icon={
        <StyledEmoji glyphSize={AVATAR_DISPLAY_TILE_EMOJI_SIZES[size]}>
          {emoji}
        </StyledEmoji>
      }
    />
  );
};
