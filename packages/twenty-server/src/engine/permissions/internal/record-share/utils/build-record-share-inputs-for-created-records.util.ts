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
import { buildApplicationCreatorRecordShare } from 'src/engine/permissions/internal/record-share/utils/build-application-creator-record-share.util';
import { resolveShareWithPrincipalOrThrow } from 'src/engine/permissions/internal/record-share/utils/resolve-share-with-principal-or-throw.util';

type RecordShareInputForRecord = Omit<
  RecordShareInput,
  'recordId' | 'objectMetadataId'
>;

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

const buildCreatorRows = ({
  authContext,
  roleIdsByTarget,
  applicationRoleId,
  recordId,
  shareWithPrincipals,
}: {
  authContext: WorkspaceAuthContext;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'apiKeyId'>;
  applicationRoleId: string | undefined;
  recordId: string;
  shareWithPrincipals: Pick<RecordShareInput, 'principalId'>[];
}): RecordShareInputForRecord[] => {
  if (isUserAuthContext(authContext)) {
    return [
      {
        principalId: authContext.workspaceMemberId,
        principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
        accessLevel: RecordShareAccessLevel.FULL,
        rowCause: RecordShareRowCause.OWNER,
        sourceId: recordId,
      },
    ];
  }

  const creatorRoleId = resolveCreatorRoleId({
    authContext,
    roleIdsByTarget,
    applicationRoleId,
  });

  if (
    !isDefined(creatorRoleId) ||
    shareWithPrincipals.some(
      (shareWithPrincipal) => shareWithPrincipal.principalId === creatorRoleId,
    )
  ) {
    return [];
  }

  if (isApplicationAuthContext(authContext)) {
    return [
      buildApplicationCreatorRecordShare({
        applicationRoleId: creatorRoleId,
        applicationId: authContext.application.id,
      }),
    ];
  }

  return [
    {
      principalId: creatorRoleId,
      principalType: RecordSharePrincipalType.ROLE,
      accessLevel: RecordShareAccessLevel.FULL,
      ...resolveShareWithRowOrigin({ authContext, recordId }),
    },
  ];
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
  const shouldWriteCreatorRows = isPrivate && !isUserAuthContext(authContext);

  return [
    ...recordIds.flatMap((recordId) => [
      ...(shouldWriteCreatorRows
        ? buildCreatorRows({
            authContext,
            roleIdsByTarget,
            applicationRoleId,
            recordId,
            shareWithPrincipals,
          })
        : []
      ).map((creatorRow) => ({ recordId, objectMetadataId, ...creatorRow })),
      ...shareWithPrincipals.map((shareWithPrincipal) => ({
        recordId,
        objectMetadataId,
        ...shareWithPrincipal,
        ...resolveShareWithRowOrigin({ authContext, recordId }),
      })),
    ]),
  ];
};
