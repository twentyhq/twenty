import { InboxChannelRoleEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel-role.entity';
import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { WorkflowVersionEntity } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { type EntityTarget, type ObjectLiteral } from 'typeorm';

import { ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { MessagingProviderEntity } from 'src/engine/metadata-modules/messaging-provider/entities/messaging-provider.entity';
import { TriggerEntity } from 'src/engine/metadata-modules/trigger/entities/trigger.entity';
import { EventMetadataEntity } from 'src/engine/metadata-modules/event-metadata/entities/event-metadata.entity';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { ApplicationVariableEntity } from 'src/engine/core-modules/application/application-variable/application-variable.entity';
import { CommandMenuItemEntity } from 'src/engine/metadata-modules/command-menu-item/entities/command-menu-item.entity';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { FrontComponentEntity } from 'src/engine/metadata-modules/front-component/entities/front-component.entity';
import { IndexMetadataEntity } from 'src/engine/metadata-modules/index-metadata/index-metadata.entity';
import { McpServerEntity } from 'src/engine/metadata-modules/mcp-server/entities/mcp-server.entity';
import { WebhookEntity } from 'src/engine/metadata-modules/webhook/entities/webhook.entity';
import { NavigationMenuItemEntity } from 'src/engine/metadata-modules/navigation-menu-item/entities/navigation-menu-item.entity';
import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { FieldPermissionEntity } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.entity';
import { ObjectPermissionEntity } from 'src/engine/metadata-modules/object-permission/object-permission.entity';
import { PageLayoutTabEntity } from 'src/engine/metadata-modules/page-layout-tab/entities/page-layout-tab.entity';
import { PageLayoutFilterEntity } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { PageLayoutFilterBindingEntity } from 'src/engine/metadata-modules/page-layout-filter-binding/entities/page-layout-filter-binding.entity';
import { PageLayoutWidgetEntity } from 'src/engine/metadata-modules/page-layout-widget/entities/page-layout-widget.entity';
import { PageLayoutEntity } from 'src/engine/metadata-modules/page-layout/entities/page-layout.entity';
import { PermissionFlagEntity } from 'src/engine/metadata-modules/permission-flag/permission-flag.entity';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { RolePermissionFlagEntity } from 'src/engine/metadata-modules/role-permission-flag/role-permission-flag.entity';
import { RoleTargetEntity } from 'src/engine/metadata-modules/role-target/role-target.entity';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { RowLevelPermissionPredicateGroupEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-predicate-group.entity';
import { RowLevelPermissionRuleEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-rule.entity';
import { RowLevelPermissionPredicateEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-predicate.entity';
import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { SkillEntity } from 'src/engine/metadata-modules/skill/entities/skill.entity';
import { ViewFieldGroupEntity } from 'src/engine/metadata-modules/view-field-group/entities/view-field-group.entity';
import { ViewFieldEntity } from 'src/engine/metadata-modules/view-field/entities/view-field.entity';
import { ViewFilterGroupEntity } from 'src/engine/metadata-modules/view-filter-group/entities/view-filter-group.entity';
import { ViewFilterEntity } from 'src/engine/metadata-modules/view-filter/entities/view-filter.entity';
import { ViewGroupEntity } from 'src/engine/metadata-modules/view-group/entities/view-group.entity';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { ViewSortEntity } from 'src/engine/metadata-modules/view-sort/entities/view-sort.entity';
import { SearchFieldMetadataEntity } from 'src/engine/metadata-modules/search-field-metadata/search-field-metadata.entity';
import { FieldMetadataOptionEntity } from 'src/engine/metadata-modules/field-metadata-option/entities/field-metadata-option.entity';
import { RelatedRecordPathEntity } from 'src/engine/metadata-modules/related-record-path/entities/related-record-path.entity';
import { ValidationRuleEntity } from 'src/engine/metadata-modules/validation-rule/entities/validation-rule.entity';
import { TimelineActivityTypeEntity } from 'src/engine/metadata-modules/timeline-activity-type/entities/timeline-activity-type.entity';
import { SettingsMenuItemEntity } from 'src/engine/metadata-modules/settings-menu-item/entities/settings-menu-item.entity';

export const ALL_METADATA_ENTITY_BY_METADATA_NAME = {
  viewField: ViewFieldEntity,
  viewFieldGroup: ViewFieldGroupEntity,
  viewFilter: ViewFilterEntity,
  viewGroup: ViewGroupEntity,
  viewFilterGroup: ViewFilterGroupEntity,
  roleTarget: RoleTargetEntity,
  rowLevelPermissionPredicate: RowLevelPermissionPredicateEntity,
  pageLayoutWidget: PageLayoutWidgetEntity,
  rowLevelPermissionPredicateGroup: RowLevelPermissionPredicateGroupEntity,
  rowLevelPermissionRule: RowLevelPermissionRuleEntity,
  view: ViewEntity,
  index: IndexMetadataEntity,
  pageLayoutTab: PageLayoutTabEntity,
  pageLayoutFilter: PageLayoutFilterEntity,
  pageLayoutFilterBinding: PageLayoutFilterBindingEntity,
  frontComponent: FrontComponentEntity,
  fieldMetadata: FieldMetadataEntity,
  pageLayout: PageLayoutEntity,
  skill: SkillEntity,
  logicFunction: LogicFunctionEntity,
  objectMetadata: ObjectMetadataEntity,
  objectPermission: ObjectPermissionEntity,
  fieldPermission: FieldPermissionEntity,
  role: RoleEntity,
  agent: AgentEntity,
  commandMenuItem: CommandMenuItemEntity,
  navigationMenuItem: NavigationMenuItemEntity,
  rolePermissionFlag: RolePermissionFlagEntity,
  roleApplication: RoleApplicationEntity,
  permissionFlag: PermissionFlagEntity,
  webhook: WebhookEntity,
  mcpServer: McpServerEntity,
  applicationVariable: ApplicationVariableEntity,
  viewSort: ViewSortEntity,
  connectionProvider: ConnectionProviderEntity,
  messagingProvider: MessagingProviderEntity,
  eventMetadata: EventMetadataEntity,
  trigger: TriggerEntity,
  searchFieldMetadata: SearchFieldMetadataEntity,
  timelineActivityType: TimelineActivityTypeEntity,
  settingsMenuItem: SettingsMenuItemEntity,
  fieldMetadataOption: FieldMetadataOptionEntity,
  relatedRecordPath: RelatedRecordPathEntity,
  validationRule: ValidationRuleEntity,
  workflow: WorkflowEntity,
  workflowVersion: WorkflowVersionEntity,
  agentChatChannel: InboxChannelEntity,
  agentChatChannelRole: InboxChannelRoleEntity,
} as const satisfies Record<AllMetadataName, EntityTarget<ObjectLiteral>>;
