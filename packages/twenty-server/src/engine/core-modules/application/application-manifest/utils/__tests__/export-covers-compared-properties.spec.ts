import {
  type AgentManifest,
  type InboxChannelManifest,
  type NavigationMenuItemManifest,
  type ObjectRecordsPermissionsManifest,
  type PermissionFlagManifest,
  type LegacyCompliantRoleManifest,
  type LegacyRowLevelPermissionPredicateGroupManifest,
  type FlattenedRowLevelPermissionPredicateManifest,
  type PageLayoutManifest,
  type NormalizedPageLayoutTabManifest,
  type NormalizedPageLayoutWidgetManifest,
  type StandaloneViewFieldManifest,
  type ViewFieldGroupManifest,
  type ViewFieldManifest,
  type ViewFilterGroupManifest,
  type ViewFilterManifest,
  type ViewGroupManifest,
  type ViewManifest,
  type RelatedRecordPathManifest,
  type SkillManifest,
  type ViewSortManifest,
  type WorkflowManifest,
  normalizeLegacyCompliantRoleManifest,
} from 'twenty-shared/application';
import {
  AggregateOperations,
  FieldMetadataType,
  NavigationMenuItemType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  PageLayoutWidth,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
  ViewCalendarLayout,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewOpenRecordIn,
  ViewPresetFilter,
  ViewSortDirection,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatRowLevelPermissionRuleToRowLevelPermissionRuleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-row-level-permission-rule-to-row-level-permission-rule-manifest.util';
import { fromRowLevelPermissionRuleManifestToUniversalFlatRowLevelPermissionRule } from 'src/engine/core-modules/application/application-manifest/converters/from-row-level-permission-rule-manifest-to-universal-flat-row-level-permission-rule.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { fromFlatTriggerToAgentTriggerManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-trigger-to-agent-trigger-manifest.util';
import { fromResolvableTriggerManifestToUniversalFlatTrigger } from 'src/engine/core-modules/application/application-manifest/converters/from-resolvable-trigger-manifest-to-universal-flat-trigger.util';
import { listResolvableTriggerManifests } from 'src/engine/core-modules/application/application-manifest/utils/list-resolvable-trigger-manifests.util';
import { fromFlatAgentToAgentManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-agent-to-agent-manifest.util';
import { fromFlatRelatedRecordPathToRelatedRecordPathManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-related-record-path-to-related-record-path-manifest.util';
import { fromRelatedRecordPathManifestToUniversalFlatRelatedRecordPath } from 'src/engine/core-modules/application/application-manifest/converters/from-related-record-path-manifest-to-universal-flat-related-record-path.util';
import { fromFlatInboxChannelToInboxChannelManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-inbox-channel-to-inbox-channel-manifest.util';
import { fromInboxChannelManifestToUniversalFlatInboxChannel } from 'src/engine/core-modules/application/application-manifest/converters/from-inbox-channel-manifest-to-universal-flat-inbox-channel.util';
import { fromFlatSkillToSkillManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-skill-to-skill-manifest.util';
import { fromSkillManifestToUniversalFlatSkill } from 'src/engine/core-modules/application/application-manifest/converters/from-skill-manifest-to-universal-flat-skill.util';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { fromFlatFieldMetadataToFieldManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-field-metadata-to-field-manifest.util';
import { fromFlatIndexMetadataToIndexManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-index-metadata-to-index-manifest.util';
import { fromFlatNavigationMenuItemToNavigationMenuItemManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-navigation-menu-item-to-navigation-menu-item-manifest.util';
import { fromFlatObjectMetadataToObjectManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-object-metadata-to-object-manifest.util';
import { fromFlatObjectPermissionToObjectRecordsPermissionsManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-object-permission-to-object-records-permissions-manifest.util';
import { fromFlatPageLayoutTabToPageLayoutTabManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-page-layout-tab-to-page-layout-tab-manifest.util';
import { fromFlatPageLayoutToPageLayoutManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-page-layout-to-page-layout-manifest.util';
import { fromFlatPageLayoutWidgetToStandalonePageLayoutWidgetManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-page-layout-widget-to-standalone-page-layout-widget-manifest.util';
import { fromNavigationMenuItemManifestToUniversalFlatNavigationMenuItem } from 'src/engine/core-modules/application/application-manifest/converters/from-navigation-menu-item-manifest-to-universal-flat-navigation-menu-item.util';
import { fromObjectRecordsPermissionsManifestToUniversalFlatObjectPermission } from 'src/engine/core-modules/application/application-manifest/converters/from-object-records-permissions-manifest-to-universal-flat-object-permission.util';
import { fromPageLayoutManifestToUniversalFlatPageLayout } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-manifest-to-universal-flat-page-layout.util';
import { fromPageLayoutTabManifestToUniversalFlatPageLayoutTab } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-tab-manifest-to-universal-flat-page-layout-tab.util';
import { fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-widget-manifest-to-universal-flat-page-layout-widget.util';
import { fromFlatPermissionFlagToPermissionFlagManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-permission-flag-to-permission-flag-manifest.util';
import { fromFlatRoleApplicationToApplicationPermissionGrant } from 'src/engine/metadata-modules/flat-role-application/utils/from-flat-role-application-to-application-permission-grant.util';
import { fromFlatRoleToLegacyCompliantRoleManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-role-to-legacy-compliant-role-manifest.util';
import { fromFlatRowLevelPermissionPredicateGroupToLegacyRowLevelPermissionPredicateGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-row-level-permission-predicate-group-to-legacy-row-level-permission-predicate-group-manifest.util';
import { fromFlatRowLevelPermissionPredicateToLegacyRowLevelPermissionPredicateManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-row-level-permission-predicate-to-legacy-row-level-permission-predicate-manifest.util';
import { fromFlatViewFieldGroupToViewFieldGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-field-group-to-view-field-group-manifest.util';
import { fromFlatViewFieldToStandaloneViewFieldManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-field-to-standalone-view-field-manifest.util';
import { fromFlatViewFilterGroupToViewFilterGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-filter-group-to-view-filter-group-manifest.util';
import { fromFlatViewFilterToViewFilterManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-filter-to-view-filter-manifest.util';
import { fromFlatViewGroupToViewGroupManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-group-to-view-group-manifest.util';
import { fromFlatViewSortToViewSortManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-sort-to-view-sort-manifest.util';
import { fromFlatViewToViewManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-view-to-view-manifest.util';
import { fromPermissionFlagManifestToUniversalFlatPermissionFlag } from 'src/engine/core-modules/application/application-manifest/converters/from-permission-flag-manifest-to-universal-flat-permission-flag.util';
import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';
import { fromRowLevelPermissionPredicateGroupManifestToUniversalFlatRowLevelPermissionPredicateGroup } from 'src/engine/core-modules/application/application-manifest/converters/from-row-level-permission-predicate-group-manifest-to-universal-flat-row-level-permission-predicate-group.util';
import { fromRowLevelPermissionPredicateManifestToUniversalFlatRowLevelPermissionPredicate } from 'src/engine/core-modules/application/application-manifest/converters/from-row-level-permission-predicate-manifest-to-universal-flat-row-level-permission-predicate.util';
import { fromViewFieldGroupManifestToUniversalFlatViewFieldGroup } from 'src/engine/core-modules/application/application-manifest/converters/from-view-field-group-manifest-to-universal-flat-view-field-group.util';
import { fromViewFieldManifestToUniversalFlatViewField } from 'src/engine/core-modules/application/application-manifest/converters/from-view-field-manifest-to-universal-flat-view-field.util';
import { fromViewFilterGroupManifestToUniversalFlatViewFilterGroup } from 'src/engine/core-modules/application/application-manifest/converters/from-view-filter-group-manifest-to-universal-flat-view-filter-group.util';
import { fromViewFilterManifestToUniversalFlatViewFilter } from 'src/engine/core-modules/application/application-manifest/converters/from-view-filter-manifest-to-universal-flat-view-filter.util';
import { fromViewGroupManifestToUniversalFlatViewGroup } from 'src/engine/core-modules/application/application-manifest/converters/from-view-group-manifest-to-universal-flat-view-group.util';
import { fromViewManifestToUniversalFlatView } from 'src/engine/core-modules/application/application-manifest/converters/from-view-manifest-to-universal-flat-view.util';
import { fromFlatWorkflowToWorkflowManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-workflow-to-workflow-manifest.util';
import { fromWorkflowManifestToUniversalFlatWorkflowOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-workflow-manifest-to-universal-flat-workflow-or-throw.util';
import { fromViewSortManifestToUniversalFlatViewSort } from 'src/engine/core-modules/application/application-manifest/converters/from-view-sort-manifest-to-universal-flat-view-sort.util';
import { fromApplicationPermissionGrantToUniversalFlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/utils/from-application-permission-grant-to-universal-flat-role-application.util';
import { ALL_UNIVERSAL_FLAT_ENTITY_PROPERTIES_TO_COMPARE_AND_STRINGIFY } from 'src/engine/metadata-modules/flat-entity/constant/all-universal-flat-entity-properties-to-compare-and-stringify.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatIndexMetadataMock } from 'src/engine/metadata-modules/flat-index-metadata/__mocks__/get-flat-index-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const APP_UID = '11111111-1111-4111-8111-111111111111';
const OBJECT_UID = '22222222-2222-4222-8222-222222222222';
const FIELD_UID = '33333333-3333-4333-8333-333333333333';
const INDEX_UID = '44444444-4444-4444-8444-444444444444';
const VIEW_UID = '55555555-5555-4555-8555-555555555555';
const VIEW_FIELD_UID = '66666666-6666-4666-8666-666666666666';
const VIEW_FILTER_UID = '77777777-7777-4777-8777-777777777777';
const VIEW_FILTER_GROUP_UID = '88888888-8888-4888-8888-888888888888';
const PARENT_VIEW_FILTER_GROUP_UID = '99999999-9999-4999-8999-999999999999';
const VIEW_GROUP_UID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VIEW_FIELD_GROUP_UID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const VIEW_SORT_UID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const NOW = '2026-09-08T00:00:00.000Z';

const VIEW_FIELD_MANIFEST: ViewFieldManifest = {
  universalIdentifier: VIEW_FIELD_UID,
  fieldMetadataUniversalIdentifier: FIELD_UID,
  isVisible: true,
  size: 150,
  position: 0,
  aggregateOperation: AggregateOperations.COUNT,
  viewFieldGroupUniversalIdentifier: VIEW_FIELD_GROUP_UID,
  relationTargetFieldMetadataUniversalIdentifier: FIELD_UID,
  relationScope: {
    filters: [],
    filterGroups: [],
    sorts: [
      {
        fieldMetadataUniversalIdentifier: FIELD_UID,
        direction: ViewSortDirection.ASC,
      },
    ],
    limit: 1,
  },
  label: 'Open opportunities',
  conditionalAvailability: 'device == "DESKTOP"',
};

const STANDALONE_VIEW_FIELD_MANIFEST: StandaloneViewFieldManifest = {
  ...VIEW_FIELD_MANIFEST,
  viewUniversalIdentifier: VIEW_UID,
};

const VIEW_FILTER_MANIFEST: ViewFilterManifest = {
  universalIdentifier: VIEW_FILTER_UID,
  fieldMetadataUniversalIdentifier: FIELD_UID,
  operand: ViewFilterOperand.CONTAINS,
  value: 'acme',
  subFieldName: 'primaryLinkUrl',
  relationTargetFieldMetadataUniversalIdentifier: FIELD_UID,
  viewFilterGroupUniversalIdentifier: VIEW_FILTER_GROUP_UID,
  positionInViewFilterGroup: 0,
};

const VIEW_FILTER_GROUP_MANIFEST: ViewFilterGroupManifest = {
  universalIdentifier: VIEW_FILTER_GROUP_UID,
  logicalOperator: ViewFilterGroupLogicalOperator.AND,
  parentViewFilterGroupUniversalIdentifier: PARENT_VIEW_FILTER_GROUP_UID,
  positionInViewFilterGroup: 0,
};

const VIEW_GROUP_MANIFEST: ViewGroupManifest = {
  universalIdentifier: VIEW_GROUP_UID,
  fieldValue: 'won',
  isVisible: true,
  position: 0,
};

const VIEW_FIELD_GROUP_MANIFEST: ViewFieldGroupManifest = {
  universalIdentifier: VIEW_FIELD_GROUP_UID,
  name: 'Details',
  position: 0,
  isVisible: true,
};

const VIEW_SORT_MANIFEST: ViewSortManifest = {
  universalIdentifier: VIEW_SORT_UID,
  fieldMetadataUniversalIdentifier: FIELD_UID,
  direction: ViewSortDirection.DESC,
  subFieldName: 'primaryLinkUrl',
  relationTargetFieldMetadataUniversalIdentifier: FIELD_UID,
};

const VIEW_MANIFEST: ViewManifest = {
  universalIdentifier: VIEW_UID,
  name: 'Pipeline',
  objectUniversalIdentifier: OBJECT_UID,
  type: ViewType.KANBAN,
  icon: 'IconLayoutKanban',
  position: 3,
  isCompact: true,
  openRecordIn: ViewOpenRecordIn.RECORD_PAGE,
  mainGroupByFieldMetadataUniversalIdentifier: FIELD_UID,
  shouldHideEmptyGroups: true,
  groupLoadLimit: 25,
  anyFieldFilterValue: 'acme',
  presetFilter: ViewPresetFilter.INBOX_OPEN,
  kanbanColumnWidth: 240,
  kanbanAggregateOperation: AggregateOperations.SUM,
  kanbanAggregateOperationFieldMetadataUniversalIdentifier: FIELD_UID,
  calendarLayout: ViewCalendarLayout.WEEK,
  calendarFieldMetadataUniversalIdentifier: FIELD_UID,
  calendarEndFieldMetadataUniversalIdentifier: FIELD_UID,
  listPinnedFieldMetadataUniversalIdentifier: FIELD_UID,
};

const VIEW_CHILD_CONVERSION_CONTEXT = {
  viewUniversalIdentifier: VIEW_UID,
  applicationUniversalIdentifier: APP_UID,
  now: NOW,
};

const PAGE_LAYOUT_UID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const PAGE_LAYOUT_TAB_UID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const PAGE_LAYOUT_WIDGET_UID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

const PAGE_LAYOUT_WIDGET_MANIFEST: NormalizedPageLayoutWidgetManifest = {
  universalIdentifier: PAGE_LAYOUT_WIDGET_UID,
  title: 'Fields',
  type: WidgetType.FIELDS,
  objectUniversalIdentifier: OBJECT_UID,
  conditionalDisplay: { device: 'DESKTOP' },
  conditionalAvailability: 'device == "MOBILE"',
  position: { layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST, index: 0 },
  configuration: {
    configurationType: 'FIELDS',
    viewUniversalIdentifier: VIEW_UID,
    newFieldDefaultVisibility: true,
  },
};

const PAGE_LAYOUT_TAB_MANIFEST: NormalizedPageLayoutTabManifest = {
  universalIdentifier: PAGE_LAYOUT_TAB_UID,
  title: 'Overview',
  conditionalAvailability: 'device == "DESKTOP"',
  position: 0,
  icon: 'IconHome',
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
  widgets: [PAGE_LAYOUT_WIDGET_MANIFEST],
};

const PAGE_LAYOUT_MANIFEST: PageLayoutManifest = {
  universalIdentifier: PAGE_LAYOUT_UID,
  name: 'Pet page',
  type: PageLayoutType.RECORD_PAGE,
  objectUniversalIdentifier: OBJECT_UID,
  defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier: PAGE_LAYOUT_TAB_UID,
  isFirstTabPinned: false,
  width: PageLayoutWidth.NARROW,
  tabs: [PAGE_LAYOUT_TAB_MANIFEST],
};

const NAVIGATION_MENU_ITEM_MANIFEST: Required<
  Omit<NavigationMenuItemManifest, 'folderUniversalIdentifier'>
> = {
  universalIdentifier: '77777777-7777-4777-8777-777777777777',
  type: NavigationMenuItemType.VIEW,
  name: 'All pets',
  icon: 'IconPaw',
  color: 'green',
  position: 12,
  link: 'https://example.com/pets',
  nativePageKey: 'workflows',
  builtInSectionKey: 'favorites',
  visibleItemLimit: 10,
  conditionalAvailability: 'device == "DESKTOP"',
  parentUniversalIdentifier: '88888888-8888-4888-8888-888888888888',
  viewUniversalIdentifier: VIEW_UID,
  targetObjectUniversalIdentifier: OBJECT_UID,
  pageLayoutUniversalIdentifier: '99999999-9999-4999-8999-999999999999',
};

const PAGE_LAYOUT_KIND_GAPS = {
  deletedAt:
    'page layouts, tabs and widgets are never soft-deleted; the column is scheduled for removal',
};

const NESTED_VIEW_CHILD_GAPS = {
  viewUniversalIdentifier:
    'a nested child is written under its view; the standalone view field converter emits it',
};

const ROLE_UID = 'abababab-abab-4bab-8bab-abababababab';
const OBJECT_PERMISSION_UID = 'acacacac-acac-4cac-8cac-acacacacacac';
const PERMISSION_FLAG_UID = 'aeaeaeae-aeae-4eae-8eae-aeaeaeaeaeae';
const AUTHORIZED_APPLICATION_UID = 'adadadad-adad-4dad-8dad-adadadadadad';

const OBJECT_RECORDS_PERMISSIONS_MANIFEST: ObjectRecordsPermissionsManifest = {
  universalIdentifier: OBJECT_PERMISSION_UID,
  objectUniversalIdentifier: OBJECT_UID,
  canReadAllRecords: true,
  canCreateAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
};

const PERMISSION_FLAG_MANIFEST: PermissionFlagManifest = {
  universalIdentifier: PERMISSION_FLAG_UID,
  key: 'EXPORT_PETS',
  label: 'Export pets',
  description: 'Download pets as a spreadsheet',
  icon: 'IconDownload',
  permissionType: 'settings',
};

const ROLE_MANIFEST: LegacyCompliantRoleManifest = {
  universalIdentifier: ROLE_UID,
  label: 'Support',
  description: 'Handles tickets',
  icon: 'IconHeadset',
  canUpdateAllSettings: false,
  canAccessAllTools: true,
  recordsPermissions: { canReadAllRecords: true },
  canBeAssignedToUsers: true,
  canBeAssignedToAgents: false,
  canBeAssignedToApiKeys: true,
};

const ROLE_CHILD_CONVERSION_CONTEXT = {
  roleUniversalIdentifier: ROLE_UID,
  applicationUniversalIdentifier: APP_UID,
  now: NOW,
};

const ONE_ITEM_PERMISSION_GAP =
  'permissions on one item are not loaded, so only those on all items are exported';

const NESTED_ROLE_CHILD_GAPS = {
  roleUniversalIdentifier: 'a permission is written under its role',
};

const ROW_LEVEL_PERMISSION_PREDICATE_GROUP_UID =
  'afafafaf-afaf-4faf-8faf-afafafafafaf';
const PARENT_ROW_LEVEL_PERMISSION_PREDICATE_GROUP_UID =
  'babababa-baba-4aba-8aba-babababababa';
const ROW_LEVEL_PERMISSION_PREDICATE_UID =
  'bcbcbcbc-bcbc-4cbc-8cbc-bcbcbcbcbcbc';
const ROW_LEVEL_PERMISSION_RULE_UID = 'bdbdbdbd-bdbd-4dbd-8dbd-bdbdbdbdbdbd';

const ROW_LEVEL_PERMISSION_PREDICATE_GROUP_MANIFEST: LegacyRowLevelPermissionPredicateGroupManifest =
  {
    universalIdentifier: ROW_LEVEL_PERMISSION_PREDICATE_GROUP_UID,
    objectUniversalIdentifier: OBJECT_UID,
    logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.OR,
    parentPredicateGroupUniversalIdentifier:
      PARENT_ROW_LEVEL_PERMISSION_PREDICATE_GROUP_UID,
    position: 1,
  };

const ROW_LEVEL_PERMISSION_PREDICATE_MANIFEST: Omit<
  FlattenedRowLevelPermissionPredicateManifest,
  'rowLevelPermissionRuleUniversalIdentifier'
> = {
  universalIdentifier: ROW_LEVEL_PERMISSION_PREDICATE_UID,
  objectUniversalIdentifier: OBJECT_UID,
  fieldUniversalIdentifier: FIELD_UID,
  operand: RowLevelPermissionPredicateOperand.IS,
  value: 'acme',
  subFieldName: 'primaryLinkUrl',
  workspaceMemberFieldUniversalIdentifier: FIELD_UID,
  workspaceMemberSubFieldName: 'primaryEmail',
  relationFieldUniversalIdentifier: FIELD_UID,
  workspaceMemberRelationFieldUniversalIdentifier: FIELD_UID,
  workspaceMemberRelationFilterFieldUniversalIdentifier: FIELD_UID,
  workspaceMemberRelationFilterValues: ['CONFIRMED'],
  predicateGroupUniversalIdentifier: ROW_LEVEL_PERMISSION_PREDICATE_GROUP_UID,
  position: 0,
};

const ALL_RECORDS_UNDER_RECORDS_PERMISSIONS =
  'written as can…AllRecords under recordsPermissions';
const FIELD_RESTRICTION_LISTS =
  'written as unreadableFields and uneditableFields under its object or rule';

const NOT_IN_APP_MANIFESTS_YET =
  'only set on base access roles, which are not exported';

const NESTED_IN_RULE =
  'a predicate and a predicate group are written under their rule';
const PREDICATE_GROUP_OPERATIONS_GAP =
  'not in app manifests until the engine reads predicate group operations';

const ROW_LEVEL_PERMISSION_KIND_GAPS = {
  deletedAt:
    'soft-deleted row-level permission predicates and groups are reported as excluded instead of exported',
};

const WORKFLOW_MANIFEST: WorkflowManifest = {
  universalIdentifier: APP_UID,
  name: 'Workflow',
  version: {
    trigger: {
      universalIdentifier: OBJECT_UID,
      type: 'MANUAL',
      nextStepIds: [FIELD_UID],
    },
    steps: [
      {
        universalIdentifier: FIELD_UID,
        name: 'Empty',
        type: 'EMPTY',
        nextStepIds: [],
        input: {},
      },
    ],
  },
};

const exportWorkflowManifestOrThrow = (manifest: WorkflowManifest) => {
  const references = { logicFunctionIdByUniversalIdentifier: new Map() };
  const { flatUniversalWorkflowVersion, ...universalFlatWorkflow } =
    fromWorkflowManifestToUniversalFlatWorkflowOrThrow({
      manifest,
      applicationUniversalIdentifier: APP_UID,
      now: NOW,
      ...references,
    });

  if (!isDefined(flatUniversalWorkflowVersion)) {
    throw new Error('Expected the synced workflow version');
  }
  const conversion = fromFlatWorkflowToWorkflowManifest({
    flatWorkflow: {
      ...universalFlatWorkflow,
      workspaceId: 'workspace-id',
      applicationId: 'application-id',
      navigationMenuItemIds: [],
    },
    flatWorkflowVersion: {
      ...flatUniversalWorkflowVersion,
      workspaceId: 'workspace-id',
      applicationId: 'application-id',
      coreWorkflowId: universalFlatWorkflow.id,
    },
    references,
  });

  if ('reason' in conversion) {
    throw new Error(conversion.reason);
  }

  return conversion.manifest;
};

const AGENT_MANIFEST: AgentManifest = {
  universalIdentifier: APP_UID,
  name: 'lead-scorer',
  label: 'Lead Scorer',
  icon: 'IconRobot',
  avatarColor: 'pink',
  avatarShape: 'pill',
  avatarFace: 'playful',
  description: 'Scores new leads',
  prompt: 'Score the lead.',
  modelId: 'gpt-4o',
  responseFormat: { type: 'text' },
  roleUniversalIdentifier: OBJECT_UID,
};

const EXPORTED_AGENT_MANIFEST = fromFlatAgentToAgentManifest({
  flatAgent: fromAgentManifestToUniversalFlatAgent({
    agentManifest: AGENT_MANIFEST,
    applicationUniversalIdentifier: APP_UID,
    now: NOW,
  }),
  roleUniversalIdentifier: AGENT_MANIFEST.roleUniversalIdentifier,
});

const [RESOLVABLE_TRIGGER_MANIFEST] = listResolvableTriggerManifests({
  manifest: {
    agents: [
      {
        ...AGENT_MANIFEST,
        triggers: [
          {
            universalIdentifier: APP_UID,
            instructions: 'Rescore stale leads',
            type: 'CRON',
            settings: { pattern: '0 9 * * 1' },
            isActive: false,
          },
        ],
      },
    ],
  },
  applicationUniversalIdentifier: APP_UID,
  existingFlatTriggerMaps: createEmptyFlatEntityMaps(),
});

const UNIVERSAL_FLAT_TRIGGER =
  fromResolvableTriggerManifestToUniversalFlatTrigger({
    triggerManifest: RESOLVABLE_TRIGGER_MANIFEST,
    applicationUniversalIdentifier: APP_UID,
    now: NOW,
    lookup: { objectMaps: [], fieldMaps: [] },
    declaredEventUniversalIdentifiers: new Set(),
  });

const EXPORTED_TRIGGER_MANIFEST = isDefined(UNIVERSAL_FLAT_TRIGGER)
  ? (fromFlatTriggerToAgentTriggerManifest({
      flatTrigger: {
        ...UNIVERSAL_FLAT_TRIGGER,
        id: 'trigger-id',
        workspaceId: 'workspace-id',
        applicationId: 'application-id',
        logicFunctionId: null,
        agentId: 'agent-id',
        workflowId: null,
        settings: { pattern: '0 9 * * 1' },
      },
      flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
      flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
    }) ?? {})
  : {};

const SKILL_MANIFEST: SkillManifest = {
  universalIdentifier: APP_UID,
  name: 'sales-outreach',
  label: 'Sales Outreach',
  icon: 'IconBrain',
  description: 'Guides an outreach',
  content: 'Research the company first.',
};

const RELATED_RECORD_PATH_MANIFEST: RelatedRecordPathManifest = {
  universalIdentifier: APP_UID,
  objectUniversalIdentifier: OBJECT_UID,
  firstFieldMetadataUniversalIdentifier: FIELD_UID,
  secondFieldMetadataUniversalIdentifier: FIELD_UID,
  thirdFieldMetadataUniversalIdentifier: FIELD_UID,
  isInherent: true,
};

const INBOX_CHANNEL_MANIFEST: InboxChannelManifest = {
  universalIdentifier: APP_UID,
  name: 'Factory',
  icon: 'IconBuildingFactory2',
  color: 'blue',
};

type ExportedKind = {
  metadataName: keyof typeof ALL_UNIVERSAL_FLAT_ENTITY_PROPERTIES_TO_COMPARE_AND_STRINGIFY;
  emittedProperties: string[];
  renamedProperties: Record<string, string>;
  workspaceLocalProperties: string[];
  knownGaps: Record<string, string>;
};

const WORKSPACE_LOCAL_PROPERTIES = ['isActive', 'overrides'];

const APPLICATION_PERMISSION_FLAG_PRESENTATION_DEFAULTS =
  'no manifest slot yet; application flags get the column defaults';

const EXPORTED_KINDS: ExportedKind[] = [
  {
    metadataName: 'objectMetadata',
    emittedProperties: Object.keys(
      fromFlatObjectMetadataToObjectManifest({
        flatObjectMetadata: getFlatObjectMetadataMock({
          universalIdentifier: OBJECT_UID,
          applicationUniversalIdentifier: APP_UID,
          description: 'An object',
          icon: 'IconBox',
          color: 'blue',
          disabledObjectPermissionActions: ['canDestroyObjectRecords'],
          imageIdentifierFieldMetadataUniversalIdentifier: FIELD_UID,
          labelIdentifierFieldMetadataUniversalIdentifier: FIELD_UID,
        }),
        fields: [],
        labelIdentifierFieldMetadataUniversalIdentifier: FIELD_UID,
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: WORKSPACE_LOCAL_PROPERTIES,
    knownGaps: {},
  },
  {
    metadataName: 'fieldMetadata',
    emittedProperties: Object.keys(
      fromFlatFieldMetadataToFieldManifest({
        formulaFields: [],
        flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
        flatFieldMetadata: getFlatFieldMetadataMock({
          universalIdentifier: FIELD_UID,
          objectMetadataId: 'object-id',
          objectMetadataUniversalIdentifier: OBJECT_UID,
          applicationUniversalIdentifier: APP_UID,
          type: FieldMetadataType.TEXT,
          description: 'A field',
          icon: 'IconAbc',
          disabledFieldPermissionActions: ['canUpdateFieldValue'],
          defaultValue: "'x'",
          options: null,
          universalSettings: null,
        }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: WORKSPACE_LOCAL_PROPERTIES,
    knownGaps: {},
  },
  {
    metadataName: 'index',
    emittedProperties: Object.keys(
      fromFlatIndexMetadataToIndexManifest({
        flatIndexMetadata: getFlatIndexMetadataMock({
          universalIdentifier: INDEX_UID,
          objectMetadataId: 'object-id',
          objectMetadataUniversalIdentifier: OBJECT_UID,
          applicationUniversalIdentifier: APP_UID,
        }),
      }),
    ),
    renamedProperties: { universalFlatIndexFieldMetadatas: 'fields' },
    workspaceLocalProperties: [],
    knownGaps: {
      name: 'the forward converter derives the index name from the object and field names, so a renamed index is a known asymmetry',
      indexWhereClause:
        'partial indexes are reported as unsupported instead of exported',
    },
  },
  {
    metadataName: 'view',
    emittedProperties: Object.keys(
      fromFlatViewToViewManifest({
        flatView: fromViewManifestToUniversalFlatView({
          viewManifest: VIEW_MANIFEST,
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        }),
        children: {
          fields: [VIEW_FIELD_MANIFEST],
          filters: [VIEW_FILTER_MANIFEST],
          filterGroups: [VIEW_FILTER_GROUP_MANIFEST],
          groups: [VIEW_GROUP_MANIFEST],
          fieldGroups: [VIEW_FIELD_GROUP_MANIFEST],
          sorts: [VIEW_SORT_MANIFEST],
        },
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: ['isActive', 'universalOverrides', 'isPrivate'],
    knownGaps: {},
  },
  {
    metadataName: 'viewField',
    emittedProperties: Object.keys(
      fromFlatViewFieldToStandaloneViewFieldManifest({
        flatViewField: fromViewFieldManifestToUniversalFlatViewField({
          viewFieldManifest: STANDALONE_VIEW_FIELD_MANIFEST,
          ...VIEW_CHILD_CONVERSION_CONTEXT,
        }),
      }),
    ),
    renamedProperties: { universalRelationScope: 'relationScope' },
    workspaceLocalProperties: ['isActive', 'universalOverrides'],
    knownGaps: {},
  },
  {
    metadataName: 'viewFilter',
    emittedProperties: Object.keys(
      fromFlatViewFilterToViewFilterManifest({
        flatViewFilter: fromViewFilterManifestToUniversalFlatViewFilter({
          viewFilterManifest: VIEW_FILTER_MANIFEST,
          ...VIEW_CHILD_CONVERSION_CONTEXT,
        }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: ['isActive', 'universalOverrides'],
    knownGaps: NESTED_VIEW_CHILD_GAPS,
  },
  {
    metadataName: 'viewFilterGroup',
    emittedProperties: Object.keys(
      fromFlatViewFilterGroupToViewFilterGroupManifest({
        flatViewFilterGroup:
          fromViewFilterGroupManifestToUniversalFlatViewFilterGroup({
            viewFilterGroupManifest: VIEW_FILTER_GROUP_MANIFEST,
            ...VIEW_CHILD_CONVERSION_CONTEXT,
          }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: ['isActive', 'universalOverrides'],
    knownGaps: NESTED_VIEW_CHILD_GAPS,
  },
  {
    metadataName: 'viewGroup',
    emittedProperties: Object.keys(
      fromFlatViewGroupToViewGroupManifest({
        flatViewGroup: fromViewGroupManifestToUniversalFlatViewGroup({
          viewGroupManifest: VIEW_GROUP_MANIFEST,
          ...VIEW_CHILD_CONVERSION_CONTEXT,
        }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: WORKSPACE_LOCAL_PROPERTIES,
    knownGaps: NESTED_VIEW_CHILD_GAPS,
  },
  {
    metadataName: 'viewFieldGroup',
    emittedProperties: Object.keys(
      fromFlatViewFieldGroupToViewFieldGroupManifest({
        flatViewFieldGroup:
          fromViewFieldGroupManifestToUniversalFlatViewFieldGroup({
            viewFieldGroupManifest: VIEW_FIELD_GROUP_MANIFEST,
            ...VIEW_CHILD_CONVERSION_CONTEXT,
          }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: ['isActive', 'overrides'],
    knownGaps: NESTED_VIEW_CHILD_GAPS,
  },
  {
    metadataName: 'viewSort',
    emittedProperties: Object.keys(
      fromFlatViewSortToViewSortManifest({
        flatViewSort: fromViewSortManifestToUniversalFlatViewSort({
          viewSortManifest: VIEW_SORT_MANIFEST,
          ...VIEW_CHILD_CONVERSION_CONTEXT,
        }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: ['isActive', 'universalOverrides'],
    knownGaps: NESTED_VIEW_CHILD_GAPS,
  },
  {
    metadataName: 'navigationMenuItem',
    emittedProperties: Object.keys(
      fromFlatNavigationMenuItemToNavigationMenuItemManifest({
        flatNavigationMenuItem:
          fromNavigationMenuItemManifestToUniversalFlatNavigationMenuItem({
            navigationMenuItemManifest: NAVIGATION_MENU_ITEM_MANIFEST,
            applicationUniversalIdentifier: APP_UID,
            now: NOW,
          }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: WORKSPACE_LOCAL_PROPERTIES,
    knownGaps: {},
  },
  {
    metadataName: 'pageLayout',
    emittedProperties: Object.keys(
      fromFlatPageLayoutToPageLayoutManifest({
        flatPageLayout: fromPageLayoutManifestToUniversalFlatPageLayout({
          pageLayoutManifest: PAGE_LAYOUT_MANIFEST,
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        }),
        tabs: [PAGE_LAYOUT_TAB_MANIFEST],
      }),
    ),
    renamedProperties: {
      objectMetadataUniversalIdentifier: 'objectUniversalIdentifier',
    },
    workspaceLocalProperties: ['isPrivate'],
    knownGaps: PAGE_LAYOUT_KIND_GAPS,
  },
  {
    metadataName: 'pageLayoutTab',
    emittedProperties: Object.keys(
      fromFlatPageLayoutTabToPageLayoutTabManifest({
        flatPageLayoutTab:
          fromPageLayoutTabManifestToUniversalFlatPageLayoutTab({
            pageLayoutTabManifest: PAGE_LAYOUT_TAB_MANIFEST,
            pageLayoutUniversalIdentifier: PAGE_LAYOUT_UID,
            applicationUniversalIdentifier: APP_UID,
            now: NOW,
          }),
        widgets: [PAGE_LAYOUT_WIDGET_MANIFEST],
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: ['isActive', 'overrides'],
    knownGaps: PAGE_LAYOUT_KIND_GAPS,
  },
  {
    metadataName: 'pageLayoutWidget',
    emittedProperties: Object.keys(
      fromFlatPageLayoutWidgetToStandalonePageLayoutWidgetManifest({
        flatPageLayoutWidget:
          fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
            pageLayoutWidgetManifest: PAGE_LAYOUT_WIDGET_MANIFEST,
            pageLayoutTabUniversalIdentifier: PAGE_LAYOUT_TAB_UID,
            applicationUniversalIdentifier: APP_UID,
            now: NOW,
          }),
        position: {
          layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
          index: 0,
        },
      }),
    ),
    renamedProperties: {
      objectMetadataUniversalIdentifier: 'objectUniversalIdentifier',
      universalConfiguration: 'configuration',
    },
    workspaceLocalProperties: ['isActive', 'universalOverrides'],
    knownGaps: {
      ...PAGE_LAYOUT_KIND_GAPS,
      conditionalAvailabilityExpression:
        'no manifest slot; a widget carrying one is reported as unsupported',
    },
  },
  {
    metadataName: 'role',
    emittedProperties: Object.keys(
      fromFlatRoleToLegacyCompliantRoleManifest({
        flatRole: fromRoleManifestToUniversalFlatRole({
          roleManifest: normalizeLegacyCompliantRoleManifest({
            role: ROLE_MANIFEST,
            applicationUniversalIdentifier: APP_UID,
          }),
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: [],
    knownGaps: {
      canReadAllObjectRecords: ALL_RECORDS_UNDER_RECORDS_PERMISSIONS,
      canCreateAllObjectRecords: ALL_RECORDS_UNDER_RECORDS_PERMISSIONS,
      canUpdateAllObjectRecords: ALL_RECORDS_UNDER_RECORDS_PERMISSIONS,
      canSoftDeleteAllObjectRecords: ALL_RECORDS_UNDER_RECORDS_PERMISSIONS,
      canDestroyAllObjectRecords: ALL_RECORDS_UNDER_RECORDS_PERMISSIONS,
    },
  },
  {
    metadataName: 'objectPermission',
    emittedProperties: Object.keys(
      fromFlatObjectPermissionToObjectRecordsPermissionsManifest({
        flatObjectPermission:
          fromObjectRecordsPermissionsManifestToUniversalFlatObjectPermission({
            objectRecordsPermissionsManifest:
              OBJECT_RECORDS_PERMISSIONS_MANIFEST,
            ...ROLE_CHILD_CONVERSION_CONTEXT,
          }),
      }),
    ),
    renamedProperties: {
      objectMetadataUniversalIdentifier: 'objectUniversalIdentifier',
      canReadObjectRecords: 'canReadAllRecords',
      canCreateObjectRecords: 'canCreateAllRecords',
      canUpdateObjectRecords: 'canUpdateAllRecords',
      canSoftDeleteObjectRecords: 'canSoftDeleteAllRecords',
      canDestroyObjectRecords: 'canDestroyAllRecords',
    },
    workspaceLocalProperties: [],
    knownGaps: NESTED_ROLE_CHILD_GAPS,
  },
  {
    metadataName: 'fieldPermission',
    emittedProperties: [],
    renamedProperties: {},
    workspaceLocalProperties: [],
    knownGaps: {
      roleUniversalIdentifier: FIELD_RESTRICTION_LISTS,
      objectMetadataUniversalIdentifier: FIELD_RESTRICTION_LISTS,
      fieldMetadataUniversalIdentifier: FIELD_RESTRICTION_LISTS,
      canReadFieldValue: FIELD_RESTRICTION_LISTS,
      canUpdateFieldValue: FIELD_RESTRICTION_LISTS,
      rowLevelPermissionPredicateGroupUniversalIdentifier:
        FIELD_RESTRICTION_LISTS,
      rowLevelPermissionRuleUniversalIdentifier: FIELD_RESTRICTION_LISTS,
      sourceFieldMetadataUniversalIdentifier: NOT_IN_APP_MANIFESTS_YET,
    },
  },
  {
    metadataName: 'rolePermissionFlag',
    emittedProperties: Object.keys(
      fromFlatRoleToLegacyCompliantRoleManifest({
        flatRole: fromRoleManifestToUniversalFlatRole({
          roleManifest: normalizeLegacyCompliantRoleManifest({
            role: ROLE_MANIFEST,
            applicationUniversalIdentifier: APP_UID,
          }),
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        }),
        children: {
          permissionFlagUniversalIdentifiers: [PERMISSION_FLAG_UID],
        },
      }),
    ),
    renamedProperties: {
      permissionFlagUniversalIdentifier: 'permissionFlagUniversalIdentifiers',
    },
    workspaceLocalProperties: [],
    knownGaps: {
      ...NESTED_ROLE_CHILD_GAPS,
      scope: ONE_ITEM_PERMISSION_GAP,
      workflowUniversalIdentifier: ONE_ITEM_PERMISSION_GAP,
      inboxChannelUniversalIdentifier:
        'the roles a channel is open to are written in the channel',
      agentUniversalIdentifier: ONE_ITEM_PERMISSION_GAP,
      viewUniversalIdentifier: ONE_ITEM_PERMISSION_GAP,
      pageLayoutUniversalIdentifier: ONE_ITEM_PERMISSION_GAP,
    },
  },
  {
    metadataName: 'roleApplication',
    emittedProperties: Object.keys(
      fromFlatRoleToLegacyCompliantRoleManifest({
        flatRole: fromRoleManifestToUniversalFlatRole({
          roleManifest: normalizeLegacyCompliantRoleManifest({
            role: ROLE_MANIFEST,
            applicationUniversalIdentifier: APP_UID,
          }),
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        }),
        children: {
          applicationPermissions: [
            fromFlatRoleApplicationToApplicationPermissionGrant({
              flatRoleApplication:
                fromApplicationPermissionGrantToUniversalFlatRoleApplication({
                  applicationPermissionGrant: {
                    applicationUniversalIdentifier: AUTHORIZED_APPLICATION_UID,
                    canAccessApplication: false,
                    canAccessAllPermissionFlags: false,
                  },
                  ...ROLE_CHILD_CONVERSION_CONTEXT,
                }),
            }),
          ],
        },
      }).applicationPermissions?.[0] ?? {},
    ),
    renamedProperties: {},
    workspaceLocalProperties: [],
    knownGaps: NESTED_ROLE_CHILD_GAPS,
  },
  {
    metadataName: 'rowLevelPermissionPredicateGroup',
    emittedProperties: Object.keys(
      fromFlatRowLevelPermissionPredicateGroupToLegacyRowLevelPermissionPredicateGroupManifest(
        {
          flatRowLevelPermissionPredicateGroup:
            fromRowLevelPermissionPredicateGroupManifestToUniversalFlatRowLevelPermissionPredicateGroup(
              {
                rowLevelPermissionPredicateGroupManifest:
                  ROW_LEVEL_PERMISSION_PREDICATE_GROUP_MANIFEST,
                ...ROLE_CHILD_CONVERSION_CONTEXT,
              },
            ),
        },
      ),
    ),
    renamedProperties: {
      parentRowLevelPermissionPredicateGroupUniversalIdentifier:
        'parentPredicateGroupUniversalIdentifier',
      positionInRowLevelPermissionPredicateGroup: 'position',
    },
    workspaceLocalProperties: [],
    knownGaps: {
      ...ROW_LEVEL_PERMISSION_KIND_GAPS,
      canReadRecords: PREDICATE_GROUP_OPERATIONS_GAP,
      canCreateRecords: PREDICATE_GROUP_OPERATIONS_GAP,
      canUpdateRecords: PREDICATE_GROUP_OPERATIONS_GAP,
      canSoftDeleteRecords: PREDICATE_GROUP_OPERATIONS_GAP,
      canDestroyRecords: PREDICATE_GROUP_OPERATIONS_GAP,
      rowLevelPermissionRuleUniversalIdentifier: NESTED_IN_RULE,
    },
  },
  {
    metadataName: 'rowLevelPermissionPredicate',
    emittedProperties: Object.keys(
      fromFlatRowLevelPermissionPredicateToLegacyRowLevelPermissionPredicateManifest(
        {
          flatRowLevelPermissionPredicate:
            fromRowLevelPermissionPredicateManifestToUniversalFlatRowLevelPermissionPredicate(
              {
                rowLevelPermissionPredicateManifest:
                  ROW_LEVEL_PERMISSION_PREDICATE_MANIFEST,
                ...ROLE_CHILD_CONVERSION_CONTEXT,
              },
            ),
        },
      ),
    ),
    renamedProperties: {
      fieldMetadataUniversalIdentifier: 'fieldUniversalIdentifier',
      rowLevelPermissionPredicateGroupUniversalIdentifier:
        'predicateGroupUniversalIdentifier',
      positionInRowLevelPermissionPredicateGroup: 'position',
      workspaceMemberFieldMetadataUniversalIdentifier:
        'workspaceMemberFieldUniversalIdentifier',
      relationFieldMetadataUniversalIdentifier:
        'relationFieldUniversalIdentifier',
      workspaceMemberRelationFieldMetadataUniversalIdentifier:
        'workspaceMemberRelationFieldUniversalIdentifier',
      workspaceMemberRelationFilterFieldMetadataUniversalIdentifier:
        'workspaceMemberRelationFilterFieldUniversalIdentifier',
    },
    workspaceLocalProperties: [],
    knownGaps: {
      ...ROW_LEVEL_PERMISSION_KIND_GAPS,
      rowLevelPermissionRuleUniversalIdentifier: NESTED_IN_RULE,
    },
  },
  {
    metadataName: 'rowLevelPermissionRule',
    emittedProperties: Object.keys(
      fromFlatRowLevelPermissionRuleToRowLevelPermissionRuleManifest({
        flatRowLevelPermissionRule:
          fromRowLevelPermissionRuleManifestToUniversalFlatRowLevelPermissionRule(
            {
              rowLevelPermissionRuleManifest: {
                universalIdentifier: ROW_LEVEL_PERMISSION_RULE_UID,
                objectUniversalIdentifier: OBJECT_UID,
              },
              ...ROLE_CHILD_CONVERSION_CONTEXT,
            },
          ),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: [],
    knownGaps: {},
  },
  {
    metadataName: 'permissionFlag',
    emittedProperties: Object.keys(
      fromFlatPermissionFlagToPermissionFlagManifest({
        flatPermissionFlag:
          fromPermissionFlagManifestToUniversalFlatPermissionFlag({
            permissionFlagManifest: PERMISSION_FLAG_MANIFEST,
            applicationUniversalIdentifier: APP_UID,
            now: NOW,
          }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: [],
    knownGaps: {
      isRelevantForUsers: APPLICATION_PERMISSION_FLAG_PRESENTATION_DEFAULTS,
      isRelevantForAgents: APPLICATION_PERMISSION_FLAG_PRESENTATION_DEFAULTS,
      isRelevantForApiKeys: APPLICATION_PERMISSION_FLAG_PRESENTATION_DEFAULTS,
      position: APPLICATION_PERMISSION_FLAG_PRESENTATION_DEFAULTS,
    },
  },
  {
    metadataName: 'workflow',
    emittedProperties: Object.keys(
      exportWorkflowManifestOrThrow(WORKFLOW_MANIFEST),
    ),
    renamedProperties: { versionDefinitionHash: 'version' },
    workspaceLocalProperties: ['isPrivate', 'runAs'],
    knownGaps: {
      isSystem: 'system workflows are reported as excluded',
      lastPublishedCoreWorkflowVersionId:
        'the sync points it at the active version, or at the one it publishes from the definition',
    },
  },
  {
    metadataName: 'trigger',
    emittedProperties: Object.keys(EXPORTED_TRIGGER_MANIFEST),
    renamedProperties: {
      universalSettings: 'settings',
      targetSettings: 'instructions',
    },
    workspaceLocalProperties: ['isPrivate'],
    knownGaps: {
      logicFunctionUniversalIdentifier:
        'the trigger is written in the logic function it runs',
      agentUniversalIdentifier: 'the trigger is written in the agent it runs',
      workflowUniversalIdentifier:
        'workflow triggers are exported with their workflow',
      inboxThreadId: 'conversation triggers are reported as excluded',
      expiresAt: 'only conversation triggers expire',
    },
  },
  {
    metadataName: 'agent',
    emittedProperties: Object.keys(EXPORTED_AGENT_MANIFEST),
    renamedProperties: {},
    workspaceLocalProperties: [
      ...WORKSPACE_LOCAL_PROPERTIES,
      'isPrivate',
      'humanReview',
    ],
    knownGaps: {
      modelConfiguration:
        'no manifest slot; an agent with one is reported as unsupported',
      isSystem:
        'always true for application agents; any other value is reported as unsupported',
    },
  },
  {
    metadataName: 'roleTarget',
    emittedProperties: Object.keys(EXPORTED_AGENT_MANIFEST),
    renamedProperties: { agentUniversalIdentifier: 'universalIdentifier' },
    workspaceLocalProperties: [],
    knownGaps: {
      userWorkspaceId:
        'member role assignments are reported as excluded, only agent roles are exported',
      apiKeyId:
        'API key role assignments are reported as excluded, only agent roles are exported',
      webhookUniversalIdentifier:
        'webhook role assignments are reported as excluded, only agent roles are exported',
      workflowUniversalIdentifier:
        'workflow role assignments are reported as excluded, only agent roles are exported',
      isSystemSideEffect:
        'only the system holds a role for a member this way, and member role assignments are reported as excluded',
    },
  },
  {
    metadataName: 'skill',
    emittedProperties: Object.keys(
      fromFlatSkillToSkillManifest({
        flatSkill: fromSkillManifestToUniversalFlatSkill({
          skillManifest: SKILL_MANIFEST,
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        }),
      }),
    ),
    renamedProperties: {},
    workspaceLocalProperties: WORKSPACE_LOCAL_PROPERTIES,
    knownGaps: {
      isSystem:
        'always false for application skills; any other value is reported as unsupported',
    },
  },
  {
    metadataName: 'relatedRecordPath',
    emittedProperties: Object.keys(
      fromFlatRelatedRecordPathToRelatedRecordPathManifest({
        flatRelatedRecordPath:
          fromRelatedRecordPathManifestToUniversalFlatRelatedRecordPath({
            relatedRecordPathManifest: RELATED_RECORD_PATH_MANIFEST,
            applicationUniversalIdentifier: APP_UID,
            now: NOW,
          }),
      }),
    ),
    renamedProperties: {
      objectMetadataUniversalIdentifier: 'objectUniversalIdentifier',
    },
    workspaceLocalProperties: WORKSPACE_LOCAL_PROPERTIES,
    knownGaps: {},
  },
  {
    metadataName: 'agentChatChannel',
    emittedProperties: Object.keys(
      fromFlatInboxChannelToInboxChannelManifest({
        flatInboxChannel: fromInboxChannelManifestToUniversalFlatInboxChannel({
          inboxChannelManifest: INBOX_CHANNEL_MANIFEST,
          position: 0,
          applicationUniversalIdentifier: APP_UID,
          now: NOW,
        }),
        roleUniversalIdentifiers: [],
      }),
    ),
    renamedProperties: {},
    // The workspace orders its channels; a definition places a new one last
    workspaceLocalProperties: ['position'],
    knownGaps: {},
  },
];

describe('export coverage of the compared properties', () => {
  it.each(EXPORTED_KINDS)(
    'should emit every compared property of $metadataName or account for it explicitly',
    ({
      metadataName,
      emittedProperties,
      renamedProperties,
      workspaceLocalProperties,
      knownGaps,
    }) => {
      const comparedProperties: readonly string[] =
        ALL_UNIVERSAL_FLAT_ENTITY_PROPERTIES_TO_COMPARE_AND_STRINGIFY[
          metadataName
        ].propertiesToCompare;
      const unaccounted = comparedProperties.filter(
        (property) =>
          !emittedProperties.includes(
            renamedProperties[property] ?? property,
          ) &&
          !workspaceLocalProperties.includes(property) &&
          !(property in knownGaps),
      );

      expect(unaccounted).toEqual([]);
    },
  );

  it.each(EXPORTED_KINDS)(
    'should not keep accounting for a property of $metadataName that is now emitted or no longer compared',
    ({
      metadataName,
      emittedProperties,
      renamedProperties,
      workspaceLocalProperties,
      knownGaps,
    }) => {
      const comparedProperties: readonly string[] =
        ALL_UNIVERSAL_FLAT_ENTITY_PROPERTIES_TO_COMPARE_AND_STRINGIFY[
          metadataName
        ].propertiesToCompare;
      const staleEntries = [
        ...workspaceLocalProperties,
        ...Object.keys(knownGaps),
        ...Object.keys(renamedProperties),
      ].filter(
        (property) =>
          emittedProperties.includes(property) ||
          !comparedProperties.includes(property),
      );

      expect(staleEntries).toEqual([]);
    },
  );
});
