import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const computeOrderedMigrationActions = (
  aggregatedOrchestratorActionsReport: OrchestratorActionsReport,
): AllUniversalWorkspaceMigrationAction[] => {
  return [
    ...aggregatedOrchestratorActionsReport.searchFieldMetadata.delete,
    ...aggregatedOrchestratorActionsReport.searchFieldMetadata.create,
    ...aggregatedOrchestratorActionsReport.searchFieldMetadata.update,

    ...aggregatedOrchestratorActionsReport.index.delete,
    ...aggregatedOrchestratorActionsReport.fieldMetadataOption.delete,
    ...aggregatedOrchestratorActionsReport.pageLayoutFilterBinding.delete,
    ...aggregatedOrchestratorActionsReport.fieldMetadata.delete,
    ...aggregatedOrchestratorActionsReport.objectMetadata.delete,
    ...aggregatedOrchestratorActionsReport.objectMetadata.create,
    ...aggregatedOrchestratorActionsReport.objectMetadata.update,
    ...aggregatedOrchestratorActionsReport.fieldMetadata.create,
    ...aggregatedOrchestratorActionsReport.fieldMetadata.update,
    ...aggregatedOrchestratorActionsReport.fieldMetadataOption.create,
    ...aggregatedOrchestratorActionsReport.fieldMetadataOption.update,
    ...aggregatedOrchestratorActionsReport.index.create,
    ...aggregatedOrchestratorActionsReport.index.update.flat(),

    ...aggregatedOrchestratorActionsReport.view.create,
    ...aggregatedOrchestratorActionsReport.view.update,
    ...aggregatedOrchestratorActionsReport.viewField.delete,
    ...aggregatedOrchestratorActionsReport.viewFieldGroup.delete,
    ...aggregatedOrchestratorActionsReport.viewFieldGroup.create,
    ...aggregatedOrchestratorActionsReport.viewFieldGroup.update,
    ...aggregatedOrchestratorActionsReport.viewField.create,
    ...aggregatedOrchestratorActionsReport.viewField.update,
    ...aggregatedOrchestratorActionsReport.viewFilterGroup.create,
    ...aggregatedOrchestratorActionsReport.viewFilterGroup.update,
    ...aggregatedOrchestratorActionsReport.viewFilter.delete,
    ...aggregatedOrchestratorActionsReport.viewFilter.create,
    ...aggregatedOrchestratorActionsReport.viewFilter.update,
    // Filters and child groups CASCADE on their group, so one moved out of a dropped group must be repointed before that group goes
    ...aggregatedOrchestratorActionsReport.viewFilterGroup.delete,
    ...aggregatedOrchestratorActionsReport.viewGroup.delete,
    ...aggregatedOrchestratorActionsReport.viewGroup.create,
    ...aggregatedOrchestratorActionsReport.viewGroup.update,
    ...aggregatedOrchestratorActionsReport.viewSort.delete,
    ...aggregatedOrchestratorActionsReport.viewSort.create,
    ...aggregatedOrchestratorActionsReport.viewSort.update,
    ...aggregatedOrchestratorActionsReport.view.delete,

    // Triggers delete before workflows, logic functions and agents (trigger FKs to one of them)
    ...aggregatedOrchestratorActionsReport.trigger.delete,

    ...aggregatedOrchestratorActionsReport.workflowVersion.delete,
    ...aggregatedOrchestratorActionsReport.workflow.delete,
    ...aggregatedOrchestratorActionsReport.workflow.create,
    ...aggregatedOrchestratorActionsReport.workflow.update,
    // At most one version per workflow is ACTIVE (unique index), so the published one is archived before its successor is created
    ...aggregatedOrchestratorActionsReport.workflowVersion.update,
    ...aggregatedOrchestratorActionsReport.workflowVersion.create,

    ...aggregatedOrchestratorActionsReport.logicFunction.delete,
    ...aggregatedOrchestratorActionsReport.logicFunction.create,
    ...aggregatedOrchestratorActionsReport.logicFunction.update,

    ...aggregatedOrchestratorActionsReport.agentChatChannelRole.delete,
    ...aggregatedOrchestratorActionsReport.roleApplication.delete,
    ...aggregatedOrchestratorActionsReport.role.delete,
    ...aggregatedOrchestratorActionsReport.role.create,
    ...aggregatedOrchestratorActionsReport.role.update,

    // Role targets delete before agents and webhooks (roleTarget may FK to either)
    ...aggregatedOrchestratorActionsReport.roleTarget.delete,

    ...aggregatedOrchestratorActionsReport.agent.delete,
    ...aggregatedOrchestratorActionsReport.agent.create,
    ...aggregatedOrchestratorActionsReport.agent.update,

    ...aggregatedOrchestratorActionsReport.webhook.delete,
    ...aggregatedOrchestratorActionsReport.webhook.create,
    ...aggregatedOrchestratorActionsReport.webhook.update,

    ...aggregatedOrchestratorActionsReport.roleTarget.create,
    ...aggregatedOrchestratorActionsReport.roleTarget.update,

    ...aggregatedOrchestratorActionsReport.objectPermission.delete,
    ...aggregatedOrchestratorActionsReport.objectPermission.create,
    ...aggregatedOrchestratorActionsReport.objectPermission.update,

    // Field permissions and predicate groups point to rules, so rules exist before either is written
    ...aggregatedOrchestratorActionsReport.rowLevelPermissionRule.create,
    ...aggregatedOrchestratorActionsReport.rowLevelPermissionRule.update,

    ...aggregatedOrchestratorActionsReport.rolePermissionFlag.delete,
    ...aggregatedOrchestratorActionsReport.permissionFlag.delete,
    ...aggregatedOrchestratorActionsReport.permissionFlag.create,
    ...aggregatedOrchestratorActionsReport.permissionFlag.update,

    ...aggregatedOrchestratorActionsReport.roleApplication.create,
    ...aggregatedOrchestratorActionsReport.roleApplication.update,

    ...aggregatedOrchestratorActionsReport.skill.delete,
    ...aggregatedOrchestratorActionsReport.skill.create,
    ...aggregatedOrchestratorActionsReport.skill.update,

    ...aggregatedOrchestratorActionsReport.agentChatChannel.delete,
    ...aggregatedOrchestratorActionsReport.agentChatChannel.create,
    ...aggregatedOrchestratorActionsReport.agentChatChannel.update,
    ...aggregatedOrchestratorActionsReport.agentChatChannelRole.create,
    ...aggregatedOrchestratorActionsReport.agentChatChannelRole.update,

    // Menu items CASCADE on frontComponentId, so a repointed item would be lost if its old component were deleted first:
    // dropped items go first, then new components, then item repoints, and unreferenced components last
    ...aggregatedOrchestratorActionsReport.commandMenuItem.delete,
    ...aggregatedOrchestratorActionsReport.settingsMenuItem.delete,

    ...aggregatedOrchestratorActionsReport.frontComponent.create,
    ...aggregatedOrchestratorActionsReport.frontComponent.update,

    // commandMenuItem.pageLayoutId is a non-deferrable FK
    ...aggregatedOrchestratorActionsReport.pageLayout.create,

    // A permission on one item points to that item, so every shareable item exists first
    ...aggregatedOrchestratorActionsReport.rolePermissionFlag.create,
    ...aggregatedOrchestratorActionsReport.rolePermissionFlag.update,

    ...aggregatedOrchestratorActionsReport.commandMenuItem.create,
    ...aggregatedOrchestratorActionsReport.commandMenuItem.update,

    ...aggregatedOrchestratorActionsReport.settingsMenuItem.create,
    ...aggregatedOrchestratorActionsReport.settingsMenuItem.update,

    ...aggregatedOrchestratorActionsReport.frontComponent.delete,

    ...aggregatedOrchestratorActionsReport.pageLayoutTab.create,
    ...aggregatedOrchestratorActionsReport.pageLayoutTab.update,

    ...aggregatedOrchestratorActionsReport.pageLayout.update,

    ...aggregatedOrchestratorActionsReport.pageLayoutFilter.delete,
    ...aggregatedOrchestratorActionsReport.pageLayoutFilter.create,
    ...aggregatedOrchestratorActionsReport.pageLayoutFilter.update,

    ...aggregatedOrchestratorActionsReport.pageLayoutWidget.delete,
    ...aggregatedOrchestratorActionsReport.pageLayoutWidget.create,
    ...aggregatedOrchestratorActionsReport.pageLayoutWidget.update,
    ...aggregatedOrchestratorActionsReport.pageLayoutFilterBinding.create,
    ...aggregatedOrchestratorActionsReport.pageLayoutFilterBinding.update,

    // Widgets CASCADE on their tab, and tabs on their layout, so a widget moved off a dropped tab must be repointed before that tab or layout goes
    ...aggregatedOrchestratorActionsReport.pageLayoutTab.delete,
    ...aggregatedOrchestratorActionsReport.pageLayout.delete,

    ...aggregatedOrchestratorActionsReport.navigationMenuItem.create,
    ...aggregatedOrchestratorActionsReport.navigationMenuItem.update,
    // Items CASCADE on their folder, so one moved out of a dropped folder must be repointed before that folder goes
    ...aggregatedOrchestratorActionsReport.navigationMenuItem.delete,

    ...aggregatedOrchestratorActionsReport.rowLevelPermissionPredicateGroup
      .create,
    ...aggregatedOrchestratorActionsReport.rowLevelPermissionPredicateGroup
      .update,

    ...aggregatedOrchestratorActionsReport.fieldPermission.delete,
    ...aggregatedOrchestratorActionsReport.fieldPermission.create,
    ...aggregatedOrchestratorActionsReport.fieldPermission.update,

    ...aggregatedOrchestratorActionsReport.rowLevelPermissionPredicate.delete,
    ...aggregatedOrchestratorActionsReport.rowLevelPermissionPredicate.create,
    ...aggregatedOrchestratorActionsReport.rowLevelPermissionPredicate.update,

    // Predicates and child groups CASCADE on their group, so one moved out of a dropped group must be repointed before that group goes
    ...aggregatedOrchestratorActionsReport.rowLevelPermissionPredicateGroup
      .delete,
    ...aggregatedOrchestratorActionsReport.rowLevelPermissionRule.delete,

    ...aggregatedOrchestratorActionsReport.mcpServer.delete,

    ...aggregatedOrchestratorActionsReport.applicationVariable.delete,
    ...aggregatedOrchestratorActionsReport.applicationVariable.create,
    ...aggregatedOrchestratorActionsReport.applicationVariable.update,

    ...aggregatedOrchestratorActionsReport.connectionProvider.delete,
    ...aggregatedOrchestratorActionsReport.connectionProvider.create,
    ...aggregatedOrchestratorActionsReport.connectionProvider.update,
    ...aggregatedOrchestratorActionsReport.messagingProvider.delete,
    ...aggregatedOrchestratorActionsReport.messagingProvider.create,
    ...aggregatedOrchestratorActionsReport.messagingProvider.update,
    ...aggregatedOrchestratorActionsReport.mcpServer.create,
    ...aggregatedOrchestratorActionsReport.mcpServer.update,
    ...aggregatedOrchestratorActionsReport.eventMetadata.delete,
    ...aggregatedOrchestratorActionsReport.eventMetadata.create,
    ...aggregatedOrchestratorActionsReport.eventMetadata.update,
    ...aggregatedOrchestratorActionsReport.trigger.create,
    ...aggregatedOrchestratorActionsReport.trigger.update,
    ...aggregatedOrchestratorActionsReport.timelineActivityType.delete,
    ...aggregatedOrchestratorActionsReport.timelineActivityType.create,
    ...aggregatedOrchestratorActionsReport.timelineActivityType.update,
    ...aggregatedOrchestratorActionsReport.relatedRecordPath.delete,
    ...aggregatedOrchestratorActionsReport.validationRule.delete,
    ...aggregatedOrchestratorActionsReport.relatedRecordPath.create,
    ...aggregatedOrchestratorActionsReport.validationRule.create,
    ...aggregatedOrchestratorActionsReport.relatedRecordPath.update,
    ...aggregatedOrchestratorActionsReport.validationRule.update,
  ];
};
