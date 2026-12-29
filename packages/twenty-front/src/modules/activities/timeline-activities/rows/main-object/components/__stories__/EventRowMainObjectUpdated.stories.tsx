import { EventRowMainObjectUpdated } from '@/activities/timeline-activities/rows/main-object/components/EventRowMainObjectUpdated';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { ComponentDecorator } from 'twenty-ui/testing';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const meta: Meta<typeof EventRowMainObjectUpdated> = {
  title: 'Modules/TimelineActivities/Rows/MainObject/EventRowMainObjectUpdated',
  component: EventRowMainObjectUpdated,
  args: {
    authorFullName: 'John Doe',
    labelIdentifierValue: 'Mock',
    event: {
      id: '1',
      properties: {
        diff: {
          jobTitle: {
            after: 'mock job title',
            before: '',
          },
          linkedinLink: {
            after: {
              url: 'mock.linkedin',
              label: 'mock linkedin url',
            },
            before: {
              url: '',
              label: '',
            },
          },
        },
      },
    },
    mainObjectMetadataItem: getTestEnrichedObjectMetadataItemsMock().find(
      (item) => item.nameSingular === 'person',
    ),
  },
  decorators: [
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
  ],
};

export default meta;
type Story = StoryObj<typeof EventRowMainObjectUpdated>;

export const Default: Story = {};

export const SelectChanged: Story = {
  parameters: { container: { width: 400 } },
  args: {
    mainObjectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
    happensAt: '2026-01-01T00:00:00Z',
    event: {
      id: '2',
      properties: {
        diff: { stage: { before: 'SCREENING', after: 'PROPOSAL' } },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Screening')).toBeVisible();
    expect(await canvas.findByText('Proposal')).toBeVisible();
  },
};

export const ClearedAndFilledValues: Story = {
  args: {
    mainObjectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
    event: {
      id: '3',
      properties: {
        diff: {
          stage: { before: null, after: 'MEETING' },
          amount: {
            before: { amountMicros: 5000000000, currencyCode: 'USD' },
            after: { amountMicros: null, currencyCode: 'USD' },
          },
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Meeting')).toBeVisible();
    expect(await canvas.findByText('5k')).toBeVisible();
    expect(canvas.getAllByText('Empty')).toHaveLength(1);
  },
};

export const LongTextChanged: Story = {
  args: {
    event: {
      id: '4',
      properties: {
        diff: {
          jobTitle: {
            before:
              'Senior Vice President of International Business Development',
            after:
              'Executive Vice President of Worldwide Strategic Partnerships',
          },
          city: { before: 'London', after: 'New York' },
        },
      },
    },
  },
};
