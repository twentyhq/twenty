import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { ChannelVisibilityModule } from 'src/engine/permissions/channel-visibility/channel-visibility.module';
import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { AppTokenEntity } from 'src/engine/core-modules/app-token/app-token.entity';
import { OAuthClientInstallModule } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install.module';
import { OAuthClientRegistrationModule } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/oauth-client-registration.module';
import { ApplicationRegistrationModule } from 'src/engine/core-modules/application/application-registration/application-registration.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { ConnectionProviderCustomController } from 'src/engine/core-modules/application/connection-provider/connection-provider-custom.controller';
import { ConnectionProviderFlowRedirectService } from 'src/engine/core-modules/application/connection-provider/connection-provider-flow-redirect.service';
import { ConnectionSignInHookModule } from 'src/engine/core-modules/application/connection-provider/connection-sign-in-hook.module';
import { ConnectionProviderOAuthController } from 'src/engine/core-modules/application/connection-provider/connection-provider-oauth.controller';
import { ConnectionProviderModule } from 'src/engine/core-modules/application/connection-provider/connection-provider.module';
import { ApplicationConnectionsModule } from 'src/engine/core-modules/application/connection-provider/connections/application-connections.module';
import { GoogleAPIsAuthController } from 'src/engine/core-modules/auth/controllers/google-apis-auth.controller';
import { GoogleAuthController } from 'src/engine/core-modules/auth/controllers/google-auth.controller';
import { MicrosoftAPIsAuthController } from 'src/engine/core-modules/auth/controllers/microsoft-apis-auth.controller';
import { MicrosoftAuthController } from 'src/engine/core-modules/auth/controllers/microsoft-auth.controller';
import { OAuthPropagatorController } from 'src/engine/core-modules/auth/controllers/oauth-propagator.controller';
import { SsoAuthController } from 'src/engine/core-modules/auth/controllers/sso-auth.controller';
import { AuthSsoService } from 'src/engine/core-modules/auth/services/auth-sso.service';
import { ConnectedAccountOAuthService } from 'src/engine/core-modules/auth/services/connected-account-oauth.service';
import { CreateCalendarChannelService } from 'src/engine/core-modules/auth/services/create-calendar-channel.service';
import { CreateConnectedAccountService } from 'src/engine/core-modules/auth/services/create-connected-account.service';
import { CreateMessageChannelService } from 'src/engine/core-modules/auth/services/create-message-channel.service';
import { CreateSsoConnectedAccountService } from 'src/engine/core-modules/auth/services/create-sso-connected-account.service';
import { GoogleApiScopesService } from 'src/engine/core-modules/auth/services/google-apis-scopes';
import { GoogleApisServiceAvailabilityService } from 'src/engine/core-modules/auth/services/google-apis-service-availability.service';
import { ConnectMailboxAccountService } from 'src/engine/core-modules/auth/services/connect-mailbox-account.service';
import { MailboxOAuthCallbackService } from 'src/engine/core-modules/auth/services/mailbox-oauth-callback.service';
import { GoogleAPIsService } from 'src/engine/core-modules/auth/services/google-apis.service';
import { MicrosoftAPIsService } from 'src/engine/core-modules/auth/services/microsoft-apis.service';
import { PasswordSignInThrottlerService } from 'src/engine/core-modules/auth/services/password-sign-in-throttler.service';
import { ResetPasswordService } from 'src/engine/core-modules/auth/services/reset-password.service';
import { SignInUpService } from 'src/engine/core-modules/auth/services/sign-in-up.service';
import { UpdateConnectedAccountOnReconnectService } from 'src/engine/core-modules/auth/services/update-connected-account-on-reconnect.service';
import { SamlAuthStrategy } from 'src/engine/core-modules/auth/strategies/saml.auth.strategy';
import { TransientTokenService } from 'src/engine/core-modules/auth/token/services/transient-token.service';
import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { BillingModule } from 'src/engine/core-modules/billing/billing.module';
import { DomainServerConfigModule } from 'src/engine/core-modules/domain/domain-server-config/domain-server-config.module';
import { SubdomainManagerModule } from 'src/engine/core-modules/domain/subdomain-manager/subdomain-manager.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { EmailVerificationModule } from 'src/engine/core-modules/email-verification/email-verification.module';
import { EnterpriseModule } from 'src/engine/core-modules/enterprise/enterprise.module';
import { EventLogEmitterModule } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { GuardRedirectModule } from 'src/engine/core-modules/guard-redirect/guard-redirect.module';
import { ImpersonationAuthorizationModule } from 'src/engine/core-modules/impersonation/impersonation-authorization.module';
import { JwtModule } from 'src/engine/core-modules/jwt/jwt.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { OnboardingModule } from 'src/engine/core-modules/onboarding/onboarding.module';
import { SecureHttpClientModule } from 'src/engine/core-modules/secure-http-client/secure-http-client.module';
import { WorkspaceSsoModule } from 'src/engine/core-modules/sso/sso.module';
import { WorkspaceSsoIdentityProviderEntity } from 'src/engine/core-modules/sso/workspace-sso-identity-provider.entity';
import { ThrottlerModule } from 'src/engine/core-modules/throttler/throttler.module';
import { TwoFactorAuthenticationModule } from 'src/engine/core-modules/two-factor-authentication/two-factor-authentication.module';
import { UserSessionModule } from 'src/engine/core-modules/user-session/user-session.module';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { WorkspaceManagerModule } from 'src/engine/workspace-manager/workspace-manager.module';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { UserModule } from 'src/engine/core-modules/user/user.module';
import { WorkspaceInvitationModule } from 'src/engine/core-modules/workspace-invitation/workspace-invitation.module';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { ConnectedAccountTokenEncryptionModule } from 'src/engine/metadata-modules/connected-account/services/connected-account-token-encryption.module';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { OAuthClientAccessModule } from 'src/engine/permissions/application-access/oauth-client-access.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { CalendarCommonModule } from 'src/modules/calendar/common/calendar-common.module';
import { ConnectedAccountModule } from 'src/modules/connected-account/connected-account.module';
import { EmailAliasManagerModule } from 'src/modules/connected-account/email-alias-manager/email-alias-manager.module';
import { MessagingCommonModule } from 'src/modules/messaging/common/messaging-common.module';
import { OnboardingRecentMessagesImportModule } from 'src/modules/onboarding-recent-messages-import/onboarding-recent-messages-import.module';
import { MessagingFolderSyncManagerModule } from 'src/modules/messaging/message-folder-manager/messaging-folder-sync-manager.module';

