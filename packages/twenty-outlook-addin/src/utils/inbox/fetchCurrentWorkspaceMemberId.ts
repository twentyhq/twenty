import { isNonEmptyString } from '@sniptt/guards';

import { CURRENT_WORKSPACE_MEMBER_QUERY } from '../../constants/AGENT_CHAT_DOCUMENTS';
import { i18n } from '../../shared/i18n';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';

export const fetchCurrentWorkspaceMemberId = async (): Promise<string> => {
  const { currentUser } = await requestGraphql<{
    currentUser: { workspaceMember: { id: string } | null } | null;
  }>({
    session: await requireFreshSession(),
    endpoint: 'metadata',
    query: CURRENT_WORKSPACE_MEMBER_QUERY,
  });
  const workspaceMemberId = currentUser?.workspaceMember?.id;

  if (!isNonEmptyString(workspaceMemberId)) {
    throw new Error(i18n._('Your Twenty member profile could not be loaded.'));
  }

  return workspaceMemberId;
};
