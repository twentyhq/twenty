import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent } from 'react';
import { findById } from 'twenty-shared/utils';
import { IconAdjustments, IconGripVertical } from 'twenty-ui/icon';
import { Icon } from 'twenty-ui/icon/provider';
import { Chip } from 'twenty-ui/primitives/data-display';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetViewKind } from '@/views/hooks/useGetViewKind';
import { type View } from '@/views/types/View';

const StyledPillButton = styled.button`
  &&& {
    min-width: 0;
  }

  &&&[data-edited='true'] {
    background: ${themeCssVariables.background.tertiary};
    box-shadow: inset 0 0 0 1px ${themeCssVariables.color.blue};
  }

  & [data-settings-icon] {
    display: none;
  }

  &:hover [data-settings-icon] {
    display: flex;
  }

  &:hover [data-settings-icon] + [data-view-icon] {
    display: none;
  }
`;

const StyledIcon = styled.span`
  display: flex;
`;

type ViewPillProps = {
  view: Pick<View, 'id' | 'name' | 'icon' | 'isPrivate' | 'applicationId'>;
  isCurrent: boolean;
  isEdited: boolean;
  isLayoutCustomizationModeEnabled: boolean;
  isMenuOpen: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  onContextMenu: (event: MouseEvent<HTMLButtonElement>) => void;
};

export const ViewPill = ({
  view,
  isCurrent,
  isEdited,
  isLayoutCustomizationModeEnabled,
  isMenuOpen,
  onClick,
  onContextMenu,
}: ViewPillProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { getViewKind } = useGetViewKind();

  const kind = getViewKind(view);
  const applicationName = currentWorkspace?.installedApplications.find(
    findById(view.applicationId ?? ''),
  )?.name;
  const kindLabel =
    kind === 'private'
      ? t`Private view`
      : kind === 'app'
        ? t`From ${applicationName}`
        : t`Workspace view`;

  const isHighlighted = isCurrent && !isLayoutCustomizationModeEnabled;

  return (
    <Tooltip
      content={kindLabel}
      side="bottom"
      delay={TooltipDelay.mediumDelay}
      disabled={isMenuOpen}
    >
      <Chip
        render={<StyledPillButton type="button" data-edited={isEdited} />}
        size="md"
        shape="round"
        padding="md"
        color={isHighlighted ? 'primary' : 'secondary'}
        variant={isHighlighted ? 'soft' : 'ghost'}
        startElement={
          <>
            {isHighlighted && (
              <StyledIcon data-settings-icon>
                <IconAdjustments size={theme.icon.size.md} />
              </StyledIcon>
            )}
            <StyledIcon data-view-icon>
              <Icon name={view.icon} size={theme.icon.size.md} />
            </StyledIcon>
          </>
        }
        endElement={
          isLayoutCustomizationModeEnabled ? (
            <IconGripVertical
              size={theme.icon.size.sm}
              color={theme.font.color.light}
            />
          ) : undefined
        }
        aria-pressed={isCurrent}
        aria-haspopup={
          isCurrent && !isLayoutCustomizationModeEnabled ? 'menu' : undefined
        }
        onClick={onClick}
        onContextMenu={onContextMenu}
      >
        {view.name}
      </Chip>
    </Tooltip>
  );
};
