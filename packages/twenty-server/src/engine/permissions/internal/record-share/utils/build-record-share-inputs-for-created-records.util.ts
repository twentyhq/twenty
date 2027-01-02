/* @license Enterprise */

import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
  RecordShareRowCause,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { isApiKeyAuthContext } from 'src/engine/core-modules/auth/guards/is-api-key-auth-context.guard';
import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';
import { type ShareWithInput } from 'src/engine/permissions/record-share/types/share-with-input.type';
import { resolveShareWithPrincipalOrThrow } from 'src/engine/permissions/internal/record-share/utils/resolve-share-with-principal-or-throw.util';

const resolveShareWithRowOrigin = ({
  authContext,
  recordId,
}: {
  authContext: WorkspaceAuthContext;
  recordId: string;
}): Pick<RecordShareInput, 'rowCause' | 'sourceId'> => {
  if (isUserAuthContext(authContext)) {
    return {
      rowCause: RecordShareRowCause.MANUAL,
      sourceId: authContext.workspaceMemberId,
    };
  }

  if (isApplicationAuthContext(authContext)) {
    return {
      rowCause: RecordShareRowCause.APPLICATION,
      sourceId: authContext.application.id,
    };
  }

  return { rowCause: RecordShareRowCause.MANUAL, sourceId: recordId };
};

const resolveCreatorRoleId = ({
  authContext,
  roleIdsByTarget,
  applicationRoleId,
}: {
  authContext: WorkspaceAuthContext;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'apiKeyId'>;
  applicationRoleId: string | undefined;
}): string | undefined => {
  if (isApplicationAuthContext(authContext)) {
    return applicationRoleId;
  }

  if (isApiKeyAuthContext(authContext)) {
    return roleIdsByTarget.apiKeyId[authContext.apiKey.id]?.[0];
  }

  return undefined;
};

export const buildRecordShareInputsForCreatedRecords = ({
  recordIds,
  objectMetadataId,
  authContext,
  roleIdsByTarget,
  applicationRoleId,
  shareWith,
  isPrivate,
}: {
  recordIds: string[];
  objectMetadataId: string;
  authContext: WorkspaceAuthContext;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'apiKeyId'>;
  applicationRoleId?: string;
  shareWith?: ShareWithInput[] | null;
  isPrivate: boolean;
}): RecordShareInput[] => {
  const shareWithEntries = shareWith ?? [];
  const creatorRoleId = resolveCreatorRoleId({
    authContext,
    roleIdsByTarget,
    applicationRoleId,
  });
  const shareWithPrincipals = shareWithEntries
    .map(resolveShareWithPrincipalOrThrow)
    .map((shareWithPrincipal) =>
      shareWithPrincipal.principalId === creatorRoleId
        ? { ...shareWithPrincipal, accessLevel: RecordShareAccessLevel.FULL }
        : shareWithPrincipal,
    );

  // An application or API key has no createdBy member to keep its private records through
  const creatorPrincipals =
    isPrivate &&
    isDefined(creatorRoleId) &&
    !shareWithPrincipals.some(
      ({ principalId }) => principalId === creatorRoleId,
    )
      ? [
          {
            principalId: creatorRoleId,
            principalType: RecordSharePrincipalType.ROLE,
            accessLevel: RecordShareAccessLevel.FULL,
          },
        ]
      : [];

  return recordIds.flatMap((recordId) =>
    [...creatorPrincipals, ...shareWithPrincipals].map((principal) => ({
      recordId,
      objectMetadataId,
      ...principal,
      ...resolveShareWithRowOrigin({ authContext, recordId }),
    })),
  );
};