import { AuthResolver } from './auth.resolver';

import { AuthService } from './services/auth.service';

@Module({
  imports: [
    ChannelVisibilityModule,
    JwtModule,
    WorkspaceDomainsModule,
    TokenModule,
    ThrottlerModule,
    UserModule,
    TypeOrmModule.forFeature([
      WorkspaceEntity,
      UserEntity,
      AppTokenEntity,
      WorkspaceSsoIdentityProviderEntity,
      UserWorkspaceEntity,
      ConnectedAccountEntity,
      MessageChannelEntity,
      CalendarChannelEntity,
    ]),
    UserWorkspaceModule,
    OnboardingModule,
    CalendarCommonModule,
    ConnectedAccountModule,
    MessagingCommonModule,
    OnboardingRecentMessagesImportModule,
    MessagingFolderSyncManagerModule,
    WorkspaceSsoModule,
    FeatureFlagModule,
    WorkspaceInvitationModule,
    EmailVerificationModule,
    GuardRedirectModule,
    ImpersonationAuthorizationModule,
    MetricsModule,
    PermissionsModule,
    TwoFactorAuthenticationModule,
    ApiKeyModule,
    EventLogEmitterModule,
    SubdomainManagerModule,
    DomainServerConfigModule,
    ApplicationRegistrationModule,
    OAuthClientRegistrationModule,
    OAuthClientInstallModule,
    OAuthClientAccessModule,
    ApplicationModule,
    ConnectionProviderModule,
    ConnectionSignInHookModule,
    ApplicationConnectionsModule,
    WorkspaceCacheModule,
    SecureHttpClientModule,
    EnterpriseModule,
    BillingModule,
    FileModule,
    ConnectedAccountTokenEncryptionModule,
    EmailAliasManagerModule,
    UserSessionModule,
    WorkspaceManagerModule,
    CoreEntityCacheModule,
  ],
  controllers: [
    GoogleAuthController,
    MicrosoftAuthController,
    GoogleAPIsAuthController,
    MicrosoftAPIsAuthController,
    OAuthPropagatorController,
    SsoAuthController,
    ConnectionProviderOAuthController,
    ConnectionProviderCustomController,
  ],
  providers: [
    SignInUpService,
    ConnectionProviderFlowRedirectService,
    AuthService,
    SamlAuthStrategy,
    AuthResolver,
    ConnectMailboxAccountService,
    MailboxOAuthCallbackService,
    GoogleAPIsService,
    GoogleApiScopesService,
    GoogleApisServiceAvailabilityService,
    MicrosoftAPIsService,
    ResetPasswordService,
    PasswordSignInThrottlerService,
    // TODO: move these calendar, message and connected account services to business modules once they can hold controllers
    CreateMessageChannelService,
    CreateCalendarChannelService,
    CreateConnectedAccountService,
    ConnectedAccountOAuthService,
    CreateSsoConnectedAccountService,
    UpdateConnectedAccountOnReconnectService,
    TransientTokenService,
    AuthSsoService,
  ],
  exports: [
    TokenModule,
    CreateMessageChannelService,
    CreateCalendarChannelService,
  ],
})
export class AuthModule {}
