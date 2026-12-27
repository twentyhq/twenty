import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { type RoleManifest } from 'twenty-shared/application';
import { IconLock } from 'twenty-ui/icon';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { CoreAgentPermissionsSection } from '@/object-core/agents/components/CoreAgentPermissionsSection';
import { SidePanelCoreAgentPermissionsPage } from '@/object-core/agents/components/SidePanelCoreAgentPermissionsPage';
import { coreAgentDraftRoleFamilyState } from '@/object-core/agents/states/coreAgentDraftRoleFamilyState';
import { coreAgentInitialDraftRoleFamilyState } from '@/object-core/agents/states/coreAgentInitialDraftRoleFamilyState';
import { coreAgentNewRoleIdFamilyState } from '@/object-core/agents/states/coreAgentNewRoleIdFamilyState';
import { buildCoreAgentNewRole } from '@/object-core/agents/utils/buildCoreAgentNewRole';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const AGENT_ID = 'agent-id';
const ROLE_ID = 'role-id';

let mockAgentApplicationId: string | null = null;

jest.mock('@/object-core/agents/hooks/useCoreAgentSidePanelAgent', () => ({
  useCoreAgentSidePanelAgent: () => ({
    agent: {
      id: 'agent-id',
      roleId: null,
      applicationId: mockAgentApplicationId,
    },
    loading: false,
  }),
}));

jest.mock('@/object-core/agents/hooks/useIsCoreAgentReadOnly', () => ({
  useIsCoreAgentReadOnly: () => mockAgentApplicationId !== null,
}));

const mockPermissionFlag = {
  universalIdentifier: 'linkedin-search',
  applicationId: 'linkedin-id',
  permissionType: 'tool',
  label: 'Search LinkedIn',
  description: '',
  Icon: IconLock,
  isRelevantForUsers: true,
  isRelevantForAgents: true,
  isRelevantForApiKeys: true,
};

jest.mock(
  '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags',
  () => ({ useSettingsPermissionFlags: () => [mockPermissionFlag] }),
);

jest.mock('@/mcp-servers/hooks/useFindManyMcpServers', () => ({
  useFindManyMcpServers: () => ({
    mcpServers: [
      {
        id: 'linear-server',
        label: 'Linear',
        isActive: true,
        applicationId: 'linear-id',
        tools: [
          { name: 'list_issues', annotations: { title: 'List issues' } },
          { name: 'save_issue', annotations: null },
        ],
      },
    ],
  }),
}));

const buildInstalledApplication = (name: string) => ({
  ...mockCurrentWorkspace.installedApplications[0],
  id: `${name.toLowerCase()}-id`,
  universalIdentifier: name.toLowerCase(),
  name,
});

const buildLogicFunction = ({
  id,
  name,
  toolTriggerSettings,
}: {
  id: string;
  name: string;
  toolTriggerSettings: object | null;
}) => ({
  id,
  name,
  toolTriggerSettings,
  workflowActionTriggerSettings: null,
  applicationId: 'linkedin-id',
});

const renderWithAgentRole = ({
  children,
  roleOverrides = {},
}: {
  children: ReactNode;
  roleOverrides?: Partial<RoleManifest>;
}) => {
  const MetadataWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
    onInitializeJotaiStore: (store) => {
      const role = {
        ...buildCoreAgentNewRole({
          roleId: ROLE_ID,
          label: 'Agent role',
          description: '',
        }),
        ...roleOverrides,
      };

      store.set(coreAgentNewRoleIdFamilyState.atomFamily(AGENT_ID), ROLE_ID);
      store.set(coreAgentDraftRoleFamilyState.atomFamily(AGENT_ID), role);
      store.set(
        coreAgentInitialDraftRoleFamilyState.atomFamily(AGENT_ID),
        role,
      );
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        installedApplications: [
          buildInstalledApplication('LinkedIn'),
          buildInstalledApplication('Linear'),
        ],
      });
      store.set(metadataStoreState.atomFamily('logicFunctions'), {
        current: [
          buildLogicFunction({
            id: 'search-people',
            name: 'Search People',
            toolTriggerSettings: {},
          }),
          buildLogicFunction({
            id: 'nightly-sync',
            name: 'Nightly sync',
            toolTriggerSettings: null,
          }),
        ],
        draft: [],
        status: 'up-to-date',
      });
    },
  });

  return render(
    <MetadataWrapper>
      <I18nProvider i18n={i18n}>
        <SidePanelPageComponentInstanceContext.Provider
          value={{ instanceId: 'agent-permissions-page' }}
        >
          <MemoryRouter>{children}</MemoryRouter>
        </SidePanelPageComponentInstanceContext.Provider>
      </I18nProvider>
    </MetadataWrapper>,
  );
};

const renderPage = () =>
  renderWithAgentRole({
    children: <SidePanelCoreAgentPermissionsPage />,
  });

const getDraftRole = () =>
  jotaiStore.get(coreAgentDraftRoleFamilyState.atomFamily(AGENT_ID));

