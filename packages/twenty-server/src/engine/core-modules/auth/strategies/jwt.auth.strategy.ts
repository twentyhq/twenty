import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { type SecretOrKeyProvider, Strategy } from 'passport-jwt';
import { ApplicationAuthorizationService } from 'src/engine/core-modules/application/application-authorization/services/application-authorization.service';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { isApiKeyExpired } from 'src/engine/core-modules/api-key/utils/is-api-key-expired.util';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type AccessTokenJwtPayload } from 'src/engine/core-modules/auth/types/access-token-jwt-payload.type';
import { type ApiKeyTokenJwtPayload } from 'src/engine/core-modules/auth/types/api-key-token-jwt-payload.type';
import { ApplicationAccessTokenJwtPayload } from 'src/engine/core-modules/auth/types/application-access-token-jwt-payload.type';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { type JwtPayload } from 'src/engine/core-modules/auth/types/jwt-payload.type';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { type PlaygroundTokenJwtPayload } from 'src/engine/core-modules/auth/types/playground-token-jwt-payload.type';
import { type WorkspaceAgnosticTokenJwtPayload } from 'src/engine/core-modules/auth/types/workspace-agnostic-token-jwt-payload.type';
import { IMPERSONATION_DENIAL_BY_REASON } from 'src/engine/core-modules/impersonation/constants/impersonation-denial-by-reason.constant';
import { ImpersonationAuthorizationService } from 'src/engine/core-modules/impersonation/services/impersonation-authorization.service';
import { JWT_SUPPORTED_VERIFY_ALGORITHMS } from 'src/engine/core-modules/jwt/constants/jwt-algorithm.constant';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { type FlatUserWorkspace } from 'src/engine/core-modules/user-workspace/types/flat-user-workspace.type';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { assertUserWorkspaceIsNotSuspendedOrThrow } from 'src/engine/core-modules/user-workspace/utils/assert-user-workspace-is-not-suspended-or-throw.util';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { fromWorkspaceEntityToFlat } from 'src/engine/core-modules/workspace/utils/from-workspace-entity-to-flat.util';
import { isWorkspaceDeletionRequestPending } from 'src/engine/core-modules/workspace/utils/is-workspace-deletion-request-pending.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { OAuthClientAccessService } from 'src/engine/permissions/application-access/oauth-client-access.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { Repository } from 'typeorm';

