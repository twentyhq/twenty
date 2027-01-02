import { css } from '@linaria/core';

import { Avatar } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';
import { type AvatarOrIconProps } from './types/AvatarOrIconProps';
import { isDefined } from 'twenty-shared/utils';

const styles = {
  iconWithBackgroundContainer: css`
    & {
      align-items: center;
      background-color: var(--avatar-or-icon-background);
      border-radius: var(--t-border-radius-sm);
      display: flex;
      height: 14px;
      justify-content: center;
      width: 14px;
    }
  `,
  wrapper: css`
    & {
      cursor: inherit;
      display: flex;
    }
  `,
};

export const AvatarOrIcon = ({
  Icon,
  colorSeed,
  shape,
  src,
  name,
  IconBackgroundColor,
}: AvatarOrIconProps) => {
  const theme = useTheme();

  if (!isDefined(Icon)) {
    return (
      <Avatar
        src={src}
        colorSeed={colorSeed}
        name={name}
        size="sm"
        shape={shape ?? undefined}
      />
    );
  }

  const iconContent = isDefined(IconBackgroundColor) ? (
    <span
      className={styles.iconWithBackgroundContainer}
      style={
        {
          '--avatar-or-icon-background': IconBackgroundColor,
        } as React.CSSProperties
      }
    >
      <Icon
        color={theme.font.color.inverted}
        size={theme.icon.size.sm}
        stroke={theme.icon.stroke.sm}
        aria-hidden
      />
    </span>
  ) : (
    <Icon
      size={theme.icon.size.sm}
      stroke={theme.icon.stroke.sm}
      color="currentColor"
      aria-hidden
    />
  );

  return <div className={styles.wrapper}>{iconContent}</div>;
};
