import { NavigationMenuItemType } from 'twenty-shared/types';

import { fromViewManifestToUniversalFlatView } from 'src/engine/core-modules/application/application-manifest/converters/from-view-manifest-to-universal-flat-view.util';
import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';

export const APPLICATION_FLAT_ENTITY_PROPERTIES = {
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-universal-identifier',
  workspaceId: 'workspace-id',
  createdAt: '2026-08-27T00:00:00.000Z',
  updatedAt: '2026-08-27T00:00:00.000Z',
} as const;

const MEMBER_USER_WORKSPACE_ID = 'a-member-user-workspace-id';

export const ROLE_TARGET: FlatRoleTarget = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'role-target-id',
  universalIdentifier: 'role-target-universal-identifier',
  roleId: 'role-id',
  roleUniversalIdentifier: 'role-universal-identifier',
  isSystemSideEffect: false,
  userWorkspaceId: null,
  agentId: null,
  agentUniversalIdentifier: null,
  apiKeyId: null,
  webhookId: null,
  webhookUniversalIdentifier: null,
  targetApplicationId: null,
  targetApplicationUniversalIdentifier: null,
};

export const NAVIGATION_MENU_ITEM: FlatNavigationMenuItem = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'navigation-menu-item-id',
  universalIdentifier: 'navigation-menu-item-universal-identifier',
  userWorkspaceId: null,
  targetRecordId: null,
  targetObjectMetadataId: null,
  targetObjectMetadataUniversalIdentifier: null,
  viewId: null,
  viewUniversalIdentifier: null,
  type: NavigationMenuItemType.LINK,
  name: 'App link',
  link: 'https://example.com',
  nativePageKey: null,
  builtInSectionKey: null,
  visibleItemLimit: null,
  icon: null,
  color: null,
  parentId: null,
  parentUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  agentChatChannelId: null,
  agentChatChannelUniversalIdentifier: null,
  workflowId: null,
  workflowUniversalIdentifier: null,
  agentId: null,
  agentUniversalIdentifier: null,
  position: 0,
  isActive: true,
  overrides: null,
};

export const SHARED_AGENT: FlatAgent = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'agent-id',
  universalIdentifier: 'agent-universal-identifier',
  name: 'researcher',
  label: 'Researcher',
  icon: null,
  avatarColor: null,
  avatarShape: null,
  description: null,
  prompt: 'Research the company',
  modelId: 'auto',
  responseFormat: { type: 'text' },
  modelConfiguration: null,
  triggers: [],
  isSystem: true,
  isActive: true,
  isPrivate: false,
  createdByUserWorkspaceId: null,
  overrides: null,
  navigationMenuItemIds: [],
  navigationMenuItemUniversalIdentifiers: [],
  deletedAt: null,
};

export const SHARED_VIEW: FlatView = {
  ...fromViewManifestToUniversalFlatView({
    viewManifest: {
      universalIdentifier: 'view-universal-identifier',
      name: 'All companies',
      objectUniversalIdentifier: 'object-metadata-universal-identifier',
    },
    applicationUniversalIdentifier:
      APPLICATION_FLAT_ENTITY_PROPERTIES.applicationUniversalIdentifier,
    now: APPLICATION_FLAT_ENTITY_PROPERTIES.createdAt,
  }),
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'view-id',
  objectMetadataId: 'object-metadata-id',
  kanbanAggregateOperationFieldMetadataId: null,
  calendarFieldMetadataId: null,
  calendarEndFieldMetadataId: null,
  listPinnedFieldMetadataId: null,
  mainGroupByFieldMetadataId: null,
  overrides: null,
  viewFieldIds: [],
  viewFieldGroupIds: [],
  viewFilterIds: [],
  viewSortIds: [],
  viewGroupIds: [],
  viewFilterGroupIds: [],
  navigationMenuItemIds: [],
};

export const PRIVATE_VIEW: FlatView = {
  ...SHARED_VIEW,
  id: 'private-view-id',
  universalIdentifier: 'private-view-universal-identifier',
  isPrivate: true,
  createdByUserWorkspaceId: MEMBER_USER_WORKSPACE_ID,
};

export const PRIVATE_AGENT: FlatAgent = {
  ...SHARED_AGENT,
  id: 'private-agent-id',
  universalIdentifier: 'private-agent-universal-identifier',
  isSystem: false,
  isPrivate: true,
  createdByUserWorkspaceId: MEMBER_USER_WORKSPACE_ID,
};

export const PRIVATE_WORKFLOW: FlatWorkflow = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'workflow-id',
  universalIdentifier: 'workflow-universal-identifier',
  name: 'Follow up',
  versionDefinitionHash: null,
  lastPublishedCoreWorkflowVersionId: null,
  workspaceWorkflowId: 'workspace-workflow-id',
  isSystem: false,
  isPrivate: true,
  createdByUserWorkspaceId: MEMBER_USER_WORKSPACE_ID,
  navigationMenuItemIds: [],
  navigationMenuItemUniversalIdentifiers: [],
};

export const WORKFLOW_VERSION: FlatWorkflowVersion = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'workflow-version-id',
  universalIdentifier: 'workflow-version-universal-identifier',
  status: WorkflowVersionStatus.DRAFT,
  triggers: null,
  steps: null,
  workflowId: null,
  isSystemSideEffect: false,
  coreWorkflowId: PRIVATE_WORKFLOW.id,
  coreWorkflowUniversalIdentifier: PRIVATE_WORKFLOW.universalIdentifier,
};

export const viewNavigationMenuItem = (
  flatView: Pick<FlatView, 'id' | 'universalIdentifier'>,
): FlatNavigationMenuItem => ({
  ...NAVIGATION_MENU_ITEM,
  type: NavigationMenuItemType.VIEW,
  link: null,
  viewId: flatView.id,
  viewUniversalIdentifier: flatView.universalIdentifier,
});

export const buildAllFlatEntityMaps = ({
  agents = [],
  views = [],
  workflows = [],
  workflowVersions = [],
  roleTargets = [],
  navigationMenuItems = [],
}: {
  agents?: FlatAgent[];
  views?: FlatView[];
  workflows?: FlatWorkflow[];
  workflowVersions?: FlatWorkflowVersion[];
  roleTargets?: FlatRoleTarget[];
  navigationMenuItems?: FlatNavigationMenuItem[];
}): AllFlatEntityMaps => {
  const allFlatEntityMaps = createEmptyAllFlatEntityMaps();

  return {
    ...allFlatEntityMaps,
    flatAgentMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: agents,
      flatEntityMaps: allFlatEntityMaps.flatAgentMaps,
    }),
    flatViewMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: views,
      flatEntityMaps: allFlatEntityMaps.flatViewMaps,
    }),
    flatWorkflowMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: workflows,
      flatEntityMaps: allFlatEntityMaps.flatWorkflowMaps,
    }),
    flatWorkflowVersionMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: workflowVersions,
      flatEntityMaps: allFlatEntityMaps.flatWorkflowVersionMaps,
    }),
    flatRoleTargetMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: roleTargets,
      flatEntityMaps: allFlatEntityMaps.flatRoleTargetMaps,
    }),
    flatNavigationMenuItemMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: navigationMenuItems,
      flatEntityMaps: allFlatEntityMaps.flatNavigationMenuItemMaps,
    }),
  };
};
