import { SidePanelPages } from 'twenty-shared/types';
import { IconDotsVertical } from 'twenty-ui/icon';

import { isAiChatFormContextRegistrationActive } from '@/ai-chat/utils/isAiChatFormContextRegistrationActive';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

const SETTINGS_PATH = '/settings/objects/companies/validation-rules/rule-id';
const FORM_PAGE_ID = 'form-page-id';

const buildSidePanelPage = ({
  page,
  pageId = 'other-page-id',
}: {
  page:
    | SidePanelPages.CommandMenuDisplay
    | SidePanelPages.SearchRecords
    | SidePanelPages.AskAI
    | SidePanelPages.AgentCoreTrigger;
  pageId?: string;
}): SidePanelNavigationStackItem => ({
  page,
  pageId,
  pageTitle: 'Page',
  pageIcon: IconDotsVertical,
});

const routedAiChatPage: SidePanelNavigationStackItem = {
  page: SidePanelPages.RoutedPage,
  pageId: 'routed-page-id',
  pageTitle: 'Chat',
  pageIcon: IconDotsVertical,
  routedLocation: {
    pathname: '/object/agentChatThread/20202020-0000-4000-8000-0000000000aa',
    search: '',
    hash: '',
    state: null,
    key: 'key',
  },
};

const mainPageForm = {
  mainPath: SETTINGS_PATH,
  sidePanelPageId: undefined,
  isReplacedInSidePanel: false,
};

const sidePanelForm = {
  mainPath: SETTINGS_PATH,
  sidePanelPageId: FORM_PAGE_ID,
  isReplacedInSidePanel: false,
};

const replacedSidePanelForm = { ...sidePanelForm, isReplacedInSidePanel: true };

type PanelCase = {
  description: string;
  pathname?: string;
  isSidePanelOpened: boolean;
  currentSidePanelPage: SidePanelNavigationStackItem | undefined;
};

describe('isAiChatFormContextRegistrationActive', () => {
  describe('main page form', () => {
    const sentCases: PanelCase[] = [
      {
        description: 'the panel is closed',
        isSidePanelOpened: false,
        currentSidePanelPage: undefined,
      },
      {
        description: 'Cmd+K opened the command menu',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.CommandMenuDisplay,
        }),
      },
      {
        description: 'Ask AI was picked from the command menu',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AskAI,
        }),
      },
      {
        description: 'the inline button opened Ask AI directly',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AskAI,
          pageId: 'inline',
        }),
      },
    ];

    it.each(sentCases)(
      'is sent when $description',
      ({ isSidePanelOpened, currentSidePanelPage }) => {
        expect(
          isAiChatFormContextRegistrationActive({
            registration: mainPageForm,
            pathname: SETTINGS_PATH,
            isSidePanelOpened,
            currentSidePanelPage,
          }),
        ).toBe(true);
      },
    );

    it('is dropped once the main page changed', () => {
      expect(
        isAiChatFormContextRegistrationActive({
          registration: mainPageForm,
          pathname: '/settings/objects/companies',
          isSidePanelOpened: true,
          currentSidePanelPage: buildSidePanelPage({
            page: SidePanelPages.AskAI,
          }),
        }),
      ).toBe(false);
    });
  });

  describe('side panel form', () => {
    it('is sent while its own page is shown', () => {
      expect(
        isAiChatFormContextRegistrationActive({
          registration: sidePanelForm,
          pathname: SETTINGS_PATH,
          isSidePanelOpened: true,
          currentSidePanelPage: buildSidePanelPage({
            page: SidePanelPages.AgentCoreTrigger,
            pageId: FORM_PAGE_ID,
          }),
        }),
      ).toBe(true);
    });

    const droppedCases: PanelCase[] = [
      {
        description: 'another page of the same kind is shown',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AgentCoreTrigger,
        }),
      },
      {
        description: 'the panel is closed',
        isSidePanelOpened: false,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AgentCoreTrigger,
          pageId: FORM_PAGE_ID,
        }),
      },
    ];

    it.each(droppedCases)(
      'is dropped when $description',
      ({ isSidePanelOpened, currentSidePanelPage }) => {
        expect(
          isAiChatFormContextRegistrationActive({
            registration: sidePanelForm,
            pathname: SETTINGS_PATH,
            isSidePanelOpened,
            currentSidePanelPage,
          }),
        ).toBe(false);
      },
    );
  });

  describe('side panel form replaced by Ask AI', () => {
    const sentCases: PanelCase[] = [
      {
        description: 'the command menu',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.CommandMenuDisplay,
        }),
      },
      {
        description: 'the command menu search',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.SearchRecords,
        }),
      },
      {
        description: 'Ask AI',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AskAI,
        }),
      },
      {
        description: 'a chat opened as a record',
        isSidePanelOpened: true,
        currentSidePanelPage: routedAiChatPage,
      },
    ];

    it.each(sentCases)(
      'is sent while the panel shows $description',
      ({ isSidePanelOpened, currentSidePanelPage }) => {
        expect(
          isAiChatFormContextRegistrationActive({
            registration: replacedSidePanelForm,
            pathname: SETTINGS_PATH,
            isSidePanelOpened,
            currentSidePanelPage,
          }),
        ).toBe(true);
      },
    );

    const droppedCases: PanelCase[] = [
      {
        description: 'the panel shows another page',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AgentCoreTrigger,
        }),
      },
      {
        description: 'the panel is closed',
        isSidePanelOpened: false,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AskAI,
        }),
      },
      {
        description: 'the panel is empty',
        isSidePanelOpened: true,
        currentSidePanelPage: undefined,
      },
      {
        description: 'the main page changed',
        pathname: '/settings/objects',
        isSidePanelOpened: true,
        currentSidePanelPage: buildSidePanelPage({
          page: SidePanelPages.AskAI,
        }),
      },
    ];

    it.each(droppedCases)(
      'is dropped when $description',
      ({
        pathname = SETTINGS_PATH,
        isSidePanelOpened,
        currentSidePanelPage,
      }) => {
        expect(
          isAiChatFormContextRegistrationActive({
            registration: replacedSidePanelForm,
            pathname,
            isSidePanelOpened,
            currentSidePanelPage,
          }),
        ).toBe(false);
      },
    );
  });
});
