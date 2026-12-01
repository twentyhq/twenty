import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import {
  CommandMenuItemAvailabilityType,
  NavigationMenuItemType,
  PageLayoutType,
  ViewOpenRecordIn,
  ViewType,
} from 'twenty-shared/types';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { buildAllFlatEntityOperationRecordByMetadataNameFromFromTo } from 'src/engine/core-modules/application/application-manifest/utils/build-all-flat-entity-operation-record-by-metadata-name-from-from-to.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FlatWebhook } from 'src/engine/metadata-modules/flat-webhook/types/flat-webhook.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';

const APPLICATION_UNIVERSAL_IDENTIFIER = 'application-universal-identifier';

const SYNCABLE = {
  applicationId: 'application-id',
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  createdAt: '2026-08-27T00:00:00.000Z',
  updatedAt: '2026-08-27T00:00:00.000Z',
} as const;

const PAGE_LAYOUT: FlatPageLayout = {
  ...SYNCABLE,
  id: 'page-layout-id',
  universalIdentifier: 'page-layout-universal-identifier',
  name: 'App page',
  type: PageLayoutType.RECORD_PAGE,
  objectMetadataId: null,
  objectMetadataUniversalIdentifier: null,
  defaultTabToFocusOnMobileAndSidePanelId: null,
  defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier: null,
  navigationMenuItemIds: [],
  tabIds: [],
  navigationMenuItemUniversalIdentifiers: [],
  tabUniversalIdentifiers: [],
  isSystemSideEffect: false,
  isFirstTabPinned: true,
  deletedAt: null,
};

const ROLE_TARGET: FlatRoleTarget = {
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

const WEBHOOK: FlatWebhook = {
  ...SYNCABLE,
  id: 'webhook-id',
  universalIdentifier: 'webhook-universal-identifier',
  targetUrl: 'https://example.com/hook',
  operations: ['*.*'],
  description: null,
  secret: 'webhook-secret',
  deletedAt: null,
};

const COMMAND_MENU_ITEM: FlatCommandMenuItem = {
  ...SYNCABLE,
  id: 'command-menu-item-id',
  universalIdentifier: 'command-menu-item-universal-identifier',
  workflowVersionId: null,
  coreWorkflowVersionId: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: EngineComponentKey.NAVIGATION,
  label: 'App command',
  icon: null,
  shortLabel: null,
  position: 0,
  isPinned: false,
  isActive: true,
  overrides: null,
  universalOverrides: null,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  payload: null,
  hotKeys: null,
  conditionalAvailabilityExpression: null,
  conditionalPinnedExpression: null,
  availabilityCoreObjectName: null,
  availabilityObjectMetadataId: null,
  availabilityObjectMetadataUniversalIdentifier: null,
  navigationTargetObjectMetadataId: null,
  navigationTargetObjectMetadataUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  isSystemSideEffect: false,
};

const NAVIGATION_MENU_ITEM: FlatNavigationMenuItem = {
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

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  'workspace-custom-application-universal-identifier';

const AGENT: FlatAgent = {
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

const SKILL: FlatSkill = {
  ...SYNCABLE,
  id: 'skill-id',
  universalIdentifier: 'skill-universal-identifier',
  name: 'summarize',
  label: 'Summarize',
  icon: null,
  description: null,
  content: 'Summarize the record',
  isSystem: false,
  isActive: true,
  overrides: null,
};

const buildAllFlatEntityMapsWithAgentAndSkill = ({
  agent,
  skill,
}: {
  agent: FlatAgent;
  skill: FlatSkill;
}) => {
  const allFlatEntityMaps = createEmptyAllFlatEntityMaps();

  allFlatEntityMaps.flatAgentMaps = addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: agent,
    flatEntityMaps: allFlatEntityMaps.flatAgentMaps,
  });
  allFlatEntityMaps.flatSkillMaps = addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: skill,
    flatEntityMaps: allFlatEntityMaps.flatSkillMaps,
  });

  return allFlatEntityMaps;
};

