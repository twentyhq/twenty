import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import {
  TintedIconTile,
  type TintedIconTileSize,
} from 'twenty-ui/components/data-display';
import { useIcons } from 'twenty-ui/icon/provider';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';

import { AVATAR_DISPLAY_EMOJI_TO_ICON_SIZE_RATIO } from '@/ui/field/display/constants/AvatarDisplayEmojiToIconSizeRatio';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledEmoji = styled.span<{ boxSize: number; emojiSize: number }>`
  align-items: center;
  display: inline-flex;
  flex-shrink: 0;
  font-size: ${({ emojiSize }) => emojiSize}px;
  height: ${({ boxSize }) => boxSize}px;
  justify-content: center;
  line-height: 1;
  width: ${({ boxSize }) => boxSize}px;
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

  const sizedEmoji = (
    <StyledEmoji
      boxSize={glyphSize}
      emojiSize={glyphSize * AVATAR_DISPLAY_EMOJI_TO_ICON_SIZE_RATIO}
    >
      {emoji}
    </StyledEmoji>
  );

  if (!hasBackground) {
    return sizedEmoji;
  }

  return (
    <TintedIconTile
      size={size}
      shape="circle"
      backgroundColor={backgroundColor}
      icon={sizedEmoji}
    />
  );
};
