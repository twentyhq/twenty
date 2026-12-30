import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, within } from 'storybook/test';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';

import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ChatObjectMetadataDecorator } from '~/testing/decorators/ChatObjectMetadataDecorator';
import { ContextStoreDecorator } from '~/testing/decorators/ContextStoreDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const INBOX_THREAD_AVATAR_EMOJI = '🎄';

const INBOX_THREAD = {
  __typename: 'InboxThread',
  id: '20202020-0000-4000-8000-000000000021',
  title: 'Christmas Greeting',
  avatar: {
    iconName: null,
    iconColor: null,
    emoji: INBOX_THREAD_AVATAR_EMOJI,
    backgroundColor: 'green',
    files: null,
  },
};

const meta: Meta<typeof ObjectRecordShowPageBreadcrumb> = {
  title: 'Modules/ObjectRecord/RecordShow/ObjectRecordShowPageBreadcrumb',
  component: ObjectRecordShowPageBreadcrumb,
  decorators: [
    (Story) => (
      <RecordComponentInstanceContextsWrapper
        componentInstanceId={INBOX_THREAD.id}
      >
        <Story />
      </RecordComponentInstanceContextsWrapper>
    ),
    ComponentDecorator,
    ChatObjectMetadataDecorator,
    ContextStoreDecorator,
    MemoryRouterDecorator,
    ToastDecorator,
    ObjectMetadataItemsDecorator,
  ],
  args: {
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    objectRecordId: INBOX_THREAD.id,
  },
  beforeEach: () => {
    jotaiStore.set(
      recordStoreFamilyState.atomFamily(INBOX_THREAD.id),
      INBOX_THREAD,
    );
  },
  parameters: {
    container: { width: 480 },
    msw: {
      handlers: [
        graphql.query('FindOneInboxThread', () =>
          HttpResponse.json({ data: { inboxThread: INBOX_THREAD } }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
};

export default meta;
type Story = StoryObj<typeof ObjectRecordShowPageBreadcrumb>;

export const WithRecordIdentifierBar: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(INBOX_THREAD.title);

    await expect(
      canvas.queryByText(INBOX_THREAD_AVATAR_EMOJI),
    ).not.toBeInTheDocument();
  },
};

export const WithHiddenRecordIdentifierBar: Story = {
  args: { isRecordIdentifierBarHidden: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    const title = await canvas.findByText(INBOX_THREAD.title);
    const avatarPickerTrigger = await canvas.findByRole('button', {
      name: 'Change avatar',
    });
    const avatar = within(avatarPickerTrigger).getByText(
      INBOX_THREAD_AVATAR_EMOJI,
    );

    await expect(avatar.getBoundingClientRect().right).toBeLessThan(
      title.getBoundingClientRect().left,
    );

    await userEvent.click(avatarPickerTrigger);

    await expect(
      await body.findByRole('dialog', { name: 'Avatar' }),
    ).toBeInTheDocument();
  },
};
