import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const buildWorkspaceMemberIdByConnectedAccountHandle = ({
  connectedAccounts,
  flatWorkspaceMemberMaps,
}: {
  connectedAccounts: Pick<
    ConnectedAccountEntity,
    'provider' | 'userWorkspaceId' | 'handle'
  >[];
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}) => {
  const workspaceMemberIdByHandle = new Map<string, string>();
  const claimingWorkspaceMemberIdByHandle = new Map<string, string>();
  const sharedHandles = new Set<string>();

  for (const connectedAccount of connectedAccounts) {
    const handle = connectedAccount.handle.toLowerCase();

    if (connectedAccount.provider === ConnectedAccountProvider.EMAIL_GROUP) {
      sharedHandles.add(handle);
      continue;
    }

    const workspaceMemberId =
      flatWorkspaceMemberMaps.idByUserWorkspaceId[
        connectedAccount.userWorkspaceId
      ];

    if (!isDefined(workspaceMemberId)) {
      continue;
    }

    const claimingWorkspaceMemberId =
      claimingWorkspaceMemberIdByHandle.get(handle);

    if (
      isDefined(claimingWorkspaceMemberId) &&
      claimingWorkspaceMemberId !== workspaceMemberId
    ) {
      sharedHandles.add(handle);
    }

    claimingWorkspaceMemberIdByHandle.set(handle, workspaceMemberId);

    // An IMAP handle is typed in, not proven by the provider: it can contest an address, never own it
    if (
      connectedAccount.provider !== ConnectedAccountProvider.IMAP_SMTP_CALDAV
    ) {
      workspaceMemberIdByHandle.set(handle, workspaceMemberId);
    }
  }

  for (const sharedHandle of sharedHandles) {
    workspaceMemberIdByHandle.delete(sharedHandle);
  }

  return workspaceMemberIdByHandle;
};
