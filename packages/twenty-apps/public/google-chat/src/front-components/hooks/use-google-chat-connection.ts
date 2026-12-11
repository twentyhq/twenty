import { useEffect, useState } from 'react';
import { RestApiClient } from 'twenty-client-sdk/rest';

import { GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connect-code-route-path';
import { GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connection-status-route-path';
import { GOOGLE_CHAT_DISCONNECT_DOMAIN_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-disconnect-domain-route-path';
import { type GoogleChatConnectCodeResult } from 'src/logic-functions/types/google-chat-connect-code-result.type';
import { type GoogleChatConnectionStatus } from 'src/logic-functions/types/google-chat-connection-status.type';
import { type GoogleChatUserLinkActionResult } from 'src/logic-functions/types/google-chat-user-link-action-result.type';
import { currentUserHasRolesPermission } from 'src/logic-functions/utils/current-user-has-roles-permission';

export const useGoogleChatConnection = () => {
  const [connectionStatus, setConnectionStatus] = useState<
    GoogleChatConnectionStatus | undefined
  >(undefined);
  const [canManage, setCanManage] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [connectCode, setConnectCode] = useState<string | undefined>(undefined);
  const [isCreatingConnectCode, setIsCreatingConnectCode] = useState(false);
  const [disconnectingDomainId, setDisconnectingDomainId] = useState<
    string | undefined
  >(undefined);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([
      new RestApiClient().post<GoogleChatConnectionStatus>(
        `/s${GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH}`,
        {},
      ),
      currentUserHasRolesPermission(),
    ])
      .then(([status, hasRolesPermission]) => {
        if (!isCancelled) {
          setConnectionStatus(status);
          setCanManage(hasRolesPermission);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setHasLoadError(true);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const createConnectCode = async (): Promise<boolean> => {
    setIsCreatingConnectCode(true);

    try {
      const result =
        await new RestApiClient().post<GoogleChatConnectCodeResult>(
          `/s${GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH}`,
          {},
        );

      if (result.success) {
        setConnectCode(result.code);
      }

      return result.success;
    } catch (error) {
      console.error('[google-chat] could not create a connect code', error);

      return false;
    } finally {
      setIsCreatingConnectCode(false);
    }
  };

  const disconnectDomain = async (domainId: string): Promise<boolean> => {
    setDisconnectingDomainId(domainId);

    try {
      const result =
        await new RestApiClient().post<GoogleChatUserLinkActionResult>(
          `/s${GOOGLE_CHAT_DISCONNECT_DOMAIN_ROUTE_PATH}`,
          { domainId },
        );

      if (result.success) {
        setConnectionStatus(
          (status) =>
            status && {
              ...status,
              connectedDomains: status.connectedDomains.filter(
                (connectedDomain) => connectedDomain.domainId !== domainId,
              ),
            },
        );
      }

      return result.success;
    } catch (error) {
      console.error(
        '[google-chat] could not disconnect the organization',
        error,
      );

      return false;
    } finally {
      setDisconnectingDomainId(undefined);
    }
  };

  return {
    connectionStatus,
    canManage,
    isLoading,
    hasLoadError,
    connectCode,
    isCreatingConnectCode,
    disconnectingDomainId,
    createConnectCode,
    disconnectDomain,
  };
};
