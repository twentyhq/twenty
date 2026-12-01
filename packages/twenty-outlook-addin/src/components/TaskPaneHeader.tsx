import { IconButton } from 'twenty-ui/components/input';
import { IconExternalLink, IconLogout } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { getAvatarInitial } from 'twenty-ui/utilities';

import { i18n } from '../shared/i18n';
import { type CurrentWorkspace } from '../types/CurrentWorkspace';

type TaskPaneHeaderProps = {
  workspace: Pick<CurrentWorkspace, 'name' | 'frontendUrl'>;
  onSignOut: () => void;
};

export const TaskPaneHeader = ({
  workspace,
  onSignOut,
}: TaskPaneHeaderProps) => (
  <header className="task-pane-header">
    <Avatar
      name={workspace.name}
      colorSeed={getAvatarInitial(workspace.name)}
      size="md"
      shape="square"
    />
    <span className="task-pane-header-name">{workspace.name}</span>
    <IconButton
      variant="ghost"
      size="md"
      aria-label={i18n._('Open in Twenty')}
      onClick={() =>
        window.open(workspace.frontendUrl, '_blank', 'noopener,noreferrer')
      }
    >
      <IconExternalLink />
    </IconButton>
    <IconButton
      variant="ghost"
      size="md"
      aria-label={i18n._('Sign out')}
      onClick={onSignOut}
    >
      <IconLogout />
    </IconButton>
  </header>
);