@Injectable()
export class JwtAuthStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly jwtWrapperService: JwtWrapperService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly applicationAuthorizationService: ApplicationAuthorizationService,
    private readonly impersonationAuthorizationService: ImpersonationAuthorizationService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly oAuthClientAccessService: OAuthClientAccessService,
  ) {
    const secretOrKeyProvider: SecretOrKeyProvider = (
      _request,
      rawJwtToken,
      done,
    ) => {
      jwtWrapperService.resolveVerificationKey(rawJwtToken).then(
        ({ key }) => done(null, key),
        (error) => done(error, undefined),
      );
    };

    super({
      jwtFromRequest: jwtWrapperService.extractJwtFromRequest(),
      ignoreExpiration: false,
      algorithms: [...JWT_SUPPORTED_VERIFY_ALGORITHMS],
      secretOrKeyProvider,
    });
  }

  private async validateApiKey(
    payload: ApiKeyTokenJwtPayload,
  ): Promise<RawAuthContext> {
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      payload.sub,
    );

    assertIsDefinedOrThrow(
      workspace,
      new AuthException(
        'Workspace not found',
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      ),
    );

    const { apiKeyMap } = await this.workspaceCacheService.getOrRecompute(
      workspace.id,
      ['apiKeyMap'],
    );

    const apiKey = payload.jti ? apiKeyMap[payload.jti] : undefined;

    if (!apiKey || apiKey.revokedAt) {
      throw new AuthException(
        'This API Key is revoked',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    if (isApiKeyExpired(apiKey)) {
      throw new AuthException(
        'This API Key is expired',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    return { apiKey, workspace, workspaceMemberId: payload.workspaceMemberId };
  }

  private async validateAccessToken(
    payload: AccessTokenJwtPayload | PlaygroundTokenJwtPayload,
  ): Promise<RawAuthContext> {
    let user: AuthContextUser | null = null;
    let context: RawAuthContext = {};

    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      payload.workspaceId,
    );

    if (!isDefined(workspace)) {
      throw new AuthException(
        'Workspace not found',
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    // Only ACCESS tokens can carry impersonation; PLAYGROUND is always first-person.
    if (payload.type === JwtTokenTypeEnum.ACCESS && payload.isImpersonating) {
      context.impersonationContext = await this.validateImpersonation(payload);
    }

    const userId = payload.sub ?? payload.userId;

    if (!userId) {
      throw new AuthException(
        'User not found',
        AuthExceptionCode.USER_NOT_FOUND,
      );
    }

    if (!payload.userWorkspaceId) {
      throw new AuthException(
        'UserWorkspaceEntity not found',
        AuthExceptionCode.USER_WORKSPACE_NOT_FOUND,
      );
    }

    const userContext = await this.resolveUserContext({
      userId,
      userWorkspaceId: payload.userWorkspaceId,
      expectedWorkspaceId: workspace.id,
    });

    assertIsDefinedOrThrow(
      userContext,
      new AuthException(
        'User or user workspace not found',
        AuthExceptionCode.USER_NOT_FOUND,
        {
          userFriendlyMessage: msg`User does not have access to this workspace`,
        },
      ),
    );

    user = userContext.user;

    context = {
      ...context,
      user,
      workspace,
      authProvider: payload.authProvider,
      userWorkspace: userContext.userWorkspace,
      userWorkspaceId: userContext.userWorkspace.id,
      workspaceMemberId: payload.workspaceMemberId,
    };

    if (
      workspace.activationStatus ===
        WorkspaceActivationStatus.PENDING_CREATION ||
      workspace.activationStatus === WorkspaceActivationStatus.ONGOING_CREATION
    ) {
      return context;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspace.id, [
        'flatWorkspaceMemberMaps',
      ]);

    const workspaceMemberId = flatWorkspaceMemberMaps.idByUserId[user.id];

    const workspaceMember = isDefined(workspaceMemberId)
      ? flatWorkspaceMemberMaps.byId[workspaceMemberId]
      : undefined;

    assertIsDefinedOrThrow(
      workspaceMember,
      new AuthException(
        'User is not a member of the workspace',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`User is not a member of the workspace.`,
        },
      ),
    );

    return {
      ...context,
      workspaceMemberId,
      workspaceMember,
    };
  }

  private async resolveUserContext(params: {
    userId: string;
    userWorkspaceId: string;
    expectedWorkspaceId?: string;
  }): Promise<{
    user: AuthContextUser;
    userWorkspace: FlatUserWorkspace;
  } | null> {
    const user = await this.coreEntityCacheService.get('user', params.userId);

    if (!isDefined(user)) {
      return null;
    }

    const userWorkspace = await this.coreEntityCacheService.get(
      'userWorkspaceEntity',
      params.userWorkspaceId,
    );

    if (!isDefined(userWorkspace)) {
      return null;
    }

    if (
      isDefined(params.expectedWorkspaceId) &&
      userWorkspace.workspaceId !== params.expectedWorkspaceId
    ) {
      return null;
    }

    // The front signs out on UNAUTHENTICATED only
    assertUserWorkspaceIsNotSuspendedOrThrow({
      userWorkspace,
      exceptionCode: AuthExceptionCode.UNAUTHENTICATED,
    });

    return { user, userWorkspace };
  }

  private async validateImpersonation(payload: AccessTokenJwtPayload) {
    if (
      !payload.impersonatorUserWorkspaceId ||
      !payload.impersonatedUserWorkspaceId
    ) {
      throw new AuthException(
        'Invalid or missing user workspace ID in impersonation token',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    if (payload.impersonatedUserWorkspaceId !== payload.userWorkspaceId) {
      throw new AuthException(
        'Token user workspace ID does not match impersonated user workspace ID',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    if (
      payload.impersonatedUserWorkspaceId ===
      payload.impersonatorUserWorkspaceId
    ) {
      throw new AuthException(
        'User cannot impersonate themselves',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    // Impersonation validation requires relations -- not cached
    const impersonatorUserWorkspace =
      await this.userWorkspaceRepository.findOne({
        where: { id: payload.impersonatorUserWorkspaceId },
        relations: ['user', 'workspace', 'twoFactorAuthenticationMethods'],
      });

    const impersonatedUserWorkspace =
      await this.userWorkspaceRepository.findOne({
        where: { id: payload.impersonatedUserWorkspaceId },
        relations: ['user', 'workspace'],
      });

    if (
      !isDefined(impersonatorUserWorkspace) ||
      !isDefined(impersonatedUserWorkspace)
    ) {
      throw new AuthException(
        'Invalid impersonation token, cannot find impersonator or impersonated user workspace',
        AuthExceptionCode.USER_WORKSPACE_NOT_FOUND,
      );
    }

    const authorizationResult =
      await this.impersonationAuthorizationService.checkImpersonationAuthorization(
        impersonatorUserWorkspace,
        impersonatedUserWorkspace,
      );

    if (!authorizationResult.allowed) {
      const { message, exceptionCode, userFriendlyMessage } =
        IMPERSONATION_DENIAL_BY_REASON[authorizationResult.reason];

      // The front only leaves a session that is no longer valid on UNAUTHENTICATED
      throw new AuthException(
        message,
        authorizationResult.reason === 'MEMBER_SUSPENDED'
          ? AuthExceptionCode.UNAUTHENTICATED
          : exceptionCode,
        { userFriendlyMessage },
      );
    }

    return {
      impersonatorUserWorkspaceId: payload.impersonatorUserWorkspaceId,
      impersonatedUserWorkspaceId: payload.impersonatedUserWorkspaceId,
      level: authorizationResult.level,
    };
  }

  private async validateWorkspaceAgnosticToken(
    payload: WorkspaceAgnosticTokenJwtPayload,
  ): Promise<RawAuthContext> {
    const user = await this.coreEntityCacheService.get('user', payload.sub);

    assertIsDefinedOrThrow(
      user,
      new AuthException('User not found', AuthExceptionCode.USER_NOT_FOUND),
    );

    return { user, authProvider: payload.authProvider };
  }

  private async validateApplicationToken(
    payload: ApplicationAccessTokenJwtPayload,
  ): Promise<RawAuthContext> {
    const workspace = await this.resolveWorkspaceForApplicationToken(payload);

    if (!isDefined(workspace)) {
      throw new AuthException(
        'Workspace not found',
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    const applicationId = payload.sub ?? payload.applicationId;

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspace.id, [
        'flatApplicationMaps',
      ]);

    const application = flatApplicationMaps.byId[applicationId];

    if (!isDefined(application)) {
      throw new AuthException(
        'Application not found',
        AuthExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    const grant =
      await this.applicationAuthorizationService.findAccessTokenGrant(payload);

    if (!isDefined(grant)) {
      throw new AuthException(
        'Application authorization was revoked',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }

    const context: RawAuthContext = {
      application,
      workspace,
      oAuthScopes: grant.scopes,
    };

    if (isDefined(payload.agentId)) {
      context.agentId = payload.agentId;
    }

    if (isDefined(payload.limits)) {
      context.limits = payload.limits;
    }

    if (payload.userId && payload.userWorkspaceId) {
      const userContext = await this.resolveUserContext({
        userId: payload.userId,
        userWorkspaceId: payload.userWorkspaceId,
        expectedWorkspaceId: workspace.id,
      });

      assertIsDefinedOrThrow(
        userContext,
        new AuthException(
          'User or user workspace not found',
          AuthExceptionCode.USER_NOT_FOUND,
          {
            userFriendlyMessage: msg`User does not have access to this workspace`,
          },
        ),
      );

      context.user = userContext.user;
      context.userWorkspace = userContext.userWorkspace;
      context.userWorkspaceId = userContext.userWorkspace.id;

      if (
        workspace.activationStatus ===
          WorkspaceActivationStatus.PENDING_CREATION ||
        workspace.activationStatus ===
          WorkspaceActivationStatus.ONGOING_CREATION
      ) {
        return context;
      }

      const { flatWorkspaceMemberMaps } =
        await this.workspaceCacheService.getOrRecompute(workspace.id, [
          'flatWorkspaceMemberMaps',
        ]);

      const workspaceMemberId =
        flatWorkspaceMemberMaps.idByUserId[userContext.user.id];

      const cachedWorkspaceMember = isDefined(workspaceMemberId)
        ? flatWorkspaceMemberMaps.byId[workspaceMemberId]
        : undefined;

      const workspaceMember = isDefined(cachedWorkspaceMember?.deletedAt)
        ? undefined
        : cachedWorkspaceMember;

      assertIsDefinedOrThrow(
        workspaceMember,
        new AuthException(
          'User is not a member of the workspace',
          AuthExceptionCode.FORBIDDEN_EXCEPTION,
          {
            userFriendlyMessage: msg`User is not a member of the workspace.`,
          },
        ),
      );

      if (
        !(await this.oAuthClientAccessService.canMemberUseApplication({
          workspaceId: workspace.id,
          userWorkspaceId: userContext.userWorkspace.id,
          application,
        }))
      ) {
        throw new AuthException(
          `The member's role does not authorize the application ${application.name}`,
          AuthExceptionCode.UNAUTHENTICATED,
        );
      }

      context.workspaceMemberId = workspaceMemberId;
      context.workspaceMember = workspaceMember;
    }

    return context;
  }

  private async resolveWorkspaceForApplicationToken(
    payload: ApplicationAccessTokenJwtPayload,
  ): Promise<FlatWorkspace | null> {
    if (!isDefined(payload.workspaceDeletionRequestTimestamp)) {
      return this.coreEntityCacheService.get(
        'workspaceEntity',
        payload.workspaceId,
      );
    }

    const deletedWorkspace = await this.workspaceRepository.findOne({
      where: { id: payload.workspaceId },
      withDeleted: true,
    });

    if (
      !isWorkspaceDeletionRequestPending(
        deletedWorkspace,
        payload.workspaceDeletionRequestTimestamp,
      )
    ) {
      throw new AuthException(
        'Workspace deletion request not found',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    return fromWorkspaceEntityToFlat(deletedWorkspace);
  }

  private isLegacyApiKeyPayload(
    payload: JwtPayload,
  ): payload is ApiKeyTokenJwtPayload {
    return !payload.type && !('workspaceId' in payload);
  }

  async validate(payload: JwtPayload): Promise<RawAuthContext> {
    const context = await this.dispatch(payload);

    return {
      ...context,
      tokenType: this.isLegacyApiKeyPayload(payload)
        ? JwtTokenTypeEnum.API_KEY
        : payload.type,
    };
  }

  private async dispatch(payload: JwtPayload): Promise<RawAuthContext> {
    if (
      payload.type === JwtTokenTypeEnum.API_KEY ||
      this.isLegacyApiKeyPayload(payload)
    ) {
      return await this.validateApiKey(payload);
    }

    if (payload.type === JwtTokenTypeEnum.WORKSPACE_AGNOSTIC) {
      return await this.validateWorkspaceAgnosticToken(payload);
    }

    if (
      payload.type === JwtTokenTypeEnum.ACCESS ||
      payload.type === JwtTokenTypeEnum.PLAYGROUND
    ) {
      return await this.validateAccessToken(payload);
    }

    if (payload.type === JwtTokenTypeEnum.APPLICATION_ACCESS) {
      return await this.validateApplicationToken(payload);
    }

    throw new AuthException(
      'Invalid token',
      AuthExceptionCode.INVALID_JWT_TOKEN_TYPE,
    );
  }
}
