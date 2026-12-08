import { AiChatInstanceDecorator } from '~/testing/decorators/AiChatInstanceDecorator';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, within } from 'storybook/test';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { ComponentDecorator } from 'twenty-ui/testing';

import { AiChatToolCallApprovalCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCard';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { mockedPersonRecords } from '~/testing/mock-data/generated/data/people/mock-people-data';

const [PERSON] = mockedPersonRecords;

const LONG_FIRST_NAME =
  'When a workspace custom guide skill does not cover a generic Twenty step, such as filtering by a date range, the assistant says it cannot help';

const PROPOSAL: ProposedToolCall = {
  toolName: 'update_person',
  toolLabel: 'Update person',
  summary: 'Update the job title',
  arguments: { id: PERSON.id, jobTitle: 'Head of Sales' },
  currentValues: { jobTitle: PERSON.jobTitle },
  template: 'recordUpdate',
  objectNameSingular: 'person',
  recordId: PERSON.id,
};

const meta: Meta<typeof AiChatToolCallApprovalCard> = {
  title: 'Modules/AI/AiChatToolCallApprovalRecordUpdateCard',
  component: AiChatToolCallApprovalCard,
  decorators: [
    AiChatInstanceDecorator,
    RootDecorator,
    ObjectMetadataItemsDecorator,
    IconsProviderDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    ComponentDecorator,
  ],
  parameters: {
    container: { width: 600 },
    msw: {
      handlers: [
        graphql.query('FindOnePerson', () =>
          HttpResponse.json({
            data: {
              person: {
                ...PERSON,
                name: { firstName: LONG_FIRST_NAME, lastName: '' },
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  args: {
    toolCallId: 'update-person-call',
    proposal: PROPOSAL,
  },
};

export default meta;
type Story = StoryObj<typeof AiChatToolCallApprovalCard>;

export const LongRecordName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const recordName = await canvas.findByText(LONG_FIRST_NAME);

    await expect(canvas.getByText('Update')).toBeVisible();
    await expect(recordName).toBeVisible();

    const cardRight =
      canvasElement.querySelector('[data-full-width]')?.getBoundingClientRect()
        .right ?? 0;
    const recordNameRight = recordName.getBoundingClientRect().right;

    await expect(recordNameRight).toBeLessThanOrEqual(cardRight);
  },
};
