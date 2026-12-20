import { isDefined, isWorkDomain } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { getConnectedAccountHandles } from 'src/engine/metadata-modules/connected-account/utils/get-connected-account-handles.util';
import { type Contact } from 'src/modules/contact-creation-manager/types/contact.type';
import { getDomainNameFromHandle } from 'src/modules/contact-creation-manager/utils/get-domain-name-from-handle.util';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export function filterOutContactsThatBelongToSelfOrWorkspaceMembers(
  contacts: Contact[],
  connectedAccount: ConnectedAccountEntity,
  workspaceMembers: WorkspaceMemberWorkspaceEntity[],
  isInternalMessagesImportEnabled: boolean = false,
): Contact[] {
  if (!isDefined(connectedAccount.handle)) {
    throw new Error('Connected account handle is missing');
  }
  const selfDomainName = getDomainNameFromHandle(
    connectedAccount.handle,
  ).toLowerCase();

  const allHandles = getConnectedAccountHandles({ connectedAccount });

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
      !allHandles.includes(contact.handle.toLowerCase()),
  );
}
