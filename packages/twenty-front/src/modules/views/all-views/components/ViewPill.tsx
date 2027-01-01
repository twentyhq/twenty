import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Icon } from 'twenty-ui/icon/provider';
import { Chip } from 'twenty-ui/primitives/data-display';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { getInstalledApplicationDisplayName } from '@/settings/app-preferences/utils/getInstalledApplicationDisplayName';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type View } from '@/views/types/View';
import { getViewKind } from '@/views/utils/getViewKind';

const StyledPillButton = styled.button`
  min-width: 0;
`;

type ViewPillProps = {
  view: Pick<View, 'id' | 'name' | 'icon' | 'isPrivate' | 'applicationId'>;
  isCurrent: boolean;
  isTooltipDisabled: boolean;
  onClick: () => void;
};

export const ViewPill = ({
  view,
  isCurrent,
  isTooltipDisabled,
  onClick,
}: ViewPillProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const kind = getViewKind({ view, currentWorkspace });
  const applicationName = getInstalledApplicationDisplayName({
    applicationId: view.applicationId,
    currentWorkspace,
  });
  const kindLabel =
    kind === 'private'
      ? t`Private view`
      : kind === 'app'
        ? t`From ${applicationName}`
        : t`Workspace view`;

  return (
    <Tooltip
      content={kindLabel}
      side="bottom"
      delay={TooltipDelay.mediumDelay}
      disabled={isTooltipDisabled}
    >
      <Chip
        render={<StyledPillButton type="button" />}
        size="md"
        shape="round"
        padding="md"
        color={isCurrent ? 'primary' : 'secondary'}
        variant={isCurrent ? 'soft' : 'ghost'}
        startElement={<Icon name={view.icon} size={theme.icon.size.md} />}
        aria-pressed={isCurrent}
        onClick={onClick}
      >
        {view.name}
      </Chip>
    </Tooltip>
  );
};
