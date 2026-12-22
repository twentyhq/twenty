import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { getIconTileColorShades } from 'twenty-ui/components/data-display';
import { useIcons } from 'twenty-ui/icon/provider';
import { AVATAR_PROPERTIES_BY_SIZE } from 'twenty-ui/primitives/data-display';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type RecordAvatarIcon } from '@/object-record/types/RecordAvatarIcon';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';

const StyledIconTile = styled.span<{ tileBackgroundColor: string }>`
  align-items: center;
  background: ${({ tileBackgroundColor }) => tileBackgroundColor};
  border-radius: ${themeCssVariables.border.radius.sm};
  display: flex;
  height: ${AVATAR_PROPERTIES_BY_SIZE.lg.width};
  justify-content: center;
  width: ${AVATAR_PROPERTIES_BY_SIZE.lg.width};
`;

type RecordIdentifierBarIconProps = {
  avatarIcon: RecordAvatarIcon;
};

export const RecordIdentifierBarIcon = ({
  avatarIcon,
}: RecordIdentifierBarIconProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();

  const icon = (
    <ColoredIcon
      Icon={getIcon(avatarIcon.name)}
      color={avatarIcon.color}
      stroke={theme.icon.stroke.sm}
    />
  );

  if (!isNonEmptyString(avatarIcon.backgroundColor)) {
    return icon;
  }

  return (
    <StyledIconTile
      tileBackgroundColor={
        getIconTileColorShades(avatarIcon.backgroundColor).backgroundColor
      }
    >
      {icon}
    </StyledIconTile>
  );
};
