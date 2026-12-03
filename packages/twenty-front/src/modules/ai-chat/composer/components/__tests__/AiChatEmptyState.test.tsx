import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { AiChatEmptyState } from '@/ai-chat/composer/components/AiChatEmptyState';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { type AiChatNewThreadRecipients } from '@/ai-chat/composer/types/AiChatNewThreadRecipients';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { onlineWorkspaceMemberIdsState } from '@/tab-presence/states/onlineWorkspaceMemberIdsState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

jest.mock('@/ai-chat/composer/components/AiChatSuggestedPrompts', () => ({
  AiChatSuggestedPrompts: () => <div>Suggested prompts</div>,
}));

dynamicActivate(SOURCE_LOCALE);

const NEW_CHAT_THREAD_ID = '20202020-3f1d-4c2a-8e7b-1a2b3c4d5e6f';

const WORKSPACE_MEMBER_NAMES = [
  ['Aaron', 'Pike'],
  ['Adam', 'Stone'],
  ['Jane', 'Doe'],
  ['Jony', 'Ive'],
  ['Phil', 'Lane'],
  ['Sara', 'Reed'],
  ['Scott', 'Hale'],
];

const WORKSPACE_MEMBERS = WORKSPACE_MEMBER_NAMES.map(
  ([firstName, lastName], index) => ({
    __typename: 'WorkspaceMember' as const,
    id: `20202020-0000-4000-8000-00000000000${index}`,
    name: { firstName, lastName },
    userEmail: `${firstName.toLowerCase()}@acme.com`,
    userId: `20202020-0000-4000-9000-00000000000${index}`,
    avatarUrl: null,
  }),
);

const getWorkspaceMemberId = (firstName: string) =>
  WORKSPACE_MEMBERS.find(({ name }) => name.firstName === firstName)?.id ?? '';

const renderEmptyState = ({
  recipients,
  onlineFirstNames,
}: {
  recipients: Partial<AiChatNewThreadRecipients>;
  onlineFirstNames?: string[];
}) => {
  jotaiStore.set(newAiChatThreadIdState.atom, NEW_CHAT_THREAD_ID);
  jotaiStore.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
    ],
  });
  jotaiStore.set(currentWorkspaceMembersState.atom, WORKSPACE_MEMBERS);
  jotaiStore.set(
    aiChatComposerNewThreadRecipientsFamilyState.atomFamily(NEW_CHAT_THREAD_ID),
    {
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: [],
      ...recipients,
    },
  );
  jotaiStore.set(
    onlineWorkspaceMemberIdsState.atom,
    onlineFirstNames?.map(getWorkspaceMemberId) ?? null,
  );

  return render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <AiChatTestInstance>
          <AiChatEmptyState />
        </AiChatTestInstance>
      </I18nProvider>
    </JotaiProvider>,
  );
};

describe('AiChatEmptyState', () => {
  beforeEach(() => {
    resetJotaiStore();
  });

  it('introduces the assistant with suggested prompts when it is alone', () => {
    renderEmptyState({ recipients: { isAssistantParticipant: true } });

    expect(screen.getByRole('heading', { name: 'Ada' })).toBeInTheDocument();
    expect(screen.getByText('Your AI assistant')).toBeInTheDocument();
    expect(screen.getByText('Suggested prompts')).toBeInTheDocument();
  });

  it('shows a teammate with their presence', () => {
    renderEmptyState({
      recipients: {
        recipientWorkspaceMemberIds: [getWorkspaceMemberId('Jony')],
      },
      onlineFirstNames: ['Jony'],
    });

    expect(
      screen.getByRole('heading', { name: 'Jony Ive' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Online' })).toBeInTheDocument();
    expect(screen.queryByText('Suggested prompts')).not.toBeInTheDocument();
  });

  it('says the assistant can join in next to a teammate', () => {
    renderEmptyState({
      recipients: {
        isAssistantParticipant: true,
        recipientWorkspaceMemberIds: [getWorkspaceMemberId('Jony')],
      },
      onlineFirstNames: ['Jony'],
    });

    expect(
      screen.getByRole('heading', { name: 'Jony Ive and Ada' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Jony is online · Ada can join in'),
    ).toBeInTheDocument();
  });

  it('counts the people and who is online in a group', () => {
    renderEmptyState({
      recipients: {
        recipientWorkspaceMemberIds: ['Jane', 'Jony', 'Phil'].map(
          getWorkspaceMemberId,
        ),
      },
      onlineFirstNames: ['Jane', 'Jony'],
    });

    expect(
      screen.getByRole('heading', { name: 'Jane, Jony, and Phil' }),
    ).toBeInTheDocument();
    expect(screen.getByText('3 people · 2 online')).toBeInTheDocument();
  });

  it('collapses a large group behind a count', () => {
    renderEmptyState({
      recipients: {
        recipientWorkspaceMemberIds: WORKSPACE_MEMBERS.map(({ id }) => id),
      },
      onlineFirstNames: ['Aaron', 'Jane', 'Phil'],
    });

    expect(
      screen.getByRole('heading', { name: 'Aaron, Adam, Jane, and 4 others' }),
    ).toBeInTheDocument();
    expect(screen.getByText('7 people · 3 online')).toBeInTheDocument();
    expect(screen.getByText('+4')).toBeInTheDocument();
  });

  it('leaves presence out until it is known', () => {
    renderEmptyState({
      recipients: {
        recipientWorkspaceMemberIds: ['Jane', 'Jony'].map(getWorkspaceMemberId),
      },
    });

    expect(screen.getByText('2 people')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /online|offline/i })).toBeNull();
  });
});
