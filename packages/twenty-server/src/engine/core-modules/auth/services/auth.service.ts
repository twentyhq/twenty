import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import crypto, { randomUUID } from 'node:crypto';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { addMilliseconds } from 'date-fns';
import ms from 'ms';
import { PasswordUpdateNotifyEmail, renderEmail } from 'twenty-emails';
import {
  BILLING_CHECKOUT_SESSION_QUERY_PARAM,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { AppPath, ConnectedAccountProvider } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isLoopbackHostname,
  validateRedirectUri,
} from 'twenty-shared/utils';
import { IsNull, Repository } from 'typeorm';

import {
  AppTokenEntity,
  AppTokenType,
} from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { isRedirectUriListedInClientIdMetadataDocument } from 'src/engine/core-modules/application/application-oauth/client-id-metadata-document/utils/is-redirect-uri-listed-in-client-id-metadata-document.util';
import { OAuthClientRegistrationResolverService } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/oauth-client-registration-resolver.service';
import { toOAuthClientAuthorizationSettings } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/utils/to-oauth-client-authorization-settings.util';
import { isEmailInApprovedAccessDomains } from 'src/engine/core-modules/approved-access-domain/utils/is-email-in-approved-access-domains.util';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import {
  PASSWORD_REGEX,
  hashPassword,
} from 'src/engine/core-modules/auth/auth.util';
import { type AuthTokens } from 'src/engine/core-modules/auth/dto/auth-tokens.dto';
import { type AuthorizeAppDTO } from 'src/engine/core-modules/auth/dto/authorize-app.dto';
import { type AuthorizeAppInput } from 'src/engine/core-modules/auth/dto/authorize-app.input';
import { type UpdatePasswordDTO } from 'src/engine/core-modules/auth/dto/update-password.dto';
import { type UserCredentialsInput } from 'src/engine/core-modules/auth/dto/user-credentials.input';
import { type CheckUserExistDTO } from 'src/engine/core-modules/auth/dto/user-exists.dto';
import { type WorkspaceInviteHashValidDTO } from 'src/engine/core-modules/auth/dto/workspace-invite-hash-valid.dto';
import { AuthSsoService } from 'src/engine/core-modules/auth/services/auth-sso.service';
import { CreateSsoConnectedAccountService } from 'src/engine/core-modules/auth/services/create-sso-connected-account.service';
import { SignInUpService } from 'src/engine/core-modules/auth/services/sign-in-up.service';
import { type GoogleRequest } from 'src/engine/core-modules/auth/strategies/google.auth.strategy';
import { type MicrosoftRequest } from 'src/engine/core-modules/auth/strategies/microsoft.auth.strategy';
import { AccessTokenService } from 'src/engine/core-modules/auth/token/services/access-token.service';
import { LoginTokenService } from 'src/engine/core-modules/auth/token/services/login-token.service';
import { SsoExchangeTokenService } from 'src/engine/core-modules/auth/token/services/sso-exchange-token.service';
import { AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import {
  type AuthProviderWithPasswordType,
  type ExistingUserOrNewUser,
  type SignInUpBaseParams,
  type SignInUpNewUserPayload,
} from 'src/engine/core-modules/auth/types/sign-in-up.type';
import { assertUserPasswordIsValidOrThrow } from 'src/engine/core-modules/auth/utils/assert-user-password-is-valid-or-throw.util';
import { toClientIdMetadataDocumentRegistrationFields } from 'src/engine/core-modules/application/application-oauth/client-id-metadata-document/utils/to-client-id-metadata-document-registration-fields.util';
import { OAuthClientInstallService } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install.service';
import { type ResolvedOAuthClient } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/resolved-oauth-client.type';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { isOAuthIssuerServedByOrigins } from 'src/engine/core-modules/application/application-oauth/utils/is-oauth-issuer-served-by-origins.util';
import { isOAuthResourceServedByOrigins } from 'src/engine/core-modules/application/application-oauth/utils/is-oauth-resource-served-by-origins.util';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { WorkspaceDomainConfig } from 'src/engine/core-modules/domain/workspace-domains/types/workspace-domain-config.type';
import { EmailVerificationService } from 'src/engine/core-modules/email-verification/services/email-verification.service';
import { EmailService } from 'src/engine/core-modules/email/email.service';
import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { type ImpersonationLevel } from 'src/engine/core-modules/impersonation/types/impersonation-level.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserSessionService } from 'src/engine/core-modules/user-session/services/user-session.service';
import { UserSessionRevokedReason } from 'src/engine/core-modules/user-session/types/user-session-revoked-reason.type';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { assertUserWorkspaceIsNotSuspendedOrThrow } from 'src/engine/core-modules/user-workspace/utils/assert-user-workspace-is-not-suspended-or-throw.util';
import { UserService } from 'src/engine/core-modules/user/services/user.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { INVITATION_APP_TOKEN_TYPES } from 'src/engine/core-modules/workspace-invitation/constants/invitation-app-token-types';
import { type WorkspaceInvitation } from 'src/engine/core-modules/workspace-invitation/dtos/workspace-invitation.dto';
import { WorkspaceInvitationService } from 'src/engine/core-modules/workspace-invitation/services/workspace-invitation.service';
import { castAppTokenToWorkspaceInvitationUtil } from 'src/engine/core-modules/workspace-invitation/utils/cast-app-token-to-workspace-invitation.util';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { workspaceValidator } from 'src/engine/core-modules/workspace/workspace.validate';
import { OAuthClientAccessService } from 'src/engine/permissions/application-access/oauth-client-access.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class AuthService {
  constructor(
    private readonly accessTokenService: AccessTokenService,
    private readonly ssoExchangeTokenService: SsoExchangeTokenService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly loginTokenService: LoginTokenService,
    private readonly guardRedirectService: GuardRedirectService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly workspaceInvitationService: WorkspaceInvitationService,
    private readonly authSsoService: AuthSsoService,
    private readonly userService: UserService,
    private readonly signInUpService: SignInUpService,
    private readonly settingPermissionsService: SettingPermissionsService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly emailService: EmailService,
    private readonly emailVerificationService: EmailVerificationService,
    @InjectRepository(AppTokenEntity)
    private readonly appTokenRepository: Repository<AppTokenEntity>,
    private readonly i18nService: I18nService,
    private readonly eventLogEmitterService: EventLogEmitterService,
    private readonly oAuthClientRegistrationResolverService: OAuthClientRegistrationResolverService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly createSsoConnectedAccountService: CreateSsoConnectedAccountService,
    private readonly userSessionService: UserSessionService,
    private readonly oAuthClientAccessService: OAuthClientAccessService,
    private readonly oAuthClientInstallService: OAuthClientInstallService,
  ) {}

  private async findUserByEmailOrThrow(email: string) {
    const user = await this.userRepository.findOne({
      where: { email },
      relations: { userWorkspaces: true },
    });

    if (!user) {
      throw new AuthException(
        'User not found',
        AuthExceptionCode.USER_NOT_FOUND,
      );
    }

    return user;
  }

  private async assertPasswordAuthAllowedOnWorkspaceOrThrow(
    user: UserEntity,
    workspace: WorkspaceEntity,
  ) {
    if (workspace.isPasswordAuthEnabled) {
      return;
    }

    const canBypass = await this.canUserBypassAuthProvider({
      user,
      workspace,
      provider: AuthProviderEnum.Password,
    });

    if (!canBypass) {
      throw new AuthException(
        'Email/Password auth is not enabled for this workspace',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }
  }

  private async getValidWorkspaceInvitationOrThrow(
    workspace: WorkspaceEntity,
    user: UserEntity,
  ): Promise<WorkspaceInvitation> {
    const invitation =
      await this.workspaceInvitationService.getOneWorkspaceInvitation(
        workspace.id,
        user.email,
      );

    if (!isDefined(invitation)) {
      throw new AuthException(
        'User is not a member of the workspace.',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`User is not a member of the workspace.`,
        },
      );
    }

    await this.workspaceInvitationService.validatePersonalInvitation({
      workspacePersonalInviteToken: invitation.value,
      email: user.email,
    });

    return castAppTokenToWorkspaceInvitationUtil(invitation);
  }

  private async resendVerificationEmailIfEmailIsNotVerified({
    user,
    workspace,
  }: {
    user: UserEntity;
    workspace?: WorkspaceEntity;
  }) {
    if (
      !this.twentyConfigService.get('IS_EMAIL_VERIFICATION_REQUIRED') ||
      user.isEmailVerified
    ) {
      return;
    }

    await this.emailVerificationService.resendEmailVerificationTokenUnlessRateLimited(
      { email: user.email, workspace, locale: user.locale },
    );
  }

  async validateLoginWithPassword(input: UserCredentialsInput) {
    const user = await this.findUserByEmailOrThrow(input.email);

    await assertUserPasswordIsValidOrThrow({ user, password: input.password });

    await this.resendVerificationEmailIfEmailIsNotVerified({ user });

    await this.checkIsEmailVerified(user.isEmailVerified);

    return user;
  }

  async validateLoginWithPasswordAndJoinWorkspaceIfInvited(
    input: UserCredentialsInput,
    workspace: WorkspaceEntity,
  ): Promise<UserEntity> {
    const user = await this.findUserByEmailOrThrow(input.email);

    await this.assertPasswordAuthAllowedOnWorkspaceOrThrow(user, workspace);

    // Access is checked before the password so that a non-member cannot tell a right password from a wrong one
    const userWorkspace =
      await this.userWorkspaceService.checkUserWorkspaceExists(
        user.id,
        workspace.id,
      );

    const workspaceInvitation = isDefined(userWorkspace)
      ? undefined
      : await this.getValidWorkspaceInvitationOrThrow(workspace, user);

    await assertUserPasswordIsValidOrThrow({ user, password: input.password });

    // Only a caller who knows the password learns that the member is suspended
    if (isDefined(userWorkspace)) {
      assertUserWorkspaceIsNotSuspendedOrThrow({ userWorkspace });
    }

    await this.resendVerificationEmailIfEmailIsNotVerified({ user, workspace });

    await this.checkIsEmailVerified(user.isEmailVerified);

    if (isDefined(workspaceInvitation)) {
      if (!user.isEmailVerified) {
        throw new AuthException(
          'Accept the invitation from the email link to join this workspace.',
          AuthExceptionCode.FORBIDDEN_EXCEPTION,
          {
            userFriendlyMessage: msg`Accept the invitation from the email link to join this workspace.`,
          },
        );
      }

      await this.userWorkspaceService.addUserToWorkspaceIfUserNotInWorkspace(
        user,
        workspace,
        workspaceInvitation.roleId,
      );
    }

    return user;
  }

  async joinWorkspaceIfInvited({
    user,
    workspace,
  }: {
    user: UserEntity;
    workspace: WorkspaceEntity;
  }) {
    const invitation =
      await this.workspaceInvitationService.getOneWorkspaceInvitation(
        workspace.id,
        user.email,
      );

    if (!isDefined(invitation)) {
      return;
    }

    await this.userWorkspaceService.addUserToWorkspaceIfUserNotInWorkspace(
      user,
      workspace,
      castAppTokenToWorkspaceInvitationUtil(invitation).roleId,
    );
  }

  async checkIsEmailVerified(isEmailVerified: boolean) {
    const isEmailVerificationRequired = this.twentyConfigService.get(
      'IS_EMAIL_VERIFICATION_REQUIRED',
    );

    if (isEmailVerificationRequired && !isEmailVerified) {
      throw new AuthException(
        'Email is not verified',
        AuthExceptionCode.EMAIL_NOT_VERIFIED,
      );
    }
  }

  private async validatePassword(
    userData: ExistingUserOrNewUser['userData'],
    authParams: Extract<
      AuthProviderWithPasswordType['authParams'],
      { provider: AuthProviderEnum.Password }
    >,
  ) {
    if (userData.type === 'newUser') {
      userData.newUserPayload.passwordHash =
        await this.signInUpService.generateHash(authParams.password);
    }

    if (userData.type === 'existingUser') {
      await assertUserPasswordIsValidOrThrow({
        user: userData.existingUser,
        password: authParams.password,
      });
    }
  }

  private async isAuthProviderEnabledOrThrow(
    userData: ExistingUserOrNewUser['userData'],
    authParams: AuthProviderWithPasswordType['authParams'],
    workspace: WorkspaceEntity | undefined | null,
  ) {
    if (authParams.provider === AuthProviderEnum.Password) {
      await this.validatePassword(userData, authParams);
    }

    if (isDefined(workspace)) {
      const isProviderEnabled = workspaceValidator.isAuthEnabled(
        authParams.provider,
        workspace,
      );

      if (isProviderEnabled) {
        return;
      }

      const existingUser =
        userData.type === 'existingUser' ? userData.existingUser : undefined;

      if (
        existingUser &&
        (await this.canUserBypassAuthProvider({
          user: existingUser,
          workspace,
          provider: authParams.provider,
        }))
      ) {
        return;
      }

      workspaceValidator.isAuthEnabledOrThrow(authParams.provider, workspace);
    }
  }

  private async canUserBypassAuthProvider({
    user,
    workspace,
    provider,
  }: {
    user: UserEntity;
    workspace: WorkspaceEntity;
    provider: AuthProviderEnum;
  }): Promise<boolean> {
    const bypassEnabled = (() => {
      switch (provider) {
        case AuthProviderEnum.Password:
          return workspace.isPasswordAuthBypassEnabled;
        case AuthProviderEnum.Google:
          return workspace.isGoogleAuthBypassEnabled;
        case AuthProviderEnum.Microsoft:
          return workspace.isMicrosoftAuthBypassEnabled;
        default:
          return false;
      }
    })();

    if (!bypassEnabled) {
      return false;
    }

    const userWorkspace = user.userWorkspaces?.find(
      (userWorkspace) => userWorkspace.workspaceId === workspace.id,
    );

    if (!userWorkspace) {
      return false;
    }

    return await this.settingPermissionsService.userWorkspaceHasPermissionFlag({
      workspaceId: workspace.id,
      userWorkspaceId: userWorkspace.id,
      permissionFlag: PermissionFlagType.SSO_BYPASS,
    });
  }

  async signInUp(
    params: SignInUpBaseParams &
      ExistingUserOrNewUser &
      AuthProviderWithPasswordType,
  ) {
    await this.isAuthProviderEnabledOrThrow(
      params.userData,
      params.authParams,
      params.workspace,
    );

    if (params.userData.type === 'newUser') {
      const partialUserWithPicture =
        await this.signInUpService.computePartialUserFromUserPayload(
          params.userData.newUserPayload,
          params.authParams,
        );

      return await this.signInUpService.signInUp({
        ...params,
        userData: {
          type: 'newUserWithPicture',
          newUserWithPicture: partialUserWithPicture,
        },
      });
    }

    return await this.signInUpService.signInUp({
      ...params,
      userData: {
        type: 'existingUser',
        existingUser: params.userData.existingUser,
      },
    });
  }

  async verify(
    email: string,
    workspaceId: string,
    authProvider: AuthProviderEnum,
  ): Promise<AuthTokens> {
    if (!email) {
      throw new AuthException(
        'Email is required',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Email is required.`,
        },
      );
    }

    const user = await this.userService.findUserByEmail(email);

    assertIsDefinedOrThrow(
      user,
      new AuthException('User not found', AuthExceptionCode.USER_NOT_FOUND),
    );

    user.passwordHash = '';

    const accessToken = await this.accessTokenService.generateAccessToken({
      userId: user.id,
      workspaceId,
      authProvider,
    });

    return {
      tokens: {
        accessOrWorkspaceAgnosticToken: accessToken,
      },
    };
  }

  async generateImpersonationAccessToken({
    workspaceId,
    impersonatorUserWorkspaceId,
    impersonatedUserWorkspaceId,
    _impersonatorUserId,
    impersonatedUserId,
    impersonationLevel,
  }: {
    workspaceId: string;
    impersonatorUserWorkspaceId: string;
    impersonatedUserWorkspaceId: string;
    _impersonatorUserId: string;
    impersonatedUserId: string;
    impersonationLevel: ImpersonationLevel;
  }): Promise<AuthTokens> {
    const correlationId = randomUUID();

    const eventLogContext = this.eventLogEmitterService.createContext({
      workspaceId,
      userId: _impersonatorUserId,
    });

    void eventLogContext.emitWorkspaceEvent('impersonation', {
      level: impersonationLevel,
      action: 'attempted',
      message: `correlationId=${correlationId}; impersonatorUserWorkspaceId=${impersonatorUserWorkspaceId}; targetUserWorkspaceId=${impersonatedUserWorkspaceId}; workspaceId=${workspaceId}`,
    });

    const accessToken = await this.accessTokenService.generateAccessToken({
      userId: impersonatedUserId,
      workspaceId,
      authProvider: AuthProviderEnum.Impersonation,
      isImpersonating: true,
      impersonatorUserWorkspaceId,
      impersonatedUserWorkspaceId,
    });

    void eventLogContext.emitWorkspaceEvent('impersonation', {
      level: impersonationLevel,
      action: 'issued',
      message: `correlationId=${correlationId}; impersonatorUserWorkspaceId=${impersonatorUserWorkspaceId}; targetUserWorkspaceId=${impersonatedUserWorkspaceId}; workspaceId=${workspaceId}`,
    });

    return {
      tokens: {
        accessOrWorkspaceAgnosticToken: accessToken,
      },
    };
  }

  async countAvailableWorkspacesByEmail(email: string): Promise<number> {
    return Object.values(
      await this.userWorkspaceService.findAvailableWorkspacesByEmail(email),
    ).flat(2).length;
  }

  async checkUserExists(email: string): Promise<CheckUserExistDTO> {
    const user = await this.userService.findUserByEmail(email);

    const isUserExist = isDefined(user);

    return {
      exists: isUserExist,
      availableWorkspacesCount:
        await this.countAvailableWorkspacesByEmail(email),
      isEmailVerified: isUserExist ? user.isEmailVerified : false,
    };
  }

  async checkWorkspaceInviteHashIsValid(
    inviteHash: string,
  ): Promise<WorkspaceInviteHashValidDTO> {
    const workspace = await this.workspaceRepository.findOneBy({
      inviteHash,
    });

    return { isValid: !!workspace };
  }

  async generateAuthorizationCode({
    authorizeAppInput,
    user,
    userWorkspaceId,
    workspace,
    requestBaseUrl,
    requestIp,
  }: {
    authorizeAppInput: AuthorizeAppInput;
    user: AuthContextUser;
    userWorkspaceId: string;
    workspace: WorkspaceEntity;
    requestBaseUrl: string;
    requestIp: string | undefined;
  }): Promise<AuthorizeAppDTO> {
    const { clientId, codeChallenge } = authorizeAppInput;

    await this.oAuthClientRegistrationResolverService.throttleClientIdMetadataDocumentFetchOrThrow(
      { clientId, requestIp },
    );

    const resolvedClient =
      await this.oAuthClientRegistrationResolverService.resolveClient(clientId);

    if (!isDefined(resolvedClient)) {
      throw new AuthException(
        `Client not found for '${clientId}'`,
        AuthExceptionCode.CLIENT_NOT_FOUND,
      );
    }

    const applicationRegistration =
      toOAuthClientAuthorizationSettings(resolvedClient);
    const { clientIdMetadataDocument } = resolvedClient;

    if (!authorizeAppInput.redirectUrl) {
      throw new AuthException(
        `redirectUrl not provided for '${clientId}'`,
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    // OAuth 2.1 / MCP auth spec: PKCE is mandatory for public clients (no client secret)
    const isPublicClient = !applicationRegistration.oAuthClientSecretHash;

    if (isPublicClient && !codeChallenge) {
      throw new AuthException(
        `code_challenge is required for public clients (PKCE S256, per OAuth 2.1)`,
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    // RFC 8252 §7.3: native apps may use any loopback port, so a registration without redirect URIs
    // (e.g. the seeded CLI one) accepts any loopback redirect URI
    const hasRegisteredRedirectUris =
      applicationRegistration.oAuthRedirectUris.length > 0;

    if (hasRegisteredRedirectUris) {
      const isRedirectUrlRegistered = isDefined(clientIdMetadataDocument)
        ? isRedirectUriListedInClientIdMetadataDocument({
            clientIdMetadataDocument,
            redirectUri: authorizeAppInput.redirectUrl,
          })
        : applicationRegistration.oAuthRedirectUris.includes(
            authorizeAppInput.redirectUrl,
          );

      if (!isRedirectUrlRegistered) {
        throw new AuthException(
          `redirectUrl mismatch for '${clientId}'`,
          AuthExceptionCode.FORBIDDEN_EXCEPTION,
        );
      }
    } else {
      let redirectUrl: URL;

      try {
        redirectUrl = new URL(authorizeAppInput.redirectUrl);
      } catch {
        throw new AuthException(
          `Invalid redirectUrl for '${clientId}'`,
          AuthExceptionCode.FORBIDDEN_EXCEPTION,
        );
      }

      if (!isLoopbackHostname(redirectUrl.hostname)) {
        throw new AuthException(
          `redirectUrl mismatch for '${clientId}'`,
          AuthExceptionCode.FORBIDDEN_EXCEPTION,
        );
      }
    }

    const parsedScopes = authorizeAppInput.scope
      ? authorizeAppInput.scope.split(' ').filter(Boolean)
      : [];

    const requestedScopes =
      parsedScopes.length > 0
        ? parsedScopes
        : applicationRegistration.oAuthScopes;

    const invalidScopes = requestedScopes.filter(
      (scope) => !applicationRegistration.oAuthScopes.includes(scope),
    );

    if (invalidScopes.length > 0) {
      throw new AuthException(
        `Invalid scopes: ${invalidScopes.join(', ')}`,
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    const redirectUriValidation = validateRedirectUri(
      authorizeAppInput.redirectUrl,
    );

    if (!redirectUriValidation.valid) {
      throw new AuthException(
        redirectUriValidation.reason,
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    const { resource } = authorizeAppInput;
    const servedOrigins = this.getServedOrigins({ workspace, requestBaseUrl });

    if (
      isDefined(resource) &&
      !isOAuthResourceServedByOrigins({ resource, origins: servedOrigins })
    ) {
      throw new AuthException(
        `Unknown resource '${resource}'`,
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    const issuer = authorizeAppInput.issuer ?? requestBaseUrl;

    if (!isOAuthIssuerServedByOrigins({ issuer, origins: servedOrigins })) {
      throw new AuthException(
        `Unknown issuer '${issuer}'`,
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    await this.assertApplicationIsInstalledOrThrow({
      applicationRegistration: resolvedClient.registration,
      workspaceId: workspace.id,
      userWorkspaceId,
    });

    await this.assertMemberCanUseOAuthClientOrThrow({
      resolvedClient,
      workspaceId: workspace.id,
      userWorkspaceId,
    });

    if (resolvedClient.kind === 'clientIdMetadataDocument') {
      await this.oAuthClientRegistrationResolverService.registerClientIdMetadataDocumentClient(
        resolvedClient,
      );
    }

    const authorizationCode = crypto.randomBytes(42).toString('hex');
    const hashedAuthorizationCode = crypto
      .createHash('sha256')
      .update(authorizationCode)
      .digest('hex');

    const expiresAt = addMilliseconds(new Date().getTime(), ms('5m'));

    const authCodeContext = {
      redirectUri: authorizeAppInput.redirectUrl,
      clientId: applicationRegistration.oAuthClientId,
      scope: requestedScopes.join(' '),
      ...(codeChallenge ? { codeChallenge } : {}),
      ...(isDefined(resource) ? { resource } : {}),
    };

    const token = this.appTokenRepository.create({
      value: hashedAuthorizationCode,
      type: AppTokenType.AuthorizationCode,
      userId: user.id,
      workspaceId: workspace.id,
      expiresAt,
      context: authCodeContext,
    });

    await this.appTokenRepository.save(token);

    redirectUriValidation.parsed.searchParams.set('code', authorizationCode);

    redirectUriValidation.parsed.searchParams.set('iss', issuer);

    if (authorizeAppInput.state) {
      redirectUriValidation.parsed.searchParams.set(
        'state',
        authorizeAppInput.state,
      );
    }

    return { redirectUrl: redirectUriValidation.parsed.toString() };
  }

  private async assertApplicationIsInstalledOrThrow(client: {
    applicationRegistration: ApplicationRegistrationEntity | null;
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<void> {
    if (
      await this.oAuthClientInstallService.isInstalledOrInstallableByMember(
        client,
      )
    ) {
      return;
    }

    throw new AuthException(
      `Application '${client.applicationRegistration?.name ?? 'unregistered client'}' is not installed in this workspace`,
      AuthExceptionCode.FORBIDDEN_EXCEPTION,
      {
        userFriendlyMessage: msg`This application is not installed in this workspace. Ask an admin to install it first.`,
      },
    );
  }

  private async assertMemberCanUseOAuthClientOrThrow({
    resolvedClient,
    workspaceId,
    userWorkspaceId,
  }: {
    resolvedClient: ResolvedOAuthClient;
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<void> {
    const application =
      resolvedClient.kind === 'registeredClient'
        ? resolvedClient.registration
        : (resolvedClient.registration ?? {
            // Not registered yet, so no role can list it and the role's default applies
            universalIdentifier:
              resolvedClient.clientIdMetadataDocument.clientId,
            sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
            name: toClientIdMetadataDocumentRegistrationFields(
              resolvedClient.clientIdMetadataDocument,
            ).name,
          });

    if (
      await this.oAuthClientAccessService.canMemberUseApplication({
        workspaceId,
        userWorkspaceId,
        application,
      })
    ) {
      return;
    }

    const applicationName = application.name;

    throw new AuthException(
      `The member's role does not authorize the application ${applicationName}`,
      AuthExceptionCode.FORBIDDEN_EXCEPTION,
      {
        userFriendlyMessage: msg`Your role does not give access to ${applicationName}. Ask an admin to allow it.`,
      },
    );
  }

  private getServedOrigins({
    workspace,
    requestBaseUrl,
  }: {
    workspace: WorkspaceDomainConfig;
    requestBaseUrl: string;
  }): string[] {
    const { customUrl, subdomainUrl } =
      this.workspaceDomainsService.getWorkspaceUrls(workspace);

    return [
      requestBaseUrl,
      this.twentyConfigService.get('SERVER_URL'),
      this.domainServerConfigService.getFrontUrl().toString(),
      this.domainServerConfigService.getBaseUrl().toString(),
      subdomainUrl,
      customUrl,
    ].filter(isDefined);
  }

  async updatePassword(
    userId: string,
    newPassword: string,
  ): Promise<UpdatePasswordDTO> {
    if (!userId) {
      throw new AuthException(
        'User ID is required',
        AuthExceptionCode.INVALID_INPUT,
      );
    }

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { userWorkspaces: true },
    });

    if (!user) {
      throw new AuthException(
        'User not found',
        AuthExceptionCode.USER_NOT_FOUND,
      );
    }

    const [firstUserWorkspace] = user.userWorkspaces;

    if (!firstUserWorkspace) {
      throw new AuthException(
        'User does not have a workspace',
        AuthExceptionCode.USER_WORKSPACE_NOT_FOUND,
      );
    }

    const isPasswordValid = PASSWORD_REGEX.test(newPassword);

    if (!isPasswordValid) {
      throw new AuthException(
        'Password is too weak',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Password is too weak.`,
        },
      );
    }

    const newPasswordHash = await hashPassword(newPassword);

    await this.userRepository.update(userId, {
      passwordHash: newPasswordHash,
    });

    await this.appTokenRepository.update(
      {
        userId,
        type: AppTokenType.RefreshToken,
        revokedAt: IsNull(),
      },
      {
        revokedAt: new Date(),
      },
    );

    await this.userSessionService.revokeAllSessionsForUser({
      userId,
      reason: UserSessionRevokedReason.PasswordChanged,
    });

    const emailTemplate = PasswordUpdateNotifyEmail({
      userName: `${user.firstName} ${user.lastName}`,
      email: user.email,
      link: this.domainServerConfigService.getBaseUrl().toString(),
      locale: firstUserWorkspace.locale,
    });

    const html = await renderEmail(emailTemplate, { pretty: true });
    const text = await renderEmail(emailTemplate, { plainText: true });

    const passwordChangedMsg = msg`Your Password Has Been Successfully Changed`;
    const i18n = this.i18nService.getI18nInstance(firstUserWorkspace.locale);
    const subject = i18n._(passwordChangedMsg);

    await this.emailService.send({
      from: `${this.twentyConfigService.get(
        'EMAIL_FROM_NAME',
      )} <${this.twentyConfigService.get('EMAIL_FROM_ADDRESS')}>`,
      to: user.email,
      subject,
      text,
      html,
    });

    return { success: true };
  }

  async findWorkspaceFromInviteHashOrFail(
    inviteHash: string,
  ): Promise<WorkspaceEntity> {
    const workspace = await this.workspaceRepository.findOneBy({
      inviteHash,
    });

    if (!workspace) {
      throw new AuthException(
        'Workspace does not exist',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Workspace does not exist.`,
        },
      );
    }

    return workspace;
  }

  computeRedirectURI({
    loginToken,
    workspace,
    billingCheckoutSessionState,
    returnToPath,
  }: {
    loginToken: string;
    workspace: WorkspaceDomainConfig;
    billingCheckoutSessionState?: string;
    returnToPath?: string;
  }) {
    const url = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
      pathname: AppPath.Verify,
      searchParams: {
        loginToken,
        ...(isNonEmptyString(billingCheckoutSessionState)
          ? {
              [BILLING_CHECKOUT_SESSION_QUERY_PARAM]:
                billingCheckoutSessionState,
            }
          : {}),
        ...(isNonEmptyString(returnToPath) && returnToPath.startsWith('/')
          ? { returnToPath }
          : {}),
      },
    });

    return url.toString();
  }

  async findPersonalInvitationForSignInUp({
    currentWorkspace,
    email,
    workspacePersonalInviteToken,
    isEmailVerified,
  }: {
    currentWorkspace: WorkspaceEntity;
    email: string;
    workspacePersonalInviteToken?: string;
    isEmailVerified: boolean;
  }) {
    if (isNonEmptyString(workspacePersonalInviteToken)) {
      const invitation = await this.findInvitationForSignInUp({
        currentWorkspace,
        workspacePersonalInviteToken,
        email,
      });

      if (isDefined(invitation)) {
        return invitation;
      }
    }

    if (!isEmailVerified) {
      return undefined;
    }

    return await this.findInvitationForSignInUp({ currentWorkspace, email });
  }

  async findInvitationForSignInUp(
    params: {
      currentWorkspace: WorkspaceEntity;
    } & ({ workspacePersonalInviteToken: string } | { email: string }),
  ) {
    const qr = this.appTokenRepository
      .createQueryBuilder('appToken')
      .where('"appToken"."workspaceId" = :workspaceId', {
        workspaceId: params.currentWorkspace.id,
      })
      .andWhere('"appToken".type IN (:...types)', {
        types: INVITATION_APP_TOKEN_TYPES,
      })
      .andWhere('"appToken"."deletedAt" IS NULL')
      .andWhere('"appToken"."expiresAt" > :now', {
        now: new Date(),
      });

    if ('workspacePersonalInviteToken' in params) {
      qr.andWhere('"appToken".value = :personalInviteToken', {
        personalInviteToken: params.workspacePersonalInviteToken,
      });
    }

    if ('email' in params) {
      qr.andWhere('lower("appToken".context->>\'email\') = lower(:email)', {
        email: params.email,
      });
    }

    return (await qr.getOne()) ?? undefined;
  }

  async findWorkspaceForSignInUp(
    params: {
      workspaceId?: string;
      workspaceInviteHash?: string;
    } & (
      | {
          authProvider: Exclude<AuthProviderEnum, AuthProviderEnum.Password>;
          email: string;
        }
      | { authProvider: Extract<AuthProviderEnum, AuthProviderEnum.Password> }
    ),
  ) {
    if (params.workspaceInviteHash) {
      return (
        (await this.workspaceRepository.findOne({
          where: {
            inviteHash: params.workspaceInviteHash,
          },
          relations: ['approvedAccessDomains'],
        })) ?? undefined
      );
    }

    if (params.authProvider !== AuthProviderEnum.Password) {
      return (
        (await this.authSsoService.findWorkspaceFromWorkspaceIdOrAuthProvider(
          {
            email: params.email,
            authProvider: params.authProvider,
          },
          params.workspaceId,
        )) ?? undefined
      );
    }

    return params.workspaceId
      ? await this.workspaceRepository.findOne({
          where: {
            id: params.workspaceId,
          },
          relations: ['approvedAccessDomains'],
        })
      : undefined;
  }

  formatUserDataPayload(
    newUserPayload: SignInUpNewUserPayload,
    existingUser?: UserEntity | null,
  ): ExistingUserOrNewUser {
    return {
      userData: existingUser
        ? { type: 'existingUser', existingUser }
        : {
            type: 'newUser',
            newUserPayload,
          },
    };
  }

  async isInvitedByEmailOnly({
    email,
    invitation,
    workspaceInviteHash,
    workspace,
  }: {
    email: string;
    invitation?: AppTokenEntity;
    workspaceInviteHash?: string;
    workspace: WorkspaceEntity;
  }): Promise<boolean> {
    if (
      isDefined(invitation) ||
      isNonEmptyString(workspaceInviteHash) ||
      !this.twentyConfigService.get('IS_EMAIL_VERIFICATION_REQUIRED')
    ) {
      return false;
    }

    const pendingInvitation =
      await this.workspaceInvitationService.getOneWorkspaceInvitation(
        workspace.id,
        email,
      );

    return isDefined(pendingInvitation);
  }

  async signUpWithoutJoiningWorkspace({
    newUserPayload,
    workspace,
    authParams,
  }: {
    newUserPayload: SignInUpNewUserPayload;
    workspace: WorkspaceEntity;
  } & AuthProviderWithPasswordType) {
    await this.isAuthProviderEnabledOrThrow(
      { type: 'newUser', newUserPayload },
      authParams,
      workspace,
    );

    return await this.signInUpService.signUpWithoutJoiningWorkspace({
      workspace,
      newUserWithPicture:
        await this.signInUpService.computePartialUserFromUserPayload(
          newUserPayload,
          authParams,
        ),
    });
  }

  async checkAccessForSignIn({
    userData,
    invitation,
    workspaceInviteHash,
    workspace,
  }: {
    workspaceInviteHash?: string;
  } & ExistingUserOrNewUser &
    SignInUpBaseParams) {
    const hasPublicInviteLink = !!workspaceInviteHash;
    const hasPersonalInvitation = !!invitation;
    const isInvitedToWorkspace = hasPersonalInvitation || hasPublicInviteLink;
    const isTargetAnExistingWorkspace = !!workspace;
    const isAnExistingUser = userData.type === 'existingUser';

    const email =
      userData.type === 'newUser'
        ? userData.newUserPayload.email
        : userData.existingUser.email;

    if (
      isDefined(workspace) &&
      isEmailInApprovedAccessDomains({
        email,
        approvedAccessDomains: workspace.approvedAccessDomains,
        isEmailVerificationRequired: this.twentyConfigService.get(
          'IS_EMAIL_VERIFICATION_REQUIRED',
        ),
      })
    ) {
      return;
    }

    if (
      hasPublicInviteLink &&
      !hasPersonalInvitation &&
      workspace &&
      !workspace.isPublicInviteLinkEnabled
    ) {
      throw new AuthException(
        'Public invite link is disabled for this workspace',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`Public invite link is disabled for this workspace`,
        },
      );
    }

    if (
      !isInvitedToWorkspace &&
      isTargetAnExistingWorkspace &&
      isAnExistingUser
    ) {
      return await this.userService.hasUserAccessToWorkspaceOrThrow(
        userData.existingUser.id,
        workspace.id,
      );
    }

    if (
      !isInvitedToWorkspace &&
      isTargetAnExistingWorkspace &&
      !isAnExistingUser
    ) {
      throw new AuthException(
        'User does not have access to this workspace',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`User does not have access to this workspace`,
        },
      );
    }
  }

  private async reclaimUnverifiedPasswordAccount<
    TUser extends Pick<UserEntity, 'id' | 'isEmailVerified' | 'passwordHash'>,
  >(user: TUser): Promise<TUser> {
    if (user.isEmailVerified || !isNonEmptyString(user.passwordHash)) {
      return user;
    }

    await this.userService.clearPasswordAndMarkEmailAsVerified(user.id);

    await this.userSessionService.revokeAllSessionsForUser({
      userId: user.id,
      reason: UserSessionRevokedReason.EmailVerified,
    });

    return { ...user, passwordHash: undefined, isEmailVerified: true };
  }

  async signInUpWithSocialSso(
    {
      firstName,
      lastName,
      email: rawEmail,
      picture,
      workspaceInviteHash,
      workspaceId,
      billingCheckoutSessionState,
      locale,
      returnToPath,
      action,
    }: MicrosoftRequest['user'] | GoogleRequest['user'],
    authProvider: AuthProviderEnum.Google | AuthProviderEnum.Microsoft,
  ): Promise<string> {
    const email = rawEmail.toLowerCase();

    const foundUser =
      await this.userService.findUserByEmailWithWorkspaces(email);
    const existingUser = isDefined(foundUser)
      ? await this.reclaimUnverifiedPasswordAccount(foundUser)
      : foundUser;

    if (!workspaceId && !workspaceInviteHash) {
      let user: UserEntity;

      try {
        user =
          existingUser ??
          (await this.signInUpService.signUpWithoutWorkspace(
            {
              firstName,
              lastName,
              email,
              picture,
              locale,
              isEmailAlreadyVerified: true,
            },
            {
              provider: authProvider,
            },
          ));
      } catch (error) {
        return this.guardRedirectService.getRedirectErrorUrlAndCaptureExceptions(
          {
            error,
            workspace:
              this.workspaceDomainsService.getSubdomainAndCustomDomainFromWorkspaceFallbackOnDefaultSubdomain(),
            pathname: AppPath.SignInUp,
          },
        );
      }

      const ssoExchangeToken =
        await this.ssoExchangeTokenService.generateSsoExchangeToken({
          userId: user.id,
          authProvider,
        });

      // The fragment keeps the token out of access logs, proxies and Referer headers
      const url = this.domainServerConfigService.buildBaseUrl({
        pathname: AppPath.SignInUp,
        searchParams: {
          ...(isNonEmptyString(billingCheckoutSessionState)
            ? {
                [BILLING_CHECKOUT_SESSION_QUERY_PARAM]:
                  billingCheckoutSessionState,
              }
            : {}),
          ...(isNonEmptyString(returnToPath) && returnToPath.startsWith('/')
            ? { returnToPath }
            : {}),
          ...(action === 'create-new-workspace' ? { action } : {}),
        },
        hash: `ssoExchangeToken=${ssoExchangeToken.token}`,
      });

      return url.toString();
    }

    const currentWorkspace = await this.findWorkspaceForSignInUp({
      workspaceId,
      workspaceInviteHash,
      email,
      authProvider,
    });

    try {
      const invitation =
        currentWorkspace && email
          ? await this.findInvitationForSignInUp({
              currentWorkspace,
              email,
            })
          : undefined;

      const { userData } = this.formatUserDataPayload(
        {
          firstName,
          lastName,
          email,
          picture,
          locale,
          isEmailAlreadyVerified: true,
        },
        existingUser,
      );

      await this.checkAccessForSignIn({
        userData,
        invitation,
        workspaceInviteHash,
        workspace: currentWorkspace,
      });

      const { user, workspace } = await this.signInUp({
        invitation,
        workspace: currentWorkspace,
        userData,
        authParams: {
          provider: authProvider,
        },
        billingCheckoutSessionState,
      });

      await this.createSsoConnectedAccountIfFeatureFlagIsOn({
        workspaceId: workspace.id,
        userId: user.id,
        handle: email,
        authProvider,
      });

      const loginToken = await this.loginTokenService.generateLoginToken(
        user.email,
        workspace.id,
        authProvider,
      );

      return this.computeRedirectURI({
        loginToken: loginToken.token,
        workspace,
        billingCheckoutSessionState,
        returnToPath,
      });
    } catch (error) {
      return this.guardRedirectService.getRedirectErrorUrlAndCaptureExceptions({
        error,
        workspace:
          this.workspaceDomainsService.getSubdomainAndCustomDomainFromWorkspaceFallbackOnDefaultSubdomain(
            currentWorkspace,
          ),
        pathname: AppPath.Verify,
      });
    }
  }

  async createSsoConnectedAccountIfFeatureFlagIsOn(input: {
    workspaceId: string;
    userId: string;
    handle: string;
    authProvider:
      | AuthProviderEnum.Google
      | AuthProviderEnum.Microsoft
      | AuthProviderEnum.SSO;
    oidcTokenClaims?: Record<string, unknown>;
    connectedAccountProvider?: ConnectedAccountProvider;
  }): Promise<void> {
    const provider =
      input.connectedAccountProvider ??
      this.mapAuthProviderToConnectedAccountProvider(input.authProvider);

    const scopes = this.getSsoScopes(provider);

    await this.createSsoConnectedAccountService.createOrUpdateSsoConnectedAccount(
      {
        workspaceId: input.workspaceId,
        userId: input.userId,
        handle: input.handle,
        provider,
        scopes,
        oidcTokenClaims: input.oidcTokenClaims,
      },
    );
  }

  private mapAuthProviderToConnectedAccountProvider(
    authProvider:
      | AuthProviderEnum.Google
      | AuthProviderEnum.Microsoft
      | AuthProviderEnum.SSO,
  ): ConnectedAccountProvider {
    switch (authProvider) {
      case AuthProviderEnum.Google:
        return ConnectedAccountProvider.GOOGLE;
      case AuthProviderEnum.Microsoft:
        return ConnectedAccountProvider.MICROSOFT;
      case AuthProviderEnum.SSO:
        return ConnectedAccountProvider.OIDC;
      default:
        throw new Error(
          `Unsupported auth provider: ${authProvider satisfies never}`,
        );
    }
  }

  private getSsoScopes(provider: ConnectedAccountProvider): string[] {
    switch (provider) {
      case ConnectedAccountProvider.GOOGLE:
        return ['email', 'profile'];
      case ConnectedAccountProvider.MICROSOFT:
        return ['User.Read'];
      case ConnectedAccountProvider.OIDC:
        return ['openid', 'email', 'profile'];
      case ConnectedAccountProvider.SAML:
        return [];
      case ConnectedAccountProvider.IMAP_SMTP_CALDAV:
        return [];
      case ConnectedAccountProvider.EMAIL_GROUP:
      case ConnectedAccountProvider.APP:
        return [];
      default:
        throw new Error(
          `Unsupported connected account provider: ${provider satisfies never}`,
        );
    }
  }
}
