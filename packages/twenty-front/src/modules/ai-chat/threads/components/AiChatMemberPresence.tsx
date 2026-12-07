import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledPresence = styled.span`
  display: inline-flex;
  position: relative;
`;

const PRESENCE_DOT_GEOMETRY_BY_SIZE = {
  sm: {
    diameter: themeCssVariables.spacing['1.5'],
    offset: `calc(-0.5 * ${themeCssVariables.spacing['0.5']})`,
    zIndex: 'auto',
  },
  lg: {
    diameter: `calc(${themeCssVariables.spacing[5]} / 2)`,
    offset: '0',
    zIndex: '1',
  },
} as const;

type PresenceDotSize = keyof typeof PRESENCE_DOT_GEOMETRY_BY_SIZE;

const StyledDot = styled.span<{ isOnline: boolean; size: PresenceDotSize }>`
  background: ${({ isOnline }) =>
    isOnline
      ? themeCssVariables.color.green
      : themeCssVariables.grayScale.gray9};
  border-radius: ${themeCssVariables.border.radius.rounded};
  bottom: ${({ size }) => PRESENCE_DOT_GEOMETRY_BY_SIZE[size].offset};
  box-shadow: 0 0 0 ${themeCssVariables.spacing['0.5']}
    ${themeCssVariables.background.primary};

  .navigation-drawer-item & {
    box-shadow: 0 0 0 ${themeCssVariables.spacing['0.5']}
      ${themeCssVariables.grayScale.gray3};
  }

  .navigation-drawer-item:hover &,
  .navigation-drawer-item:has([aria-current]) &,
  .navigation-drawer-item[aria-current] & {
    box-shadow:
      0 0 0 ${themeCssVariables.spacing['0.5']}
        ${themeCssVariables.background.transparent.light},
      0 0 0 ${themeCssVariables.spacing['0.5']}
        ${themeCssVariables.grayScale.gray3};
  }
  corner-shape: round;
  height: ${({ size }) => PRESENCE_DOT_GEOMETRY_BY_SIZE[size].diameter};
  position: absolute;
  right: ${({ size }) => PRESENCE_DOT_GEOMETRY_BY_SIZE[size].offset};
  width: ${({ size }) => PRESENCE_DOT_GEOMETRY_BY_SIZE[size].diameter};
  z-index: ${({ size }) => PRESENCE_DOT_GEOMETRY_BY_SIZE[size].zIndex};
`;

type AiChatMemberPresenceProps = {
  workspaceMemberId: string | undefined;
  children: ReactNode;
  size?: PresenceDotSize;
};

export const AiChatMemberPresence = ({
  workspaceMemberId,
  children,
  size = 'sm',
}: AiChatMemberPresenceProps) => {
  const { t } = useLingui();
  const onlineWorkspaceMemberIds = useAtomStateValue(
    onlineWorkspaceMemberIdsState,
  );

  if (!isDefined(onlineWorkspaceMemberIds) || !isDefined(workspaceMemberId)) {
    return children;
  }

  const isOnline = onlineWorkspaceMemberIds.includes(workspaceMemberId);

  return (
    <StyledPresence>
      {children}
      <StyledDot
        role="img"
        aria-label={isOnline ? t`Online` : t`Offline`}
        isOnline={isOnline}
        size={size}
      />
    </StyledPresence>
  );
};
