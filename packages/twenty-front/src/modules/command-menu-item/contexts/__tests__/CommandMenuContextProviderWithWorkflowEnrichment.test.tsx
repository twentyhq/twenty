import { render, screen } from '@testing-library/react';
import { useContext } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  ContextStorePageType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { inboxNamesByLegacyNameSelector } from '@/ai-chat/states/selectors/inboxNamesByLegacyNameSelector';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { CommandMenuContextProviderWithWorkflowEnrichment } from '@/command-menu-item/contexts/CommandMenuContextProviderWithWorkflowEnrichment';
import { useCoreWorkflowsWithCurrentVersions } from '@/command-menu-item/hooks/useCoreWorkflowsWithCurrentVersions';
import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { useCoreWorkflowVersionContent } from '@/object-core/workflows/hooks/useCoreWorkflowVersionContent';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';
import {
  type WorkflowAction,
  type WorkflowEmptyAction,
  type WorkflowTrigger,
  type WorkflowVersionStatus,
} from '@/workflow/types/Workflow';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  EngineComponentKey,
  CommandMenuItemAvailabilityType,
} from '~/generated-metadata/graphql';
import { mockedCommandMenuItems } from '~/testing/mock-data/generated/metadata/command-menu-items/mock-command-menu-items-data';

jest.mock(
  '@/command-menu-item/hooks/useGlobalRecordCreationCommandMenuItems',
  () => ({
    useGlobalRecordCreationCommandMenuItems: () => ({
      hasGlobalRecordCreationCommandTemplate: false,
      globalRecordCreationCommandMenuItems: [],
    }),
  }),
);
jest.mock('@/command-menu-item/hooks/useCoreWorkflowsWithCurrentVersions');
jest.mock('@/object-core/workflows/hooks/useCoreWorkflowVersionContent');
jest.mock(
  '@/layout-customization/hooks/useIsLayoutCustomizationAllowedOnCurrentPage',
  () => ({
    useIsLayoutCustomizationAllowedOnCurrentPage: () => false,
  }),
);
jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue');
jest.mock('@/ai-chat/states/selectors/inboxNamesByLegacyNameSelector', () => ({
  inboxNamesByLegacyNameSelector: {},
}));
jest.mock('@/auth/states/currentWorkspaceState', () => ({
  currentWorkspaceState: {},
}));
jest.mock('@/command-menu-item/states/commandMenuItemsSelector', () => ({
  commandMenuItemsSelector: {},
}));
jest.mock('@/command-menu-item/edit/states/commandMenuItemsDraftState', () => ({
  commandMenuItemsDraftState: {},
}));
jest.mock('@/page-layout/states/currentPageLayoutIdState', () => ({
  currentPageLayoutIdState: {},
  PageLayoutIdContext: jest.requireActual('react').createContext(undefined),
}));

const REQUIRES_UPDATE =
  'noneEquals(selectedRecords, "recordPermissions.canUpdate", false)';
const REQUIRES_SOFT_DELETE =
  'noneEquals(selectedRecords, "recordPermissions.canSoftDelete", false)';

const REQUIRES_MANUAL_LAYOUT =
  'every(selectedRecords, "currentVersion.hasManualLayout")';

const COMMANDS = (
  [
    [EngineComponentKey.TEST_WORKFLOW, 'Test workflow', null],
    [EngineComponentKey.DUPLICATE_WORKFLOW, 'Duplicate', REQUIRES_UPDATE],
    [EngineComponentKey.DEACTIVATE_WORKFLOW, 'Deactivate', REQUIRES_UPDATE],
    [EngineComponentKey.TIDY_UP_WORKFLOW, 'Tidy up', REQUIRES_UPDATE],
    [
      EngineComponentKey.SEE_VERSIONS_WORKFLOW,
      'Manual layout only',
      REQUIRES_MANUAL_LAYOUT,
    ],
    [EngineComponentKey.DELETE_RECORDS, 'Delete', REQUIRES_SOFT_DELETE],
  ] as const
).map(([engineComponentKey, label, expression], position) => ({
  id: engineComponentKey,
  engineComponentKey,
  label,
  position,
  isPinned: true,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
  conditionalAvailabilityExpression: expression,
})) as CommandMenuItemDefinition[];

const CURRENT_WORKSPACE = {
  workspaceCustomApplication: { id: 'workspace-application' },
  installedApplications: [
    { id: 'workspace-application', universalIdentifier: 'workspace' },
    { id: 'installed-application', universalIdentifier: 'installed' },
  ],
};

const CommandButtons = () => {
  const { commandMenuItems } = useContext(CommandMenuContext);

  return commandMenuItems.map((command) => (
    <button key={command.id}>{command.label}</button>
  ));
};

