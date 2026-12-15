import { isDefined } from 'twenty-shared/utils';
import {
  CommandMenuItemAvailabilityType,
  PageLayoutType,
  PageLayoutWidth,
} from 'twenty-shared/types';

import {
  APPLICATION_FLAT_ENTITY_PROPERTIES,
  NAVIGATION_MENU_ITEM,
  ROLE_TARGET,
  SHARED_AGENT,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/application-manifest-flat-entities.test-util';
import { buildAllFlatEntityOperationRecordByMetadataNameFromFromTo } from 'src/engine/core-modules/application/application-manifest/utils/build-all-flat-entity-operation-record-by-metadata-name-from-from-to.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatMcpServer } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server.type';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatWebhook } from 'src/engine/metadata-modules/flat-webhook/types/flat-webhook.type';

const APPLICATION_UNIVERSAL_IDENTIFIER =
  APPLICATION_FLAT_ENTITY_PROPERTIES.applicationUniversalIdentifier;

const PAGE_LAYOUT: FlatPageLayout = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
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
  filterIds: [],
  navigationMenuItemUniversalIdentifiers: [],
  tabUniversalIdentifiers: [],
  filterUniversalIdentifiers: [],
  isSystemSideEffect: false,
  isFirstTabPinned: true,
  width: PageLayoutWidth.WIDE,
  deletedAt: null,
};

const WEBHOOK: FlatWebhook = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'webhook-id',
  universalIdentifier: 'webhook-universal-identifier',
  targetUrl: 'https://example.com/hook',
  operations: ['*.*'],
  description: null,
  secret: 'webhook-secret',
  deletedAt: null,
};

const COMMAND_MENU_ITEM: FlatCommandMenuItem = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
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
  conditionalAvailability: null,
  conditionalPinned: null,
  availabilityNativePageKey: null,
  availabilityObjectMetadataId: null,
  availabilityObjectMetadataUniversalIdentifier: null,
  navigationTargetObjectMetadataId: null,
  navigationTargetObjectMetadataUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  isSystemSideEffect: false,
};

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  'workspace-custom-application-universal-identifier';

const SKILL: FlatSkill = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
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

const MCP_SERVER: FlatMcpServer = {
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
  id: 'mcp-server-id',
  universalIdentifier: 'mcp-server-universal-identifier',
  name: 'docs',
  label: 'Docs',
  url: 'https://docs.example.com/mcp',
  connectionProviderId: null,
  connectionProviderUniversalIdentifier: null,
  isActive: true,
  tools: [],
  toolsSyncedAt: null,
  toolsSyncError: null,
};

const buildAllFlatEntityMapsWithMcpServer = (mcpServer: FlatMcpServer) => {
  const allFlatEntityMaps = createEmptyAllFlatEntityMaps();

  allFlatEntityMaps.flatMcpServerMaps = addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: mcpServer,
    flatEntityMaps: allFlatEntityMaps.flatMcpServerMaps,
  });

  return allFlatEntityMaps;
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