const BUILD_OPTIONS = {
  isSystemBuild: false,
  inferDeletionFromMissingEntities: true,
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
} as const;

const buildAllFlatEntityMapsWithPageLayout = (pageLayout: FlatPageLayout) => {
  const allFlatEntityMaps = createEmptyAllFlatEntityMaps();

  allFlatEntityMaps.flatPageLayoutMaps = addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: pageLayout,
    flatEntityMaps: allFlatEntityMaps.flatPageLayoutMaps,
  });

  return allFlatEntityMaps;
};

const buildOperationRecord = ({
  fromAllFlatEntityMaps = createEmptyAllFlatEntityMaps(),
  toAllUniversalFlatEntityMaps = createEmptyAllFlatEntityMaps(),
  existingAllFlatEntityMaps = fromAllFlatEntityMaps,
}: {
  fromAllFlatEntityMaps?: AllFlatEntityMaps;
  toAllUniversalFlatEntityMaps?: AllFlatEntityMaps;
  existingAllFlatEntityMaps?: AllFlatEntityMaps;
}) =>
  buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
    fromAllFlatEntityMaps,
    toAllUniversalFlatEntityMaps,
    existingAllFlatEntityMaps,
    buildOptions: BUILD_OPTIONS,
  });

const inferDeletionOf = (
  buildFromAllFlatEntityMaps: (
    allFlatEntityMaps: AllFlatEntityMaps,
  ) => AllFlatEntityMaps,
) =>
  buildOperationRecord({
    fromAllFlatEntityMaps: buildFromAllFlatEntityMaps(
      createEmptyAllFlatEntityMaps(),
    ),
  });

const withRoleTarget =
  (flatRoleTarget: FlatRoleTarget) =>
  (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatRoleTargetMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatRoleTarget,
      flatEntityMaps: allFlatEntityMaps.flatRoleTargetMaps,
    }),
  });

const ROLE = {
  ...SYNCABLE,
  id: 'role-id',
  universalIdentifier: 'role-universal-identifier',
  label: 'App role',
  isEditable: true,
} as FlatRole;

const withRole =
  (flatRole: FlatRole) => (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatRoleMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatRole,
      flatEntityMaps: allFlatEntityMaps.flatRoleMaps,
    }),
  });

const withWebhook =
  (flatWebhook: FlatWebhook) => (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatWebhookMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatWebhook,
      flatEntityMaps: allFlatEntityMaps.flatWebhookMaps,
    }),
  });

const withCommandMenuItem =
  (flatCommandMenuItem: FlatCommandMenuItem) =>
  (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatCommandMenuItemMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatCommandMenuItem,
      flatEntityMaps: allFlatEntityMaps.flatCommandMenuItemMaps,
    }),
  });

const withNavigationMenuItem =
  (flatNavigationMenuItem: FlatNavigationMenuItem) =>
  (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatNavigationMenuItemMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatNavigationMenuItem,
      flatEntityMaps: allFlatEntityMaps.flatNavigationMenuItemMaps,
    }),
  });

const withAgent =
  (flatAgent: FlatAgent) => (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatAgentMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatAgent,
      flatEntityMaps: allFlatEntityMaps.flatAgentMaps,
    }),
  });

const withView =
  (flatView: FlatView) => (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatViewMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatView,
      flatEntityMaps: allFlatEntityMaps.flatViewMaps,
    }),
  });

const withWorkflow =
  (flatWorkflow: FlatWorkflow) => (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatWorkflowMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatWorkflow,
      flatEntityMaps: allFlatEntityMaps.flatWorkflowMaps,
    }),
  });

const withWorkflowVersion =
  (flatWorkflowVersion: FlatWorkflowVersion) =>
  (allFlatEntityMaps: AllFlatEntityMaps) => ({
    ...allFlatEntityMaps,
    flatWorkflowVersionMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: flatWorkflowVersion,
      flatEntityMaps: allFlatEntityMaps.flatWorkflowVersionMaps,
    }),
  });

