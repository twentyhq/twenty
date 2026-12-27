import { Module } from '@nestjs/common';
import { APP_FILTER, HttpAdapterHost } from '@nestjs/core';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';

import { WorkspaceResolverNameMapCacheModule } from 'src/engine/api/graphql/direct-execution/workspace-resolver-name-map-cache.module';
import { WorkspaceQueryRunnerModule } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-runner.module';
import { ActorModule } from 'src/engine/core-modules/actor/actor.module';
import { AdminPanelModule } from 'src/engine/core-modules/admin-panel/admin-panel.module';
import { ApiKeyModule } from 'src/engine/core-modules/api-key/api-key.module';
import { ApplicationAuthorizationModule } from 'src/engine/core-modules/application/application-authorization/application-authorization.module';
import { ApplicationDevelopmentModule } from 'src/engine/core-modules/application/application-development/application-development.module';
import { FrontComponentSharedDependenciesModule } from 'src/engine/core-modules/application/front-component-shared-dependencies/front-component-shared-dependencies.module';
import { ApplicationInstallModule } from 'src/engine/core-modules/application/application-install/application-install.module';
import { ApplicationMonitoringModule } from 'src/engine/core-modules/application/application-monitoring/application-monitoring.module';
import { MarketplaceModule } from 'src/engine/core-modules/application/application-marketplace/marketplace.module';
import { ApplicationOAuthModule } from 'src/engine/core-modules/application/application-oauth/application-oauth.module';
import { ApplicationRegistrationModule } from 'src/engine/core-modules/application/application-registration/application-registration.module';
import { ApplicationUpgradeModule } from 'src/engine/core-modules/application/application-upgrade/application-upgrade.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { ApplicationPendingPermissionsNotificationModule } from 'src/engine/core-modules/application/application-pending-permissions-notification/application-pending-permissions-notification.module';
import { ConnectedAccountBillingNotificationModule } from 'src/engine/core-modules/application/connected-account-billing-notification/connected-account-billing-notification.module';
import { PreInstalledAppsModule } from 'src/engine/core-modules/application/pre-installed-apps/pre-installed-apps.module';
import { ApprovedAccessDomainModule } from 'src/engine/core-modules/approved-access-domain/approved-access-domain.module';
import { AuthModule } from 'src/engine/core-modules/auth/auth.module';
import { BillingWebhookModule } from 'src/engine/core-modules/billing-webhook/billing-webhook.module';
import { AppBillingModule } from 'src/engine/core-modules/billing/app-billing/app-billing.module';
import { BillingModule } from 'src/engine/core-modules/billing/billing.module';
import { BillingGraphqlApiExceptionFilter } from 'src/engine/core-modules/billing/filters/billing-graphql-api-exception.filter';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { CacheStorageModule } from 'src/engine/core-modules/cache-storage/cache-storage.module';
import { TimelineCalendarEventModule } from 'src/engine/core-modules/calendar/timeline-calendar-event.module';
import { CaptchaModule } from 'src/engine/core-modules/captcha/captcha.module';
import { CloudflareModule } from 'src/engine/core-modules/cloudflare/cloudflare.module';
import { CodeInterpreterModule } from 'src/engine/core-modules/code-interpreter/code-interpreter.module';
import { DnsManagerModule } from 'src/engine/core-modules/dns-manager/dns-manager.module';
import { DpaModule } from 'src/engine/core-modules/dpa/dpa.module';
import { EmailModule } from 'src/engine/core-modules/email/email.module';
import { EmailingDomainModule } from 'src/engine/core-modules/emailing-domain/emailing-domain.module';
import { EnvironmentModule } from 'src/engine/core-modules/environment/environment.module';
import { ExceptionHandlerModule } from 'src/engine/core-modules/exception-handler/exception-handler.module';
import { EmailDocumentModule } from 'src/engine/core-modules/email/email-document.module';
import { exceptionHandlerModuleFactory } from 'src/engine/core-modules/exception-handler/exception-handler.module-factory';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { AccessPolicyModule } from 'src/engine/guards/access-policy/access-policy.module';
import { FileStorageModule } from 'src/engine/core-modules/file-storage/file-storage.module';
import { GeoMapModule } from 'src/engine/core-modules/geo-map/geo-map-module';
import { GettingStartedWorkflowModule } from 'src/engine/core-modules/getting-started/getting-started-workflow.module';
import { GettingStartedModule } from 'src/engine/core-modules/getting-started/getting-started.module';
import { HealthModule } from 'src/engine/core-modules/health/health.module';
import { I18nModule } from 'src/engine/core-modules/i18n/i18n.module';
import { ImapSmtpCaldavModule } from 'src/engine/core-modules/imap-smtp-caldav-connection/imap-smtp-caldav-connection.module';
import { ImpersonationModule } from 'src/engine/core-modules/impersonation/impersonation.module';
import { LabModule } from 'src/engine/core-modules/lab/lab.module';
import { LoggerModule } from 'src/engine/core-modules/logger/logger.module';
import { loggerModuleFactory } from 'src/engine/core-modules/logger/logger.module-factory';
import { LogicFunctionModule } from 'src/engine/core-modules/logic-function/logic-function.module';
import { MessageQueueModule } from 'src/engine/core-modules/message-queue/message-queue.module';
import { messageQueueModuleFactory } from 'src/engine/core-modules/message-queue/message-queue.module-factory';
import { TimelineMessagingModule } from 'src/engine/core-modules/messaging/timeline-messaging.module';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { OpenApiModule } from 'src/engine/core-modules/open-api/open-api.module';
import { PublicDomainModule } from 'src/engine/core-modules/public-domain/public-domain.module';
import { RedisClientModule } from 'src/engine/core-modules/redis-client/redis-client.module';
import { RedisClientService } from 'src/engine/core-modules/redis-client/redis-client.service';
import { SearchModule } from 'src/engine/core-modules/search/search.module';
import { WorkspaceSsoModule } from 'src/engine/core-modules/sso/sso.module';
import { TabPresenceModule } from 'src/engine/core-modules/tab-presence/tab-presence.module';
import { WebPushModule } from 'src/engine/core-modules/web-push/web-push.module';
import { WellKnownModule } from 'src/engine/core-modules/well-known/well-known.module';
import { TelemetryModule } from 'src/engine/core-modules/telemetry/telemetry.module';
import { TwentyConfigModule } from 'src/engine/core-modules/twenty-config/twenty-config.module';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UsageModule } from 'src/engine/core-modules/usage/usage.module';
import { UserModule } from 'src/engine/core-modules/user/user.module';
import { WorkflowApiModule } from 'src/engine/core-modules/workflow/workflow-api.module';
import { WorkspaceInvitationModule } from 'src/engine/core-modules/workspace-invitation/workspace-invitation.module';
import { WorkspaceModule } from 'src/engine/core-modules/workspace/workspace.module';
import { AiBillingModule } from 'src/engine/metadata-modules/ai/ai-billing/ai-billing.module';
import { AiModelsModule } from 'src/engine/metadata-modules/ai/ai-models/ai-models.module';
import { PageLayoutModule } from 'src/engine/metadata-modules/page-layout/page-layout.module';
import { RoleModule } from 'src/engine/metadata-modules/role/role.module';
import { InboxThreadAccessModule } from 'src/engine/permissions/inbox-thread-access/inbox-thread-access.module';
import { ChannelVisibilityModule } from 'src/engine/permissions/channel-visibility/channel-visibility.module';
import { RowLevelPermissionModule } from 'src/engine/metadata-modules/row-level-permission-predicate/row-level-permission.module';
import { PrivateRecordModule } from 'src/engine/permissions/private-record/private-record.module';
import { RecordShareModule } from 'src/engine/permissions/record-share/record-share.module';
import { MetadataShareModule } from 'src/engine/permissions/metadata-share/metadata-share.module';
import { SubscriptionsModule } from 'src/engine/subscriptions/subscriptions.module';
import { CodeInterpreterSessionCleanupModule } from 'src/engine/core-modules/code-interpreter/crons/code-interpreter-session-cleanup.module';
import { TrashCleanupModule } from 'src/engine/trash-cleanup/trash-cleanup.module';
import { WorkspaceEventEmitterModule } from 'src/engine/workspace-event-emitter/workspace-event-emitter.module';
import { AiToolCallAnswerModule } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/ai-tool-call-answer.module';
import { ClientConfigModule } from './client-config/client-config.module';
import { EventLogsViewerModule } from './event-logs/event-logs-viewer.module';
import { FileApiModule } from './file/file-api.module';
import { StoredFormulaFieldModule } from 'src/engine/core-modules/stored-formula-field/stored-formula-field.module';

