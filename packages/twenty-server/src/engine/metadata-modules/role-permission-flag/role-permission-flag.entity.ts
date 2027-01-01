import { PermissionFlagType } from 'twenty-shared/constants';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_AGENT_ID_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/add-agent-id-to-role-permission-flag-upgrade-command-name.constant';
import { ADD_PAGE_LAYOUT_ID_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/add-page-layout-id-to-role-permission-flag-upgrade-command-name.constant';
import { ADD_VIEW_ID_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/add-view-id-to-role-permission-flag-upgrade-command-name.constant';
import { ADD_SCOPE_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-scope-to-role-permission-flag-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { WasRenamedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-renamed-in-upgrade.decorator';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { PageLayoutEntity } from 'src/engine/metadata-modules/page-layout/entities/page-layout.entity';
import { PermissionFlagEntity } from 'src/engine/metadata-modules/permission-flag/permission-flag.entity';
import { ROLE_PERMISSION_FLAG_SCOPES } from 'src/engine/metadata-modules/role-permission-flag/constants/role-permission-flag-scopes.constant';
import { type RolePermissionFlagScope } from 'src/engine/metadata-modules/role-permission-flag/types/role-permission-flag-scope.type';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';

@Entity('rolePermissionFlag')
@WasRenamedInUpgrade([
  {
    previousName: 'permissionFlag',
    upgradeCommandName:
      '2.6.0_RenamePermissionFlagToRolePermissionFlagFastInstanceCommand_1778235340020',
  },
])
@Index(
  'IDX_ROLE_PERMISSION_FLAG_ALL_ITEMS_UNIQUE',
  ['permissionFlagId', 'roleId'],
  { unique: true, where: `"scope" = 'ALL_ITEMS'` },
)
@Unique('IDX_ROLE_PERMISSION_FLAG_WORKFLOW_UNIQUE', [
  'permissionFlagId',
  'roleId',
  'workflowId',
])
@Unique('IDX_ROLE_PERMISSION_FLAG_INBOX_CHANNEL_UNIQUE', [
  'permissionFlagId',
  'roleId',
  'inboxChannelId',
])
@Unique('IDX_ROLE_PERMISSION_FLAG_AGENT_UNIQUE', [
  'permissionFlagId',
  'roleId',
  'agentId',
])
@Unique('IDX_ROLE_PERMISSION_FLAG_VIEW_UNIQUE', [
  'permissionFlagId',
  'roleId',
  'viewId',
])
@Unique('IDX_ROLE_PERMISSION_FLAG_PAGE_LAYOUT_UNIQUE', [
  'permissionFlagId',
  'roleId',
  'pageLayoutId',
])
@Index('IDX_ROLE_PERMISSION_FLAG_WORKFLOW_ID', ['workflowId'])
@Index('IDX_ROLE_PERMISSION_FLAG_INBOX_CHANNEL_ID', ['inboxChannelId'])
@Index('IDX_ROLE_PERMISSION_FLAG_AGENT_ID', ['agentId'])
@Index('IDX_ROLE_PERMISSION_FLAG_VIEW_ID', ['viewId'])
@Index('IDX_ROLE_PERMISSION_FLAG_PAGE_LAYOUT_ID', ['pageLayoutId'])
@Check(
  'CHK_role_permission_flag_scope_item',
  `(("workflowId" IS NOT NULL)::int + ("inboxChannelId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("viewId" IS NOT NULL)::int + ("pageLayoutId" IS NOT NULL)::int) = (CASE WHEN "scope" = 'ALL_ITEMS' THEN 0 ELSE 1 END)`,
)
@Index('IDX_ROLE_PERMISSION_FLAG_ROLE_ID', ['roleId'])
@Index('IDX_ROLE_PERMISSION_FLAG_PERMISSION_FLAG_ID', ['permissionFlagId'])
export class RolePermissionFlagEntity extends SyncableEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'uuid' })
  roleId: string;

  @ManyToOne(() => RoleEntity, (role) => role.rolePermissionFlags, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'roleId' })
  role: Relation<RoleEntity>;

  @WasRemovedInUpgrade({
    upgradeCommandName:
      '2.7.0_FinalizeRolePermissionFlagCutoverFastInstanceCommand_1779600000000',
  })
  @Column({ nullable: false, type: 'varchar' })
  flag: WasRemovedInUpgrade<PermissionFlagType>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.6.0_LinkRolePermissionFlagToPermissionFlagFastInstanceCommand_1778235340022',
  })
  @Column({ nullable: false, type: 'uuid' })
  permissionFlagId: string;

  @ManyToOne(
    () => PermissionFlagEntity,
    (permissionFlag) => permissionFlag.rolePermissionFlags,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'permissionFlagId' })
  permissionFlag: Relation<PermissionFlagEntity>;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_SCOPE_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME,
  })
  @Column({
    nullable: false,
    type: 'enum',
    enum: ROLE_PERMISSION_FLAG_SCOPES,
    default: 'ALL_ITEMS',
  })
  scope: RolePermissionFlagScope;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_SCOPE_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  workflowId: string | null;

  @ManyToOne(() => WorkflowEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({
    name: 'workflowId',
    foreignKeyConstraintName: 'FK_ROLE_PERMISSION_FLAG_WORKFLOW_ID',
  })
  workflow: Relation<WorkflowEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_SCOPE_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  inboxChannelId: string | null;

  @ManyToOne(() => InboxChannelEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({
    name: 'inboxChannelId',
    foreignKeyConstraintName: 'FK_ROLE_PERMISSION_FLAG_INBOX_CHANNEL_ID',
  })
  inboxChannel: Relation<InboxChannelEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_AGENT_ID_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  agentId: string | null;

  @ManyToOne(() => AgentEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({
    name: 'agentId',
    foreignKeyConstraintName: 'FK_ROLE_PERMISSION_FLAG_AGENT_ID',
  })
  agent: Relation<AgentEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_VIEW_ID_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  viewId: string | null;

  @ManyToOne(() => ViewEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({
    name: 'viewId',
    foreignKeyConstraintName: 'FK_ROLE_PERMISSION_FLAG_VIEW_ID',
  })
  view: Relation<ViewEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_PAGE_LAYOUT_ID_TO_ROLE_PERMISSION_FLAG_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  pageLayoutId: string | null;

  @ManyToOne(() => PageLayoutEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({
    name: 'pageLayoutId',
    foreignKeyConstraintName: 'FK_ROLE_PERMISSION_FLAG_PAGE_LAYOUT_ID',
  })
  pageLayout: Relation<PageLayoutEntity> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
