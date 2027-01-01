import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { DEFAULT_AI_CHAT_ASSISTANT_PROFILE } from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';

import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { type AiChatReplyStatus } from '@/ai-chat/types/AiChatReplyStatus';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { INBOX_THREAD_RECORD_FIELD_DISPLAY_OVERRIDES } from '@/inbox/constants/InboxThreadRecordFieldDisplayOverrides';
import { FieldDisplay } from '@/object-record/record-field/ui/components/FieldDisplay';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { RecordFieldDisplayOverridesContext } from '@/object-record/record-field/ui/contexts/RecordFieldDisplayOverridesContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const INBOX_THREAD_ID = '20202020-0000-4000-8000-000000000001';
const TEAMMATE_ID = '20202020-0000-4000-8000-000000000002';
const LAST_MESSAGE_TEXT = 'Kickoff moved to Thursday';

type InboxThreadLastMessageFieldDisplayStoryProps = {
  lastMessageSenderWorkspaceMemberId: string | null;
  replyStatus: AiChatReplyStatus;
};

const InboxThreadLastMessageFieldDisplayStory = (
  _props: InboxThreadLastMessageFieldDisplayStoryProps,
) => (
  <RecordFieldDisplayOverridesContext.Provider
    value={INBOX_THREAD_RECORD_FIELD_DISPLAY_OVERRIDES}
  >
    <FieldContext.Provider
      value={{
        recordId: INBOX_THREAD_ID,
        isLabelIdentifier: false,
        isRecordFieldReadOnly: true,
        fieldDefinition: {
          fieldMetadataId: 'last-message-text-field-metadata-id',
          label: 'Last message',
          iconName: 'IconMessage',
          type: FieldMetadataType.TEXT,
          metadata: {
            fieldName: 'lastMessageText',
            objectMetadataNameSingular: StandardObjectNameSingular.InboxThread,
          },
        },
      }}
    >
      <FieldDisplay />
    </FieldContext.Provider>
  </RecordFieldDisplayOverridesContext.Provider>
);

const meta: Meta<typeof InboxThreadLastMessageFieldDisplayStory> = {
  title: 'Modules/Inbox/InboxThreadLastMessageFieldDisplay',
  component: InboxThreadLastMessageFieldDisplayStory,
  decorators: [ComponentDecorator],
  args: { replyStatus: 'idle' },
  beforeEach: ({ args }) => {
    jotaiStore.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
      {
        ...mockedWorkspaceMemberData,
        id: TEAMMATE_ID,
        name: { firstName: 'Sofia', lastName: 'Lind' },
      },
    ]);
    jotaiStore.set(recordStoreFamilyState.atomFamily(INBOX_THREAD_ID), {
      __typename: 'InboxThread',
      id: INBOX_THREAD_ID,
      lastMessageText: LAST_MESSAGE_TEXT,
      lastMessageSenderWorkspaceMemberId:
        args.lastMessageSenderWorkspaceMemberId,
    });
    jotaiStore.set(
      aiChatThreadReplyStatusFamilyState.atomFamily({
        threadId: INBOX_THREAD_ID,
      }),
      args.replyStatus,
    );
  },
};

export default meta;

type Story = StoryObj<typeof InboxThreadLastMessageFieldDisplayStory>;

export const TeammateMessage: Story = {
  args: { lastMessageSenderWorkspaceMemberId: TEAMMATE_ID },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText(`Sofia: ${LAST_MESSAGE_TEXT}`),
    ).toBeVisible();
  },
};

export const OwnMessage: Story = {
  args: { lastMessageSenderWorkspaceMemberId: mockedWorkspaceMemberData.id },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText(`You: ${LAST_MESSAGE_TEXT}`),
    ).toBeVisible();
  },
};

export const AssistantMessage: Story = {
  args: { lastMessageSenderWorkspaceMemberId: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText(
        `${DEFAULT_AI_CHAT_ASSISTANT_PROFILE.displayName}: ${LAST_MESSAGE_TEXT}`,
      ),
    ).toBeVisible();
  },
};

export const AssistantTyping: Story = {
  args: {
    lastMessageSenderWorkspaceMemberId: mockedWorkspaceMemberData.id,
    replyStatus: 'streaming',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText(
        `${DEFAULT_AI_CHAT_ASSISTANT_PROFILE.displayName} is typing`,
      ),
    ).toBeVisible();
    await expect(canvas.queryByText(/Kickoff moved/)).not.toBeInTheDocument();
  },
};
