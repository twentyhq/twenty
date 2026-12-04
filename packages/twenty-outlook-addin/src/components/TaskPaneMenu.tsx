import { IconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical, IconExternalLink, IconLogout } from 'twenty-ui/icon';

import { i18n } from '../shared/i18n';
import { type CurrentWorkspace } from '../types/CurrentWorkspace';

type TaskPaneMenuProps = {
  workspace: Pick<CurrentWorkspace, 'name' | 'frontendUrl'>;
  onSignOut: () => void;
};

export const TaskPaneMenu = ({ workspace, onSignOut }: TaskPaneMenuProps) => (
  <Dropdown.Root type="menu">
    <Dropdown.Trigger
      render={
        <IconButton
          variant="ghost"
          size="md"
          aria-label={i18n._('Workspace options')}
        >
          <IconDotsVertical />
        </IconButton>
      }
    />
    <Dropdown.Content
      aria-label={i18n._('Workspace options')}
      side="bottom"
      align="end"
      sideOffset={4}
      width="max-content"
    >
      <div className="task-pane-menu-content">
        <Dropdown.Section label={workspace.name}>
          <Dropdown.ActionItem
            startIcon={<IconExternalLink />}
            onClick={() =>
              window.open(
                workspace.frontendUrl,
                '_blank',
                'noopener,noreferrer',
              )
            }
          >
            {i18n._('Open in Twenty')}
          </Dropdown.ActionItem>
          <Dropdown.ActionItem startIcon={<IconLogout />} onClick={onSignOut}>
            {i18n._('Sign out')}
          </Dropdown.ActionItem>
        </Dropdown.Section>
      </div>
    </Dropdown.Content>
  </Dropdown.Root>
);
