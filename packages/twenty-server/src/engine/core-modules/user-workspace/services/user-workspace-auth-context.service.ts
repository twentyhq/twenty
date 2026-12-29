import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { isNonEmptyString } from '@sniptt/guards';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationAuthorizationService } from 'src/engine/core-modules/application/application-authorization/services/application-authorization.service';
import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { fromUserEntityToFlat } from 'src/engine/core-modules/user/utils/from-user-entity-to-flat.util';
import { OAuthClientAccessService } from 'src/engine/permissions/application-access/oauth-client-access.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class UserWorkspaceAuthContextService {
  constructor(
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly applicationGrantRoleLookupService: ApplicationGrantRoleLookupService,
    private readonly applicationAuthorizationService: ApplicationAuthorizationService,
    private readonly oAuthClientAccessService: OAuthClientAccessService,
  ) {}

  async resolveWorkspaceMember({
    workspaceId,
    workspaceMemberId,
    applicationId,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
    applicationId?: string | null;
  }) {
    if (
      !isNonEmptyString(workspaceId) ||
      !isNonEmptyString(workspaceMemberId)
    ) {
      throw new AuthException(
        'Workspace member required',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);
    const member = flatWorkspaceMemberMaps.byId[workspaceMemberId];
    if (!isDefined(member) || isDefined(member.deletedAt)) {
      throw new AuthException(
        'Workspace member not found',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
    const userWorkspaceId =
      flatWorkspaceMemberMaps.userWorkspaceIdByUserId[member.userId];
    if (!isDefined(userWorkspaceId)) {
      throw new AuthException(
        'User workspace not found',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
    const authContext = await this.resolve({
      workspaceId,
      userWorkspaceId,
      applicationId,
    });
    if (authContext.workspaceMemberId !== workspaceMemberId) {
      throw new AuthException(
        'Workspace member changed',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
    return authContext;
  }

  // Queued work and subscriptions must rebuild their subject after membership changes.
  async resolve({
    workspaceId,
    userWorkspaceId,
    applicationId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    applicationId?: string | null;
  }) {
    if (!isNonEmptyString(workspaceId) || !isNonEmptyString(userWorkspaceId)) {
      throw new AuthException(
        'Workspace membership required',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: { id: userWorkspaceId, workspaceId },
      relations: { user: true },
    });
    if (
      !isDefined(userWorkspace) ||
      !isDefined(userWorkspace.user) ||
      userWorkspace.user.disabled ||
      isDefined(userWorkspace.user.deletedAt)
    ) {
      throw new AuthException(
        'User workspace not found',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);
    const workspaceMemberId =
      flatWorkspaceMemberMaps.idByUserId[userWorkspace.userId];
    const workspaceMember = isDefined(workspaceMemberId)
      ? flatWorkspaceMemberMaps.byId[workspaceMemberId]
      : undefined;
    if (
      !isDefined(workspaceMemberId) ||
      !isDefined(workspaceMember) ||
      isDefined(workspaceMember.deletedAt)
    ) {
      throw new AuthException(
        'Workspace member not found',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
    const requestContext = workspaceAuthContextStorage.getStore();
    const matchingUserContext =
      isDefined(requestContext) &&
      isUserAuthContext(requestContext) &&
      requestContext.workspace.id === workspaceId &&
      requestContext.userWorkspaceId === userWorkspaceId
        ? requestContext
        : undefined;
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    assertIsDefinedOrThrow(
      workspace,
      new AuthException(
        'Workspace not found',
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      ),
    );

    let application =
      applicationId === undefined
        ? matchingUserContext?.application
        : undefined;
    if (isDefined(applicationId)) {
      const { flatApplicationMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatApplicationMaps',
        ]);
      application = flatApplicationMaps.byId[applicationId];
      if (
        !isDefined(application) ||
        !(await this.hasApplicationAccess({
          workspaceId,
          userId: userWorkspace.userId,
          userWorkspaceId,
          application,
        }))
      ) {
        throw new AuthException(
          'Application no longer has access',
          AuthExceptionCode.UNAUTHENTICATED,
        );
      }
    }

    const limits = isDefined(application)
      ? await this.applicationGrantRoleLookupService.findOAuthClientLimits({
          workspaceId,
          flatApplication: application,
        })
      : [];

    return buildUserAuthContext({
      workspace,
      application,
      ...(isNonEmptyArray(limits) ? { limits } : {}),
      userWorkspaceId,
      user: fromUserEntityToFlat(userWorkspace.user),
      workspaceMemberId,
      workspaceMember,
      userSessionVariant: matchingUserContext?.userSessionVariant ?? 'standard',
    });
  }

  private async hasApplicationAccess({
    workspaceId,
    userId,
    userWorkspaceId,
    application,
  }: {
    workspaceId: string;
    userId: string;
    userWorkspaceId: string;
    application: Pick<
      FlatApplication,
      'id' | 'universalIdentifier' | 'requestedRoleId' | 'sourceType'
    >;
  }): Promise<boolean> {
    // OAuth-only applications have no role and act with the member's role
    if (isOAuthOnlyApplication(application)) {
      return (
        (await this.oAuthClientAccessService.canMemberUseApplication({
          workspaceId,
          userWorkspaceId,
          application,
        })) &&
        (await this.applicationAuthorizationService.hasActiveAuthorization({
          userId,
          applicationId: application.id,
        }))
      );
    }

    return isDefined(
      await this.applicationGrantRoleLookupService.findGrantRoleId({
        workspaceId,
        flatApplication: application,
      }),
    );
  }
}
