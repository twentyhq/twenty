import { IconRefresh } from 'twenty-ui/icon';
import { IconsProvider } from 'twenty-ui/icon/provider';

import { useSession } from '../hooks/useSession';
import { i18n } from '../shared/i18n';
import { AddinTheme } from './AddinTheme';
import { ConnectWorkspace } from './ConnectWorkspace';
import { EmptyState } from './EmptyState';
import { TaskPane } from './TaskPane';

export const OutlookAddinApp = () => {
  const { sessionState, connect, signOut } = useSession();

  return (
    <AddinTheme>
      <IconsProvider>
        <>
          {sessionState.status === 'restoring' && (
            <EmptyState
              icon={<IconRefresh />}
              title={i18n._('Loading')}
              description={i18n._('Restoring your Twenty session…')}
            />
          )}
          {(sessionState.status === 'signed-out' ||
            sessionState.status === 'connecting') && (
            <ConnectWorkspace
              isConnecting={sessionState.status === 'connecting'}
              errorMessage={
                sessionState.status === 'signed-out'
                  ? sessionState.errorMessage
                  : null
              }
              onConnect={(workspaceUrl) => void connect(workspaceUrl)}
            />
          )}
          {sessionState.status === 'signed-in' && (
            <TaskPane workspace={sessionState.workspace} onSignOut={signOut} />
          )}
        </>
      </IconsProvider>
    </AddinTheme>
  );
};
