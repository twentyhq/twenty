import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  NavigationMenuItemType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  ViewOpenRecordIn,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';

import { fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-widget-manifest-to-universal-flat-page-layout-widget.util';
import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { normalizePageLayoutTabManifestOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/normalize-page-layout-tab-manifest-or-throw.test-util';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const SYNCABLE = {
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-universal-identifier',
  workspaceId: 'workspace-id',
  createdAt: '2026-08-27T00:00:00.000Z',
  updatedAt: '2026-08-27T00:00:00.000Z',
} as const;

export const MEMBER_USER_WORKSPACE_ID = 'a-member-user-workspace-id';

export const ROLE_TARGET: FlatRoleTarget = {
  ...SYNCABLE,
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
  ...SYNCABLE,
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
  ...SYNCABLE,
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
  ...SYNCABLE,
  id: 'view-id',
  universalIdentifier: 'view-universal-identifier',
  name: 'All companies',
  objectMetadataId: 'object-metadata-id',
  objectMetadataUniversalIdentifier: 'object-metadata-universal-identifier',
  type: ViewType.TABLE,
  key: null,
  icon: 'IconList',
  position: 0,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  kanbanAggregateOperation: null,
  kanbanAggregateOperationFieldMetadataId: null,
  kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
  calendarLayout: null,
  calendarFieldMetadataId: null,
  calendarFieldMetadataUniversalIdentifier: null,
  calendarEndFieldMetadataId: null,
  calendarEndFieldMetadataUniversalIdentifier: null,
  listPinnedFieldMetadataId: null,
  listPinnedFieldMetadataUniversalIdentifier: null,
  mainGroupByFieldMetadataId: null,
  mainGroupByFieldMetadataUniversalIdentifier: null,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  kanbanColumnWidth: null,
  groupLoadLimit: DEFAULT_VIEW_GROUP_LOAD_LIMIT,
  anyFieldFilterValue: null,
  presetFilter: null,
  isPrivate: false,
  isActive: true,
  isSystemSideEffect: false,
  createdByUserWorkspaceId: null,
  overrides: null,
  universalOverrides: null,
  viewFieldIds: [],
  viewFieldUniversalIdentifiers: [],
  viewFieldGroupIds: [],
  viewFieldGroupUniversalIdentifiers: [],
  viewFilterIds: [],
  viewFilterUniversalIdentifiers: [],
  viewSortIds: [],
  viewSortUniversalIdentifiers: [],
  viewGroupIds: [],
  viewGroupUniversalIdentifiers: [],
  viewFilterGroupIds: [],
  viewFilterGroupUniversalIdentifiers: [],
  navigationMenuItemIds: [],
  navigationMenuItemUniversalIdentifiers: [],
  deletedAt: null,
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
  ...SYNCABLE,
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
  ...SYNCABLE,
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
  flatView: FlatView,
): FlatNavigationMenuItem => ({
  ...NAVIGATION_MENU_ITEM,
  type: NavigationMenuItemType.VIEW,
  link: null,
  viewId: flatView.id,
  viewUniversalIdentifier: flatView.universalIdentifier,
});

const PAGE_LAYOUT_TAB_UNIVERSAL_IDENTIFIER =
  'page-layout-tab-universal-identifier';

const RECORD_TABLE_WIDGET_UNIVERSAL_IDENTIFIER =
  'page-layout-widget-universal-identifier';

export const recordTableWidgetOn = (
  flatView: Pick<FlatView, 'id' | 'universalIdentifier'>,
): FlatPageLayoutWidget => ({
  ...fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
    pageLayoutWidgetManifest: normalizePageLayoutTabManifestOrThrow({
      pageLayoutTabManifest: {
        universalIdentifier: PAGE_LAYOUT_TAB_UNIVERSAL_IDENTIFIER,
        title: 'Records',
        position: 0,
        layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
        widgets: [
          {
            universalIdentifier: RECORD_TABLE_WIDGET_UNIVERSAL_IDENTIFIER,
            title: 'Records',
            type: WidgetType.RECORD_TABLE,
            configuration: {
              configurationType: 'RECORD_TABLE',
              viewUniversalIdentifier: flatView.universalIdentifier,
            },
          },
        ],
      },
      pageLayoutType: PageLayoutType.DASHBOARD,
    }).widgets[0],
    pageLayoutTabUniversalIdentifier: PAGE_LAYOUT_TAB_UNIVERSAL_IDENTIFIER,
    applicationUniversalIdentifier: SYNCABLE.applicationUniversalIdentifier,
    now: SYNCABLE.createdAt,
  }),
  id: 'page-layout-widget-id',
  workspaceId: SYNCABLE.workspaceId,
  applicationId: SYNCABLE.applicationId,
  pageLayoutTabId: 'page-layout-tab-id',
  objectMetadataId: null,
  configuration: {
    configurationType: WidgetConfigurationType.RECORD_TABLE,
    viewId: flatView.id,
  },
  overrides: null,
});

export const fieldWidgetOn = (
  flatView: Pick<FlatView, 'id' | 'universalIdentifier'>,
): FlatPageLayoutWidget => ({
  ...recordTableWidgetOn(flatView),
  id: 'field-widget-id',
  universalIdentifier: 'field-widget-universal-identifier',
  type: WidgetType.FIELD,
  universalConfiguration: {
    configurationType: WidgetConfigurationType.FIELD,
    fieldMetadataId: 'field-metadata-universal-identifier',
    fieldDisplayMode: FieldDisplayMode.VIEW,
    viewId: flatView.universalIdentifier,
  },
  configuration: {
    configurationType: WidgetConfigurationType.FIELD,
    fieldMetadataId: 'field-metadata-id',
    fieldDisplayMode: FieldDisplayMode.VIEW,
    viewId: flatView.id,
  },
});

export const buildAllFlatEntityMaps = ({
  agents = [],
  views = [],
  workflows = [],
  workflowVersions = [],
  roleTargets = [],
  navigationMenuItems = [],
  pageLayoutWidgets = [],
}: {
  agents?: FlatAgent[];
  views?: FlatView[];
  workflows?: FlatWorkflow[];
  workflowVersions?: FlatWorkflowVersion[];
  roleTargets?: FlatRoleTarget[];
  navigationMenuItems?: FlatNavigationMenuItem[];
  pageLayoutWidgets?: FlatPageLayoutWidget[];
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
    flatPageLayoutWidgetMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: pageLayoutWidgets,
      flatEntityMaps: allFlatEntityMaps.flatPageLayoutWidgetMaps,
    }),
  };
};