const allFlatEntityMapsWith = (
  ...builders: ((allFlatEntityMaps: AllFlatEntityMaps) => AllFlatEntityMaps)[]
) =>
  builders.reduce(
    (allFlatEntityMaps, build) => build(allFlatEntityMaps),
    createEmptyAllFlatEntityMaps(),
  );

const MEMBER_USER_WORKSPACE_ID = 'a-member-user-workspace-id';

const PRIVATE_AGENT: FlatAgent = {
  ...AGENT,
  isSystem: false,
  isPrivate: true,
  createdByUserWorkspaceId: MEMBER_USER_WORKSPACE_ID,
};

const VIEW: FlatView = {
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

const PRIVATE_VIEW: FlatView = {
  ...VIEW,
  isPrivate: true,
  createdByUserWorkspaceId: MEMBER_USER_WORKSPACE_ID,
};

const PRIVATE_WORKFLOW: FlatWorkflow = {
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

const WORKFLOW_VERSION: FlatWorkflowVersion = {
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

const viewNavigationMenuItem = (
  flatView: FlatView,
): FlatNavigationMenuItem => ({
  ...NAVIGATION_MENU_ITEM,
  type: NavigationMenuItemType.VIEW,
  link: null,
  viewId: flatView.id,
  viewUniversalIdentifier: flatView.universalIdentifier,
});

describe('buildAllFlatEntityOperationRecordByMetadataNameFromFromTo', () => {
  it('does not delete a member role assignment the manifest cannot express', () => {
    const result = inferDeletionOf(
      withRoleTarget({
        ...ROLE_TARGET,
        isSystemSideEffect: false,
        userWorkspaceId: 'a-member-user-workspace-id',
      }),
    );

    expect(result.roleTarget?.flatEntityToDelete).toBeUndefined();
  });

  it('does not delete an API key role assignment the manifest cannot express', () => {
    const result = inferDeletionOf(
      withRoleTarget({ ...ROLE_TARGET, apiKeyId: 'an-api-key-id' }),
    );

    expect(result.roleTarget?.flatEntityToDelete).toBeUndefined();
  });

  it('still deletes a role assignment that is not bound to a member or an API key', () => {
    const result = inferDeletionOf(
      withRoleTarget({ ...ROLE_TARGET, agentId: 'an-agent-id' }),
    );

    expect(
      result.roleTarget?.flatEntityToDelete?.[ROLE_TARGET.universalIdentifier],
    ).toBeDefined();
  });

  it('does not delete a non-editable role the manifest cannot express', () => {
    const result = inferDeletionOf(withRole({ ...ROLE, isEditable: false }));

    expect(result.role?.flatEntityToDelete).toBeUndefined();
  });

  it.each([
    ['keeps', false],
    ['deletes', true],
  ])(
    '%s the permissions of a role whose editability is %s',
    (_, isEditable) => {
      const objectPermission = {
        ...SYNCABLE,
        id: 'object-permission-id',
        universalIdentifier: 'object-permission-universal-identifier',
        roleUniversalIdentifier: ROLE.universalIdentifier,
        objectMetadataUniversalIdentifier: 'object-universal-identifier',
      } as FlatObjectPermission;

      const result = inferDeletionOf((allFlatEntityMaps) => ({
        ...withRole({ ...ROLE, isEditable })(allFlatEntityMaps),
        flatObjectPermissionMaps: addFlatEntityToFlatEntityMapsOrThrow({
          flatEntity: objectPermission,
          flatEntityMaps: allFlatEntityMaps.flatObjectPermissionMaps,
        }),
      }));

      expect(
        isDefined(
          result.objectPermission?.flatEntityToDelete?.[
            objectPermission.universalIdentifier
          ],
        ),
      ).toBe(isEditable);
    },
  );

  it('still deletes an editable role', () => {
    const result = inferDeletionOf(withRole(ROLE));

    expect(
      result.role?.flatEntityToDelete?.[ROLE.universalIdentifier],
    ).toBeDefined();
  });

  it('does not delete a webhook the manifest cannot express', () => {
    const result = inferDeletionOf(withWebhook(WEBHOOK));

    expect(result.webhook?.flatEntityToDelete).toBeUndefined();
  });

  it('does not delete a workflow trigger command the manifest cannot express', () => {
    const result = inferDeletionOf(
      withCommandMenuItem({
        ...COMMAND_MENU_ITEM,
        engineComponentKey: EngineComponentKey.TRIGGER_WORKFLOW_VERSION,
        workflowVersionId: 'a-workflow-version-id',
      }),
    );

    expect(result.commandMenuItem?.flatEntityToDelete).toBeUndefined();
  });

  it('does not delete a workflow trigger command that only carries its core pointer', () => {
    const result = inferDeletionOf(
      withCommandMenuItem({
        ...COMMAND_MENU_ITEM,
        engineComponentKey: EngineComponentKey.TRIGGER_WORKFLOW_VERSION,
        workflowVersionId: null,
        coreWorkflowVersionId: 'a-core-workflow-version-id',
      }),
    );

    expect(result.commandMenuItem?.flatEntityToDelete).toBeUndefined();
  });

  it('does not delete a command without the front component its manifest requires', () => {
    const result = inferDeletionOf(withCommandMenuItem(COMMAND_MENU_ITEM));

    expect(result.commandMenuItem?.flatEntityToDelete).toBeUndefined();
  });

  it('still deletes a command the manifest can express', () => {
    const result = inferDeletionOf(
      withCommandMenuItem({
        ...COMMAND_MENU_ITEM,
        engineComponentKey: EngineComponentKey.FRONT_COMPONENT_RENDERER,
        frontComponentId: 'a-front-component-id',
        frontComponentUniversalIdentifier:
          'a-front-component-universal-identifier',
      }),
    );

    expect(
      result.commandMenuItem?.flatEntityToDelete?.[
        COMMAND_MENU_ITEM.universalIdentifier
      ],
    ).toBeDefined();
  });

  it('does not delete a personal navigation item the manifest cannot express', () => {
    const result = inferDeletionOf(
      withNavigationMenuItem({
        ...NAVIGATION_MENU_ITEM,
        userWorkspaceId: 'a-member-user-workspace-id',
      }),
    );

    expect(result.navigationMenuItem?.flatEntityToDelete).toBeUndefined();
  });

  it('does not delete a record pinned navigation item the manifest cannot express', () => {
    const result = inferDeletionOf(
      withNavigationMenuItem({
        ...NAVIGATION_MENU_ITEM,
        targetRecordId: 'a-record-id',
      }),
    );

    expect(result.navigationMenuItem?.flatEntityToDelete).toBeUndefined();
  });

  it.each([
    ['workflow', { workflowId: 'a-workflow-id' }],
    ['agent', { agentId: 'an-agent-id' }],
  ])(
    'does not delete a %s pinned navigation item the manifest cannot express',
    (_, pinnedTarget) => {
      const result = inferDeletionOf(
        withNavigationMenuItem({ ...NAVIGATION_MENU_ITEM, ...pinnedTarget }),
      );

      expect(result.navigationMenuItem?.flatEntityToDelete).toBeUndefined();
    },
  );

  it('still deletes a workspace navigation item', () => {
    const result = inferDeletionOf(
      withNavigationMenuItem(NAVIGATION_MENU_ITEM),
    );

    expect(
      result.navigationMenuItem?.flatEntityToDelete?.[
        NAVIGATION_MENU_ITEM.universalIdentifier
      ],
    ).toBeDefined();
  });

  it('does not update an unpinned layout when its manifest is unchanged', () => {
    const result = buildOperationRecord({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithPageLayout({
        ...PAGE_LAYOUT,
        isFirstTabPinned: false,
      }),
      toAllUniversalFlatEntityMaps:
        buildAllFlatEntityMapsWithPageLayout(PAGE_LAYOUT),
    });

    expect(result).toEqual({});
  });

  it('accepts app updates without replacing the workspace pin choice', () => {
    const result = buildOperationRecord({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithPageLayout({
        ...PAGE_LAYOUT,
        isFirstTabPinned: false,
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithPageLayout({
        ...PAGE_LAYOUT,
        name: 'Updated app page',
      }),
    });

    expect(result.pageLayout?.flatEntityToUpdate).toEqual({
      [PAGE_LAYOUT.universalIdentifier]: {
        ...PAGE_LAYOUT,
        name: 'Updated app page',
        isFirstTabPinned: false,
      },
    });
  });

  it('keeps a role assignable to applications when its manifest is synced back', () => {
    const buildAllFlatEntityMapsWithRole = (flatRole: FlatRole) =>
      withRole(flatRole)(createEmptyAllFlatEntityMaps());

    const result = buildOperationRecord({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithRole({
        ...ROLE,
        canBeAssignedToApplications: true,
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithRole({
        ...ROLE,
        canBeAssignedToApplications: false,
      }),
    });

    expect(result).toEqual({});
  });

  it('uses the app default when creating a layout', () => {
    const result = buildOperationRecord({
      fromAllFlatEntityMaps: createEmptyAllFlatEntityMaps(),
      toAllUniversalFlatEntityMaps:
        buildAllFlatEntityMapsWithPageLayout(PAGE_LAYOUT),
    });

    expect(result.pageLayout?.flatEntityToCreate).toEqual({
      [PAGE_LAYOUT.universalIdentifier]: PAGE_LAYOUT,
    });
  });

  it('keeps workspace overrides and archives of agents and skills across a sync', () => {
    const workspaceAgent: FlatAgent = {
      ...AGENT,
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          prompt: 'Research the market',
          isActive: false,
        },
      },
    };
    const workspaceSkill: FlatSkill = {
      ...SKILL,
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          content: 'Summarize in one line',
          isActive: false,
        },
      },
    };

    const result = buildOperationRecord({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: workspaceAgent,
        skill: workspaceSkill,
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: { ...AGENT, label: 'Lead researcher' },
        skill: { ...SKILL, label: 'Summarize record' },
      }),
    });

    expect(result.agent?.flatEntityToUpdate).toEqual({
      [AGENT.universalIdentifier]: {
        ...workspaceAgent,
        label: 'Lead researcher',
      },
    });
    expect(result.skill?.flatEntityToUpdate).toEqual({
      [SKILL.universalIdentifier]: {
        ...workspaceSkill,
        label: 'Summarize record',
      },
    });
  });

  it('keeps a skill the workspace deactivated before overrides existed', () => {
    const result = buildOperationRecord({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: AGENT,
        skill: { ...SKILL, isActive: false },
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: AGENT,
        skill: SKILL,
      }),
    });

    expect(result).toEqual({});
  });

  describe('private metadata', () => {
    it('does not delete a private agent missing from the manifest', () => {
      const result = inferDeletionOf(withAgent(PRIVATE_AGENT));

      expect(result).toEqual({});
    });

    it('does not update a private agent from the manifest', () => {
      const result = buildOperationRecord({
        fromAllFlatEntityMaps: allFlatEntityMapsWith(withAgent(PRIVATE_AGENT)),
        toAllUniversalFlatEntityMaps: allFlatEntityMapsWith(
          withAgent({ ...AGENT, prompt: 'Rewritten prompt' }),
        ),
      });

      expect(result).toEqual({});
    });

    it('does not delete the role assignment of a private agent', () => {
      const result = inferDeletionOf((allFlatEntityMaps) =>
        withRoleTarget({
          ...ROLE_TARGET,
          agentId: PRIVATE_AGENT.id,
          agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
        })(withAgent(PRIVATE_AGENT)(allFlatEntityMaps)),
      );

      expect(result).toEqual({});
    });

    it('does not assign a role to a private agent', () => {
      const result = buildOperationRecord({
        fromAllFlatEntityMaps: allFlatEntityMapsWith(withAgent(PRIVATE_AGENT)),
        toAllUniversalFlatEntityMaps: allFlatEntityMapsWith(
          withRoleTarget({
            ...ROLE_TARGET,
            agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
          }),
        ),
      });

      expect(result).toEqual({});
    });

    it('does not delete a private view or its navigation item', () => {
      const result = inferDeletionOf((allFlatEntityMaps) =>
        withNavigationMenuItem(viewNavigationMenuItem(PRIVATE_VIEW))(
          withView(PRIVATE_VIEW)(allFlatEntityMaps),
        ),
      );

      expect(result).toEqual({});
    });

    it('treats a view made private through an override as private', () => {
      const result = inferDeletionOf(
        withView({
          ...VIEW,
          overrides: {
            [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
              isPrivate: true,
            },
          },
        }),
      );

      expect(result).toEqual({});
    });

    it('does not attach an entity to a private view of another application', () => {
      const result = buildOperationRecord({
        toAllUniversalFlatEntityMaps: allFlatEntityMapsWith(
          withNavigationMenuItem(viewNavigationMenuItem(PRIVATE_VIEW)),
        ),
        existingAllFlatEntityMaps: allFlatEntityMapsWith(
          withView({
            ...PRIVATE_VIEW,
            applicationId: 'another-application-id',
            applicationUniversalIdentifier:
              'another-application-universal-identifier',
          }),
        ),
      });

      expect(result).toEqual({});
    });

    it('keeps a manifest view that reuses the identifier of a private view the app does not own', () => {
      const result = buildOperationRecord({
        toAllUniversalFlatEntityMaps: allFlatEntityMapsWith(withView(VIEW)),
        existingAllFlatEntityMaps: allFlatEntityMapsWith(
          withView({
            ...PRIVATE_VIEW,
            applicationId: 'another-application-id',
            applicationUniversalIdentifier:
              'another-application-universal-identifier',
          }),
        ),
      });

      expect(
        result.view?.flatEntityToCreate?.[VIEW.universalIdentifier],
      ).toBeDefined();
    });

    it('does not delete a private workflow or update its versions', () => {
      const result = buildOperationRecord({
        fromAllFlatEntityMaps: allFlatEntityMapsWith(
          withWorkflow(PRIVATE_WORKFLOW),
          withWorkflowVersion(WORKFLOW_VERSION),
        ),
        toAllUniversalFlatEntityMaps: allFlatEntityMapsWith(
          withWorkflowVersion({ ...WORKFLOW_VERSION, steps: [] }),
        ),
      });

      expect(result).toEqual({});
    });

    it('still deletes a shared view and its navigation item', () => {
      const result = inferDeletionOf((allFlatEntityMaps) =>
        withNavigationMenuItem(viewNavigationMenuItem(VIEW))(
          withView(VIEW)(allFlatEntityMaps),
        ),
      );

      expect(
        result.view?.flatEntityToDelete?.[VIEW.universalIdentifier],
      ).toBeDefined();
      expect(
        result.navigationMenuItem?.flatEntityToDelete?.[
          NAVIGATION_MENU_ITEM.universalIdentifier
        ],
      ).toBeDefined();
    });

    it('still deletes a shared agent', () => {
      const result = inferDeletionOf(
        withAgent({ ...PRIVATE_AGENT, isPrivate: false }),
      );

      expect(
        result.agent?.flatEntityToDelete?.[AGENT.universalIdentifier],
      ).toBeDefined();
    });
  });
});
