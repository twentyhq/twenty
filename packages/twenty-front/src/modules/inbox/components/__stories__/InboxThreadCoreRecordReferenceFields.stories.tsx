import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { DEFAULT_AI_CHAT_ASSISTANT_PROFILE } from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { ComponentDecorator } from 'twenty-ui/testing';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { INBOX_THREAD_CORE_RECORD_REFERENCE_FIELDS } from '@/inbox/constants/InboxThreadCoreRecordReferenceFields';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { CoreRecordReferenceFieldDisplay } from '@/object-record/record-field/ui/meta-types/display/components/CoreRecordReferenceFieldDisplay';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const INBOX_THREAD_ID = '20202020-0000-4000-8000-000000000001';
const SALES_CHANNEL_ID = '20202020-0000-4000-8000-000000000002';
const FORMER_MEMBER_ID = '20202020-0000-4000-8000-000000000003';

type InboxThreadCoreRecordReferenceFieldStoryProps = {
  fieldName: 'channelId' | 'lastMessageSenderWorkspaceMemberId';
  coreRecordId: string | null;
};

const InboxThreadCoreRecordReferenceFieldStory = ({
  fieldName,
}: InboxThreadCoreRecordReferenceFieldStoryProps) => {
  const coreRecordReferenceField =
    INBOX_THREAD_CORE_RECORD_REFERENCE_FIELDS.find(
      (inboxThreadField) => inboxThreadField.fieldName === fieldName,
    );

  if (!isDefined(coreRecordReferenceField)) {
    return null;
  }

  return (
    <FieldContext.Provider
      value={{
        recordId: INBOX_THREAD_ID,
        isLabelIdentifier: false,
        isRecordFieldReadOnly: true,
        fieldDefinition: {
          fieldMetadataId: `${fieldName}-field-metadata-id`,
          label: fieldName,
          iconName: 'IconHash',
          type: FieldMetadataType.UUID,
          metadata: {
            fieldName,
            objectMetadataNameSingular:
              StandardObjectNameSingular.AgentChatThread,
          },
        },
      }}
    >
      <CoreRecordReferenceFieldDisplay
        coreRecordReferenceField={coreRecordReferenceField}
      />
    </FieldContext.Provider>
  );
};

const meta: Meta<typeof InboxThreadCoreRecordReferenceFieldStory> = {
  title: 'Modules/Inbox/InboxThreadCoreRecordReferenceFields',
  component: InboxThreadCoreRecordReferenceFieldStory,
  decorators: [ComponentDecorator],
  beforeEach: ({ args }) => {
    jotaiStore.set(aiChatChannelsState.atom, [
      {
        id: SALES_CHANNEL_ID,
        name: 'Sales',
        icon: 'IconCoins',
        color: 'green',
        isAccessible: true,
        applicationId: 'workspace-custom-application-id',
        position: 1,
        roleIds: [],
      },
    ]);
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
    ]);
    jotaiStore.set(recordStoreFamilyState.atomFamily(INBOX_THREAD_ID), {
      __typename: 'AgentChatThread',
      id: INBOX_THREAD_ID,
      [args.fieldName]: args.coreRecordId,
    });
  },
};

export default meta;

type Story = StoryObj<typeof InboxThreadCoreRecordReferenceFieldStory>;

export const Channel: Story = {
  args: { fieldName: 'channelId', coreRecordId: SALES_CHANNEL_ID },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Sales')).toBeVisible();
  },
};

export const Sender: Story = {
  args: {
    fieldName: 'lastMessageSenderWorkspaceMemberId',
    coreRecordId: mockedWorkspaceMemberData.id,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Charles Test')).toBeVisible();
  },
};

export const FormerMemberSender: Story = {
  args: {
    fieldName: 'lastMessageSenderWorkspaceMemberId',
    coreRecordId: FORMER_MEMBER_ID,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Former member')).toBeVisible();
  },
};

export const AssistantSender: Story = {
  args: {
    fieldName: 'lastMessageSenderWorkspaceMemberId',
    coreRecordId: null,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText(DEFAULT_AI_CHAT_ASSISTANT_PROFILE.displayName),
    ).toBeVisible();
  },
};
