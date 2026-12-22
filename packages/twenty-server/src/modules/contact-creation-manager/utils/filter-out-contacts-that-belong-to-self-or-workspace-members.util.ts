import { isDefined, isWorkDomain } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type Contact } from 'src/modules/contact-creation-manager/types/contact.type';
import { getDomainNameFromHandle } from 'src/modules/contact-creation-manager/utils/get-domain-name-from-handle.util';
import { type ConnectedAccountHandles } from 'src/modules/match-participant/workspace-member-handle/types/connected-account-handles.type';
import { getConnectedAccountHandles } from 'src/modules/match-participant/workspace-member-handle/utils/get-connected-account-handles.util';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export function filterOutContactsThatBelongToSelfOrWorkspaceMembers(
  contacts: Contact[],
  connectedAccount: ConnectedAccountEntity,
  workspaceMembers: WorkspaceMemberWorkspaceEntity[],
  isInternalMessagesImportEnabled: boolean = false,
  workspaceConnectedAccounts: Pick<
    ConnectedAccountHandles,
    'handle' | 'handleAliases'
  >[] = [],
): Contact[] {
  if (!isDefined(connectedAccount.handle)) {
    throw new Error('Connected account handle is missing');
  }
  const selfDomainName = getDomainNameFromHandle(
    connectedAccount.handle,
  ).toLowerCase();

  const connectedHandles = new Set(
    [connectedAccount, ...workspaceConnectedAccounts].flatMap(
      getConnectedAccountHandles,
    ),
  );

  const workspaceMembersMap = workspaceMembers.reduce(
    (map, workspaceMember) => {
      if (isDefined(workspaceMember.userEmail)) {
        map.set(workspaceMember.userEmail.toLowerCase(), true);
      }

      return map;
    },
    new Map<string, boolean>(),
  );

  const isDifferentDomain = (contact: Contact, selfDomainName: string) =>
    getDomainNameFromHandle(contact.handle).toLowerCase() !== selfDomainName;

  return contacts.filter(
    (contact) =>
      (isDifferentDomain(contact, selfDomainName) ||
        !isWorkDomain(selfDomainName) ||
        isInternalMessagesImportEnabled) &&
      !workspaceMembersMap.get(contact.handle.toLowerCase()) &&
      !connectedHandles.has(contact.handle.toLowerCase()),
  );
}
