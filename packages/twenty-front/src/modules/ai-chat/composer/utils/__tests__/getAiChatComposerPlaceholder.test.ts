import { i18n } from '@lingui/core';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { getAiChatComposerPlaceholder } from '@/ai-chat/composer/utils/getAiChatComposerPlaceholder';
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

const WORKSPACE_MEMBERS = [
  'Aaron',
  'Adam',
  'Jane',
  'Jony',
  'Phil',
  'Sara',
  'Scott',
].map(buildWorkspaceMember);

const getPlaceholder = ({
  channelName,
  firstNames = [],
  hasApprovalComposer = false,
  isAssistantParticipant = false,
  isDirectMessage = false,
}: {
  channelName?: string;
  firstNames?: string[];
  hasApprovalComposer?: boolean;
  isAssistantParticipant?: boolean;
  isDirectMessage?: boolean;
}) =>
  i18n._(
    getAiChatComposerPlaceholder({
      hasApprovalComposer,
      isDirectMessage,
      isAssistantParticipant,
      workspaceMembers: WORKSPACE_MEMBERS.filter(({ name }) =>
        firstNames.includes(name.firstName),
      ),
      assistantDisplayName: 'Ada',
      channelName,
    }),
  );

describe('getAiChatComposerPlaceholder', () => {
  it('keeps the assistant prompt when the draft only has the assistant', () => {
    expect(getPlaceholder({ isAssistantParticipant: true })).toBe(
      'Ask, search or make anything...',
    );
  });

  it('invites changes while an approval is pending', () => {
    expect(
      getPlaceholder({
        isAssistantParticipant: true,
        hasApprovalComposer: true,
      }),
    ).toBe('Ask for changes...');
  });

  it('addresses a single teammate by first name', () => {
    expect(getPlaceholder({ firstNames: ['Jony'] })).toBe('Message Jony');
  });

  it('lists the assistant first, like the To field', () => {
    expect(
      getPlaceholder({ firstNames: ['Jony'], isAssistantParticipant: true }),
    ).toBe('Message Ada and Jony');
  });

  it('collapses a large group behind a count', () => {
    expect(
      getPlaceholder({
        firstNames: WORKSPACE_MEMBERS.map(({ name }) => name.firstName),
      }),
    ).toBe('Message Aaron, Adam, Jane, and 4 others');
  });

  it('addresses the channel when nobody else is in the draft', () => {
    expect(getPlaceholder({ channelName: 'General' })).toBe('Message General');
  });

  it('keeps addressing the participants of a channel draft', () => {
    expect(
      getPlaceholder({ channelName: 'General', isAssistantParticipant: true }),
    ).toBe('Ask, search or make anything...');
    expect(
      getPlaceholder({ channelName: 'General', firstNames: ['Jony'] }),
    ).toBe('Message Jony');
  });

  it('keeps the direct message placeholder', () => {
    expect(
      getPlaceholder({ firstNames: ['Jony'], isDirectMessage: true }),
    ).toBe('Write a message...');
  });
});
