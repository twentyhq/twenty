import { type Meta, type StoryObj } from '@storybook/react-vite';
import { delay, graphql, type GraphQLResponseBody, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import {
  ApplicationBillingOperationAmountStatus,
  ApplicationRegistrationSourceType,
  type UpdateApplicationRegistrationBillingMutation,
  type UpdateApplicationRegistrationBillingMutationVariables,
} from '~/generated-metadata/graphql';
import { SettingsApplicationRegistrationOperationAmountsSection } from '~/pages/settings/applications/components/SettingsApplicationRegistrationOperationAmountsSection';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

const SAVE_DELAY_MS = 1000;
const APPLICATION_REGISTRATION_ID = '20202020-6a7b-4c3d-8e4f-000000000010';
const DECLARED_OPERATIONS = ['enrichPerson', 'recordMeeting'];

const saveRequest = fn();

const buildSaveHandler = ({ isSlow = false }: { isSlow?: boolean } = {}) =>
  graphql.mutation<
    UpdateApplicationRegistrationBillingMutation,
    UpdateApplicationRegistrationBillingMutationVariables
  >('UpdateApplicationRegistrationBilling', async ({ variables }) => {
    saveRequest(variables.input.billingOperationAmounts);

    if (isSlow) {
      await delay(SAVE_DELAY_MS);
    }

    return HttpResponse.json<
      GraphQLResponseBody<UpdateApplicationRegistrationBillingMutation>
    >({
      data: {
        updateApplicationRegistrationBilling: {
          __typename: 'ApplicationRegistration',
          id: APPLICATION_REGISTRATION_ID,
          universalIdentifier: '20202020-6a7b-4c3d-8e4f-000000000011',
          name: 'Enrichment',
          logoUrl: null,
          galleryImagesUrls: [],
          oAuthClientId: 'enrichment-client-id',
          oAuthRedirectUris: [],
          oAuthScopes: [],
          sourceType: ApplicationRegistrationSourceType.NPM,
          sourcePackage: 'twenty-enrichment',
          latestAvailableVersion: '1.0.0',
          isListed: true,
          isPreInstalled: false,
          isConfigured: true,
          billingPrices: [],
          ownerWorkspaceId: '20202020-6a7b-4c3d-8e4f-000000000012',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          billingOperationAmounts: [
            {
              __typename: 'ApplicationBillingOperationAmount',
              operation: 'enrichPerson',
              label: 'Person enrichment',
              creditsPerUnitMicro:
                variables.input.billingOperationAmounts?.find(
                  ({ operation }) => operation === 'enrichPerson',
                )?.creditsPerUnitMicro ?? null,
              status: ApplicationBillingOperationAmountStatus.DECLARED,
            },
            {
              __typename: 'ApplicationBillingOperationAmount',
              operation: 'recordMeeting',
              label: 'Meeting recording',
              creditsPerUnitMicro: null,
              status: ApplicationBillingOperationAmountStatus.DECLARED,
            },
            ...(variables.input.billingOperationAmounts ?? [])
              .filter(
                ({ operation }) => !DECLARED_OPERATIONS.includes(operation),
              )
              .map(({ operation, creditsPerUnitMicro }) => ({
                __typename: 'ApplicationBillingOperationAmount' as const,
                operation,
                label: operation,
                creditsPerUnitMicro,
                status: ApplicationBillingOperationAmountStatus.PENDING,
              })),
          ],
        },
      },
    });
  });

const meta: Meta<
  typeof SettingsApplicationRegistrationOperationAmountsSection
> = {
  title:
    'Pages/Settings/Applications/SettingsApplicationRegistrationOperationAmountsSection',
  component: SettingsApplicationRegistrationOperationAmountsSection,
  decorators: [ToastDecorator, ComponentDecorator],
  args: {
    applicationRegistrationId: APPLICATION_REGISTRATION_ID,
    billingOperationAmounts: [
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: 50_000,
        status: ApplicationBillingOperationAmountStatus.DECLARED,
      },
      {
        operation: 'recordMeeting',
        label: 'Meeting recording',
        creditsPerUnitMicro: null,
        status: ApplicationBillingOperationAmountStatus.DECLARED,
      },
    ],
  },
  parameters: {
    msw: { handlers: [buildSaveHandler()] },
  },
  beforeEach: () => {
    saveRequest.mockClear();
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByLabelText('Person enrichment')).toHaveValue(
      '0.05',
    );
    expect(canvas.getByLabelText('Meeting recording')).toHaveValue('');
    expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

export const SavesOnlyTheOperationsWithAnAmount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const personEnrichmentInput =
      await canvas.findByLabelText('Person enrichment');

    await userEvent.clear(personEnrichmentInput);
    await userEvent.type(personEnrichmentInput, '0.06');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith([
        { operation: 'enrichPerson', creditsPerUnitMicro: 60_000 },
      ]),
    );
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled(),
    );
    expect(canvas.getByLabelText('Person enrichment')).toHaveValue('0.06');
  },
};

