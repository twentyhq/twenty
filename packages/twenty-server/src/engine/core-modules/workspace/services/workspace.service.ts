import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import assert from 'assert';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { isNonEmptyString } from '@sniptt/guards';

import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import chunk from 'lodash.chunk';
import { setTimeout } from 'node:timers/promises';
import {
  isAiModelCompliantWithDataPolicy,
  isAiModelTier,
  type AiDataPolicy,
  type AiModelTier,
} from 'twenty-shared/ai';
import {
  FeatureFlagKey,
  type IframeMediaPermission,
} from 'twenty-shared/types';
import {
  MAX_ALLOWED_IFRAME_ORIGINS,
  PermissionFlagType,
} from 'twenty-shared/constants';
import {
  assertIsDefinedOrThrow,
  isAutoSelectModelId,
  isDefined,
  normalizeIframeOrigin,
} from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import {
  DataSource,
  In,
  IsNull,
  LessThan,
  Not,
  QueryRunner,
  Repository,
} from 'typeorm';
import { v4 } from 'uuid';

import { PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceAssistantProfileService } from 'src/engine/core-modules/workspace/services/workspace-assistant-profile.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { getScopedCallingApplication } from 'src/engine/core-modules/application/utils/get-scoped-calling-application.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { ApplicationUninstallService } from 'src/engine/core-modules/application/application-manifest/services/application-uninstall.service';
import { PreInstalledAppsService } from 'src/engine/core-modules/application/pre-installed-apps/pre-installed-apps.service';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { BillingService } from 'src/engine/core-modules/billing/services/billing.service';
import { DnsManagerService } from 'src/engine/core-modules/dns-manager/services/dns-manager.service';
import { CustomDomainManagerService } from 'src/engine/core-modules/domain/custom-domain-manager/services/custom-domain-manager.service';
import { SubdomainManagerService } from 'src/engine/core-modules/domain/subdomain-manager/services/subdomain-manager.service';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { UnsubscribeHostnameService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-hostname.service';
import { EventLogRetentionService } from 'src/engine/core-modules/event-logs/retention/services/event-log-retention.service';
import {
  EmailingDomainWorkspaceCleanupJob,
  type EmailingDomainWorkspaceCleanupJobData,
} from 'src/engine/core-modules/emailing-domain/jobs/emailing-domain-workspace-cleanup.job';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { FileCorePictureService } from 'src/engine/core-modules/file/file-core-picture/services/file-core-picture.service';
import { isIframeMediaPermissionsPolicyWithinSizeLimit } from 'src/engine/core-modules/frontend/utils/is-iframe-media-permissions-policy-within-size-limit.util';
import {
  FileWorkspaceFolderDeletionJob,
  type FileWorkspaceFolderDeletionJobData,
} from 'src/engine/core-modules/file/jobs/file-workspace-folder-deletion.job';
import { LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-driver-factory.token';
import { type LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF } from 'src/engine/core-modules/logic-function/logic-function-trigger/constants/logic-function-queue-retry-backoff.constant';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { SdkClientGenerationService } from 'src/engine/core-modules/sdk-client/sdk-client-generation.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { UpgradeSequenceReaderService } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { type UpdateWorkspaceInput } from 'src/engine/core-modules/workspace/dtos/update-workspace-input';
import { buildAiDataPolicy } from 'src/engine/core-modules/workspace/utils/build-ai-data-policy.util';
import { type UpdateWorkspaceAllowedEmbeddingOriginsInput } from 'src/engine/core-modules/workspace/dtos/update-workspace-allowed-embedding-origins.input';
import { WORKSPACE_FIELDS_NOT_UPDATABLE_BY_APPLICATIONS } from 'src/engine/core-modules/workspace/constants/workspace-fields-not-updatable-by-applications.constant';
import { WORKSPACE_FIELDS_UPDATABLE_BEFORE_ACTIVATION } from 'src/engine/core-modules/workspace/constants/workspace-fields-updatable-before-activation.constant';
import {
  WorkspaceDeletionApplicationUninstallJob,
  type WorkspaceDeletionApplicationUninstallJobData,
} from 'src/engine/core-modules/workspace/jobs/workspace-deletion-application-uninstall.job';
import {
  buildWorkspaceLockKey,
  WORKSPACE_LOCK_OPTIONS,
} from 'src/engine/core-modules/workspace/constants/workspace-lock.constant';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { getWorkspaceApplicationUninstallLockName } from 'src/engine/core-modules/workspace/utils/get-workspace-application-uninstall-lock-name.util';
import { upsertIframeMediaPermission } from 'src/engine/core-modules/workspace/utils/upsert-iframe-media-permission.util';
import { WORKSPACE_REACTIVATED_EVENT } from 'src/engine/core-modules/workspace/constants/workspace-reactivated-event.constant';
import { WORKSPACE_SOFT_DELETED_EVENT } from 'src/engine/core-modules/workspace/constants/workspace-soft-deleted-event.constant';
import { WORKSPACE_SUSPENDED_EVENT } from 'src/engine/core-modules/workspace/constants/workspace-suspended-event.constant';
import { type WorkspaceReactivatedEvent } from 'src/engine/core-modules/workspace/types/workspace-reactivated-event.type';
import { type WorkspaceSoftDeletedEvent } from 'src/engine/core-modules/workspace/types/workspace-soft-deleted-event.type';
import { type WorkspaceSuspendedEvent } from 'src/engine/core-modules/workspace/types/workspace-suspended-event.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  WorkspaceException,
  WorkspaceExceptionCode,
  WorkspaceNotFoundDefaultError,
} from 'src/engine/core-modules/workspace/workspace.exception';
import { AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { WorkspaceAiDataPolicyService } from 'src/engine/metadata-modules/ai/ai-models/services/workspace-ai-data-policy.service';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { ALL_METADATA_NAMES_SORTED_ATOMICALLY } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-names-sorted-atomically.constant';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { WorkspaceCacheStorageService } from 'src/engine/workspace-cache-storage/workspace-cache-storage.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { WorkspaceSchemaService } from 'src/engine/workspace-datasource/workspace-schema.service';
import { prefillCompanies } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-companies.util';
import { prefillDashboards } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-dashboards.util';
import { assignPrefilledOpportunitiesToCreator } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/assign-prefilled-opportunities-to-creator.util';
import { prefillOpportunities } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-opportunities.util';
import { prefillPeople } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-people.util';
import { prefillWorkflowCommandMenuItems } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-workflow-command-menu-items.util';
import { prefillWorkflows } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-workflows.util';
import { WorkspaceManagerService } from 'src/engine/workspace-manager/workspace-manager.service';
import { DEFAULT_FEATURE_FLAGS } from 'src/engine/workspace-manager/workspace-migration/constant/default-feature-flags';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { AgentChatRoleWideAccessService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-role-wide-access.service';
import { ChannelVisibilityRoleWideAccessRevokeService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-role-wide-access-revoke.service';

// far longer than a real activation, so an older ONGOING_CREATION is a crashed attempt that may be reclaimed
const WORKSPACE_ACTIVATION_STALE_LOCK_TIMEOUT_MS = 5 * 60 * 1000;
const WORKSPACE_APPLICATION_UNINSTALL_RETRY_LIMIT = 3;

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class WorkspaceService {
  protected readonly logger = new Logger(WorkspaceService.name);

  private readonly WORKSPACE_FIELD_PERMISSIONS: Record<
    string,
    PermissionFlagType
  > = {
    subdomain: PermissionFlagType.WORKSPACE,
    customDomain: PermissionFlagType.WORKSPACE,
    displayName: PermissionFlagType.WORKSPACE,
    logo: PermissionFlagType.WORKSPACE,
    accentColor: PermissionFlagType.WORKSPACE,
    uiScale: PermissionFlagType.WORKSPACE,
    trashRetentionDays: PermissionFlagType.WORKSPACE,
    eventLogRetentionDays: PermissionFlagType.SECURITY,
    inviteHash: PermissionFlagType.WORKSPACE_MEMBERS,
    isPublicInviteLinkEnabled: PermissionFlagType.SECURITY,
    workspaceDiscoverability: PermissionFlagType.SECURITY,
    allowImpersonation: PermissionFlagType.SECURITY,
    isGoogleAuthEnabled: PermissionFlagType.SECURITY,
    isMicrosoftAuthEnabled: PermissionFlagType.SECURITY,
    isPasswordAuthEnabled: PermissionFlagType.SECURITY,
    editableProfileFields: PermissionFlagType.SECURITY,
    isTwoFactorAuthenticationEnforced: PermissionFlagType.SECURITY,
    defaultRoleId: PermissionFlagType.ROLES,
    aiChatModelTier: PermissionFlagType.AI_SETTINGS,
    aiAgentModelTier: PermissionFlagType.AI_SETTINGS,
    isAutoModelSelectionEnabled: PermissionFlagType.AI_SETTINGS,
    aiModelIdByTier: PermissionFlagType.AI_SETTINGS,
    aiEvaluationModelId: PermissionFlagType.AI_SETTINGS,
    aiChatDirectMessageAssistantMode: PermissionFlagType.AI_SETTINGS,
    aiChatInboxAssistantMode: PermissionFlagType.AI_SETTINGS,
    aiChatAssistantProfile: PermissionFlagType.AI_SETTINGS,
    aiAdditionalInstructions: PermissionFlagType.WORKSPACE,
    aiDataPolicy: PermissionFlagType.SECURITY,
    isInternalMessagesImportEnabled: PermissionFlagType.WORKSPACE,
    isInternalImportEnabled: PermissionFlagType.WORKSPACE,
    isCampaignClickTrackingEnabled: PermissionFlagType.WORKSPACE,
    isCampaignOpenTrackingEnabled: PermissionFlagType.WORKSPACE,
  };

  constructor(
    private readonly channelVisibilityRoleWideAccessRevokeService: ChannelVisibilityRoleWideAccessRevokeService,
    private readonly agentChatRoleWideAccessService: AgentChatRoleWideAccessService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly eventEmitter: EventEmitter2,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly workspaceManagerService: WorkspaceManagerService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceAssistantProfileService: WorkspaceAssistantProfileService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
    private readonly billingSubscriptionService: BillingSubscriptionService,
    private readonly billingService: BillingService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly dnsManagerService: DnsManagerService,
    private readonly unsubscribeHostnameService: UnsubscribeHostnameService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly preInstalledAppsService: PreInstalledAppsService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceCacheStorageService: WorkspaceCacheStorageService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly subdomainManagerService: SubdomainManagerService,
    private readonly workspaceSchemaService: WorkspaceSchemaService,
    private readonly customDomainManagerService: CustomDomainManagerService,
    private readonly fileCorePictureService: FileCorePictureService,
    private readonly aiModelRegistryService: AiModelRegistryService,
    @InjectMessageQueue(MessageQueue.deleteCascadeQueue)
    private readonly deleteCascadeMessageQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.applicationLifecycleHookQueue)
    private readonly applicationLifecycleHookMessageQueueService: MessageQueueService,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly upgradeMigrationService: UpgradeMigrationService,
    private readonly upgradeSequenceReaderService: UpgradeSequenceReaderService,
    private readonly sdkClientGenerationService: SdkClientGenerationService,
    private readonly postgresAdvisoryLockService: PostgresAdvisoryLockService,
    private readonly cacheLockService: CacheLockService,
    private readonly applicationUninstallService: ApplicationUninstallService,
    @Inject(LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN)
    private readonly logicFunctionDriverFactory: LogicFunctionDriverFactory,
    private readonly eventLogRetentionService: EventLogRetentionService,
    private readonly roleAssignmentWriteService: RoleAssignmentWriteService,
  ) {}

  // reject unknown new pins now rather than silently falling back at run time; stored pins stay so the form remains editable
  private async assertFeatureIsEnabledOrThrow({
    featureFlagKey,
    workspaceId,
    userFriendlyMessage,
  }: {
    featureFlagKey: FeatureFlagKey;
    workspaceId: string;
    userFriendlyMessage: MessageDescriptor;
  }): Promise<void> {
    const isFeatureEnabled = await this.featureFlagService.isFeatureEnabled(
      featureFlagKey,
      workspaceId,
    );

    if (!isFeatureEnabled) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
        { userFriendlyMessage },
      );
    }
  }

  private validateAiModelIdByTier({
    aiModelIdByTier,
    storedAiModelIdByTier,
    aiDataPolicy,
  }: {
    aiModelIdByTier: Partial<Record<AiModelTier, string>>;
    storedAiModelIdByTier: Partial<Record<AiModelTier, string>>;
    aiDataPolicy: Pick<
      AiDataPolicy,
      'requiredDataResidencyRegion' | 'isZeroDataRetentionRequired'
    >;
  }): void {
    for (const [tier, modelId] of Object.entries(aiModelIdByTier)) {
      if (!isAiModelTier(tier)) {
        throw new WorkspaceException(
          `Unknown AI model tier "${tier}"`,
          WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
        );
      }

      if (!isNonEmptyString(modelId)) {
        throw new WorkspaceException(
          `Missing model id for tier "${tier}"`,
          WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
        );
      }

      if (isAutoSelectModelId(modelId)) {
        throw new WorkspaceException(
          `Tier "${tier}" must be pinned to a concrete model`,
          WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
        );
      }

      if (modelId === storedAiModelIdByTier?.[tier]) {
        continue;
      }

      if (!this.aiModelRegistryService.isModelAdminAllowed(modelId)) {
        throw new WorkspaceException(
          'Selected model has been disabled by the administrator',
          WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
        );
      }

      const modelConfig = this.aiModelRegistryService.getModelConfig(modelId);

      if (!isDefined(modelConfig)) {
        throw new WorkspaceException(
          `Model "${modelId}" is not in this instance's catalog`,
          WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
        );
      }

      if (
        !isAiModelCompliantWithDataPolicy({ model: modelConfig, aiDataPolicy })
      ) {
        throw new WorkspaceException(
          `Model "${modelId}" does not meet the workspace's AI data policy`,
          WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
        );
      }
    }
  }

  // same contract as validateAiModelIdByTier
  private validateAiEvaluationModelId({
    aiEvaluationModelId,
    storedAiEvaluationModelId,
  }: {
    aiEvaluationModelId: string | null;
    storedAiEvaluationModelId: string | null;
  }): void {
    if (!isNonEmptyString(aiEvaluationModelId)) {
      return;
    }

    if (aiEvaluationModelId === storedAiEvaluationModelId) {
      return;
    }

    if (
      !isDefined(
        this.aiModelRegistryService.getEvaluationModelConfig(
          aiEvaluationModelId,
        ),
      )
    ) {
      throw new WorkspaceException(
        `Model "${aiEvaluationModelId}" is not an evaluation model in this instance's catalog`,
        WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
      );
    }

    if (!this.aiModelRegistryService.isModelAdminAllowed(aiEvaluationModelId)) {
      throw new WorkspaceException(
        'Selected model has been disabled by the administrator',
        WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID,
      );
    }
  }

  async updateWorkspaceAllowedEmbeddingOrigins(
    workspaceId: string,
    input: UpdateWorkspaceAllowedEmbeddingOriginsInput,
  ): Promise<WorkspaceEntity> {
    const updatedWorkspace = await this.workspaceRepository.manager.transaction(
      async (manager) => {
        const repository = manager.getRepository(WorkspaceEntity);
        const workspace = await repository.findOne({
          where: { id: workspaceId },
          lock: { mode: 'pessimistic_write' },
        });
        assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);
        const origin = normalizeIframeOrigin(input.origin);
        assertIsDefinedOrThrow(origin);
        const origins = workspace.allowedEmbeddingOrigins ?? [];
        const allowedEmbeddingOrigins =
          input.operation === 'add'
            ? [...new Set([...origins, origin])]
            : origins.filter((existingOrigin) => existingOrigin !== origin);

        if (allowedEmbeddingOrigins.length > MAX_ALLOWED_IFRAME_ORIGINS) {
          throw new WorkspaceException(
            'Too many embedding origins',
            WorkspaceExceptionCode.IFRAME_ORIGIN_LIMIT_EXCEEDED,
          );
        }

        await repository.update(workspaceId, { allowedEmbeddingOrigins });
        return { ...workspace, allowedEmbeddingOrigins };
      },
    );

    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspaceId,
    );
    return updatedWorkspace;
  }

  async updateWorkspaceIframeMediaPermissions({
    workspaceId,
    input,
  }: {
    workspaceId: string;
    input: IframeMediaPermission;
  }): Promise<WorkspaceEntity> {
    const origin = normalizeIframeOrigin(input.origin, { isHttpsOnly: true });

    if (!isDefined(origin)) {
      throw new WorkspaceException(
        'Invalid iframe media permission origin',
        WorkspaceExceptionCode.IFRAME_MEDIA_PERMISSION_ORIGIN_NOT_VALID,
      );
    }

    const updatedWorkspace = await this.workspaceRepository.manager.transaction(
      async (manager) => {
        const repository = manager.getRepository(WorkspaceEntity);
        const workspace = await repository.findOne({
          where: { id: workspaceId },
          lock: { mode: 'pessimistic_write' },
        });

        assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

        const iframeMediaPermissions = upsertIframeMediaPermission({
          permissions: workspace.iframeMediaPermissions ?? [],
          permission: {
            origin,
            microphone: input.microphone,
            camera: input.camera,
          },
        });

        if (iframeMediaPermissions.length > MAX_ALLOWED_IFRAME_ORIGINS) {
          throw new WorkspaceException(
            'Too many iframe media origins',
            WorkspaceExceptionCode.IFRAME_ORIGIN_LIMIT_EXCEEDED,
          );
        }

        if (
          !isIframeMediaPermissionsPolicyWithinSizeLimit(iframeMediaPermissions)
        ) {
          throw new WorkspaceException(
            'Iframe media origins exceed the Permissions-Policy size limit',
            WorkspaceExceptionCode.IFRAME_MEDIA_PERMISSIONS_POLICY_TOO_LARGE,
          );
        }

        await repository.update(workspaceId, { iframeMediaPermissions });

        return { ...workspace, iframeMediaPermissions };
      },
    );

    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspaceId,
    );

    return updatedWorkspace;
  }

  async updateWorkspaceById({
    payload,
    userWorkspaceId,
    application,
  }: {
    payload: UpdateWorkspaceInput & { id: string };
    userWorkspaceId?: string;
    application?: FlatApplication;
  }) {
    const workspace = await this.workspaceRepository.findOneBy({
      id: payload.id,
    });

    assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

    await this.validateWorkspaceUpdatePermissions({
      payload,
      userWorkspaceId,
      application,
      workspaceActivationStatus: workspace.activationStatus,
    });

    const aiChatAssistantProfile =
      await this.workspaceAssistantProfileService.validateProfileUpdateOrThrow({
        workspace,
        profile: payload.aiChatAssistantProfile,
      });

    const isUpdatingAssistantModes =
      isDefined(payload.aiChatDirectMessageAssistantMode) ||
      isDefined(payload.aiChatInboxAssistantMode);

    if (isUpdatingAssistantModes) {
      await this.assertFeatureIsEnabledOrThrow({
        featureFlagKey: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        workspaceId: workspace.id,
        userFriendlyMessage: msg`Inbox is not enabled for this workspace.`,
      });
    }

    if (isDefined(payload.aiDataPolicy)) {
      await this.assertFeatureIsEnabledOrThrow({
        featureFlagKey: FeatureFlagKey.IS_AI_DATA_POLICY_ENABLED,
        workspaceId: workspace.id,
        userFriendlyMessage: msg`Privacy settings are not enabled for this workspace.`,
      });

      const isAiDataPolicyColumnHidden = !isDefined(workspace.aiDataPolicy);

      if (isAiDataPolicyColumnHidden) {
        throw new PermissionsException(
          PermissionsExceptionMessage.PERMISSION_DENIED,
          PermissionsExceptionCode.PERMISSION_DENIED,
          {
            userFriendlyMessage: msg`Privacy settings are not available until the upgrade has completed.`,
          },
        );
      }
    }

    if (
      isDefined(payload.subdomain) &&
      workspace.subdomain !== payload.subdomain
    ) {
      await this.subdomainManagerService.validateSubdomainOrThrow(
        payload.subdomain,
      );
    }

    if (
      isDefined(payload.eventLogRetentionDays) &&
      workspace.eventLogRetentionDays !== payload.eventLogRetentionDays
    ) {
      await this.eventLogRetentionService.validateRetentionUpdateOrThrow(
        workspace.id,
      );
    }

    if (
      isDefined(payload.defaultRoleId) &&
      workspace.defaultRoleId !== payload.defaultRoleId
    ) {
      await this.roleAssignmentWriteService.assertRoleAssignableToUsersOrThrow({
        roleId: payload.defaultRoleId,
        workspaceId: workspace.id,
      });
    }

    let customDomainRegistered = false;

    if (payload.customDomain === null && isDefined(workspace.customDomain)) {
      await this.dnsManagerService.deleteHostnameSilently(
        workspace.customDomain,
      );
      workspace.isCustomDomainEnabled = false;
    }

    if (
      payload.customDomain &&
      workspace.customDomain !== payload.customDomain
    ) {
      await this.customDomainManagerService.setCustomDomain(
        workspace,
        payload.customDomain,
      );
      customDomainRegistered = true;
    }

    const authProvidersBySystem = {
      google: this.twentyConfigService.get('AUTH_GOOGLE_ENABLED'),
      password: this.twentyConfigService.get('AUTH_PASSWORD_ENABLED'),
      microsoft: this.twentyConfigService.get('AUTH_MICROSOFT_ENABLED'),
    };

    if (payload.isGoogleAuthEnabled && !authProvidersBySystem.google) {
      throw new WorkspaceException(
        'Google auth is not enabled in the system.',
        WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED,
      );
    }
    if (payload.isMicrosoftAuthEnabled && !authProvidersBySystem.microsoft) {
      throw new WorkspaceException(
        'Microsoft auth is not enabled in the system.',
        WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED,
      );
    }
    if (payload.isPasswordAuthEnabled && !authProvidersBySystem.password) {
      throw new WorkspaceException(
        'Password auth is not enabled in the system.',
        WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED,
      );
    }
    if (payload.isGoogleAuthBypassEnabled && !authProvidersBySystem.google) {
      throw new WorkspaceException(
        'Google auth is not enabled in the system.',
        WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED,
      );
    }
    if (
      payload.isMicrosoftAuthBypassEnabled &&
      !authProvidersBySystem.microsoft
    ) {
      throw new WorkspaceException(
        'Microsoft auth is not enabled in the system.',
        WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED,
      );
    }
    if (
      payload.isPasswordAuthBypassEnabled &&
      !authProvidersBySystem.password
    ) {
      throw new WorkspaceException(
        'Password auth is not enabled in the system.',
        WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED,
      );
    }

    if (isDefined(payload.aiModelIdByTier)) {
      this.validateAiModelIdByTier({
        aiModelIdByTier: payload.aiModelIdByTier,
        storedAiModelIdByTier: workspace.aiModelIdByTier,
        aiDataPolicy:
          payload.aiDataPolicy ??
          (await this.workspaceAiDataPolicyService.getEffectiveAiDataPolicy(
            workspace,
          )),
      });
    }

    if (isDefined(payload.aiEvaluationModelId)) {
      this.validateAiEvaluationModelId({
        aiEvaluationModelId: payload.aiEvaluationModelId,
        storedAiEvaluationModelId: workspace.aiEvaluationModelId,
      });
    }

    const isInternalImportEnabled =
      payload.isInternalImportEnabled ??
      payload.isInternalMessagesImportEnabled;

    let updatedWorkspace: WorkspaceEntity;

    try {
      await this.workspaceRepository.update(workspace.id, {
        ...payload,
        ...(isDefined(aiChatAssistantProfile) && { aiChatAssistantProfile }),
        ...(isDefined(isInternalImportEnabled) && {
          isInternalImportEnabled,
          isInternalMessagesImportEnabled: isInternalImportEnabled,
        }),
        ...(isDefined(payload.aiDataPolicy) && {
          aiDataPolicy: buildAiDataPolicy({
            aiDataPolicyInput: payload.aiDataPolicy,
            storedAiDataPolicy: workspace.aiDataPolicy,
          }),
        }),
        ...(payload.customDomain === null || customDomainRegistered
          ? { isCustomDomainEnabled: false }
          : {}),
        ...(payload.logo === null ? { logoFileId: null } : {}),
      });
      updatedWorkspace = await this.workspaceRepository.findOneByOrFail({
        id: workspace.id,
      });
    } catch (error) {
      if (payload.customDomain && customDomainRegistered) {
        this.dnsManagerService
          .deleteHostnameSilently(payload.customDomain)
          .catch((err) => {
            this.exceptionHandlerService.captureExceptions([err]);
          });
      }
      throw error;
    }

    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspace.id,
    );

    if (payload.logo === null && isDefined(workspace.logoFileId)) {
      await this.fileCorePictureService.deleteCorePicture({
        fileId: workspace.logoFileId,
        workspaceId: workspace.id,
      });
    }

    return updatedWorkspace;
  }

  async activateWorkspace(user: AuthContextUser, workspace: WorkspaceEntity) {
    if (workspace.activationStatus === WorkspaceActivationStatus.CLAIMED) {
      return this.activateClaimedWorkspace({ user, workspaceId: workspace.id });
    }

    // a workspace stuck in ONGOING_CREATION is reclaimed only once its lock is stale, so a live activation is never interrupted;
    // row locking serializes reclaims and update bumps updatedAt, so a reclaimed lock is immediately fresh again
    let activationLockResult = await this.workspaceRepository.update(
      {
        id: workspace.id,
        activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
      },
      { activationStatus: WorkspaceActivationStatus.ONGOING_CREATION },
    );

    if ((activationLockResult.affected ?? 0) === 0) {
      activationLockResult = await this.workspaceRepository.update(
        {
          id: workspace.id,
          activationStatus: WorkspaceActivationStatus.ONGOING_CREATION,
          updatedAt: LessThan(
            new Date(Date.now() - WORKSPACE_ACTIVATION_STALE_LOCK_TIMEOUT_MS),
          ),
        },
        { activationStatus: WorkspaceActivationStatus.ONGOING_CREATION },
      );
    }

    if ((activationLockResult.affected ?? 0) === 0) {
      // a client retrying after a lost response gets the already-active workspace
      const existingWorkspace = await this.workspaceRepository.findOneBy({
        id: workspace.id,
      });

      if (
        existingWorkspace?.activationStatus ===
          WorkspaceActivationStatus.ACTIVE ||
        existingWorkspace?.activationStatus ===
          WorkspaceActivationStatus.CREATED
      ) {
        return existingWorkspace;
      }

      throw new Error('Workspace is already being created');
    }

    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspace.id,
    );

    try {
      await this.provisionWorkspace(workspace);

      await this.markWorkspaceProvisioned({
        workspaceId: workspace.id,
        activationStatus: await this.setUpWorkspaceCreator({
          user,
          workspaceId: workspace.id,
        }),
      });

      await this.enqueuePreInstalledAppsInstallation(workspace.id);
    } catch (error) {
      await this.workspaceRepository.update(workspace.id, {
        activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
      });
      await this.coreEntityCacheService.invalidate(
        'workspaceEntity',
        workspace.id,
      );

      throw error;
    }

    return this.completeWorkspaceActivation(workspace.id);
  }

  // a Redis lock instead of ONGOING_CREATION keeps a crashed activation CLAIMED, so a retry resumes it
  private async activateClaimedWorkspace({
    user,
    workspaceId,
  }: {
    user: AuthContextUser;
    workspaceId: string;
  }) {
    await this.cacheLockService.withLock(async () => {
      const workspace = await this.workspaceRepository.findOneByOrFail({
        id: workspaceId,
      });

      if (workspace.activationStatus !== WorkspaceActivationStatus.CLAIMED) {
        return;
      }

      await this.workspaceRepository.update(workspaceId, {
        activationStatus: await this.setUpWorkspaceCreator({
          user,
          workspaceId,
        }),
      });
      await this.enqueuePreInstalledAppsInstallation(workspaceId);
    }, `workspace-activation:${workspaceId}`);

    return this.completeWorkspaceActivation(workspaceId);
  }

  private async setUpWorkspaceCreator({
    user,
    workspaceId,
  }: {
    user: AuthContextUser;
    workspaceId: string;
  }): Promise<WorkspaceActivationStatus> {
    await this.workspaceManagerService.assignAdminRoleToUser({
      workspaceId,
      userId: user.id,
    });

    await this.userWorkspaceService.createWorkspaceMember(workspaceId, user);

    await assignPrefilledOpportunitiesToCreator({
      entityManager: this.coreDataSource.manager,
      schemaName: getWorkspaceSchemaName(workspaceId),
      userId: user.id,
    });

    return (await this.billingService.hasWorkspaceAnySubscription(workspaceId))
      ? WorkspaceActivationStatus.ACTIVE
      : WorkspaceActivationStatus.CREATED;
  }

  private async completeWorkspaceActivation(workspaceId: string) {
    try {
      await this.sdkClientGenerationService.enqueueSdkClientGenerationForWorkspace(
        workspaceId,
      );
    } catch (error) {
      this.logger.error(
        `failed to enqueue SDK client generation jobs for workspace ${workspaceId}`,
        error,
      );
      this.exceptionHandlerService.captureExceptions([error as Error]);
    }

    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspaceId,
    );

    return await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });
  }

  async refillPreCreatedWorkspacePool(): Promise<void> {
    const poolSize = this.twentyConfigService.get(
      'PRE_CREATED_WORKSPACE_POOL_SIZE',
    );

    const preCreatedWorkspaceCount = await this.workspaceRepository.countBy({
      activationStatus: WorkspaceActivationStatus.PRE_CREATED,
    });

    for (let index = preCreatedWorkspaceCount; index < poolSize; index++) {
      try {
        await this.preCreateWorkspace();
      } catch (error) {
        this.exceptionHandlerService.captureExceptions([error as Error]);
      }
    }
  }

  private async preCreateWorkspace(): Promise<void> {
    const workspaceId = v4();
    const workspaceCustomApplicationId = v4();

    await this.coreDataSource.transaction(async (entityManager) => {
      await entityManager.save(WorkspaceEntity, {
        id: workspaceId,
        subdomain: await this.subdomainManagerService.generateSubdomain({}),
        workspaceCustomApplicationId,
        inviteHash: v4(),
        activationStatus: WorkspaceActivationStatus.ONGOING_CREATION,
      });

      await this.applicationService.createWorkspaceCustomApplication(
        { workspaceId, applicationId: workspaceCustomApplicationId },
        entityManager.queryRunner as QueryRunner,
      );
    });

    try {
      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

      await this.provisionWorkspace(
        await this.workspaceRepository.findOneByOrFail({ id: workspaceId }),
      );

      await this.markWorkspaceProvisioned({
        workspaceId,
        activationStatus: WorkspaceActivationStatus.PRE_CREATED,
      });
    } catch (error) {
      this.logger.error(`Failed to pre-create workspace ${workspaceId}`, error);

      await this.deleteWorkspace(workspaceId).catch((deletionError) =>
        this.exceptionHandlerService.captureExceptions([deletionError]),
      );

      throw error;
    }
  }

  private async provisionWorkspace(workspace: WorkspaceEntity): Promise<void> {
    await this.workspaceManagerService.init({ workspace });

    await this.featureFlagService.enableFeatureFlags(
      DEFAULT_FEATURE_FLAGS,
      workspace.id,
    );

    await this.prefillCreatedWorkspaceRecords({
      workspaceId: workspace.id,
      schemaName: getWorkspaceSchemaName(workspace.id),
    });

    await this.channelVisibilityRoleWideAccessRevokeService.revokeRoleWideAccess(
      { workspaceId: workspace.id },
    );
    await this.agentChatRoleWideAccessService.revokeOrThrow({
      workspaceId: workspace.id,
      isDryRun: false,
    });
  }

  // the upgrade cursor and the provisioned status must land together, or upgrades skip or trip on the workspace
  private async markWorkspaceProvisioned({
    workspaceId,
    activationStatus,
  }: {
    workspaceId: string;
    activationStatus: WorkspaceActivationStatus;
  }): Promise<void> {
    const lastAttemptedInstanceCommand =
      await this.upgradeMigrationService.getLastAttemptedInstanceCommandOrThrow();

    const initialCursor =
      this.upgradeSequenceReaderService.getInitialCursorForNewWorkspace(
        lastAttemptedInstanceCommand,
      );

    const executedByVersion =
      this.twentyConfigService.get('APP_VERSION') ?? 'unknown';

    const queryRunner = this.coreDataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.update(WorkspaceEntity, workspaceId, {
        activationStatus,
      });

      await this.upgradeMigrationService.markAsWorkspaceInitial({
        name: initialCursor.name,
        workspaceId,
        executedByVersion,
        status: initialCursor.status,
        queryRunner,
      });

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async suspendWorkspace(id: string): Promise<boolean> {
    const workspaceSuspendedAt = new Date();
    const { affected } = await this.workspaceRepository.update(
      {
        id,
        activationStatus: Not(WorkspaceActivationStatus.SUSPENDED),
        deletedAt: IsNull(),
      },
      {
        activationStatus: WorkspaceActivationStatus.SUSPENDED,
        suspendedAt: workspaceSuspendedAt,
      },
    );

    const hasBeenSuspended = isDefined(affected) && affected > 0;

    if (hasBeenSuspended) {
      this.eventEmitter.emit(WORKSPACE_SUSPENDED_EVENT, {
        workspaceId: id,
      } satisfies WorkspaceSuspendedEvent);

      await this.coreEntityCacheService.invalidate('workspaceEntity', id);
    }

    return hasBeenSuspended;
  }

  async reactivateWorkspace(id: string): Promise<boolean> {
    const { affected } = await this.workspaceRepository.update(
      {
        id,
        activationStatus: In([
          WorkspaceActivationStatus.SUSPENDED,
          WorkspaceActivationStatus.CREATED,
        ]),
        deletedAt: IsNull(),
      },
      {
        activationStatus: WorkspaceActivationStatus.ACTIVE,
        suspendedAt: null,
      },
    );

    const hasBeenReactivated = isDefined(affected) && affected > 0;

    if (hasBeenReactivated) {
      this.eventEmitter.emit(WORKSPACE_REACTIVATED_EVENT, {
        workspaceId: id,
      } satisfies WorkspaceReactivatedEvent);

      await this.coreEntityCacheService.invalidate('workspaceEntity', id);
    }

    return hasBeenReactivated;
  }

  async deleteWorkspace(id: string, softDelete = false) {
    const workspace = await this.workspaceRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    assert(workspace, 'Workspace not found');

    if (!softDelete) {
      return this.hardDeleteWorkspaceWithApplicationUninstallLock(workspace);
    }

    if (this.billingService.isBillingEnabled()) {
      await this.billingSubscriptionService.cancelSubscription(workspace.id);
    }

    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: {
        workspaceId: id,
      },
      withDeleted: true,
    });

    for (const userWorkspace of userWorkspaces) {
      await this.handleRemoveWorkspaceMember(id, userWorkspace.userId, true);
    }
    this.logger.log(`workspace ${id} user workspaces deleted`);

    this.logger.log(`workspace ${id} cache flushed`);

    await this.workspaceRepository.softDelete({ id, deletedAt: IsNull() });
    await this.coreEntityCacheService.invalidate('workspaceEntity', id);

    this.eventEmitter.emit(WORKSPACE_SOFT_DELETED_EVENT, {
      workspaceId: id,
    } satisfies WorkspaceSoftDeletedEvent);

    await this.enqueueWorkspaceDeletionApplicationUninstall(id);

    this.logger.log(`workspace ${id} soft deleted`);

    return workspace;
  }

  private async hardDeleteWorkspaceWithApplicationUninstallLock(
    workspace: WorkspaceEntity,
  ): Promise<WorkspaceEntity> {
    const advisoryLockResult =
      await this.postgresAdvisoryLockService.tryWithLock(
        getWorkspaceApplicationUninstallLockName(workspace.id),
        () =>
          this.cacheLockService.withLock(
            () => this.hardDeleteWorkspace(workspace),
            buildWorkspaceLockKey(workspace.id),
            WORKSPACE_LOCK_OPTIONS,
          ),
      );

    if (!advisoryLockResult.acquired) {
      throw new WorkspaceException(
        `Cannot hard delete workspace ${workspace.id} while application uninstall is running`,
        WorkspaceExceptionCode.APPLICATION_UNINSTALL_IN_PROGRESS,
      );
    }

    return advisoryLockResult.value;
  }

  private async hardDeleteWorkspace(
    workspace: WorkspaceEntity,
  ): Promise<WorkspaceEntity> {
    const emailingDomains = await this.coreDataSource
      .getRepository(EmailingDomainEntity)
      .find({ where: { workspaceId: workspace.id } });

    // Runs first: the domain rows still stop other workspaces adopting these hostnames.
    await this.unsubscribeHostnameService.deprovisionAllOrThrow(
      emailingDomains,
    );

    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: {
        workspaceId: workspace.id,
      },
      withDeleted: true,
    });

    for (const userWorkspace of userWorkspaces) {
      await this.handleRemoveWorkspaceMember(
        workspace.id,
        userWorkspace.userId,
        false,
      );
    }
    this.logger.log(`workspace ${workspace.id} user workspaces deleted`);

    this.logger.log(`workspace ${workspace.id} cache flushed`);

    if (this.billingService.isBillingEnabled()) {
      await this.billingSubscriptionService.assertSubscriptionCanceledOrNone(
        workspace.id,
      );
    }

    await this.runPendingApplicationUninstallHooksBeforeHardDelete(workspace);

    await this.deleteApplicationRuntimeResourcesBeforeHardDelete(workspace.id);

    await this.deleteWorkspaceSyncableMetadataEntities(workspace);

    await this.workspaceSchemaService.deleteWorkspaceDBSchema(workspace.id);

    await this.workspaceCacheStorageService.flush(workspace.id);
    await this.flatEntityMapsCacheService.flushFlatEntityMaps({
      workspaceId: workspace.id,
    });

    await this.deleteCascadeMessageQueueService.add<FileWorkspaceFolderDeletionJobData>(
      FileWorkspaceFolderDeletionJob.name,
      { workspaceId: workspace.id },
      {
        workspaceId: workspace.id,
        isWorkspaceJob: true,
      },
    );

    await this.deleteCascadeMessageQueueService.add<EmailingDomainWorkspaceCleanupJobData>(
      EmailingDomainWorkspaceCleanupJob.name,
      {
        workspaceId: workspace.id,
        domains: emailingDomains.map((emailingDomain) => emailingDomain.domain),
      },
      {
        workspaceId: workspace.id,
        isWorkspaceJob: true,
      },
    );

    if (workspace.customDomain) {
      await this.dnsManagerService.deleteHostnameSilently(
        workspace.customDomain,
      );
      this.logger.log(`workspace ${workspace.id} custom domain deleted`);
    }

    await this.workspaceRepository.delete(workspace.id);
    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspace.id,
    );

    this.logger.log(`workspace ${workspace.id} hard deleted`);

    return workspace;
  }

  async enqueueWorkspaceDeletionApplicationUninstall(
    workspaceId: string,
  ): Promise<void> {
    await this.applicationLifecycleHookMessageQueueService.add<WorkspaceDeletionApplicationUninstallJobData>(
      WorkspaceDeletionApplicationUninstallJob.name,
      { workspaceId },
      {
        id: `${WorkspaceDeletionApplicationUninstallJob.name}-${workspaceId}`,
        retryLimit: WORKSPACE_APPLICATION_UNINSTALL_RETRY_LIMIT,
        backoff: LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF,
        workspaceId,
        isWorkspaceJob: true,
      },
    );
  }

  private async runPendingApplicationUninstallHooksBeforeHardDelete(
    workspace: WorkspaceEntity,
  ): Promise<void> {
    if (!isDefined(workspace.deletedAt)) {
      return;
    }

    await this.applicationUninstallService.runUninstallHooksForWorkspaceDeletionBestEffort(
      {
        workspaceId: workspace.id,
        workspaceDeletedAt: workspace.deletedAt,
      },
    );
  }

  private async deleteApplicationRuntimeResourcesBeforeHardDelete(
    workspaceId: string,
  ): Promise<void> {
    // Leaves most of Lambda's 15 req/s control plane quota to live function builds
    const LOGIC_FUNCTION_DELETIONS_PER_SECOND = 5;

    const logicFunctionDriver =
      this.logicFunctionDriverFactory.getCurrentDriver();

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatLogicFunctionMaps'],
        },
      );

    const flatLogicFunctions = Object.values(
      flatLogicFunctionMaps.byUniversalIdentifier,
    ).filter(isDefined);

    for (const flatLogicFunctionBatch of chunk(
      flatLogicFunctions,
      LOGIC_FUNCTION_DELETIONS_PER_SECOND,
    )) {
      const batchStartedAt = Date.now();

      await Promise.all(
        flatLogicFunctionBatch.map(async (flatLogicFunction) => {
          try {
            await logicFunctionDriver.delete(flatLogicFunction);
          } catch (error) {
            this.logger.warn(
              `Failed to delete logic function ${flatLogicFunction.id} before hard deleting workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        }),
      );

      await setTimeout(Math.max(0, 1_000 - (Date.now() - batchStartedAt)));
    }

    const applications =
      await this.applicationService.findManyApplications(workspaceId);

    for (const application of applications) {
      try {
        await logicFunctionDriver.deleteApplicationResources({
          workspaceId,
          applicationUniversalIdentifier: application.universalIdentifier,
        });
      } catch (error) {
        this.logger.warn(
          `Failed to delete runtime resources of application ${application.universalIdentifier} before hard deleting workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  private async deleteWorkspaceSyncableMetadataEntities(
    workspace: WorkspaceEntity,
  ): Promise<void> {
    const fieldMetadataIdChunks = await this.getFieldMetadataIdChunks(
      workspace.id,
    );
    const queryRunner = this.coreDataSource.createQueryRunner();

    await queryRunner.connect();

    try {
      await queryRunner.startTransaction();

      for (const metadataName of ALL_METADATA_NAMES_SORTED_ATOMICALLY) {
        if (metadataName === 'fieldMetadata') {
          const deletedCount = await this.deleteFieldMetadataInChunks(
            queryRunner,
            workspace.id,
            fieldMetadataIdChunks,
          );

          if (deletedCount > 0) {
            this.logger.log(
              `workspace ${workspace.id}: deleted ${deletedCount} ${metadataName} record(s)`,
            );
          }

          continue;
        }

        const entity = ALL_METADATA_ENTITY_BY_METADATA_NAME[metadataName];

        const result = await queryRunner.manager.delete(entity, {
          workspaceId: workspace.id,
        });

        if (result.affected && result.affected > 0) {
          this.logger.log(
            `workspace ${workspace.id}: deleted ${result.affected} ${metadataName} record(s)`,
          );
        }
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();

      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // relationTargetFieldMetadataId is a self-referencing FK, so related fields must share a chunk
  private async getFieldMetadataIdChunks(
    workspaceId: string,
  ): Promise<string[][]> {
    const CHUNK_SIZE = 50;

    const { flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatFieldMetadataMaps'],
        },
      );

    const fields = Object.values(
      flatFieldMetadataMaps.byUniversalIdentifier,
    ).filter(isDefined);

    if (fields.length === 0) {
      return [];
    }

    const processedIds = new Set<string>();
    const fieldsMap = new Map(fields.map((field) => [field.id, field]));
    const chunks: string[][] = [];
    let currentChunk: string[] = [];

    for (const field of fields) {
      if (processedIds.has(field.id)) {
        continue;
      }

      currentChunk.push(field.id);
      processedIds.add(field.id);

      if (field.relationTargetFieldMetadataId) {
        const relatedField = fieldsMap.get(field.relationTargetFieldMetadataId);

        if (relatedField && !processedIds.has(relatedField.id)) {
          currentChunk.push(relatedField.id);
          processedIds.add(relatedField.id);
        }
      }

      if (currentChunk.length >= CHUNK_SIZE) {
        chunks.push([...currentChunk]);
        currentChunk = [];
      }
    }

    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
    }

    return chunks;
  }

  private async deleteFieldMetadataInChunks(
    queryRunner: QueryRunner,
    workspaceId: string,
    fieldMetadataIdChunks: string[][],
  ): Promise<number> {
    let totalDeleted = 0;

    for (const [index, chunk] of fieldMetadataIdChunks.entries()) {
      const result = await queryRunner.manager
        .createQueryBuilder()
        .delete()
        .from(FieldMetadataEntity)
        .whereInIds(chunk)
        .execute();

      const deletedInChunk = result.affected || 0;

      totalDeleted += deletedInChunk;

      this.logger.log(
        `workspace ${workspaceId}: fieldMetadata chunk ${index + 1}/${fieldMetadataIdChunks.length} - deleted ${deletedInChunk} record(s)`,
      );
    }

    return totalDeleted;
  }

  async assertNotRemovingLastServerAdminOrThrow(removedUserIds: string[]) {
    const isRemovingServerAdmin = await this.userRepository.exists({
      where: { id: In(removedUserIds), canAccessFullAdminPanel: true },
    });

    if (!isRemovingServerAdmin) {
      return;
    }

    const hasRemainingServerAdmin = await this.userRepository.exists({
      where: { id: Not(In(removedUserIds)), canAccessFullAdminPanel: true },
    });

    if (hasRemainingServerAdmin) {
      return;
    }

    const hasRemainingUser = await this.userRepository.exists({
      where: { id: Not(In(removedUserIds)) },
    });

    if (!hasRemainingUser) {
      return;
    }

    throw new PermissionsException(
      PermissionsExceptionMessage.CANNOT_DELETE_LAST_SERVER_ADMIN,
      PermissionsExceptionCode.CANNOT_DELETE_LAST_SERVER_ADMIN,
    );
  }

  async assertWorkspaceDeletionKeepsServerAdminOrThrow(workspaceId: string) {
    const members = await this.userWorkspaceRepository.find({
      select: { userId: true },
      where: { workspaceId },
      withDeleted: true,
    });

    const memberIds = members.map(({ userId }) => userId);

    const membersInOtherWorkspaces = await this.userWorkspaceRepository.find({
      select: { userId: true },
      where: { userId: In(memberIds), workspaceId: Not(workspaceId) },
    });

    const keptUserIds = new Set(
      membersInOtherWorkspaces.map(({ userId }) => userId),
    );

    await this.assertNotRemovingLastServerAdminOrThrow(
      memberIds.filter((userId) => !keptUserIds.has(userId)),
    );
  }

  private async handleRemoveWorkspaceMember(
    workspaceId: string,
    userId: string,
    softDelete = false,
  ) {
    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: {
        userId,
      },
    });

    const userWorkspaceOfRemovedWorkspaceMember = userWorkspaces?.find(
      (userWorkspace: UserWorkspaceEntity) =>
        userWorkspace.workspaceId === workspaceId,
    );

    if (isDefined(userWorkspaceOfRemovedWorkspaceMember)) {
      await this.userWorkspaceService.deleteUserWorkspace({
        userWorkspaceId: userWorkspaceOfRemovedWorkspaceMember.id,
        workspaceId,
        softDelete,
      });
      await this.coreEntityCacheService.invalidate(
        'userWorkspaceEntity',
        userWorkspaceOfRemovedWorkspaceMember.id,
      );
    }

    const hasOtherUserWorkspaces = isDefined(
      userWorkspaceOfRemovedWorkspaceMember,
    )
      ? userWorkspaces.length > 1
      : userWorkspaces.length > 0;

    if (!hasOtherUserWorkspaces) {
      await this.userRepository.softDelete(userId);
      await this.coreEntityCacheService.invalidate('user', userId);
    }
  }

  private async validateWorkspaceUpdatePermissions({
    payload,
    userWorkspaceId,
    application,
    workspaceActivationStatus,
  }: {
    payload: UpdateWorkspaceInput;
    userWorkspaceId?: string;
    application?: FlatApplication;
    workspaceActivationStatus: WorkspaceActivationStatus;
  }) {
    const systemFields = new Set(['id', 'createdAt', 'updatedAt', 'deletedAt']);

    const fieldsBeingUpdated = Object.keys(payload).filter(
      (field) => !systemFields.has(field),
    );

    if (fieldsBeingUpdated.length === 0) {
      return;
    }

    if (isDefined(getScopedCallingApplication(application))) {
      const fieldsNotUpdatableByApplications = fieldsBeingUpdated.filter(
        (field) => field in WORKSPACE_FIELDS_NOT_UPDATABLE_BY_APPLICATIONS,
      );

      if (fieldsNotUpdatableByApplications.length > 0) {
        const fieldsList = fieldsNotUpdatableByApplications.join(', ');

        throw new PermissionsException(
          PermissionsExceptionMessage.PERMISSION_DENIED,
          PermissionsExceptionCode.PERMISSION_DENIED,
          {
            userFriendlyMessage: msg`Applications cannot update these fields: ${fieldsList}.`,
          },
        );
      }
    }

    if (
      workspaceActivationStatus === WorkspaceActivationStatus.PENDING_CREATION
    ) {
      const fieldsRequiringActivation = fieldsBeingUpdated.filter(
        (field) => !(field in WORKSPACE_FIELDS_UPDATABLE_BEFORE_ACTIVATION),
      );

      if (fieldsRequiringActivation.length > 0) {
        const fieldsList = fieldsRequiringActivation.join(', ');

        throw new PermissionsException(
          PermissionsExceptionMessage.PERMISSION_DENIED,
          PermissionsExceptionCode.PERMISSION_DENIED,
          {
            userFriendlyMessage: msg`These fields cannot be updated before the workspace is activated: ${fieldsList}.`,
          },
        );
      }

      return;
    }

    if (!userWorkspaceId) {
      throw new Error('Missing userWorkspaceId in authContext');
    }

    const fieldsByPermission = new Map<PermissionFlagType, string[]>();

    for (const field of fieldsBeingUpdated) {
      const requiredPermission = this.WORKSPACE_FIELD_PERMISSIONS[field];

      if (!requiredPermission) {
        throw new PermissionsException(
          `Field "${field}" is not allowed to be updated`,
          PermissionsExceptionCode.PERMISSION_DENIED,
          {
            userFriendlyMessage: msg`The field "${field}" cannot be updated. Please contact your workspace administrator.`,
          },
        );
      }

      if (!fieldsByPermission.has(requiredPermission)) {
        fieldsByPermission.set(requiredPermission, []);
      }
      fieldsByPermission.get(requiredPermission)!.push(field);
    }

    for (const [permission, fields] of fieldsByPermission.entries()) {
      const hasPermission =
        await this.settingPermissionsService.hasPermissionFlag({
          authContext: workspaceAuthContextStorage.getStore(),
          permissionFlag: permission,
        });

      if (!hasPermission) {
        const fieldsList = fields.join(', ');

        throw new PermissionsException(
          PermissionsExceptionMessage.PERMISSION_DENIED,
          PermissionsExceptionCode.PERMISSION_DENIED,
          {
            userFriendlyMessage: msg`You do not have permission to update these fields: ${fieldsList}. Please contact your workspace administrator.`,
          },
        );
      }
    }
  }

  private async prefillCreatedWorkspaceRecords({
    workspaceId,
    schemaName,
  }: {
    workspaceId: string;
    schemaName: string;
  }): Promise<void> {
    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatPageLayoutMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatPageLayoutMaps',
          ],
        },
      );

    const queryRunner = this.coreDataSource.createQueryRunner();

    await queryRunner.connect();

    try {
      await queryRunner.startTransaction();

      await prefillCompanies(queryRunner.manager, schemaName);

      await prefillPeople(queryRunner.manager, schemaName);

      await prefillWorkflows(
        queryRunner.manager,
        workspaceId,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      );

      await prefillOpportunities(queryRunner.manager, schemaName);

      await prefillDashboards(
        queryRunner.manager,
        schemaName,
        flatPageLayoutMaps,
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }

      throw error;
    } finally {
      await queryRunner.release();
    }

    await this.flatEntityMapsCacheService.invalidateFlatEntityMaps({
      workspaceId,
      flatMapsKeys: ['flatWorkflowMaps', 'flatWorkflowVersionMaps'],
    });

    try {
      await prefillWorkflowCommandMenuItems({
        workspaceId,
        applicationService: this.applicationService,
        flatEntityMapsCacheService: this.flatEntityMapsCacheService,
        workspaceMigrationValidateBuildAndRunService:
          this.workspaceMigrationValidateBuildAndRunService,
      });
    } catch (error) {
      this.logger.error(
        `Non-critical: failed to prefill workflow command menu items for workspace ${workspaceId}`,
        error,
      );
      this.exceptionHandlerService.captureExceptions([error as Error]);
    }
  }

  private async enqueuePreInstalledAppsInstallation(
    workspaceId: string,
  ): Promise<void> {
    try {
      await this.preInstalledAppsService.enqueueInstallOnWorkspace({
        workspaceId,
      });
    } catch (error) {
      this.logger.error(
        `Non-critical: failed to enqueue pre-installed apps installation for workspace ${workspaceId}`,
        error,
      );
      this.exceptionHandlerService.captureExceptions([error as Error]);
    }
  }

  async findOneWorkspaceById(id: string) {
    return await this.workspaceRepository.findOneBy({
      id,
    });
  }
}