const inferDeletionOf = (
  buildFromAllFlatEntityMaps: (
    allFlatEntityMaps: AllFlatEntityMaps,
  ) => AllFlatEntityMaps,
) =>
  buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
    fromAllFlatEntityMaps: buildFromAllFlatEntityMaps(
      createEmptyAllFlatEntityMaps(),
    ),
    toAllUniversalFlatEntityMaps: createEmptyAllFlatEntityMaps(),
    buildOptions: BUILD_OPTIONS,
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
  ...APPLICATION_FLAT_ENTITY_PROPERTIES,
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
        ...APPLICATION_FLAT_ENTITY_PROPERTIES,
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

  it('keeps dashboard widget bindings omitted from a manifest', () => {
    const binding: FlatPageLayoutFilterBinding = {
      ...APPLICATION_FLAT_ENTITY_PROPERTIES,
      id: 'binding-id',
      universalIdentifier: 'binding-universal-identifier',
      pageLayoutFilterId: 'filter-id',
      pageLayoutFilterUniversalIdentifier: 'filter-universal-identifier',
      pageLayoutWidgetId: 'widget-id',
      pageLayoutWidgetUniversalIdentifier: 'widget-universal-identifier',
      fieldMetadataId: 'field-id',
      fieldMetadataUniversalIdentifier: 'field-universal-identifier',
      relationTargetFieldMetadataId: null,
      relationTargetFieldMetadataUniversalIdentifier: null,
      subFieldName: null,
      isActive: true,
      deletedAt: null,
      overrides: null,
    };
    const result = inferDeletionOf((maps) => ({
      ...maps,
      flatPageLayoutFilterBindingMaps: addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity: binding,
        flatEntityMaps: maps.flatPageLayoutFilterBindingMaps,
      }),
    }));

    expect(result.pageLayoutFilterBinding?.flatEntityToDelete).toBeUndefined();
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
    const result = buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithPageLayout({
        ...PAGE_LAYOUT,
        isFirstTabPinned: false,
      }),
      toAllUniversalFlatEntityMaps:
        buildAllFlatEntityMapsWithPageLayout(PAGE_LAYOUT),
      buildOptions: BUILD_OPTIONS,
    });

    expect(result).toEqual({});
  });

  it('accepts app updates without replacing the workspace pin choice', () => {
    const result = buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithPageLayout({
        ...PAGE_LAYOUT,
        isFirstTabPinned: false,
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithPageLayout({
        ...PAGE_LAYOUT,
        name: 'Updated app page',
      }),
      buildOptions: BUILD_OPTIONS,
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

    const result = buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithRole({
        ...ROLE,
        canBeAssignedToApplications: true,
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithRole({
        ...ROLE,
        canBeAssignedToApplications: false,
      }),
      buildOptions: BUILD_OPTIONS,
    });

    expect(result).toEqual({});
  });

  it.each<[string, Partial<FlatMcpServer>]>([
    [
      'fetched its tools',
      {
        tools: [
          {
            name: 'search_docs',
            description: null,
            inputSchema: { type: 'object' },
            annotations: null,
          },
        ],
        toolsSyncedAt: '2026-12-01T00:00:00.000Z',
        toolsSyncError: null,
      },
    ],
    [
      'failed to fetch its tools',
      { tools: [], toolsSyncedAt: null, toolsSyncError: 'Connection refused' },
    ],
  ])(
    'does not update an MCP server that %s when its manifest is unchanged',
    (_, toolsState) => {
      const result = buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
        fromAllFlatEntityMaps: buildAllFlatEntityMapsWithMcpServer({
          ...MCP_SERVER,
          ...toolsState,
        }),
        toAllUniversalFlatEntityMaps:
          buildAllFlatEntityMapsWithMcpServer(MCP_SERVER),
        buildOptions: BUILD_OPTIONS,
      });

      expect(result).toEqual({});
    },
  );

  it('uses the app default when creating a layout', () => {
    const result = buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
      fromAllFlatEntityMaps: createEmptyAllFlatEntityMaps(),
      toAllUniversalFlatEntityMaps:
        buildAllFlatEntityMapsWithPageLayout(PAGE_LAYOUT),
      buildOptions: BUILD_OPTIONS,
    });

    expect(result.pageLayout?.flatEntityToCreate).toEqual({
      [PAGE_LAYOUT.universalIdentifier]: PAGE_LAYOUT,
    });
  });

  it('keeps workspace overrides and archives of agents and skills across a sync', () => {
    const workspaceAgent: FlatAgent = {
      ...SHARED_AGENT,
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

    const result = buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: workspaceAgent,
        skill: workspaceSkill,
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: { ...SHARED_AGENT, label: 'Lead researcher' },
        skill: { ...SKILL, label: 'Summarize record' },
      }),
      buildOptions: BUILD_OPTIONS,
    });

    expect(result.agent?.flatEntityToUpdate).toEqual({
      [SHARED_AGENT.universalIdentifier]: {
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
    const result = buildAllFlatEntityOperationRecordByMetadataNameFromFromTo({
      fromAllFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: SHARED_AGENT,
        skill: { ...SKILL, isActive: false },
      }),
      toAllUniversalFlatEntityMaps: buildAllFlatEntityMapsWithAgentAndSkill({
        agent: SHARED_AGENT,
        skill: SKILL,
      }),
      buildOptions: BUILD_OPTIONS,
    });

    expect(result).toEqual({});
  });
});
