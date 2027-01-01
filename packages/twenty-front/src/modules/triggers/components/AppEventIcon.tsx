import { useIcons } from 'twenty-ui/icon/provider';

import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { type AppEvent } from '@/triggers/types/AppEvent';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { getTriggerIconColor } from '@/workflow/workflow-trigger/utils/getTriggerIconColor';

type AppEventIconProps = {
  appEvent: Pick<AppEvent, 'applicationId' | 'icon' | 'isSystemEvent'>;
};

export const AppEventIcon = ({ appEvent }: AppEventIconProps) => {
  const { getIcon } = useIcons();

  if (!appEvent.isSystemEvent) {
    return <AppMenuItemIcon applicationId={appEvent.applicationId} />;
  }

  const Icon = getIcon(appEvent.icon);

  return (
    <ListItemIconContainer>
      <Icon color={getTriggerIconColor('APP_EVENT')} size={16} />
    </ListItemIconContainer>
  );
};
