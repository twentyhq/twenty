import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SidePanelPages } from 'twenty-shared/types';
import { IconSparkles } from 'twenty-ui/icon';

import { useGetBrowsingContext } from '@/ai-chat/hooks/useGetBrowsingContext';
import { type BrowsingContext } from '@/ai-chat/types/BrowsingContext';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { CoreAgentTriggerSettings } from '@/object-core/agents/components/CoreAgentTriggerSettings';
import { coreAgentDraftFamilyState } from '@/object-core/agents/states/coreAgentDraftFamilyState';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { buildCoreAgentDraft } from '@/object-core/agents/utils/buildCoreAgentDraft';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import {
  type SidePanelNavigationStackItem,
  sidePanelNavigationStackState,
} from '@/side-panel/states/sidePanelNavigationStackState';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const AGENT_PATH = '/agent/agent-1';
const TRIGGER_PAGE_ID = 'trigger-page';
const TRIGGER_ID = '0b7b8a52-0b5b-4c3c-9a8f-3f6a2a6a1c01';

const buildTrigger = (condition: string) => ({
  id: TRIGGER_ID,
  isActive: true,
  instructions: null,
  type: 'DATABASE_EVENT' as const,
  settings: { eventName: 'company.created', condition },
});

const agent: CoreAgent = {
  __typename: 'Agent',
  id: 'agent-1',
  universalIdentifier: 'agent-universal-identifier-1',
  name: 'leadQualifier',
  label: 'Lead qualifier',
  description: null,
  icon: null,
  avatarColor: null,
  avatarShape: null,
  prompt: 'Prompt',
  modelId: 'workspace-default-model',
  responseFormat: null,
  roleId: null,
  modelConfiguration: null,
  applicationId: mockCurrentWorkspace.workspaceCustomApplication.id,
  isSystem: false,
  isActive: true,
  triggers: [buildTrigger('employees > 10')],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

type SidePanelPageTarget = {
  page:
    | SidePanelPages.AgentCoreTrigger
    | SidePanelPages.CommandMenuDisplay
    | SidePanelPages.AskAI;
  pageId: string;
};

const buildSidePanelPage = ({
  page,
  pageId,
}: SidePanelPageTarget): SidePanelNavigationStackItem => ({
  page,
  pageId,
  pageTitle: '',
  pageIcon: IconSparkles,
});

const renderTriggerSettings = () => {
  const store = createStore();
  const browsingContextRef: { current?: () => BrowsingContext | null } = {};

  store.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestEnrichedObjectMetadataItemsMock(),
  );
  store.set(isSidePanelOpenedState.atom, true);
  store.set(sidePanelNavigationStackState.atom, [
    buildSidePanelPage({
      page: SidePanelPages.AgentCoreTrigger,
      pageId: TRIGGER_PAGE_ID,
    }),
  ]);

  const BrowsingContextReaderEffect = () => {
    browsingContextRef.current = useGetBrowsingContext().getBrowsingContext;

    return null;
  };

  const Providers = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      <MemoryRouter initialEntries={[AGENT_PATH]}>
        <I18nProvider i18n={i18n}>{children}</I18nProvider>
      </MemoryRouter>
    </Provider>
  );

  const renderResult = render(
    <Providers>
      <BrowsingContextReaderEffect />
      <WorkspaceSurfaceContext.Provider
        value={{
          type: 'side-panel',
          instanceId: TRIGGER_PAGE_ID,
          ownsRouteLocation: false,
        }}
      >
        <CoreAgentTriggerSettings agent={agent} triggerId={TRIGGER_ID} />
      </WorkspaceSurfaceContext.Provider>
    </Providers>,
  );

  const getBrowsingContext = () => browsingContextRef.current?.();

  const editDraftCondition = (condition: string | undefined) =>
    act(() => {
      store.set(
        coreAgentDraftFamilyState.atomFamily(agent.id),
        condition === undefined
          ? undefined
          : {
              ...buildCoreAgentDraft(agent),
              triggers: [buildTrigger(condition)],
            },
      );
    });

  const moveSidePanelTo = (sidePanelPage: SidePanelPageTarget) =>
    act(() => {
      store.set(sidePanelNavigationStackState.atom, [
        buildSidePanelPage(sidePanelPage),
      ]);
    });

  const unmountTriggerPage = () =>
    renderResult.rerender(
      <Providers>
        <BrowsingContextReaderEffect />
      </Providers>,
    );

  return {
    getBrowsingContext,
    editDraftCondition,
    moveSidePanelTo,
    unmountTriggerPage,
  };
};

describe('CoreAgentTriggerSettings Ask AI form context', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = jest.fn();
  });

  beforeEach(() => {
    window.history.pushState({}, '', AGENT_PATH);
  });

  it('keeps the unsaved condition after Cmd+K and Ask AI replace the trigger panel, and follows a discard', () => {
    const {
      getBrowsingContext,
      editDraftCondition,
      moveSidePanelTo,
      unmountTriggerPage,
    } = renderTriggerSettings();

    editDraftCondition('employees > 50');

    moveSidePanelTo({
      page: SidePanelPages.CommandMenuDisplay,
      pageId: 'command-menu-page',
    });
    unmountTriggerPage();
    moveSidePanelTo({ page: SidePanelPages.AskAI, pageId: 'ask-ai-page' });

    expect(getBrowsingContext()).toEqual({
      type: 'otherPage',
      forms: [
        {
          id: `core-agent-trigger-${agent.id}-${TRIGGER_ID}`,
          label: 'Agent trigger',
          resource: { type: 'agent', id: agent.id },
          fields: [
            {
              name: 'condition',
              label: 'Condition',
              value: 'employees > 50',
              isChanged: true,
            },
          ],
        },
      ],
    });

    editDraftCondition(undefined);

    expect(getBrowsingContext()).toBeNull();
  });

  it('drops the condition when the panel opens another trigger', () => {
    const {
      getBrowsingContext,
      editDraftCondition,
      moveSidePanelTo,
      unmountTriggerPage,
    } = renderTriggerSettings();

    editDraftCondition('employees > 50');
    moveSidePanelTo({
      page: SidePanelPages.AgentCoreTrigger,
      pageId: 'other-trigger-page',
    });
    unmountTriggerPage();
    moveSidePanelTo({ page: SidePanelPages.AskAI, pageId: 'ask-ai-page' });

    expect(getBrowsingContext()).toBeNull();
  });

  it('drops the condition once the user leaves the agent page', () => {
    const {
      getBrowsingContext,
      editDraftCondition,
      moveSidePanelTo,
      unmountTriggerPage,
    } = renderTriggerSettings();

    editDraftCondition('employees > 50');
    moveSidePanelTo({ page: SidePanelPages.AskAI, pageId: 'ask-ai-page' });
    unmountTriggerPage();
    window.history.pushState({}, '', '/agents');

    expect(getBrowsingContext()).toBeNull();
  });
});
