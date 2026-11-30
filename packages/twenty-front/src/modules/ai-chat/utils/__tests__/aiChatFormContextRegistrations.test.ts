import { SidePanelPages } from 'twenty-shared/types';
import { IconDotsVertical } from 'twenty-ui/icon';

import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { addAiChatFormContextRegistration } from '@/ai-chat/utils/addAiChatFormContextRegistration';
import { removeAiChatFormContextRegistration } from '@/ai-chat/utils/removeAiChatFormContextRegistration';
import { removeSidePanelAiChatFormContextRegistrations } from '@/ai-chat/utils/removeSidePanelAiChatFormContextRegistrations';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

const buildSidePanelPage = (
  page: SidePanelPages.AskAI | SidePanelPages.AgentCoreTrigger,
): SidePanelNavigationStackItem => ({
  page,
  pageId: 'current-page-id',
  pageTitle: 'Page',
  pageIcon: IconDotsVertical,
});

const buildRegistration = (
  overrides: Partial<AiChatFormContextRegistration> = {},
): AiChatFormContextRegistration => ({
  label: 'Form',
  readFields: () => [],
  mainPath: '/settings/ai',
  isReplacedInSidePanel: false,
  ...overrides,
});

const mainPageForm = buildRegistration();
const sidePanelForm = buildRegistration({ sidePanelPageId: 'form-page-id' });
const replacedSidePanelForm = buildRegistration({
  sidePanelPageId: 'form-page-id',
  isReplacedInSidePanel: true,
  lastFocusedFieldName: 'condition',
});

describe('addAiChatFormContextRegistration', () => {
  it('drops a replaced form when another editor registers', () => {
    expect(
      Object.keys(
        addAiChatFormContextRegistration({
          registrations: { replaced: replacedSidePanelForm },
          formId: 'other',
          registration: sidePanelForm,
        }),
      ),
    ).toEqual(['other']);
  });

  it('keeps the focus and the replaced forms when a mounted form refreshes its reader', () => {
    const registrations = addAiChatFormContextRegistration({
      registrations: {
        replaced: replacedSidePanelForm,
        mounted: { ...mainPageForm, lastFocusedFieldName: 'formula' },
      },
      formId: 'mounted',
      registration: mainPageForm,
    });

    expect(Object.keys(registrations)).toEqual(['replaced', 'mounted']);
    expect(registrations.mounted.lastFocusedFieldName).toBe('formula');
  });

  it('starts fresh when a replaced form mounts again', () => {
    expect(
      addAiChatFormContextRegistration({
        registrations: { form: replacedSidePanelForm },
        formId: 'form',
        registration: sidePanelForm,
      }).form,
    ).toEqual({ ...sidePanelForm, lastFocusedFieldName: undefined });
  });
});

describe('removeAiChatFormContextRegistration', () => {
  it('removes a main page form on unmount', () => {
    expect(
      removeAiChatFormContextRegistration({
        registrations: { form: mainPageForm },
        formId: 'form',
        currentSidePanelPage: buildSidePanelPage(SidePanelPages.AskAI),
      }),
    ).toEqual({});
  });

  it('keeps a side panel form that Ask AI replaced', () => {
    expect(
      removeAiChatFormContextRegistration({
        registrations: { form: sidePanelForm },
        formId: 'form',
        currentSidePanelPage: buildSidePanelPage(SidePanelPages.AskAI),
      }),
    ).toEqual({ form: { ...sidePanelForm, isReplacedInSidePanel: true } });
  });

  it.each([buildSidePanelPage(SidePanelPages.AgentCoreTrigger), undefined])(
    'removes a side panel form replaced by another page',
    (currentSidePanelPage) => {
      expect(
        removeAiChatFormContextRegistration({
          registrations: { form: sidePanelForm, other: mainPageForm },
          formId: 'form',
          currentSidePanelPage,
        }),
      ).toEqual({ other: mainPageForm });
    },
  );
});

describe('removeSidePanelAiChatFormContextRegistrations', () => {
  it('only keeps main page forms when the panel closes', () => {
    expect(
      removeSidePanelAiChatFormContextRegistrations({
        main: mainPageForm,
        sidePanel: sidePanelForm,
        replaced: replacedSidePanelForm,
      }),
    ).toEqual({ main: mainPageForm });
  });
});
