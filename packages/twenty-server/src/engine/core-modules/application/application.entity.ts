import { Field, ObjectType } from '@nestjs/graphql';

import {
  type ApplicationBilling,
  type ApplicationBillingPrice,
  type ApplicationCapability,
} from 'twenty-shared/application';
import { type IframeMediaPermission } from 'twenty-shared/types';
import {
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

import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationState } from 'src/engine/core-modules/application/enums/application-state.enum';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { ApplicationVariableEntity } from 'src/engine/core-modules/application/application-variable/application-variable.entity';
import { PublicDomainEntity } from 'src/engine/core-modules/public-domain/public-domain.entity';
import { ADD_APPLICATION_BILLING_COLUMNS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-75/add-application-billing-columns-upgrade-command-name.constant';
import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';
import { ADD_ACCEPTED_BILLING_PRICES_TO_APPLICATION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-61/add-accepted-billing-prices-to-application-upgrade-command-name.constant';
import { ADD_HEALTH_CHECK_TO_APPLICATION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-42/add-health-check-to-application-upgrade-command-name.constant';
import { ENABLE_USER_HEALTH_CHECK_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-55/enable-user-health-check-upgrade-command-name.constant';
import { ADD_REQUESTED_ROLE_ID_TO_APPLICATION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-60/add-requested-role-id-to-application-upgrade-command-name.constant';
import { ADD_APPLICATION_LOGIC_FUNCTION_EXTERNAL_DEPENDENCIES_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-application-logic-function-external-dependencies-upgrade-command-name.constant';
import { ADD_APPLICATION_ALLOWED_OUTBOUND_HOSTS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/add-application-allowed-outbound-hosts-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { type WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { CommandMenuItemEntity } from 'src/engine/metadata-modules/command-menu-item/entities/command-menu-item.entity';
import { SettingsMenuItemEntity } from 'src/engine/metadata-modules/settings-menu-item/entities/settings-menu-item.entity';
import { FrontComponentEntity } from 'src/engine/metadata-modules/front-component/entities/front-component.entity';
import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { RoleDTO } from 'src/engine/metadata-modules/role/dtos/role.dto';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

@Entity({ name: 'application', schema: 'core' })
@ObjectType('Application')
@Index('IDX_APPLICATION_WORKSPACE_ID', ['workspaceId'])
@Index(
  'IDX_APPLICATION_UNIVERSAL_IDENTIFIER_WORKSPACE_ID_UNIQUE',
  ['universalIdentifier', 'workspaceId'],
  {
    unique: true,
    where: '"deletedAt" IS NULL AND "universalIdentifier" IS NOT NULL',
  },
)
export class ApplicationEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'uuid' })
  universalIdentifier: string;

  @Column({ nullable: false, type: 'text' })
  name: string;

  @Column({ nullable: true, type: 'text' })
  description: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.2.0_AddLogoToApplicationFastInstanceCommand_1777539664664',
  })
  logo: string | null;

  @Column({ nullable: true, type: 'uuid' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddLogoFileIdToApplicationFastInstanceCommand_1783062755137',
  })
  logoFileId: string | null;

  @OneToOne(() => FileEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'logoFileId' })
  logoFile: Relation<FileEntity> | null;

  // TODO should not be nullable
  @Column({ nullable: true, type: 'text' })
  version: string | null;

  @Column({ type: 'text', default: ApplicationRegistrationSourceType.LOCAL })
  sourceType: ApplicationRegistrationSourceType;

  @Column({
    nullable: false,
    type: 'text',
    default: ApplicationState.INSTALLED,
  })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.38.0_AddStateToApplicationFastInstanceCommand_1788260646460',
  })
  state: ApplicationState;

  @Column({ nullable: false, type: 'text' })
  sourcePath: string;

  @Column({ nullable: true, type: 'text' })
  packageJsonChecksum: string | null;

  @Column({ nullable: true, type: 'uuid' })
  packageJsonFileId: string | null;

  @OneToOne(() => FileEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'packageJsonFileId' })
  packageJsonFile: Relation<FileEntity> | null;

  @Column({ nullable: true, type: 'text' })
  yarnLockChecksum: string | null;

  @Column({ nullable: true, type: 'uuid' })
  yarnLockFileId: string | null;

  @OneToOne(() => FileEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'yarnLockFileId' })
  yarnLockFile: Relation<FileEntity> | null;

  @Column({ type: 'jsonb', nullable: false, default: {} })
  availablePackages: Record<string, string>;

  @Column({ type: 'jsonb', nullable: false, default: {} })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.38.0_AddBillingToApplicationFastInstanceCommand_1788340843000',
  })
  billing: ApplicationBilling;

  @Column({ type: 'jsonb', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_ACCEPTED_BILLING_PRICES_TO_APPLICATION_UPGRADE_COMMAND_NAME,
  })
  acceptedBillingPrices: ApplicationBillingPrice[] | null;

  @Column({ type: 'jsonb', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_APPLICATION_BILLING_COLUMNS_UPGRADE_COMMAND_NAME,
  })
  acceptedBillingOperationAmounts: Record<
    string,
    ApplicationBillingOperationAmount
  > | null;

  @Column({ type: 'varchar', array: true, nullable: false, default: '{}' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.42.0_AddApplicationGrantedCapabilitiesFastInstanceCommand_1790088525621',
  })
  grantedCapabilities: ApplicationCapability[];

  @Column({ type: 'jsonb', nullable: false, default: [] })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.56.0_AddApplicationGrantedIframeMediaPermissionsFastInstanceCommand_1793700975254',
  })
  grantedIframeMediaPermissions: IframeMediaPermission[];

  // Null leaves outbound traffic unrestricted, for apps that declare no hosts.
  @Column({ type: 'jsonb', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_APPLICATION_ALLOWED_OUTBOUND_HOSTS_UPGRADE_COMMAND_NAME,
  })
  allowedOutboundHosts: string[] | null;

  // Null installs every dependency of the app next to its logic functions.
  @Column({ type: 'jsonb', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_APPLICATION_LOGIC_FUNCTION_EXTERNAL_DEPENDENCIES_UPGRADE_COMMAND_NAME,
  })
  logicFunctionExternalDependencies: string[] | null;

  @Column({ nullable: true, type: 'uuid' })
  logicFunctionLayerId: string | null;

  // Replaced by requestedRoleId; kept mapped for the upgrade commands up to 2.60 that use it
  @Column({ nullable: true, type: 'uuid' })
  defaultRoleId: WasRemovedInUpgrade<string | null>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_REQUESTED_ROLE_ID_TO_APPLICATION_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  requestedRoleId: string | null;

  @Field(() => RoleDTO, { nullable: true })
  defaultRole: RoleDTO | null;

  @Column({ nullable: true, type: 'uuid' })
  settingsCustomTabFrontComponentId: string | null;

  @Column({ nullable: true, type: 'uuid' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.32.0_AddUninstallLogicFunctionIdToApplicationFastInstanceCommand_1786959731000',
  })
  uninstallLogicFunctionId: string | null;

  @Column({ nullable: true, type: 'timestamptz' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.33.0_AddUninstallHookCompletedForRequestedAtToApplicationFastInstanceCommand_1787151824000',
  })
  uninstallHookCompletedForRequestedAt: Date | null;

  @Column({ nullable: true, type: 'uuid' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.70.0_AddPermissionsApprovalLogicFunctionIdToApplicationFastInstanceCommand_1796645936619',
  })
  permissionsApprovalLogicFunctionId: string | null;

  @Column({ nullable: true, type: 'uuid' })
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_HEALTH_CHECK_TO_APPLICATION_UPGRADE_COMMAND_NAME,
  })
  healthCheckLogicFunctionId: string | null;

  @Column({ nullable: false, type: 'boolean', default: false })
  @WasIntroducedInUpgrade({
    upgradeCommandName: ENABLE_USER_HEALTH_CHECK_UPGRADE_COMMAND_NAME,
  })
  isUserHealthCheckEnabled: boolean;

  @Column({ nullable: false, type: 'boolean', default: true })
  canBeUninstalled: boolean;

  @Column({ nullable: false, type: 'boolean', default: false })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.23.0_AddAutoUpgradeToApplicationFastInstanceCommand_1784297307235',
  })
  autoUpgrade: boolean;

  @Column({ nullable: false, type: 'boolean', default: false })
  isSdkLayerStale: boolean;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.23.0_AddSdkClientCoreChecksumToApplicationFastInstanceCommand_1784625638000',
  })
  sdkClientCoreChecksum: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.31.0_AddFrontComponentSharedDependenciesToApplicationFastInstanceCommand_1786529082690',
  })
  frontComponentSharedDependenciesChecksum: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.31.0_AddFrontComponentSharedDependenciesToApplicationFastInstanceCommand_1786529082690',
  })
  frontComponentSharedDependenciesBuiltPath: string | null;

  @Column({ nullable: true, type: 'uuid' })
  applicationRegistrationId: string | null;

  @ManyToOne(() => ApplicationRegistrationEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'applicationRegistrationId' })
  applicationRegistration: Relation<ApplicationRegistrationEntity> | null;

  @Column({ nullable: true, type: 'uuid' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.16.0_AddPrimaryPublicDomainToApplicationFastInstanceCommand_1782281874768',
  })
  primaryPublicDomainId: string | null;

  @ManyToOne(() => PublicDomainEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'primaryPublicDomainId' })
  primaryPublicDomain: Relation<PublicDomainEntity> | null;

  @OneToMany(
    () => PublicDomainEntity,
    (publicDomain) => publicDomain.application,
    {
      onDelete: 'SET NULL',
    },
  )
  publicDomains: Relation<PublicDomainEntity[]>;

  @OneToMany(() => AgentEntity, (agent) => agent.application, {
    onDelete: 'CASCADE',
  })
  agents: Relation<AgentEntity[]>;

  @OneToMany(
    () => LogicFunctionEntity,
    (logicFunction) => logicFunction.application,
    {
      onDelete: 'CASCADE',
    },
  )
  logicFunctions: Relation<LogicFunctionEntity[]>;

  @OneToMany(() => ObjectMetadataEntity, (object) => object.application, {
    onDelete: 'CASCADE',
  })
  objects: Relation<ObjectMetadataEntity[]>;

  @OneToMany(
    () => FrontComponentEntity,
    (frontComponent) => frontComponent.application,
    {
      onDelete: 'CASCADE',
    },
  )
  frontComponents: Relation<FrontComponentEntity[]>;

  @OneToMany(
    () => CommandMenuItemEntity,
    (commandMenuItem) => commandMenuItem.application,
    {
      onDelete: 'CASCADE',
    },
  )
  commandMenuItems: Relation<CommandMenuItemEntity[]>;

  @OneToMany(
    () => SettingsMenuItemEntity,
    (settingsMenuItem) => settingsMenuItem.application,
    {
      onDelete: 'CASCADE',
    },
  )
  settingsMenuItems: Relation<SettingsMenuItemEntity[]>;

  @OneToMany(
    () => ApplicationVariableEntity,
    (applicationVariable) => applicationVariable.application,
    {
      onDelete: 'CASCADE',
    },
  )
  applicationVariables: Relation<ApplicationVariableEntity[]>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