const buildEmptyStep = ({
  id,
  position,
}: {
  id: string;
  position?: { x: number; y: number };
}): WorkflowEmptyAction => ({
  id,
  name: id,
  type: 'EMPTY',
  valid: true,
  position,
  settings: {
    input: {},
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
  },
});

const renderWorkflowCommands = ({
  applicationId,
  steps = [],
  commands = COMMANDS,
  pageType = ContextStorePageType.Record,
  currentVersionStatus = 'ACTIVE',
  statuses = ['ACTIVE'],
  trigger = null,
  versions = [],
  lastPublishedVersionId = 'version',
  readOnlyVersionIdOnScreen,
}: {
  applicationId: string;
  steps?: WorkflowAction[];
  commands?: CommandMenuItemDefinition[];
  pageType?: ContextStorePageType;
  currentVersionStatus?: WorkflowVersionStatus;
  statuses?: WorkflowVersionStatus[];
  trigger?: WorkflowTrigger | null;
  versions?: { id: string; status: WorkflowVersionStatus }[];
  lastPublishedVersionId?: string;
  readOnlyVersionIdOnScreen?: string;
}) => {
  jest.mocked(useAtomStateValue).mockImplementation((state) => {
    if (state === commandMenuItemsSelector) {
      return commands;
    }

    if (state === inboxNamesByLegacyNameSelector) {
      return { agentChatThread: 'agentChatThread' };
    }

    return state === currentWorkspaceState ? CURRENT_WORKSPACE : null;
  });
  jest.mocked(useCoreWorkflowsWithCurrentVersions).mockReturnValue([
    {
      __typename: 'Workflow',
      id: 'workflow',
      name: 'Workflow',
      applicationId,
      statuses,
      lastPublishedVersionId,
      versions: versions.map(({ id, status }) => ({
        id,
        name: id,
        status,
        createdAt: '2026-09-30T00:00:00.000Z',
      })),
      currentVersion: {
        __typename: 'WorkflowVersion',
        id: 'version',
        name: 'v1',
        status: currentVersionStatus,
        trigger,
        steps,
        workflowId: 'workflow',
        createdAt: '2026-09-30T00:00:00.000Z',
        updatedAt: '2026-09-30T00:00:00.000Z',
      },
    },
  ]);

  jest.mocked(useCoreWorkflowVersionContent).mockReturnValue(
    isDefined(readOnlyVersionIdOnScreen)
      ? {
          __typename: 'WorkflowVersion',
          id: readOnlyVersionIdOnScreen,
          name: readOnlyVersionIdOnScreen,
          status:
            versions.find(({ id }) => id === readOnlyVersionIdOnScreen)
              ?.status ?? 'DRAFT',
          trigger,
          steps,
          workflowId: 'workflow',
          createdAt: '2026-09-30T00:00:00.000Z',
          updatedAt: '2026-09-30T00:00:00.000Z',
        }
      : undefined,
  );

  return render(
    <MemoryRouter
      initialEntries={[
        isDefined(readOnlyVersionIdOnScreen)
          ? `/workflow/workflow?version=${readOnlyVersionIdOnScreen}`
          : '/workflow/workflow',
      ]}
    >
      <CommandMenuContextProviderWithWorkflowEnrichment
        displayType="button"
        containerType={CommandMenuItemContainerType.ShowPageHeader}
        isInPreviewMode={false}
        selectedWorkflowRecordIds={['workflow']}
        commandMenuContextApi={{
          ...EMPTY_COMMAND_MENU_CONTEXT_API,
          pageType,
          numberOfSelectedRecords: 1,
          selectedRecords: [{ id: 'workflow' }],
          objectMetadataItem: {
            id: 'workflow-object',
            nameSingular: StandardObjectNameSingular.Workflow,
          },
        }}
      >
        <CommandButtons />
      </CommandMenuContextProviderWithWorkflowEnrichment>
    </MemoryRouter>,
  );
};

