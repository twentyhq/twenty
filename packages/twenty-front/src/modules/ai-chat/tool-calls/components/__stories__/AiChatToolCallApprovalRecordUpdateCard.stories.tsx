import { AiChatInstanceDecorator } from '~/testing/decorators/AiChatInstanceDecorator';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { ComponentDecorator } from 'twenty-ui/testing';

import { AiChatToolCallApprovalCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCard';
import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';
import { mockedPersonRecords } from '~/testing/mock-data/generated/data/people/mock-people-data';

const [PERSON] = mockedPersonRecords;
const [COMPANY] = mockedCompanyRecords;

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

export const RecordChipStaysInSidePanel: Story = {
  decorators: [
    (Story) => (
      <WorkspaceRouteObjectsContext.Provider
        value={[
          {
            path: AppPath.RecordShowPage,
            handle: { workspaceSurfaces: ['main', 'side-panel'] },
          },
        ]}
      >
        <WorkspaceSurfaceContext.Provider
          value={{
            type: 'side-panel',
            instanceId: 'ask-ai-side-panel-page',
            ownsRouteLocation: false,
          }}
        >
          <Story />
        </WorkspaceSurfaceContext.Provider>
      </WorkspaceRouteObjectsContext.Provider>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText(LONG_FIRST_NAME));

    await waitFor(() =>
      expect(
        jotaiStore.get(sidePanelNavigationStackState.atom).at(-1)
          ?.routedLocation?.pathname,
      ).toBe(
        getAppPath(AppPath.RecordShowPage, {
          objectNameSingular: 'person',
          objectRecordId: PERSON.id,
        }),
      ),
    );
  },
};

export const EditCurrencyCode: Story = {
  args: {
    toolCallId: 'update-company-call',
    proposal: {
      toolName: 'update_company',
      toolLabel: 'Update company',
      summary: 'Update the annual recurring revenue',
      arguments: {
        id: COMPANY.id,
        annualRecurringRevenue: {
          amountMicros: 5000000000000,
          currencyCode: 'USD',
        },
      },
      currentValues: {
        annualRecurringRevenue: {
          amountMicros: 3200000000000,
          currencyCode: 'USD',
        },
      },
      template: 'recordUpdate',
      objectNameSingular: 'company',
      recordId: COMPANY.id,
    },
  },
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindOneCompany', () =>
          HttpResponse.json({ data: { company: COMPANY } }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByLabelText('Edit ARR'));
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Currency: USD' }),
    );
    await userEvent.type(
      await body.findByRole('searchbox', { name: 'Search' }),
      'euro',
    );
    await userEvent.click(
      await body.findByRole('option', { name: 'Euro (EUR)' }),
    );

    await expect(
      await canvas.findByRole('button', { name: 'Currency: EUR' }),
    ).toBeVisible();

    await userEvent.click(canvas.getByLabelText('Done editing ARR'));

    const editButton = await canvas.findByLabelText('Edit ARR');

    await expect(editButton).toHaveTextContent(/€\s*5m/);
    await waitFor(() => expect(editButton).toHaveFocus());
  },
};
