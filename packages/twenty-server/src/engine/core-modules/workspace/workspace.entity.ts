import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';

import { type Application } from 'cloudflare/resources/zero-trust/access/applications/applications';
import GraphQLJSON from 'graphql-type-json';
import {
  DEFAULT_AI_AGENT_MODEL_TIER,
  DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
  DEFAULT_AI_CHAT_MODEL_TIER,
  type AiChatAssistantProfile,
  type AiDataPolicy,
  type AiModelTier,
} from 'twenty-shared/ai';
import { EVENT_LOG_RETENTION } from 'twenty-shared/constants';
import { type IframeMediaPermission } from 'twenty-shared/types';
import {
  DEFAULT_WORKSPACE_ACCENT_COLOR,
  DEFAULT_WORKSPACE_UI_SCALE,
  WorkspaceActivationStatus,
  type WorkspaceAccentColor,
  type WorkspaceUiScale,
} from 'twenty-shared/workspace';
import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_WORKSPACE_DISCOVERABILITY_TO_WORKSPACE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-19/add-workspace-discoverability-to-workspace-upgrade-command-name.constant';
import { ADD_CAMPAIGN_TRACKING_FLAGS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-44/add-campaign-tracking-flags-upgrade-command-name.constant';
import { ADD_WORKSPACE_CHAT_ASSISTANT_MODES_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-54/add-workspace-chat-assistant-modes-upgrade-command-name.constant';
import { ADD_WORKSPACE_ASSISTANT_PROFILE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-56/add-workspace-assistant-profile-upgrade-command-name.constant';
import { ADD_AI_DATA_POLICY_TO_WORKSPACE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-57/add-ai-data-policy-to-workspace-upgrade-command-name.constant';
import { ADD_IS_INTERNAL_IMPORT_ENABLED_TO_WORKSPACE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-59/add-is-internal-import-enabled-to-workspace-upgrade-command-name.constant';
import { ADD_ACCENT_COLOR_AND_UI_SCALE_TO_WORKSPACE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-accent-color-and-ui-scale-to-workspace-upgrade-command-name.constant';
import { ADD_TYPE_TO_WORKSPACE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-type-to-workspace-upgrade-command-name.constant';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApiKeyEntity } from 'src/engine/core-modules/api-key/api-key.entity';
import { AppTokenEntity } from 'src/engine/core-modules/app-token/app-token.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationDTO } from 'src/engine/core-modules/application/dtos/application.dto';
import { ApprovedAccessDomainEntity } from 'src/engine/core-modules/approved-access-domain/approved-access-domain.entity';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { FeatureFlagEntity } from 'src/engine/core-modules/feature-flag/feature-flag.entity';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { KeyValuePairEntity } from 'src/engine/core-modules/key-value-pair/key-value-pair.entity';
import { PublicDomainEntity } from 'src/engine/core-modules/public-domain/public-domain.entity';
import { WorkspaceSsoIdentityProviderEntity } from 'src/engine/core-modules/sso/workspace-sso-identity-provider.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { NO_AI_DATA_POLICY } from 'src/engine/metadata-modules/ai/ai-models/constants/no-ai-data-policy.constant';
import { WasRenamedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-renamed-in-upgrade.decorator';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { IframeMediaPermissionDTO } from 'src/engine/core-modules/workspace/dtos/iframe-media-permission.dto';
import { AiChatAssistantProfileDTO } from 'src/engine/core-modules/workspace/dtos/ai-chat-assistant-profile.dto';
import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { WorkspaceDiscoverability } from 'src/engine/core-modules/workspace/types/workspace-discoverability.type';
import { WorkspaceType } from 'src/engine/core-modules/workspace/types/workspace-type.type';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { AiModelTier as AiModelTierEnum } from 'src/engine/metadata-modules/ai/ai-models/types/ai-model-tier.enum';
import { RoleDTO } from 'src/engine/metadata-modules/role/dtos/role.dto';
import { ViewFieldDTO } from 'src/engine/metadata-modules/view-field/dtos/view-field.dto';
import { ViewFieldEntity } from 'src/engine/metadata-modules/view-field/entities/view-field.entity';
import { ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';
import { ViewFilterGroupEntity } from 'src/engine/metadata-modules/view-filter-group/entities/view-filter-group.entity';
import { ViewFilterDTO } from 'src/engine/metadata-modules/view-filter/dtos/view-filter.dto';
import { ViewFilterEntity } from 'src/engine/metadata-modules/view-filter/entities/view-filter.entity';
import { ViewGroupDTO } from 'src/engine/metadata-modules/view-group/dtos/view-group.dto';
import { ViewGroupEntity } from 'src/engine/metadata-modules/view-group/entities/view-group.entity';
import { ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';
import { ViewSortEntity } from 'src/engine/metadata-modules/view-sort/entities/view-sort.entity';
import { ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { WebhookEntity } from 'src/engine/metadata-modules/webhook/entities/webhook.entity';
registerEnumType(WorkspaceActivationStatus, {
  name: 'WorkspaceActivationStatus',
});

registerEnumType(WorkspaceDiscoverability, {
  name: 'WorkspaceDiscoverability',
});

registerEnumType(WorkspaceType, {
  name: 'WorkspaceType',
});

@Check(
  'onboarded_workspace_requires_default_role',
  `"activationStatus" IN ('PENDING_CREATION', 'ONGOING_CREATION') OR "defaultRoleId" IS NOT NULL`,
)
@Check(
  'workspace_requires_database_schema',
  `"activationStatus" IN ('PENDING_CREATION', 'ONGOING_CREATION') OR ("databaseSchema" IS NOT NULL AND "databaseSchema" <> '')`,
)
@Entity({ name: 'workspace', schema: 'core' })
@ObjectType('Workspace')
export class WorkspaceEntity {
  @Field(() => UUIDScalarType)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  displayName?: string;

  //deprecated
  @Field({ nullable: true })
  @Column({ nullable: true })
  logo?: string;

  @Field(() => UUIDScalarType, { nullable: true })
  @Column({ nullable: true, type: 'uuid' })
  logoFileId: string | null;

  @OneToOne(() => FileEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'logoFileId' })
  logoFile: Relation<FileEntity>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_ACCENT_COLOR_AND_UI_SCALE_TO_WORKSPACE_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'varchar',
    nullable: false,
    default: DEFAULT_WORKSPACE_ACCENT_COLOR,
  })
  accentColor: WorkspaceAccentColor;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_ACCENT_COLOR_AND_UI_SCALE_TO_WORKSPACE_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'varchar',
    nullable: false,
    default: DEFAULT_WORKSPACE_UI_SCALE,
  })
  uiScale: WorkspaceUiScale;

  @Field({ nullable: true })
  @Column({ nullable: true })
  inviteHash?: string;

  @Field({ nullable: true })
  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt?: Date;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Field()
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Field()
  @Column({ default: true })
  allowImpersonation: boolean;

  @Field()
  @Column({ default: true })
  isPublicInviteLinkEnabled: boolean;

  @Field()
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_CAMPAIGN_TRACKING_FLAGS_UPGRADE_COMMAND_NAME,
  })
  @Column({ default: false })
  isCampaignClickTrackingEnabled: boolean;

  @Field()
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_CAMPAIGN_TRACKING_FLAGS_UPGRADE_COMMAND_NAME,
  })
  @Column({ default: false })
  isCampaignOpenTrackingEnabled: boolean;

  @Field(() => WorkspaceDiscoverability)
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_WORKSPACE_DISCOVERABILITY_TO_WORKSPACE_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'enum',
    enumName: 'workspace_discoverability_enum',
    enum: WorkspaceDiscoverability,
    default: WorkspaceDiscoverability.PUBLIC,
  })
  workspaceDiscoverability: WorkspaceDiscoverability;

  @Field()
  @Column({ type: 'integer', default: 14 })
  trashRetentionDays: number;

  @Field()
  @Column({ type: 'integer', default: EVENT_LOG_RETENTION.defaultInDays })
  eventLogRetentionDays: number;

  @OneToMany(() => AppTokenEntity, (appToken) => appToken.workspace, {
    cascade: true,
  })
  appTokens: Relation<AppTokenEntity[]>;

  @OneToMany(
    () => KeyValuePairEntity,
    (keyValuePair) => keyValuePair.workspace,
    {
      cascade: true,
    },
  )
  keyValuePairs: Relation<KeyValuePairEntity[]>;

  @OneToMany(
    () => UserWorkspaceEntity,
    (userWorkspace) => userWorkspace.workspace,
    {
      onDelete: 'CASCADE',
    },
  )
  workspaceUsers: Relation<UserWorkspaceEntity[]>;

  @OneToMany(() => FeatureFlagEntity, (featureFlag) => featureFlag.workspace)
  featureFlags: Relation<FeatureFlagEntity[]>;

  @OneToMany(
    () => ApprovedAccessDomainEntity,
    (approvedAccessDomain) => approvedAccessDomain.workspace,
  )
  approvedAccessDomains: Relation<ApprovedAccessDomainEntity[]>;

  @OneToMany(
    () => EmailingDomainEntity,
    (emailingDomain) => emailingDomain.workspace,
  )
  emailingDomains: Relation<EmailingDomainEntity[]>;

  @OneToMany(() => PublicDomainEntity, (publicDomain) => publicDomain.workspace)
  publicDomains: Relation<PublicDomainEntity[]>;

  @Field({ nullable: true })
  workspaceMembersCount: number;

  @Field(() => WorkspaceActivationStatus)
  @Column({
    type: 'enum',
    enumName: 'workspace_activationStatus_enum',
    enum: WorkspaceActivationStatus,
    default: WorkspaceActivationStatus.INACTIVE,
  })
  @Index('IDX_WORKSPACE_ACTIVATION_STATUS')
  activationStatus: WorkspaceActivationStatus;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_TYPE_TO_WORKSPACE_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'enum',
    enumName: 'workspace_type_enum',
    enum: WorkspaceType,
    default: WorkspaceType.CRM,
  })
  type: WorkspaceType;

  @Column({ type: 'timestamptz', nullable: true })
  suspendedAt: Date | null;

  @OneToMany(
    () => WorkspaceSsoIdentityProviderEntity,
    (workspaceSsoIdentityProviders) => workspaceSsoIdentityProviders.workspace,
  )
  workspaceSsoIdentityProviders: Relation<WorkspaceSsoIdentityProviderEntity[]>;

  @OneToMany(() => AgentEntity, (agent) => agent.workspace, {
    onDelete: 'CASCADE',
  })
  agents: Relation<AgentEntity[]>;

  @OneToMany(() => WebhookEntity, (webhook) => webhook.workspace)
  webhooks: Relation<WebhookEntity[]>;

  @OneToMany(() => ApiKeyEntity, (apiKey) => apiKey.workspace)
  apiKeys: Relation<ApiKeyEntity[]>;

  @Field(() => [ViewDTO], { nullable: true })
  @OneToMany(() => ViewEntity, (view) => view.workspace)
  views: Relation<ViewEntity[]>;

  @Field(() => [ViewFieldDTO], { nullable: true })
  @OneToMany(() => ViewFieldEntity, (viewField) => viewField.workspace)
  viewFields: Relation<ViewFieldEntity[]>;

  @Field(() => [ViewFilterDTO], { nullable: true })
  @OneToMany(() => ViewFilterEntity, (viewFilter) => viewFilter.workspace)
  viewFilters: Relation<ViewFilterEntity[]>;

  @Field(() => [ViewFilterGroupDTO], { nullable: true })
  @OneToMany(
    () => ViewFilterGroupEntity,
    (viewFilterGroup) => viewFilterGroup.workspace,
  )
  viewFilterGroups: Relation<ViewFilterGroupEntity[]>;

  @Field(() => [ViewGroupDTO], { nullable: true })
  @OneToMany(() => ViewGroupEntity, (viewGroup) => viewGroup.workspace)
  viewGroups: Relation<ViewGroupEntity[]>;

  @Field(() => [ViewSortDTO], { nullable: true })
  @OneToMany(() => ViewSortEntity, (viewSort) => viewSort.workspace)
  viewSorts: Relation<ViewSortEntity[]>;

  @Field({
    deprecationReason:
      'No longer used for metadata cache invalidation, will be removed',
  })
  @Column({ default: 1 })
  metadataVersion: number;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', nullable: true, default: null })
  databaseSchema: string | null;

  @Field()
  @Column({ unique: true })
  subdomain: string;

  @Field(() => String, { nullable: true })
  @Column({ type: 'varchar', unique: true, nullable: true })
  customDomain: string | null;

  @Field()
  @Column({ default: true })
  isGoogleAuthEnabled: boolean;

  @Field()
  @Column({ default: false })
  isGoogleAuthBypassEnabled: boolean;

  @Field()
  @Column({ default: false })
  isTwoFactorAuthenticationEnforced: boolean;

  @Field()
  @Column({ default: true })
  isPasswordAuthEnabled: boolean;

  @Field()
  @Column({ default: false })
  isPasswordAuthBypassEnabled: boolean;

  @Field()
  @Column({ default: true })
  isMicrosoftAuthEnabled: boolean;

  @Field()
  @Column({ default: false })
  isMicrosoftAuthBypassEnabled: boolean;

  @Field()
  @Column({ default: false })
  isCustomDomainEnabled: boolean;

  // TODO(@neo773): remove this column and field once isInternalImportEnabled is copied again and read from its own column
  @Field({ deprecationReason: 'Use isInternalImportEnabled' })
  @Column({ default: false })
  isInternalMessagesImportEnabled: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_IS_INTERNAL_IMPORT_ENABLED_TO_WORKSPACE_UPGRADE_COMMAND_NAME,
  })
  @Column({ default: false })
  isInternalImportEnabled: boolean;

  @Field(() => [String], { nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.43.0_AddWorkspaceAllowedIframeOriginsFastInstanceCommand_1790232481570',
  })
  @WasRenamedInUpgrade([
    {
      previousName: 'allowedIframeOrigins',
      upgradeCommandName:
        '2.55.0_RenameWorkspaceAllowedIframeOriginsToAllowedEmbeddingOriginsFastInstanceCommand_1793371022971',
    },
  ])
  @Column({ type: 'varchar', array: true, default: '{}' })
  allowedEmbeddingOrigins: string[];

  @Field(() => [IframeMediaPermissionDTO], { nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.55.0_AddWorkspaceIframeMediaPermissionsFastInstanceCommand_1793371022948',
  })
  @Column({ type: 'jsonb', default: [] })
  iframeMediaPermissions: IframeMediaPermission[];

  @Field(() => [String], { nullable: true })
  @Column({
    type: 'varchar',
    array: true,
    nullable: true,
    default: '{email,profilePicture,firstName,lastName}',
  })
  editableProfileFields: string[] | null;

  // TODO: set as non nullable
  @Column({ nullable: true, type: 'uuid' })
  defaultRoleId: string | null;

  @Field(() => RoleDTO, { nullable: true })
  defaultRole: RoleDTO | null;

  @Field(() => AiModelTierEnum, { nullable: false })
  @Column({
    type: 'varchar',
    nullable: false,
    default: DEFAULT_AI_CHAT_MODEL_TIER,
  })
  aiChatModelTier: AiModelTier;

  @Field(() => AiModelTierEnum, { nullable: false })
  @Column({
    type: 'varchar',
    nullable: false,
    default: DEFAULT_AI_AGENT_MODEL_TIER,
  })
  aiAgentModelTier: AiModelTier;

  @Field(() => Boolean, { nullable: false })
  @Column({ type: 'boolean', nullable: false, default: true })
  isAutoModelSelectionEnabled: boolean;

  // only read while auto selection is off; kept when it is re-enabled so turning it off again restores the pins
  @Field(() => GraphQLJSON, { nullable: false })
  @Column({ type: 'jsonb', nullable: false, default: {} })
  aiModelIdByTier: Partial<Record<AiModelTier, string>>;

  // model a Classify step uses when it names none; null means whatever the instance offers, so a workspace
  // picks up an evaluation provider once one is configured
  @Field(() => String, { nullable: true })
  @Column({ type: 'text', nullable: true })
  aiEvaluationModelId: string | null;

  @Field(() => AiChatAssistantMode)
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_WORKSPACE_CHAT_ASSISTANT_MODES_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'varchar',
    nullable: false,
    default: AiChatAssistantMode.MENTION_ONLY,
  })
  aiChatDirectMessageAssistantMode: AiChatAssistantMode;

  @Field(() => AiChatAssistantMode)
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_WORKSPACE_CHAT_ASSISTANT_MODES_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'varchar',
    nullable: false,
    default: AiChatAssistantMode.AUTOMATIC,
  })
  aiChatInboxAssistantMode: AiChatAssistantMode;

  @Field(() => AiChatAssistantProfileDTO)
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_WORKSPACE_ASSISTANT_PROFILE_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'jsonb',
    nullable: false,
    default: DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
  })
  aiChatAssistantProfile: AiChatAssistantProfile;

  @Field(() => String, { nullable: true })
  @Column({ type: 'text', nullable: true })
  aiAdditionalInstructions: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_AI_DATA_POLICY_TO_WORKSPACE_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'jsonb', nullable: false, default: NO_AI_DATA_POLICY })
  aiDataPolicy: AiDataPolicy;

  @Column({ nullable: false, type: 'uuid' })
  workspaceCustomApplicationId: string;

  @Field(() => ApplicationDTO, { nullable: true })
  @ManyToOne(() => ApplicationEntity, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'workspaceCustomApplicationId' })
  workspaceCustomApplication: Relation<ApplicationEntity>;

  @OneToMany(() => ApplicationEntity, (application) => application.workspace, {
    onDelete: 'CASCADE',
  })
  applications: Relation<Application[]>;
}
