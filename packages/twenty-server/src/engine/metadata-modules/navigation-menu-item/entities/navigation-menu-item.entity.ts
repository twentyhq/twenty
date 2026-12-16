import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  type BuiltInSectionKey,
  type NativePageKey,
} from 'twenty-shared/types';

import { ADD_AGENT_CHAT_CHANNEL_NAVIGATION_MENU_ITEM_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-51/add-agent-chat-channel-navigation-menu-item-upgrade-command-name.constant';
import { ADD_NATIVE_PAGE_NAVIGATION_MENU_ITEM_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-56/add-native-page-navigation-menu-item-upgrade-command-name.constant';
import { ADD_WORKFLOW_AND_AGENT_NAVIGATION_MENU_ITEMS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-58/add-workflow-and-agent-navigation-menu-items-upgrade-command-name.constant';
import { RENAME_NAVIGATION_MENU_ITEM_FOLDER_ID_TO_PARENT_ID_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-60/rename-navigation-menu-item-folder-id-to-parent-id-upgrade-command-name.constant';
import { ADD_NAVIGATION_MENU_ITEM_BUILT_IN_SECTION_KEY_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-61/add-navigation-menu-item-built-in-section-key-upgrade-command-name.constant';
import { ADD_NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-65/add-navigation-menu-item-visible-item-limit-upgrade-command-name.constant';
import { ADD_NAVIGATION_MENU_ITEM_OVERRIDABLE_ENTITY_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-61/add-navigation-menu-item-overridable-entity-upgrade-command-name.constant';
import { ADD_CONDITIONAL_AVAILABILITY_TO_NAVIGATION_MENU_ITEM_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-69/add-conditional-availability-to-navigation-menu-item-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WasRenamedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-renamed-in-upgrade.decorator';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { PageLayoutEntity } from 'src/engine/metadata-modules/page-layout/entities/page-layout.entity';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';

export type NavigationMenuItemOverrides = {
  isActive?: boolean;
  conditionalAvailability?: ConditionalEvaluationNode | null;
};

@Entity({ name: 'navigationMenuItem', schema: 'core' })
@Index('IDX_NAVIGATION_MENU_ITEM_APPLICATION_ID', ['applicationId'])
@Index(
  'IDX_NAVIGATION_MENU_ITEM_TARGET_OBJECT_METADATA_ID',
  ['targetObjectMetadataId'],
  { where: '"targetObjectMetadataId" IS NOT NULL' },
)
@Index('IDX_NAVIGATION_MENU_ITEM_USER_WORKSPACE_ID_WORKSPACE_ID', [
  'userWorkspaceId',
  'workspaceId',
])
@Index('IDX_NAVIGATION_MENU_ITEM_TARGET_RECORD_OBJ_METADATA_WS_ID', [
  'targetRecordId',
  'targetObjectMetadataId',
  'workspaceId',
])
@Index('IDX_NAVIGATION_MENU_ITEM_PARENT_ID_WORKSPACE_ID', [
  'parentId',
  'workspaceId',
])
@Index('IDX_NAVIGATION_MENU_ITEM_VIEW_ID_WORKSPACE_ID', [
  'viewId',
  'workspaceId',
])
@Index('IDX_NAVIGATION_MENU_ITEM_PAGE_LAYOUT_ID_WORKSPACE_ID', [
  'pageLayoutId',
  'workspaceId',
])
@Index('IDX_NAVIGATION_MENU_ITEM_AGENT_CHAT_CHANNEL_ID_WORKSPACE_ID', [
  'agentChatChannelId',
  'workspaceId',
])
@Index('IDX_NAVIGATION_MENU_ITEM_WORKFLOW_ID_WORKSPACE_ID', [
  'workflowId',
  'workspaceId',
])
@Index('IDX_NAVIGATION_MENU_ITEM_AGENT_ID_WORKSPACE_ID', [
  'agentId',
  'workspaceId',
])
@Check(
  'CHK_navigation_menu_item_type_fields',
  `("type" = 'FOLDER')
  OR ("type" = 'OBJECT' AND "targetObjectMetadataId" IS NOT NULL)
  OR ("type" = 'VIEW' AND "viewId" IS NOT NULL)
  OR ("type" = 'RECORD' AND "targetRecordId" IS NOT NULL AND "targetObjectMetadataId" IS NOT NULL)
  OR ("type" = 'LINK' AND "link" IS NOT NULL)
  OR ("type" = 'PAGE_LAYOUT' AND "pageLayoutId" IS NOT NULL)
  OR ("type" = 'AGENT_CHAT_CHANNEL' AND "agentChatChannelId" IS NOT NULL)
  OR ("type" = 'NATIVE_PAGE' AND "nativePageKey" IS NOT NULL)
  OR ("type" = 'WORKFLOW' AND "workflowId" IS NOT NULL)
  OR ("type" = 'AGENT' AND "agentId" IS NOT NULL)
  OR ("type" = 'TAB')
  OR ("type" = 'SECTION')`,
)
export class NavigationMenuItemEntity
  extends OverridableEntity<NavigationMenuItemOverrides>
  implements Required<NavigationMenuItemEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => UserWorkspaceEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'userWorkspaceId' })
  userWorkspace: Relation<UserWorkspaceEntity> | null;

  @Column({ nullable: true, type: 'uuid' })
  userWorkspaceId: string | null;

  @Column({ nullable: true, type: 'uuid' })
  targetRecordId: string | null;

  @Column({ nullable: true, type: 'uuid' })
  targetObjectMetadataId: string | null;

  @Column({ nullable: true, type: 'uuid' })
  viewId: string | null;

  @ManyToOne(() => ViewEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'viewId' })
  view: Relation<ViewEntity> | null;

  @ManyToOne(() => ObjectMetadataEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'targetObjectMetadataId' })
  targetObjectMetadata: Relation<ObjectMetadataEntity> | null;

  @Column({
    nullable: false,
    type: 'enum',
    enum: Object.values(NavigationMenuItemType).filter(
      (type) => type !== NavigationMenuItemType.INBOX_CHANNEL,
    ),
  })
  type: NavigationMenuItemType;

  @Column({ nullable: true, type: 'text' })
  name: string | null;

  @Column({ nullable: true, type: 'text' })
  link: string | null;

  @Column({ nullable: true, type: 'text' })
  icon: string | null;

  @Column({ nullable: true, type: 'text' })
  color: string | null;

  @ManyToOne(() => NavigationMenuItemEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'parentId' })
  parent: Relation<NavigationMenuItemEntity> | null;

  @WasRenamedInUpgrade([
    {
      previousName: 'folderId',
      upgradeCommandName:
        RENAME_NAVIGATION_MENU_ITEM_FOLDER_ID_TO_PARENT_ID_UPGRADE_COMMAND_NAME,
    },
  ])
  @Column({ nullable: true, type: 'uuid' })
  parentId: string | null;

  @ManyToOne(() => PageLayoutEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'pageLayoutId' })
  pageLayout: Relation<PageLayoutEntity> | null;

  @Column({ nullable: true, type: 'uuid' })
  pageLayoutId: string | null;

  @ManyToOne(() => InboxChannelEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'agentChatChannelId' })
  inboxChannel: Relation<InboxChannelEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_AGENT_CHAT_CHANNEL_NAVIGATION_MENU_ITEM_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  agentChatChannelId: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_NATIVE_PAGE_NAVIGATION_MENU_ITEM_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'text' })
  nativePageKey: NativePageKey | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_NAVIGATION_MENU_ITEM_BUILT_IN_SECTION_KEY_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'text' })
  builtInSectionKey: BuiltInSectionKey | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'integer' })
  visibleItemLimit: number | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_CONDITIONAL_AVAILABILITY_TO_NAVIGATION_MENU_ITEM_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'jsonb', nullable: true })
  conditionalAvailability: JsonbProperty<ConditionalEvaluationNode | null>;

  @ManyToOne(() => WorkflowEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'workflowId' })
  workflow: Relation<WorkflowEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_WORKFLOW_AND_AGENT_NAVIGATION_MENU_ITEMS_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  workflowId: string | null;

  @ManyToOne(() => AgentEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'agentId' })
  agent: Relation<AgentEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_WORKFLOW_AND_AGENT_NAVIGATION_MENU_ITEMS_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  agentId: string | null;

  @Column({ nullable: false, type: 'double precision' })
  position: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

WasIntroducedInUpgrade({
  upgradeCommandName:
    ADD_NAVIGATION_MENU_ITEM_OVERRIDABLE_ENTITY_UPGRADE_COMMAND_NAME,
})(NavigationMenuItemEntity.prototype, 'overrides');
WasIntroducedInUpgrade({
  upgradeCommandName:
    ADD_NAVIGATION_MENU_ITEM_OVERRIDABLE_ENTITY_UPGRADE_COMMAND_NAME,
})(NavigationMenuItemEntity.prototype, 'isActive');
