import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_CAN_CREATE_PERMISSIONS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-57/add-can-create-permissions-upgrade-command-name.constant';
import { ADD_IS_SYSTEM_SIDE_EFFECT_TO_ROLE_AND_ROLE_TARGET_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-60/add-is-system-side-effect-to-role-and-role-target-upgrade-command-name.constant';
import { ADD_APPLICATION_ROLE_TARGET_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-56/add-application-role-target-upgrade-command-name.constant';
import { ADD_AGENT_CHAT_CHANNEL_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-51/add-agent-chat-channel-upgrade-command-name.constant';
import { ADD_ROLE_APPLICATION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-role-application-upgrade-command-name.constant';
import { RENAME_ROLE_CAN_ACCESS_ALL_INBOX_CHANNELS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/rename-role-can-access-all-inbox-channels-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { type WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { WasRenamedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-renamed-in-upgrade.decorator';
import { FieldPermissionEntity } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.entity';
import { InboxChannelRoleEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel-role.entity';
import { ObjectPermissionEntity } from 'src/engine/metadata-modules/object-permission/object-permission.entity';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { RolePermissionFlagEntity } from 'src/engine/metadata-modules/role-permission-flag/role-permission-flag.entity';
import { RoleTargetEntity } from 'src/engine/metadata-modules/role-target/role-target.entity';
import { RowLevelPermissionPredicateGroupEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-predicate-group.entity';
import { RowLevelPermissionRuleEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-rule.entity';
import { RowLevelPermissionPredicateEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-predicate.entity';
import { SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';

@Entity('role')
@Unique('IDX_ROLE_LABEL_WORKSPACE_ID_UNIQUE', ['label', 'workspaceId'])
export class RoleEntity extends SyncableEntity implements Required<RoleEntity> {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false })
  label: string;

  @Column({ nullable: false, default: false })
  canUpdateAllSettings: boolean;

  @Column({ nullable: false, default: false })
  canAccessAllTools: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_AGENT_CHAT_CHANNEL_UPGRADE_COMMAND_NAME,
  })
  @WasRenamedInUpgrade([
    {
      previousName: 'canAccessAllAgentChatChannels',
      upgradeCommandName:
        RENAME_ROLE_CAN_ACCESS_ALL_INBOX_CHANNELS_UPGRADE_COMMAND_NAME,
    },
  ])
  @Column({ nullable: false, default: false })
  canAccessAllInboxChannels: boolean;

  @Column({
    type: 'boolean',
    nullable: false,
    default: false,
    select: false,
    insert: false,
    update: false,
  })
  canAccessAllAgentChatChannels: WasRemovedInUpgrade<boolean>;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_ROLE_APPLICATION_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false })
  canAccessAllApplications: boolean;

  @Column({ nullable: false, default: false })
  canReadAllObjectRecords: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_CAN_CREATE_PERMISSIONS_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false })
  canCreateAllObjectRecords: boolean;

  @Column({ nullable: false, default: false })
  canUpdateAllObjectRecords: boolean;

  @Column({ nullable: false, default: false })
  canSoftDeleteAllObjectRecords: boolean;

  @Column({ nullable: false, default: false })
  canDestroyAllObjectRecords: boolean;

  @Column({ nullable: true, type: 'text' })
  description: string | null;

  @Column({ nullable: true, type: 'varchar' })
  icon: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Column({ nullable: false, default: true })
  isEditable: boolean;

  @Column({ nullable: false, default: true })
  canBeAssignedToUsers: boolean;

  @Column({ nullable: false, default: true })
  canBeAssignedToAgents: boolean;

  @Column({ nullable: false, default: true })
  canBeAssignedToApiKeys: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_APPLICATION_ROLE_TARGET_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false })
  canBeAssignedToApplications: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_IS_SYSTEM_SIDE_EFFECT_TO_ROLE_AND_ROLE_TARGET_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false })
  isSystemSideEffect: boolean;

  @OneToMany(
    () => RoleTargetEntity,
    (roleTargets: RoleTargetEntity) => roleTargets.role,
  )
  roleTargets: Relation<RoleTargetEntity[]>;

  @OneToMany(
    () => InboxChannelRoleEntity,
    (inboxChannelRole: InboxChannelRoleEntity) => inboxChannelRole.role,
  )
  agentChatChannelRoles: Relation<InboxChannelRoleEntity[]>;

  @OneToMany(
    () => ObjectPermissionEntity,
    (objectPermission: ObjectPermissionEntity) => objectPermission.role,
  )
  objectPermissions: Relation<ObjectPermissionEntity[]>;

  @OneToMany(
    () => RolePermissionFlagEntity,
    (rolePermissionFlag: RolePermissionFlagEntity) => rolePermissionFlag.role,
  )
  rolePermissionFlags: Relation<RolePermissionFlagEntity[]>;

  @OneToMany(
    () => RoleApplicationEntity,
    (roleApplication: RoleApplicationEntity) => roleApplication.role,
  )
  roleApplications: Relation<RoleApplicationEntity[]>;

  @OneToMany(
    () => FieldPermissionEntity,
    (fieldPermission: FieldPermissionEntity) => fieldPermission.role,
  )
  fieldPermissions: Relation<FieldPermissionEntity[]>;

  @OneToMany(
    () => RowLevelPermissionPredicateEntity,
    (rowLevelPermissionPredicate: RowLevelPermissionPredicateEntity) =>
      rowLevelPermissionPredicate.role,
  )
  rowLevelPermissionPredicates: Relation<RowLevelPermissionPredicateEntity[]>;

  @OneToMany(
    () => RowLevelPermissionPredicateGroupEntity,
    (
      rowLevelPermissionPredicateGroup: RowLevelPermissionPredicateGroupEntity,
    ) => rowLevelPermissionPredicateGroup.role,
  )
  rowLevelPermissionPredicateGroups: Relation<
    RowLevelPermissionPredicateGroupEntity[]
  >;

  @OneToMany(
    () => RowLevelPermissionRuleEntity,
    (rowLevelPermissionRule: RowLevelPermissionRuleEntity) =>
      rowLevelPermissionRule.role,
  )
  rowLevelPermissionRules: Relation<RowLevelPermissionRuleEntity[]>;
}
