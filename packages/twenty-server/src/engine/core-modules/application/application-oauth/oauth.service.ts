import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import crypto from 'crypto';

import { isNonEmptyString } from '@sniptt/guards';
import ms from 'ms';
import { IsNull, Repository } from 'typeorm';
import { base64UrlEncode, isDefined } from 'twenty-shared/utils';

import {
  AppTokenEntity,
  AppTokenType,
} from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationAuthorizationService } from 'src/engine/core-modules/application/application-authorization/services/application-authorization.service';
import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { type ApplicationTokenGrant } from 'src/engine/core-modules/application/application-authorization/types/application-token-grant.type';
import { isApplicationTokenCoveredByAuthorization } from 'src/engine/core-modules/application/application-authorization/utils/is-application-token-covered-by-authorization.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { OAuthClientRegistrationResolverService } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/oauth-client-registration-resolver.service';
import { ApplicationRegistrationService } from 'src/engine/core-modules/application/application-registration/application-registration.service';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { OAuthErrorResponse } from 'src/engine/core-modules/application/application-oauth/types/oauth-error-response.type';
import { OAuthTokenResponse } from 'src/engine/core-modules/application/application-oauth/types/oauth-token-response.type';
import { findOAuthClientLogoPath } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-oauth-client-logo-path.util';
import { isConfidentialApplicationOAuthClient } from 'src/engine/core-modules/application/application-oauth/utils/is-confidential-application-oauth-client.util';
import { resolveGrantedOAuthScopes } from 'src/engine/core-modules/application/application-oauth/utils/resolve-granted-oauth-scopes.util';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { type ApplicationRefreshTokenJwtPayload } from 'src/engine/core-modules/auth/types/application-refresh-token-jwt-payload.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { OAuthClientAccessService } from 'src/engine/permissions/application-access/oauth-client-access.service';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);

  constructor(
    @InjectRepository(AppTokenEntity)
    private readonly appTokenRepository: Repository<AppTokenEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    // Client-credentials counts a registration's installs across every workspace to enforce exactly one, so there is no workspace to scope by
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(ApplicationEntity)
    private readonly unscopedApplicationRepository: Repository<ApplicationEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly applicationTokenService: ApplicationTokenService,
    private readonly applicationAuthorizationService: ApplicationAuthorizationService,
    private readonly applicationRegistrationService: ApplicationRegistrationService,
    private readonly oAuthClientRegistrationResolverService: OAuthClientRegistrationResolverService,
    private readonly applicationService: ApplicationService,
    private readonly applicationGrantRoleService: ApplicationGrantRoleService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly oAuthClientAccessService: OAuthClientAccessService,
  ) {}

  async exchangeAuthorizationCode(params: {
    authorizationCode: string;
    clientId: string;
    clientSecret?: string;
    codeVerifier?: string;
    redirectUri: string;
    resource?: string;
  }): Promise<OAuthTokenResponse | OAuthErrorResponse> {
    const {
      authorizationCode,
      clientId,
      clientSecret,
      codeVerifier,
      redirectUri,
      resource,
    } = params;

    if (!authorizationCode) {
      return this.errorResponse(
        'invalid_request',
        'Authorization code is required',
      );
    }

    const clientValidation = await this.validateClient(clientId);

    if ('error' in clientValidation) {
      return clientValidation;
    }

    const applicationRegistration = clientValidation;

    if (
      isConfidentialApplicationOAuthClient(applicationRegistration) &&
      !isNonEmptyString(clientSecret)
    ) {
      return this.errorResponse(
        'invalid_client',
        'Client authentication required for confidential clients',
      );
    }

    if (clientSecret) {
      const secretError = await this.validateClientSecret(
        applicationRegistration,
        clientSecret,
      );

      if (secretError) {
        return secretError;
      }
    }

    const hashedAuthorizationCode = crypto
      .createHash('sha256')
      .update(authorizationCode)
      .digest('hex');

    const authCodeToken = await this.appTokenRepository.findOne({
      where: {
        value: hashedAuthorizationCode,
        type: AppTokenType.AuthorizationCode,
      },
    });

    if (!authCodeToken) {
      return this.errorResponse(
        'invalid_grant',
        'Authorization code not found',
      );
    }

    // RFC 6749 §4.1.2: a reused code signals a potential compromise
    if (authCodeToken.revokedAt) {
      this.logger.warn(
        `Authorization code replay detected for client ${clientId}. ` +
          `Code was already used at ${authCodeToken.revokedAt.toISOString()}.`,
      );

      return this.errorResponse(
        'invalid_grant',
        'Authorization code has already been used',
      );
    }

    if (authCodeToken.expiresAt.getTime() < Date.now()) {
      return this.errorResponse('invalid_grant', 'Authorization code expired');
    }

    // RFC 6749 §4.1.3: auth code must have been issued to this client
    const storedClientId = authCodeToken.context?.clientId;

    if (!storedClientId || storedClientId !== clientId) {
      return this.errorResponse(
        'invalid_grant',
        'Authorization code was not issued to this client',
      );
    }

    // RFC 6749 §4.1.3: redirect_uri must match the one used in the authorization request
    const storedRedirectUri = authCodeToken.context?.redirectUri;

    if (storedRedirectUri) {
      if (!redirectUri) {
        return this.errorResponse(
          'invalid_request',
          'redirect_uri is required',
        );
      }

      if (redirectUri !== storedRedirectUri) {
        return this.errorResponse(
          'invalid_grant',
          'redirect_uri does not match the one used in the authorization request',
        );
      }
    }

    const storedResource = authCodeToken.context?.resource;

    if (
      isDefined(storedResource) &&
      isDefined(resource) &&
      resource !== storedResource
    ) {
      return this.errorResponse(
        'invalid_target',
        'resource does not match the one used in the authorization request',
      );
    }

    const storedCodeChallenge = authCodeToken.context?.codeChallenge;

    if (storedCodeChallenge) {
      if (!codeVerifier) {
        return this.errorResponse(
          'invalid_request',
          'code_verifier is required (PKCE was used in authorization)',
        );
      }

      const computedChallenge = base64UrlEncode(
        crypto.createHash('sha256').update(codeVerifier).digest(),
      );

      if (computedChallenge !== storedCodeChallenge) {
        return this.errorResponse(
          'invalid_grant',
          'Code verifier does not match the code challenge',
        );
      }
    } else if (codeVerifier) {
      return this.errorResponse(
        'invalid_request',
        'code_verifier provided but no code_challenge was used in authorization',
      );
    }

    if (!clientSecret && !storedCodeChallenge) {
      return this.errorResponse(
        'invalid_request',
        'Either client_secret or code_verifier (PKCE) is required',
      );
    }

    // Atomic single-use consume: only the request that flips revokedAt from null proceeds, closing the check-then-use race.
    const consumeResult = await this.appTokenRepository.update(
      { id: authCodeToken.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );

    if (!consumeResult.affected) {
      this.logger.warn(
        `Authorization code replay detected for client ${clientId} (concurrent redemption).`,
      );

      return this.errorResponse(
        'invalid_grant',
        'Authorization code has already been used',
      );
    }

    if (!authCodeToken.userId || !authCodeToken.workspaceId) {
      return this.errorResponse(
        'server_error',
        'Authorization code is missing user or workspace context',
      );
    }

    const application = await this.findOrCreateOAuthApplicationWithRole({
      applicationRegistration,
      workspaceId: authCodeToken.workspaceId,
    });

    if (!isDefined(application)) {
      return this.errorResponse(
        'invalid_grant',
        'This application is not installed in this workspace',
      );
    }

    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: {
        userId: authCodeToken.userId,
        workspaceId: authCodeToken.workspaceId,
      },
    });

    if (!isDefined(userWorkspace) || isDefined(userWorkspace.suspendedAt)) {
      return this.errorResponse(
        'invalid_grant',
        'User no longer has access to this workspace',
      );
    }

    if (
      !(await this.oAuthClientAccessService.canMemberUseApplication({
        workspaceId: authCodeToken.workspaceId,
        userWorkspaceId: userWorkspace.id,
        application,
      }))
    ) {
      return this.roleDoesNotAuthorizeApplicationResponse();
    }

    const grantedScopes = isDefined(authCodeToken.context?.scope)
      ? this.parseScopes(authCodeToken.context.scope)
      : applicationRegistration.oAuthScopes;

    // Recorded first so a refresh token never exists without a revocable grant
    const applicationAuthorizationId =
      await this.applicationAuthorizationService.recordAuthorization({
        userId: authCodeToken.userId,
        workspaceId: authCodeToken.workspaceId,
        userWorkspaceId: userWorkspace.id,
        applicationId: application.id,
        scopes: grantedScopes,
      });

    const { applicationAccessToken, applicationRefreshToken } =
      await this.applicationTokenService.generateApplicationTokenPair({
        workspaceId: authCodeToken.workspaceId,
        applicationId: application.id,
        userId: authCodeToken.userId,
        userWorkspaceId: userWorkspace.id,
        applicationAuthorizationId,
      });

    this.logger.log(
      `Authorization code exchanged: client=${clientId} workspace=${authCodeToken.workspaceId} user=${authCodeToken.userId}`,
    );

    return {
      access_token: applicationAccessToken.token,
      token_type: 'Bearer',
      expires_in: this.getAccessTokenExpiresInSeconds(),
      refresh_token: applicationRefreshToken.token,
      scope: resolveGrantedOAuthScopes(grantedScopes).join(' '),
    };
  }

  async clientCredentialsGrant(params: {
    clientId: string;
    clientSecret: string;
  }): Promise<OAuthTokenResponse | OAuthErrorResponse> {
    const { clientId, clientSecret } = params;

    const clientValidation = await this.validateClient(clientId);

    if ('error' in clientValidation) {
      return clientValidation;
    }

    const applicationRegistration = clientValidation;

    const secretError = await this.validateClientSecret(
      applicationRegistration,
      clientSecret,
    );

    if (secretError) {
      return secretError;
    }

    if (
      await this.applicationRegistrationService.isWorkspaceCustomApplicationRegistration(
        applicationRegistration.id,
      )
    ) {
      return this.errorResponse(
        'unauthorized_client',
        'Client credentials grant is not available for a workspace custom application',
      );
    }

    const applications = await this.unscopedApplicationRepository.find({
      where: { applicationRegistrationId: applicationRegistration.id },
    });

    if (applications.length === 0) {
      return this.errorResponse(
        'server_error',
        'No workspace installation found for this client. Install the app in a workspace first.',
      );
    }

    if (applications.length > 1) {
      return this.errorResponse(
        'invalid_request',
        'Multiple workspace installations found. Client credentials grant requires exactly one installation.',
      );
    }

    const application = applications[0];

    const applicationAccessToken =
      await this.applicationTokenService.generateApplicationAccessToken({
        workspaceId: application.workspaceId,
        applicationId: application.id,
      });

    this.logger.log(
      `Client credentials token issued: client=${clientId} workspace=${application.workspaceId}`,
    );

    return {
      access_token: applicationAccessToken.token,
      token_type: 'Bearer',
      expires_in: this.getAccessTokenExpiresInSeconds(),
      scope: applicationRegistration.oAuthScopes.join(' '),
    };
  }

  async refreshTokenGrant(params: {
    refreshToken: string;
    clientId: string;
    clientSecret?: string;
  }): Promise<OAuthTokenResponse | OAuthErrorResponse> {
    const { refreshToken, clientId, clientSecret } = params;

    const clientValidation = await this.validateClient(clientId);

    if ('error' in clientValidation) {
      return clientValidation;
    }

    const applicationRegistration = clientValidation;

    if (
      isConfidentialApplicationOAuthClient(applicationRegistration) &&
      !isNonEmptyString(clientSecret)
    ) {
      return this.errorResponse(
        'invalid_client',
        'Client authentication required for confidential clients',
      );
    }

    if (clientSecret) {
      const secretError = await this.validateClientSecret(
        applicationRegistration,
        clientSecret,
      );

      if (secretError) {
        return secretError;
      }
    }

    try {
      const payload =
        await this.applicationTokenService.validateApplicationRefreshToken(
          refreshToken,
        );

      const application = await this.applicationRepository.findOne(
        payload.workspaceId,
        {
          where: { id: payload.applicationId },
        },
      );

      if (
        !application ||
        application.applicationRegistrationId !== applicationRegistration.id
      ) {
        return this.errorResponse(
          'invalid_grant',
          'Refresh token was not issued to this client',
        );
      }

      const consumedAuthorization = isDefined(payload.userId)
        ? await this.consumeUserAuthorization({
            userId: payload.userId,
            workspaceId: payload.workspaceId,
            application,
            refreshToken: payload,
          })
        : undefined;

      if (isDefined(consumedAuthorization?.error)) {
        return consumedAuthorization.error;
      }

      const { applicationAccessToken, applicationRefreshToken } =
        await this.applicationTokenService.renewApplicationTokens({
          ...payload,
          applicationAuthorizationId:
            consumedAuthorization?.applicationAuthorizationId,
        });

      this.logger.log(
        `Refresh token exchanged: client=${clientId} application=${payload.applicationId}`,
      );

      return {
        access_token: applicationAccessToken.token,
        token_type: 'Bearer',
        expires_in: this.getAccessTokenExpiresInSeconds(),
        refresh_token: applicationRefreshToken.token,
        scope: (
          consumedAuthorization?.scopes ?? applicationRegistration.oAuthScopes
        ).join(' '),
      };
    } catch (error) {
      this.logger.warn(`Refresh token grant failed: client=${clientId}`, error);

      return this.errorResponse(
        'invalid_grant',
        'Invalid or expired refresh token',
      );
    }
  }

  // RFC 7009: Token revocation
  async revokeToken(params: {
    token: string;
    clientId?: string;
    clientSecret?: string;
  }): Promise<{ success: boolean }> {
    const { token, clientId, clientSecret } = params;

    let applicationRegistration: ApplicationRegistrationEntity | undefined;

    if (clientId) {
      const registration =
        await this.oAuthClientRegistrationResolverService.findRegistrationByOAuthClientId(
          clientId,
        );

      if (!isDefined(registration)) {
        return { success: false };
      }

      if (clientSecret) {
        const secretError = await this.validateClientSecret(
          registration,
          clientSecret,
        );

        if (secretError) {
          return { success: false };
        }
      }

      applicationRegistration = registration;
    }

    try {
      const payload =
        await this.applicationTokenService.validateApplicationRefreshToken(
          token,
        );

      // RFC 7009 §2.1: only the issuing client may revoke; access tokens stay valid until expiry
      if (isDefined(applicationRegistration) && isDefined(payload.userId)) {
        const application = await this.applicationRepository.findOne(
          payload.workspaceId,
          {
            where: { id: payload.applicationId },
          },
        );

        if (
          application?.applicationRegistrationId === applicationRegistration.id
        ) {
          await this.revokeUserAuthorization({
            userId: payload.userId,
            workspaceId: payload.workspaceId,
            applicationId: payload.applicationId,
          });
        }
      }

      this.logger.log(
        `Token revocation requested for application ${payload.applicationId}`,
      );
    } catch {
      // RFC 7009 §2.2: respond 200 for both valid and invalid tokens
    }

    return { success: true };
  }

  // RFC 7662: Token introspection
  async introspectToken(params: {
    token: string;
    clientId: string;
    clientSecret?: string;
  }): Promise<Record<string, unknown>> {
    const { token, clientId, clientSecret } = params;

    const clientValidation = await this.validateClient(clientId);

    if ('error' in clientValidation) {
      return { active: false };
    }

    // RFC 7662 §2.1: a confidential client must authenticate to introspect; without its secret we disclose nothing.
    if (
      isConfidentialApplicationOAuthClient(clientValidation) &&
      !isNonEmptyString(clientSecret)
    ) {
      return { active: false };
    }

    if (clientSecret) {
      const secretError = await this.validateClientSecret(
        clientValidation,
        clientSecret,
      );

      if (secretError) {
        return { active: false };
      }
    }

    try {
      await this.applicationTokenService.validateApplicationRefreshToken(token);

      const decoded = this.applicationTokenService.decodeToken(token);

      if (!decoded) {
        return { active: false };
      }

      const application = await this.applicationRepository.findOne(
        decoded.workspaceId,
        {
          where: { id: decoded.applicationId },
        },
      );

      if (
        !application ||
        application.applicationRegistrationId !== clientValidation.id
      ) {
        return { active: false };
      }

      const grant = await this.findRefreshTokenGrant(decoded);

      if (
        !isDefined(grant) ||
        !(await this.canTokenBearerUseApplication({
          token: decoded,
          application,
        }))
      ) {
        return { active: false };
      }

      return {
        active: true,
        sub: decoded.sub,
        client_id: clientId,
        token_type: 'Bearer',
        scope: (grant.scopes ?? clientValidation.oAuthScopes).join(' '),
        aud: decoded.workspaceId,
        iss: this.twentyConfigService.get('SERVER_URL'),
        exp: decoded.exp,
        iat: decoded.iat,
      };
    } catch {
      try {
        const payload =
          await this.applicationTokenService.validateApplicationAccessToken(
            token,
          );

        const application = await this.applicationRepository.findOne(
          payload.workspaceId,
          {
            where: { id: payload.applicationId },
          },
        );

        if (
          !application ||
          application.applicationRegistrationId !== clientValidation.id
        ) {
          return { active: false };
        }

        const grant =
          await this.applicationAuthorizationService.findAccessTokenGrant(
            payload,
          );

        if (
          !isDefined(grant) ||
          !(await this.canTokenBearerUseApplication({
            token: payload,
            application,
          }))
        ) {
          return { active: false };
        }

        return {
          active: true,
          sub: payload.sub,
          client_id: clientId,
          token_type: 'Bearer',
          scope: (grant.scopes ?? clientValidation.oAuthScopes).join(' '),
          aud: payload.workspaceId,
          iss: this.twentyConfigService.get('SERVER_URL'),
        };
      } catch {
        return { active: false };
      }
    }
  }

  private async validateClient(
    clientId: string,
  ): Promise<ApplicationRegistrationEntity | OAuthErrorResponse> {
    const applicationRegistration =
      await this.oAuthClientRegistrationResolverService.findByClientId(
        clientId,
      );

    if (!applicationRegistration) {
      return this.errorResponse('invalid_client', 'Client not found');
    }

    return applicationRegistration;
  }

  private async validateClientSecret(
    applicationRegistration: ApplicationRegistrationEntity,
    clientSecret: string,
  ): Promise<OAuthErrorResponse | null> {
    const isValid =
      await this.applicationRegistrationService.verifyClientSecret(
        applicationRegistration,
        clientSecret,
      );

    if (!isValid) {
      return this.errorResponse('invalid_client', 'Invalid client secret');
    }

    return null;
  }

  // Refresh tokens predating this table have no row: backfill it rather than sign every integration out
  private async consumeUserAuthorization({
    userId,
    workspaceId,
    application,
    refreshToken,
  }: {
    userId: string;
    workspaceId: string;
    application: ApplicationEntity;
    refreshToken: Pick<ApplicationRefreshTokenJwtPayload, 'iat'>;
  }): Promise<
    | { error: OAuthErrorResponse }
    | { error?: never; applicationAuthorizationId: string; scopes: string[] }
  > {
    const authorization =
      await this.applicationAuthorizationService.findByUserAndApplication({
        userId,
        applicationId: application.id,
      });

    if (
      isDefined(authorization) &&
      !isApplicationTokenCoveredByAuthorization({
        authorization,
        token: refreshToken,
      })
    ) {
      return {
        error: this.errorResponse(
          'invalid_grant',
          isDefined(authorization.revokedAt)
            ? 'The user revoked this application access'
            : 'Refresh token was issued for an earlier authorization',
        ),
      };
    }

    // Member removal soft-deletes the membership, which an existing grant outlives
    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: { userId, workspaceId },
    });

    if (!isDefined(userWorkspace) || isDefined(userWorkspace.suspendedAt)) {
      return {
        error: this.errorResponse(
          'invalid_grant',
          'User no longer has access to this workspace',
        ),
      };
    }

    if (
      !(await this.oAuthClientAccessService.canMemberUseApplication({
        workspaceId,
        userWorkspaceId: userWorkspace.id,
        application,
      }))
    ) {
      return { error: this.roleDoesNotAuthorizeApplicationResponse() };
    }

    if (!isDefined(authorization)) {
      return {
        applicationAuthorizationId:
          await this.applicationAuthorizationService.backfillAuthorizationFromRefreshToken(
            {
              userId,
              workspaceId,
              userWorkspaceId: userWorkspace.id,
              applicationId: application.id,
            },
          ),
        scopes: resolveGrantedOAuthScopes(null),
      };
    }

    await this.applicationAuthorizationService.touchLastUsedAt(
      authorization.id,
    );

    return {
      applicationAuthorizationId: authorization.id,
      scopes: resolveGrantedOAuthScopes(authorization.scopes),
    };
  }

  // Lays a row down first, or the refresh path would backfill a fresh active one for a pre-table token
  private async revokeUserAuthorization({
    userId,
    workspaceId,
    applicationId,
  }: {
    userId: string;
    workspaceId: string;
    applicationId: string;
  }): Promise<void> {
    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: { userId, workspaceId },
    });

    if (isDefined(userWorkspace)) {
      await this.applicationAuthorizationService.backfillAuthorizationFromRefreshToken(
        {
          userId,
          workspaceId,
          userWorkspaceId: userWorkspace.id,
          applicationId,
        },
      );
    }

    await this.applicationAuthorizationService.revokeAuthorizationForApplication(
      {
        userId,
        applicationId,
      },
    );
  }

  private async findRefreshTokenGrant(
    refreshToken: Pick<
      ApplicationRefreshTokenJwtPayload,
      'userId' | 'applicationId' | 'iat'
    >,
  ): Promise<ApplicationTokenGrant | null> {
    if (!isDefined(refreshToken.userId)) {
      return { scopes: undefined };
    }

    const authorization =
      await this.applicationAuthorizationService.findByUserAndApplication({
        userId: refreshToken.userId,
        applicationId: refreshToken.applicationId,
      });

    if (
      isDefined(authorization) &&
      !isApplicationTokenCoveredByAuthorization({
        authorization,
        token: refreshToken,
      })
    ) {
      return null;
    }

    return { scopes: resolveGrantedOAuthScopes(authorization?.scopes) };
  }

  private async canTokenBearerUseApplication({
    token: { workspaceId, userWorkspaceId },
    application,
  }: {
    token: Pick<
      ApplicationRefreshTokenJwtPayload,
      'workspaceId' | 'userWorkspaceId'
    >;
    application: ApplicationEntity;
  }): Promise<boolean> {
    if (!isDefined(userWorkspaceId)) {
      return true;
    }

    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: { id: userWorkspaceId, workspaceId },
    });

    if (isDefined(userWorkspace?.suspendedAt)) {
      return false;
    }

    return this.oAuthClientAccessService.canMemberUseApplication({
      workspaceId,
      userWorkspaceId,
      application,
    });
  }

  // RFC 6749 §3.3: an empty scope means no scopes, not one blank one
  private parseScopes(scope: string): string[] {
    return scope.split(' ').filter((entry) => entry.length > 0);
  }

  private async findOrCreateOAuthApplicationWithRole(args: {
    applicationRegistration: ApplicationRegistrationEntity;
    workspaceId: string;
  }): Promise<ApplicationEntity | null> {
    const application = await this.findOrCreateOAuthApplication(args);

    if (isDefined(application) && isOAuthOnlyApplication(application)) {
      // Also repairs a role a previous connection could not create
      await this.applicationGrantRoleService.createOAuthClientGrantRoleIfMissing(
        { workspaceId: args.workspaceId, applicationId: application.id },
      );
    }

    return application;
  }

  private async findOrCreateOAuthApplication({
    applicationRegistration,
    workspaceId,
  }: {
    applicationRegistration: ApplicationRegistrationEntity;
    workspaceId: string;
  }): Promise<ApplicationEntity | null> {
    // A workspace may hold an older application of the same client beside the one with its identity
    const registrationApplications = await this.applicationRepository.find(
      workspaceId,
      {
        where: {
          applicationRegistrationId: applicationRegistration.id,
        },
      },
    );
    const existingApplication =
      registrationApplications.find(
        ({ universalIdentifier }) =>
          universalIdentifier === applicationRegistration.universalIdentifier,
      ) ?? registrationApplications[0];

    if (!isOAuthOnlyApplication(applicationRegistration)) {
      return existingApplication;
    }

    const logo = findOAuthClientLogoPath(applicationRegistration);

    if (isDefined(existingApplication)) {
      if (
        existingApplication.logo === logo ||
        !isOAuthOnlyApplication(existingApplication)
      ) {
        return existingApplication;
      }

      // A client known by a metadata document can move to other redirect hosts, which must not keep the former logo
      return this.applicationService.update(existingApplication.id, {
        workspaceId,
        logo,
      });
    }

    return this.applicationService.create({
      logo,
      universalIdentifier: applicationRegistration.universalIdentifier,
      name: applicationRegistration.name,
      description: `OAuth application registered as "${applicationRegistration.name}"`,
      version: applicationRegistration.latestAvailableVersion ?? '1.0.0',
      sourcePath: 'oauth-install',
      sourceType: applicationRegistration.sourceType,
      applicationRegistrationId: applicationRegistration.id,
      workspaceId,
    });
  }

  // OAuth RFC 6749 requires expires_in as seconds
  private getAccessTokenExpiresInSeconds(): number {
    const duration = this.twentyConfigService.get(
      'APPLICATION_ACCESS_TOKEN_EXPIRES_IN',
    );

    return Math.floor(ms(duration) / 1000);
  }

  private roleDoesNotAuthorizeApplicationResponse(): OAuthErrorResponse {
    return this.errorResponse(
      'invalid_grant',
      "The user's role does not authorize this application",
    );
  }

  private errorResponse(
    error: string,
    errorDescription: string,
  ): OAuthErrorResponse {
    return { error, error_description: errorDescription };
  }
}
