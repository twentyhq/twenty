import { isDefined } from 'twenty-shared/utils';

import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

export const defaultInboxThreadOwnerToCreator = ({
  authContext,
  record,
}: {
  authContext: WorkspaceAuthContext;
  record: RecordInput;
}): RecordInput =>
  isUserAuthContext(authContext) && !isDefined(record.workspaceMemberId)
    ? { ...record, workspaceMemberId: authContext.workspaceMemberId }
    : record;
