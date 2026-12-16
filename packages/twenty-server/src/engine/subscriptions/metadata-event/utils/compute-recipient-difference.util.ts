import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceBroadcastEvent } from 'src/engine/subscriptions/workspace-event-broadcaster/types/workspace-broadcast-event.type';

type BroadcastEventAudience = Pick<
  WorkspaceBroadcastEvent,
  'recipientUserWorkspaceIds' | 'excludedUserWorkspaceIds'
>;

export const computeRecipientDifference = ({
  recipients,
  excluding,
}: {
  recipients: Set<string> | undefined;
  excluding: Set<string> | undefined;
}): BroadcastEventAudience | undefined => {
  if (!isDefined(excluding)) {
    return undefined;
  }

  if (!isDefined(recipients)) {
    return { excludedUserWorkspaceIds: [...excluding] };
  }

  const difference = [...recipients].filter(
    (userWorkspaceId) => !excluding.has(userWorkspaceId),
  );

  return difference.length > 0
    ? { recipientUserWorkspaceIds: difference }
    : undefined;
};
