import { ADD_APPLICATION_WORKFLOW_SIDE_EFFECTS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-45/add-application-workflow-side-effects-upgrade-command-name.constant';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_JOB_CONFIG_TO_WORKFLOW_AND_LOGIC_FUNCTION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-58/add-job-config-to-workflow-and-logic-function-upgrade-command-name.constant';
import { DROP_JOB_CONFIG_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-61/drop-job-config-upgrade-command-name.constant';
import { ADD_IS_SYSTEM_TO_AGENT_AND_WORKFLOW_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-46/add-is-system-to-agent-and-workflow-upgrade-command-name.constant';
import { CREATE_WORKFLOW_CORE_TABLE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-20/create-workflow-core-table-upgrade-command-name.constant';
import { ADD_WORKSPACE_WORKFLOW_ID_TO_WORKFLOW_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-41/add-workspace-workflow-id-to-workflow-upgrade-command-name.constant';
import { ADD_CORE_VERSION_POINTERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-41/add-core-version-pointers-upgrade-command-name.constant';
import { ADD_WORKFLOW_VISIBILITY_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-42/add-workflow-visibility-upgrade-command-name.constant';
import { ADD_WORKFLOW_IS_PRIVATE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-62/add-workflow-is-private-upgrade-command-name.constant';
import { DROP_LEGACY_WORKFLOW_VERSION_ID_COLUMNS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-64/drop-legacy-workflow-version-id-columns-upgrade-command-name.constant';
import { DROP_WORKFLOW_VISIBILITY_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-64/drop-workflow-visibility-upgrade-command-name.constant';
import { ADD_RUN_AS_TO_WORKFLOW_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-75/add-run-as-to-workflow-upgrade-command-name.constant';
import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type MessageQueueJobConfig } from 'src/engine/core-modules/message-queue/types/message-queue-job-config.type';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { NavigationMenuItemEntity } from 'src/engine/metadata-modules/navigation-menu-item/entities/navigation-menu-item.entity';
import { SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';

@Entity({ name: 'workflow', schema: 'core' })
@WasIntroducedInUpgrade({
  upgradeCommandName: CREATE_WORKFLOW_CORE_TABLE_UPGRADE_COMMAND_NAME,
})
@Index('IDX_WORKFLOW_WORKSPACE_ID', ['workspaceId'])
@Index('IDX_WORKFLOW_APPLICATION_ID', ['applicationId'])
@Index('IDX_WORKFLOW_IS_PRIVATE_CREATED_BY', [
  'workspaceId',
  'isPrivate',
  'createdByUserWorkspaceId',
])
export class WorkflowEntity extends SyncableEntity implements PrivatableEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', nullable: true })
  name: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_APPLICATION_WORKFLOW_SIDE_EFFECTS_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'text', nullable: true })
  versionDefinitionHash: string | null;

  @WasRemovedInUpgrade({
    upgradeCommandName:
      DROP_LEGACY_WORKFLOW_VERSION_ID_COLUMNS_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'uuid', nullable: true })
  lastPublishedVersionId: WasRemovedInUpgrade<string | null>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_WORKSPACE_WORKFLOW_ID_TO_WORKFLOW_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'uuid', nullable: true })
  workspaceWorkflowId: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_CORE_VERSION_POINTERS_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'uuid', nullable: true })
  lastPublishedCoreWorkflowVersionId: string | null;

  // Enforced where ids resolve (CoreWorkflowAccessService), so a private workflow's versions and steps are unreachable too.
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_WORKFLOW_IS_PRIVATE_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'boolean', nullable: false, default: false })
  isPrivate: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_WORKFLOW_VISIBILITY_UPGRADE_COMMAND_NAME,
  })
  @WasRemovedInUpgrade({
    upgradeCommandName: DROP_WORKFLOW_VISIBILITY_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'varchar',
    nullable: true,
    select: false,
    insert: false,
    update: false,
  })
  visibility: WasRemovedInUpgrade<'PRIVATE' | 'WORKSPACE' | null>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_IS_SYSTEM_TO_AGENT_AND_WORKFLOW_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'boolean', nullable: false, default: false })
  isSystem: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_JOB_CONFIG_TO_WORKFLOW_AND_LOGIC_FUNCTION_UPGRADE_COMMAND_NAME,
  })
  @WasRemovedInUpgrade({
    upgradeCommandName: DROP_JOB_CONFIG_UPGRADE_COMMAND_NAME,
  })
  // Unused since 2.60. Servers still on 2.59 select it during an upgrade, so the drop waits for 2.61.
  @Column({
    type: 'jsonb',
    nullable: false,
    default: { limiter: { max: 100, durationMs: 60_000 } },
  })
  jobConfig: WasRemovedInUpgrade<JsonbProperty<MessageQueueJobConfig>>;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_WORKFLOW_VISIBILITY_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'uuid', nullable: true })
  createdByUserWorkspaceId: string | null;

  @ManyToOne(() => UserWorkspaceEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({
    name: 'createdByUserWorkspaceId',
    foreignKeyConstraintName: 'FK_WORKFLOW_CREATED_BY_USER_WORKSPACE',
  })
  createdBy: Relation<UserWorkspaceEntity> | null;

  // Who its automatic runs act as; written since 2.75, not read yet as older servers still leave it empty
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_RUN_AS_TO_WORKFLOW_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'jsonb', nullable: true })
  runAs: JsonbProperty<RunAuthority> | null;

  @OneToMany(
    () => NavigationMenuItemEntity,
    (navigationMenuItem: NavigationMenuItemEntity) =>
      navigationMenuItem.workflow,
  )
  navigationMenuItems: Relation<NavigationMenuItemEntity[]>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
