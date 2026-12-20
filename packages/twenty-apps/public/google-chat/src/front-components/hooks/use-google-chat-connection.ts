import { useEffect, useState } from 'react';
import { isNonEmptyString } from '@sniptt/guards';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { enqueueSnackbar, useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_CONNECTION_STATUS_POLL_INTERVAL_MS } from 'src/front-components/constants/google-chat-connection-status-poll-interval-ms';
import { buildGoogleChatConnectionKey } from 'src/front-components/utils/build-google-chat-connection-key';
import { GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connect-code-route-path';
import { GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connection-status-route-path';
import { GOOGLE_CHAT_DISCONNECT_DOMAIN_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-disconnect-domain-route-path';
import { type GoogleChatConnectCodeResult } from 'src/logic-functions/types/google-chat-connect-code-result.type';
import { type GoogleChatConnectionStatus } from 'src/logic-functions/types/google-chat-connection-status.type';
import { type GoogleChatUserLinkActionResult } from 'src/logic-functions/types/google-chat-user-link-action-result.type';
import { currentUserHasRolesPermission } from 'src/logic-functions/utils/current-user-has-roles-permission';

type PendingConnectCode = {
  code: string;
  expiresAtMs: number;
  connectionKeysBeforeCode: string[];
};

const fetchGoogleChatConnectionStatus = () =>
  new RestApiClient().post<GoogleChatConnectionStatus>(
    `/s${GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH}`,
    {},
  );

export const useGoogleChatConnection = () => {
  const { t } = useTranslate();
  const [connectionStatus, setConnectionStatus] = useState<
    GoogleChatConnectionStatus | undefined
  >(undefined);
  const [canManage, setCanManage] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [pendingConnectCode, setPendingConnectCode] = useState<
    PendingConnectCode | undefined
  >(undefined);
  const [isCreatingConnectCode, setIsCreatingConnectCode] = useState(false);
  const [disconnectingDomainId, setDisconnectingDomainId] = useState<
    string | undefined
  >(undefined);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([
      fetchGoogleChatConnectionStatus(),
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

  useEffect(() => {
    if (!isDefined(pendingConnectCode)) {
      return undefined;
    }

    let isCancelled = false;
    let pollTimeout: ReturnType<typeof setTimeout> | undefined;

    const pollUntilCodeIsUsed = async () => {
      if (Date.now() >= pendingConnectCode.expiresAtMs) {
        setPendingConnectCode(undefined);

        return;
      }

      const status = await fetchGoogleChatConnectionStatus().catch(
        () => undefined,
      );

      if (isCancelled) {
        return;
      }

      const newlyConnectedDomain = status?.connectedDomains.find(
        (connectedDomain) =>
          !pendingConnectCode.connectionKeysBeforeCode.includes(
            buildGoogleChatConnectionKey(connectedDomain),
          ),
      );

      if (isDefined(status)) {
        setConnectionStatus(status);
      }

      if (isDefined(newlyConnectedDomain)) {
        setPendingConnectCode(undefined);
        const { connectedByEmail } = newlyConnectedDomain;

        enqueueSnackbar({
          message: isNonEmptyString(connectedByEmail)
            ? t('Organization connected by {email}', {
                email: connectedByEmail,
              })
            : t('Organization connected'),
          variant: 'success',
        });

        return;
      }

      pollTimeout = setTimeout(
        pollUntilCodeIsUsed,
        GOOGLE_CHAT_CONNECTION_STATUS_POLL_INTERVAL_MS,
      );
    };

    pollTimeout = setTimeout(
      pollUntilCodeIsUsed,
      GOOGLE_CHAT_CONNECTION_STATUS_POLL_INTERVAL_MS,
    );

    return () => {
      isCancelled = true;
      clearTimeout(pollTimeout);
    };
  }, [pendingConnectCode, t]);

  const createConnectCode = async (): Promise<boolean> => {
    setIsCreatingConnectCode(true);

    try {
      const result =
        await new RestApiClient().post<GoogleChatConnectCodeResult>(
          `/s${GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH}`,
          {},
        );

      if (result.success) {
        setPendingConnectCode({
          code: result.code,
          expiresAtMs: result.expiresAtMs,
          connectionKeysBeforeCode: (
            connectionStatus?.connectedDomains ?? []
          ).map(buildGoogleChatConnectionKey),
        });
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
    connectCode: pendingConnectCode?.code,
    isCreatingConnectCode,
    disconnectingDomainId,
    createConnectCode,
    disconnectDomain,
  };
};