describe('workflow command availability', () => {
  it('hides commands that change or delete a workflow installed by an application', () => {
    renderWorkflowCommands({ applicationId: 'installed-application' });

    expect(screen.getByRole('button', { name: 'Test workflow' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Duplicate' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Deactivate' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Tidy up' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();
  });

  it('keeps every command on a workspace workflow', () => {
    renderWorkflowCommands({ applicationId: 'workspace-application' });

    expect(screen.getByRole('button', { name: 'Test workflow' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Duplicate' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Deactivate' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Tidy up' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeVisible();
  });

  it('offers manual layout commands once a node has a stored position', () => {
    renderWorkflowCommands({
      applicationId: 'workspace-application',
      steps: [
        buildEmptyStep({ id: 'first', position: { x: 10, y: 20 } }),
        buildEmptyStep({ id: 'second' }),
      ],
    });

    expect(
      screen.getByRole('button', { name: 'Manual layout only' }),
    ).toBeVisible();
  });

  it('hides manual layout commands on an automatically laid out workflow', () => {
    renderWorkflowCommands({
      applicationId: 'workspace-application',
      steps: [
        buildEmptyStep({ id: 'first' }),
        buildEmptyStep({ id: 'second' }),
      ],
    });

    expect(
      screen.queryByRole('button', { name: 'Manual layout only' }),
    ).not.toBeInTheDocument();
  });
});

describe('workflow header commands follow the version on screen', () => {
  const VERSION_COMMANDS: CommandMenuItemDefinition[] = mockedCommandMenuItems
    .filter(
      ({ engineComponentKey }) =>
        engineComponentKey === EngineComponentKey.ACTIVATE_WORKFLOW ||
        engineComponentKey === EngineComponentKey.DEACTIVATE_WORKFLOW ||
        engineComponentKey === EngineComponentKey.SEE_ACTIVE_VERSION_WORKFLOW ||
        engineComponentKey === EngineComponentKey.TEST_WORKFLOW ||
        engineComponentKey === EngineComponentKey.SEE_RUNS_WORKFLOW,
    )
    .map((command) => ({
      ...command,
      availabilityObjectMetadataId: null,
    }));

  const renderVersionCommands = ({
    pageType,
    currentVersionStatus,
    readOnlyVersionIdOnScreen,
    hasActiveVersion = true,
  }: {
    pageType: ContextStorePageType;
    currentVersionStatus: WorkflowVersionStatus;
    readOnlyVersionIdOnScreen?: string;
    hasActiveVersion?: boolean;
  }) =>
    renderWorkflowCommands({
      applicationId: 'workspace-application',
      commands: VERSION_COMMANDS,
      pageType,
      currentVersionStatus,
      statuses: hasActiveVersion
        ? ['ACTIVE', 'ARCHIVED', currentVersionStatus]
        : ['DEACTIVATED', 'ARCHIVED', currentVersionStatus],
      trigger: { type: 'MANUAL', settings: { outputSchema: {} } },
      steps: [buildEmptyStep({ id: 'first' })],
      versions: [
        { id: 'draft', status: 'DRAFT' },
        {
          id: 'last-published',
          status: hasActiveVersion ? 'ACTIVE' : 'DEACTIVATED',
        },
        { id: 'archived', status: 'ARCHIVED' },
      ],
      lastPublishedVersionId: 'last-published',
      readOnlyVersionIdOnScreen,
    });

  it('offers Activate and See Active Version, not Deactivate, on a draft with an active version', () => {
    renderVersionCommands({
      pageType: ContextStorePageType.Record,
      currentVersionStatus: 'DRAFT',
    });

    expect(
      screen.getByRole('button', { name: 'Activate Workflow' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'See Active Version' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Deactivate Workflow' }),
    ).not.toBeInTheDocument();
  });

  it('offers Deactivate on the active version', () => {
    renderVersionCommands({
      pageType: ContextStorePageType.Record,
      currentVersionStatus: 'ACTIVE',
    });

    expect(
      screen.getByRole('button', { name: 'Deactivate Workflow' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Activate Workflow' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'See Active Version' }),
    ).not.toBeInTheDocument();
  });

  it('still offers Deactivate from the list on a workflow with a draft', () => {
    renderVersionCommands({
      pageType: ContextStorePageType.Index,
      currentVersionStatus: 'DRAFT',
    });

    expect(
      screen.getByRole('button', { name: 'Deactivate Workflow' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'See Active Version' }),
    ).not.toBeInTheDocument();
  });

  it('offers only Deactivate on the read-only active version', () => {
    renderVersionCommands({
      pageType: ContextStorePageType.Record,
      currentVersionStatus: 'DRAFT',
      readOnlyVersionIdOnScreen: 'last-published',
    });

    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['Deactivate Workflow']);
  });

  it('offers only Activate on the read-only last published version once deactivated', () => {
    renderVersionCommands({
      pageType: ContextStorePageType.Record,
      currentVersionStatus: 'DRAFT',
      readOnlyVersionIdOnScreen: 'last-published',
      hasActiveVersion: false,
    });

    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['Activate Workflow']);
  });

  it('offers no command on a read-only archived version', () => {
    renderVersionCommands({
      pageType: ContextStorePageType.Record,
      currentVersionStatus: 'DRAFT',
      readOnlyVersionIdOnScreen: 'archived',
    });

    expect(screen.queryAllByRole('button')).toEqual([]);
  });
});
