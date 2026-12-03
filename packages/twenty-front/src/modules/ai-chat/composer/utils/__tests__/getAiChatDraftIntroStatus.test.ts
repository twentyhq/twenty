import { i18n } from '@lingui/core';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getAiChatDraftIntroStatus } from '@/ai-chat/composer/utils/getAiChatDraftIntroStatus';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

dynamicActivate(SOURCE_LOCALE);

const buildWorkspaceMember = (firstName: string): PartialWorkspaceMember => ({
  __typename: 'WorkspaceMember',
  id: `${firstName.toLowerCase()}-id`,
  name: { firstName, lastName: 'Acme' },
  userEmail: `${firstName.toLowerCase()}@acme.com`,
  userId: `${firstName.toLowerCase()}-user-id`,
  avatarUrl: null,
});

const JANE = buildWorkspaceMember('Jane');
const JONY = buildWorkspaceMember('Jony');
const PHIL = buildWorkspaceMember('Phil');

const getStatus = (args: Parameters<typeof getAiChatDraftIntroStatus>[0]) =>
  getAiChatDraftIntroStatus(args)
    .map((statusPart) => i18n._(statusPart))
    .join(' · ');

describe('getAiChatDraftIntroStatus', () => {
  it('introduces the assistant when it is alone', () => {
    expect(
      getStatus({
        workspaceMembers: [],
        onlineWorkspaceMemberIds: [],
        isAssistantParticipant: true,
        assistantDisplayName: 'Ada',
      }),
    ).toBe('Your AI assistant');
  });

  it('shows the presence of a single teammate', () => {
    expect(
      getStatus({
        workspaceMembers: [JONY],
        onlineWorkspaceMemberIds: [JONY.id],
        isAssistantParticipant: false,
        assistantDisplayName: 'Ada',
      }),
    ).toBe('Online');
  });

  it('says the assistant can join a teammate', () => {
    expect(
      getStatus({
        workspaceMembers: [JONY],
        onlineWorkspaceMemberIds: [],
        isAssistantParticipant: true,
        assistantDisplayName: 'Ada',
      }),
    ).toBe('Jony is offline · Ada can join in');
  });

  it('counts people and who is online in a group', () => {
    expect(
      getStatus({
        workspaceMembers: [JANE, JONY, PHIL],
        onlineWorkspaceMemberIds: [JANE.id, JONY.id],
        isAssistantParticipant: false,
        assistantDisplayName: 'Ada',
      }),
    ).toBe('3 people · 2 online');
  });

  it('leaves presence out until it is known', () => {
    expect(
      getStatus({
        workspaceMembers: [JANE, JONY],
        onlineWorkspaceMemberIds: null,
        isAssistantParticipant: false,
        assistantDisplayName: 'Ada',
      }),
    ).toBe('2 people');
    expect(
      getStatus({
        workspaceMembers: [JONY],
        onlineWorkspaceMemberIds: null,
        isAssistantParticipant: false,
        assistantDisplayName: 'Ada',
      }),
    ).toBe('');
  });
});