@Module({
  imports: [
    EnvironmentModule,
    TwentyConfigModule.forRoot(),
    HealthModule,
    AuthModule,
    BillingModule,
    BillingWebhookModule,
    UsageModule,
    ClientConfigModule,
    FeatureFlagModule,
    AccessPolicyModule,
    EmailDocumentModule,
    FileApiModule,
    PrivateRecordModule,
    RecordShareModule,
    MetadataShareModule,
    RowLevelPermissionModule,
    OpenApiModule,
    WebPushModule,
    TabPresenceModule,
    WellKnownModule,
    ApplicationRegistrationModule,
    ApplicationMonitoringModule,
    ApplicationOAuthModule,
    ApplicationAuthorizationModule,
    ApplicationModule,
    ApplicationInstallModule,
    ConnectedAccountBillingNotificationModule,
    ApplicationPendingPermissionsNotificationModule,
    ApplicationUpgradeModule,
    ApplicationDevelopmentModule,
    FrontComponentSharedDependenciesModule,
    MarketplaceModule,
    TimelineMessagingModule,
    TimelineCalendarEventModule,
    UserModule,
    WorkspaceModule,
    WorkspaceInvitationModule,
    WorkspaceSsoModule,
    ApprovedAccessDomainModule,
    EmailingDomainModule,
    PublicDomainModule,
    CloudflareModule,
    DnsManagerModule,
    WorkflowApiModule,
    GettingStartedModule,
    GettingStartedWorkflowModule,
    AiToolCallAnswerModule,
    WorkspaceEventEmitterModule,
    ActorModule,
    TelemetryModule,
    AdminPanelModule,
    LabModule,
    RoleModule,
    ChannelVisibilityModule,
    InboxThreadAccessModule,
    RedisClientModule,
    WorkspaceQueryRunnerModule,
    WorkspaceResolverNameMapCacheModule,
    GeoMapModule,
    SubscriptionsModule,
    ImapSmtpCaldavModule,
    FileStorageModule.forRoot(),
    LoggerModule.forRootAsync({
      useFactory: loggerModuleFactory,
      inject: [TwentyConfigService],
    }),
    MetricsModule,
    MessageQueueModule.registerAsync({
      useFactory: messageQueueModuleFactory,
      inject: [
        TwentyConfigService,
        RedisClientService,
        MetricsService,
        EventEmitter2,
      ],
    }),
    ExceptionHandlerModule.forRootAsync({
      useFactory: exceptionHandlerModuleFactory,
      inject: [TwentyConfigService, HttpAdapterHost],
    }),
    EmailModule.forRoot(),
    CaptchaModule.forRoot(),
    EventEmitterModule.forRoot({
      wildcard: true,
    }),
    CacheStorageModule,
    I18nModule,
    AiModelsModule,
    AiBillingModule,
    LogicFunctionModule.forRoot(),
    CodeInterpreterModule.forRoot(),
    SearchModule,
    ApiKeyModule,
    DpaModule,
    PageLayoutModule,
    ImpersonationModule,
    TrashCleanupModule,
    CodeInterpreterSessionCleanupModule,
    EventLogsViewerModule,
    PreInstalledAppsModule,
    AppBillingModule,
    StoredFormulaFieldModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: BillingGraphqlApiExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: PermissionsGraphqlApiExceptionFilter,
    },
  ],
  exports: [
    EventLogsViewerModule,
    AuthModule,
    FeatureFlagModule,
    UserModule,
    WorkspaceModule,
    WorkspaceInvitationModule,
    WorkspaceSsoModule,
    ImapSmtpCaldavModule,
  ],
})
export class CoreEngineModule {}