describe('SidePanelCoreAgentPermissionsPage', () => {
  beforeAll(() => {
    // jsdom has no PointerEvent, which the switch dispatches on click
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  beforeEach(() => {
    mockAgentApplicationId = null;
  });

  it('shows only the functions an agent can call and allows the app with all its permissions', async () => {
    renderPage();

    await userEvent.click(screen.getByText('LinkedIn'));

    expect(screen.getByText('Search People')).toBeVisible();
    expect(screen.queryByText('Nightly sync')).not.toBeInTheDocument();
    expect(
      screen.getByRole('switch', { name: /All permissions/ }),
    ).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(
      screen.getByRole('switch', { name: /Can use LinkedIn/ }),
    );

    expect(getDraftRole().applicationPermissions).toEqual([
      {
        applicationUniversalIdentifier: 'linkedin',
        canAccessApplication: true,
        canAccessAllPermissionFlags: true,
      },
    ]);
  });

  it('grants one permission of an app at a time once "All permissions" is off', async () => {
    renderPage();

    await userEvent.click(screen.getByText('LinkedIn'));
    await userEvent.click(
      screen.getByRole('switch', { name: /Can use LinkedIn/ }),
    );
    await userEvent.click(
      screen.getByRole('switch', { name: /All permissions/ }),
    );

    expect(getDraftRole().permissionFlagUniversalIdentifiers ?? []).toEqual([]);

    await userEvent.click(
      screen.getByRole('switch', { name: 'Search LinkedIn' }),
    );

    expect(getDraftRole().permissionFlagUniversalIdentifiers).toEqual([
      'linkedin-search',
    ]);
  });

  it('lists the tools of an MCP server and has no permission switch for an app without permissions', async () => {
    renderPage();

    await userEvent.click(screen.getByText('Linear'));

    expect(screen.getByText('Linear · MCP server')).toBeVisible();
    expect(screen.getByText('List issues')).toBeVisible();
    expect(screen.getByText('save_issue')).toBeVisible();
    expect(
      screen.queryByRole('switch', { name: /All permissions/ }),
    ).not.toBeInTheDocument();
  });

  it('finds an app by the name of one of its tools', async () => {
    renderPage();

    await userEvent.type(
      screen.getByPlaceholderText('Search permissions'),
      'issues',
    );

    expect(screen.getByText('Linear')).toBeVisible();
    expect(screen.queryByText('LinkedIn')).not.toBeInTheDocument();
    expect(screen.queryByText('All apps')).not.toBeInTheDocument();
  });

  it('grants every app at once', async () => {
    renderPage();

    await userEvent.click(screen.getByRole('switch', { name: /All apps/ }));

    expect(getDraftRole().canAccessAllApplications).toBe(true);
    expect(screen.getAllByText(/Can use/)).toHaveLength(2);
  });

  it('goes back from an app to the list of permissions', async () => {
    renderPage();

    await userEvent.click(screen.getByText('LinkedIn'));
    await userEvent.click(screen.getByRole('button', { name: 'Go back' }));

    expect(screen.getByRole('switch', { name: /All apps/ })).toBeVisible();
  });

  it('lets the agent see the records it is allowed to edit', async () => {
    renderPage();

    await userEvent.type(
      screen.getByPlaceholderText('Search permissions'),
      'People',
    );
    await userEvent.click(screen.getByRole('switch', { name: 'Edit' }));

    expect(getDraftRole().recordsPermissions.objects).toEqual([
      expect.objectContaining({
        canReadAllRecords: true,
        canUpdateAllRecords: true,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
      }),
    ]);

    await userEvent.click(screen.getByRole('switch', { name: 'See' }));

    expect(getDraftRole().recordsPermissions.objects).toEqual([
      expect.objectContaining({
        canReadAllRecords: false,
        canUpdateAllRecords: false,
      }),
    ]);
  });

  it('cannot change the permissions of an agent that comes from an app', () => {
    mockAgentApplicationId = 'linkedin-id';
    renderPage();

    expect(
      screen.getByText(/its permissions can't be changed here/),
    ).toBeVisible();
    expect(screen.getByRole('switch', { name: /All apps/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

describe('CoreAgentPermissionsSection', () => {
  const renderSection = (roleOverrides: Partial<RoleManifest>) =>
    renderWithAgentRole({
      children: (
        <CoreAgentPermissionsSection
          agent={{ id: AGENT_ID, roleId: null }}
          isReadOnly={false}
        />
      ),
      roleOverrides,
    });

  it('lists the allowed apps with their tools and removes one', async () => {
    renderSection({
      applicationPermissions: [
        {
          applicationUniversalIdentifier: 'linear',
          canAccessApplication: true,
          canAccessAllPermissionFlags: true,
        },
      ],
    });

    expect(screen.getByText('Linear')).toBeVisible();
    expect(screen.getByText(/MCP server, 2 tools/)).toBeVisible();
    expect(screen.queryByText('LinkedIn')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove Linear' }),
    );

    expect(screen.queryByText('Linear')).not.toBeInTheDocument();
  });

  it('lists only the exceptions when every app is allowed', () => {
    renderSection({
      canAccessAllApplications: true,
      applicationPermissions: [
        {
          applicationUniversalIdentifier: 'linkedin',
          canAccessApplication: false,
          canAccessAllPermissionFlags: false,
        },
      ],
    });

    expect(screen.getByText('All apps')).toBeVisible();
    expect(screen.getByText('LinkedIn')).toBeVisible();
    expect(screen.getByText(/Can't use/)).toBeVisible();
    expect(screen.queryByText('Linear')).not.toBeInTheDocument();
  });
});
