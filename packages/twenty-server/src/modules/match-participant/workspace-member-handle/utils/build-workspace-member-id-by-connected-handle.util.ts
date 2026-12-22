import { ConnectedAccountProvider } from 'twenty-shared/types';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type ConnectedAccountHandles } from 'src/modules/match-participant/workspace-member-handle/types/connected-account-handles.type';
import { getConnectedAccountHandles } from 'src/modules/match-participant/workspace-member-handle/utils/get-connected-account-handles.util';
import { isGroupEmail } from 'src/modules/messaging/message-import-manager/utils/is-group-email';

const isHandleProvenByProvider = (
  provider: ConnectedAccountProvider,
): boolean => {
  switch (provider) {
    case ConnectedAccountProvider.GOOGLE:
    case ConnectedAccountProvider.MICROSOFT:
    case ConnectedAccountProvider.OIDC:
    case ConnectedAccountProvider.SAML:
      return true;
    case ConnectedAccountProvider.IMAP_SMTP_CALDAV:
    case ConnectedAccountProvider.EMAIL_GROUP:
    case ConnectedAccountProvider.APP:
      return false;
    default:
      return assertUnreachable(provider);
  }
};

export const buildWorkspaceMemberIdByConnectedHandle = ({
  connectedAccounts,
  flatWorkspaceMemberMaps,
}: {
  connectedAccounts: ConnectedAccountHandles[];
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}): Map<string, string> => {
  const holdersByHandle = new Map<string, Set<string>>();
  const provenHandles = new Set<string>();
  const sharedHandles = new Set<string>();

  for (const connectedAccount of connectedAccounts) {
    const workspaceMemberId =
      flatWorkspaceMemberMaps.idByUserWorkspaceId[
        connectedAccount.userWorkspaceId
      ];

    for (const handle of getConnectedAccountHandles(connectedAccount)) {
      if (connectedAccount.scope === 'WORKSPACE' || isGroupEmail(handle)) {
        sharedHandles.add(handle);
        continue;
      }

      if (!isDefined(workspaceMemberId)) {
        continue;
      }

      const holders = holdersByHandle.get(handle) ?? new Set<string>();

      holdersByHandle.set(handle, holders.add(workspaceMemberId));

      if (isHandleProvenByProvider(connectedAccount.provider)) {
        provenHandles.add(handle);
      }
    }
  }

  const workspaceMemberIdByHandle = new Map<string, string>();

  for (const handle of provenHandles) {
    const [workspaceMemberId, ...otherHolders] =
      holdersByHandle.get(handle) ?? [];

    if (otherHolders.length === 0 && !sharedHandles.has(handle)) {
      workspaceMemberIdByHandle.set(handle, workspaceMemberId);
    }
  }

  return workspaceMemberIdByHandle;
};