export const LocksTheAmountsWhileSaving: Story = {
  parameters: {
    msw: { handlers: [buildSaveHandler({ isSlow: true })] },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const personEnrichmentInput =
      await canvas.findByLabelText('Person enrichment');

    await userEvent.clear(personEnrichmentInput);
    await userEvent.type(personEnrichmentInput, '0.06');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(personEnrichmentInput).toBeDisabled());
    expect(canvas.getByLabelText('Meeting recording')).toBeDisabled();

    await waitFor(
      () => expect(canvas.getByLabelText('Person enrichment')).toBeEnabled(),
      { timeout: SAVE_DELAY_MS * 3 },
    );
    expect(canvas.getByLabelText('Person enrichment')).toHaveValue('0.06');
  },
};

export const RejectsAnInvalidAmount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const personEnrichmentInput =
      await canvas.findByLabelText('Person enrichment');

    await userEvent.clear(personEnrichmentInput);
    await userEvent.type(personEnrichmentInput, 'five');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    expect(await canvas.findByText('Invalid amount')).toBeVisible();
    expect(saveRequest).not.toHaveBeenCalled();
  },
};

export const SavesAnAmountSetAheadForAPendingOperation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add operation' }),
    );
    await userEvent.type(
      canvas.getByLabelText('Pending operation'),
      'enrichCompany',
    );
    await userEvent.type(canvas.getByLabelText('Credits'), '0.12');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith([
        { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
        { operation: 'enrichCompany', creditsPerUnitMicro: 120_000 },
      ]),
    );
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled(),
    );
    expect(canvas.getByLabelText('Pending operation')).toHaveValue(
      'enrichCompany',
    );
  },
};

export const RemovesAPendingOperation: Story = {
  args: {
    billingOperationAmounts: [
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: 50_000,
        status: ApplicationBillingOperationAmountStatus.DECLARED,
      },
      {
        operation: 'enrichCompany',
        label: 'enrichCompany',
        creditsPerUnitMicro: 120_000,
        status: ApplicationBillingOperationAmountStatus.PENDING,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByLabelText('Pending operation')).toHaveValue(
      'enrichCompany',
    );

    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove operation' }),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith([
        { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
      ]),
    );
    expect(canvas.queryByLabelText('Pending operation')).toBeNull();
  },
};

export const LabelsARetiredOperation: Story = {
  args: {
    billingOperationAmounts: [
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: 50_000,
        status: ApplicationBillingOperationAmountStatus.DECLARED,
      },
      {
        operation: 'enrichLead',
        label: 'enrichLead',
        creditsPerUnitMicro: 20_000,
        status: ApplicationBillingOperationAmountStatus.RETIRED,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByLabelText('Retired operation')).toHaveValue(
      'enrichLead',
    );
    expect(canvas.queryByLabelText('Pending operation')).toBeNull();
  },
};

export const RejectsAPendingOperationAlreadyListed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add operation' }),
    );
    await userEvent.type(
      canvas.getByLabelText('Pending operation'),
      'enrichPerson',
    );
    await userEvent.type(canvas.getByLabelText('Credits'), '0.12');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    expect(await canvas.findByText('Operation already listed')).toBeVisible();
    expect(saveRequest).not.toHaveBeenCalled();
  },
};

export const RejectsAPendingOperationWithoutAnAmount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add operation' }),
    );
    await userEvent.type(
      canvas.getByLabelText('Pending operation'),
      'enrichCompany',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    expect(await canvas.findByText('Invalid amount')).toBeVisible();
    expect(saveRequest).not.toHaveBeenCalled();
  },
};
