import { Avatar } from 'twenty-ui/primitives/data-display';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type SidePanelGroupContext } from '@/side-panel/types/SidePanelGroupContext';
import { DEFAULT_WORKSPACE_LOGO } from '@/ui/navigation/navigation-drawer/constants/DefaultWorkspaceLogo';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';
import { getWorkspaceAvatarColorSeed } from '@/workspace/utils/getWorkspaceAvatarColorSeed';

export const useCommandMenuItemWorkspaceSectionContext =
  (): SidePanelGroupContext => {
    const currentWorkspace = useAtomStateValue(currentWorkspaceState);

    return {
      icon: (
        <Avatar
          size="md"
          name={currentWorkspace?.displayName ?? ''}
          colorSeed={getWorkspaceAvatarColorSeed(currentWorkspace?.displayName)}
          src={getAbsoluteImageUrl(
            currentWorkspace?.logo ?? DEFAULT_WORKSPACE_LOGO,
          )}
        />
      ),
    };
  };
