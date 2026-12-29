import { type Meta, type StoryObj } from '@storybook/react-vite';
import { delay, graphql, type GraphQLResponseBody, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import {
  ApplicationBillingPriceCurrency,
  ApplicationBillingPricePeriod,
  ApplicationBillingPriceType,
  ApplicationBillingPriceUnit,
  ApplicationRegistrationSourceType,
  type CreateApplicationRegistrationBillingPriceMutation,
  type CreateApplicationRegistrationBillingPriceMutationVariables,
  type DeleteApplicationRegistrationBillingPriceMutation,
  type DeleteApplicationRegistrationBillingPriceMutationVariables,
  type FindOneApplicationRegistrationQuery,
  type UpdateApplicationRegistrationBillingPriceMutation,
  type UpdateApplicationRegistrationBillingPriceMutationVariables,
} from '~/generated-metadata/graphql';
import { SettingsApplicationRegistrationPrice } from '~/pages/settings/applications/SettingsApplicationRegistrationPrice';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

const APPLICATION_REGISTRATION_ID = '20202020-6a7b-4c3d-8e4f-000000000010';
const PLATFORM_PRICE_ID = '20202020-6a7b-4c3d-8e4f-000000000021';
const MEMBER_PRICE_ID = '20202020-6a7b-4c3d-8e4f-000000000022';
const NEW_PRICE_ID = '20202020-6a7b-4c3d-8e4f-000000000023';

type Registration = NonNullable<
  FindOneApplicationRegistrationQuery['findOneApplicationRegistration']
>;

const buildBillingPrice = ({
  universalIdentifier,
  label,
  amountCents,
  per,
  freeQuantity,
}: Pick<
  Registration['billingPrices'][number],
  'universalIdentifier' | 'label' | 'amountCents' | 'per' | 'freeQuantity'
>): Registration['billingPrices'][number] => ({
  __typename: 'ApplicationBillingPrice',
  universalIdentifier,
  label,
  type: ApplicationBillingPriceType.RECURRING,
  billingPeriod: ApplicationBillingPricePeriod.MONTHLY,
  amountCents,
  currency: ApplicationBillingPriceCurrency.USD,
  per,
  freeQuantity,
});

const buildRegistration = (
  billingPrices: Registration['billingPrices'],
): Registration => ({
  __typename: 'ApplicationRegistration',
  id: APPLICATION_REGISTRATION_ID,
  universalIdentifier: '20202020-6a7b-4c3d-8e4f-000000000011',
  name: 'Acme enrichment',
  logoUrl: null,
  galleryImagesUrls: [],
  oAuthClientId: 'acme-enrichment-client-id',
  oAuthRedirectUris: [],
  oAuthScopes: [],
  sourceType: ApplicationRegistrationSourceType.NPM,
  sourcePackage: 'acme-enrichment',
  latestAvailableVersion: '1.0.0',
  isListed: true,
  isPreInstalled: false,
  isConfigured: true,
  billingOperationAmounts: [],
  billingPrices,
  ownerWorkspaceId: '20202020-6a7b-4c3d-8e4f-000000000012',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const BILLING_PRICES = [
  buildBillingPrice({
    universalIdentifier: PLATFORM_PRICE_ID,
    label: 'Platform',
    amountCents: 4900,
    per: null,
    freeQuantity: null,
  }),
  buildBillingPrice({
    universalIdentifier: MEMBER_PRICE_ID,
    label: 'Per member',
    amountCents: 700,
    per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
    freeQuantity: 2,
  }),
];

const saveRequest = fn();
let saveResponseDelay = 0;

const handlers = [
  graphql.query('FindOneApplicationRegistration', () =>
    HttpResponse.json<GraphQLResponseBody<FindOneApplicationRegistrationQuery>>(
      {
        data: {
          findOneApplicationRegistration: buildRegistration(BILLING_PRICES),
        },
      },
    ),
  ),
  graphql.mutation<
    CreateApplicationRegistrationBillingPriceMutation,
    CreateApplicationRegistrationBillingPriceMutationVariables
  >('CreateApplicationRegistrationBillingPrice', async ({ variables }) => {
    const { label, amountCents, per, freeQuantity } = variables.input;

    saveRequest('create', variables.input);
    await delay(saveResponseDelay);

    return HttpResponse.json<
      GraphQLResponseBody<CreateApplicationRegistrationBillingPriceMutation>
    >({
      data: {
        createApplicationRegistrationBillingPrice: buildRegistration([
          ...BILLING_PRICES,
          buildBillingPrice({
            universalIdentifier: NEW_PRICE_ID,
            label,
            amountCents,
            per: per ?? null,
            freeQuantity: freeQuantity ?? null,
          }),
        ]),
      },
    });
  }),
  graphql.mutation<
    UpdateApplicationRegistrationBillingPriceMutation,
    UpdateApplicationRegistrationBillingPriceMutationVariables
  >('UpdateApplicationRegistrationBillingPrice', async ({ variables }) => {
    const { universalIdentifier, label, amountCents, per, freeQuantity } =
      variables.input;

    saveRequest('update', variables.input);
    await delay(saveResponseDelay);

    return HttpResponse.json<
      GraphQLResponseBody<UpdateApplicationRegistrationBillingPriceMutation>
    >({
      data: {
        updateApplicationRegistrationBillingPrice: buildRegistration(
          BILLING_PRICES.map((billingPrice) =>
            billingPrice.universalIdentifier === universalIdentifier
              ? buildBillingPrice({
                  universalIdentifier,
                  label,
                  amountCents,
                  per: per ?? null,
                  freeQuantity: freeQuantity ?? null,
                })
              : billingPrice,
          ),
        ),
      },
    });
  }),
  graphql.mutation<
    DeleteApplicationRegistrationBillingPriceMutation,
    DeleteApplicationRegistrationBillingPriceMutationVariables
  >('DeleteApplicationRegistrationBillingPrice', async ({ variables }) => {
    saveRequest('delete', variables.input);
    await delay(saveResponseDelay);

    return HttpResponse.json<
      GraphQLResponseBody<DeleteApplicationRegistrationBillingPriceMutation>
    >({
      data: {
        deleteApplicationRegistrationBillingPrice: buildRegistration(
          BILLING_PRICES.filter(
            ({ universalIdentifier }) =>
              universalIdentifier !== variables.input.universalIdentifier,
          ),
        ),
      },
    });
  }),
  ...graphqlMocks.handlers,
];

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/Applications/SettingsApplicationRegistrationPrice',
  component: SettingsApplicationRegistrationPrice,
  decorators: [PageDecorator],
  args: {
    routePath:
      '/settings/developers/apps/:applicationRegistrationId/prices/:priceUniversalIdentifier',
    routeParams: {
      ':applicationRegistrationId': APPLICATION_REGISTRATION_ID,
      ':priceUniversalIdentifier': MEMBER_PRICE_ID,
    },
    additionalRoutes: ['/settings/developers/apps/:applicationRegistrationId'],
  },
  beforeEach: async () => {
    saveRequest.mockClear();
    saveResponseDelay = 0;
    await mockedApolloClient.clearStore();
  },
  parameters: {
    layout: 'fullscreen',
    msw: { handlers },
  },
};

export default meta;
type Story = StoryObj<PageDecoratorArgs>;

export const EditsPrice: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const amountInput = await canvas.findByLabelText('Amount');
    const saveButton = canvas.getByRole('button', { name: 'Save' });

    await expect(canvas.getByLabelText('Label')).toHaveValue('Per member');
    await expect(amountInput).toHaveValue('7');
    await expect(canvas.getByLabelText('Free members')).toHaveValue('2');
    await expect(saveButton).toBeDisabled();

    await userEvent.clear(amountInput);
    await userEvent.type(amountInput, '9.5');
    await userEvent.click(saveButton);

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith('update', {
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        universalIdentifier: MEMBER_PRICE_ID,
        label: 'Per member',
        amountCents: 950,
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
        freeQuantity: 2,
      }),
    );
  },
};

export const EditsFreeUnits: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const freeMembersInput = await canvas.findByLabelText('Free members');

    await userEvent.clear(freeMembersInput);
    await userEvent.type(freeMembersInput, '1.5');
    await userEvent.tab();

    await expect(await canvas.findByText('Enter a whole number')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.clear(freeMembersInput);
    await userEvent.type(freeMembersInput, '5');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith('update', {
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        universalIdentifier: MEMBER_PRICE_ID,
        label: 'Per member',
        amountCents: 700,
        per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
        freeQuantity: 5,
      }),
    );
  },
};

export const RejectsInvalidAmount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const amountInput = await canvas.findByLabelText('Amount');

    await userEvent.clear(amountInput);
    await userEvent.type(amountInput, '0');
    await userEvent.tab();

    await expect(await canvas.findByText('Invalid amount')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

export const CreatesPrice: Story = {
  args: {
    routePath:
      '/settings/developers/apps/:applicationRegistrationId/prices/new',
    routeParams: {
      ':applicationRegistrationId': APPLICATION_REGISTRATION_ID,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const labelInput = await canvas.findByLabelText('Label');
    const saveButton = canvas.getByRole('button', { name: 'Save' });

    await expect(saveButton).toBeDisabled();
    await expect(
      canvas.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();
    await expect(canvas.queryByLabelText(/^Free /)).not.toBeInTheDocument();

    await userEvent.type(labelInput, 'Per connected account');
    await userEvent.type(canvas.getByLabelText('Amount'), '12');
    await userEvent.click(saveButton);

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith('create', {
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        label: 'Per connected account',
        amountCents: 1200,
      }),
    );
  },
};

export const ClearsFreeUnitsOnWorkspacePrice: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    const freeMembersInput = await canvas.findByLabelText('Free members');

    await userEvent.clear(freeMembersInput);
    await userEvent.type(freeMembersInput, '1.5');
    await userEvent.tab();
    await userEvent.click(canvas.getByText('Member'));

    const workspaceOptions = await body.findAllByText('Workspace');

    await userEvent.click(workspaceOptions[workspaceOptions.length - 1]);

    await expect(canvas.queryByLabelText(/^Free /)).not.toBeInTheDocument();

    const saveButton = canvas.getByRole('button', { name: 'Save' });

    await waitFor(() => expect(saveButton).toBeEnabled());
    await userEvent.click(saveButton);

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith('update', {
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        universalIdentifier: MEMBER_PRICE_ID,
        label: 'Per member',
        amountCents: 700,
      }),
    );
  },
};

export const DeletesPrice: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Delete' }),
    );

    const dialog = within(await body.findByRole('dialog'));

    await waitFor(() =>
      expect(dialog.getByText('Delete price')).toBeVisible(),
    );
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }));

    await waitFor(() =>
      expect(saveRequest).toHaveBeenCalledWith('delete', {
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        universalIdentifier: MEMBER_PRICE_ID,
      }),
    );
  },
};

export const BlocksDeleteWhileSaving: Story = {
  beforeEach: () => {
    saveResponseDelay = 1000;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const amountInput = await canvas.findByLabelText('Amount');

    await userEvent.clear(amountInput);
    await userEvent.type(amountInput, '9.5');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(saveRequest).toHaveBeenCalledTimes(1));
    await expect(canvas.getByRole('button', { name: 'Delete' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  },
};

export const KeepsDeleteDialogOpenWhileDeleting: Story = {
  beforeEach: () => {
    saveResponseDelay = 1000;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Delete' }),
    );
    await userEvent.click(
      within(await body.findByRole('dialog')).getByRole('button', {
        name: 'Delete',
      }),
    );

    await waitFor(() => expect(saveRequest).toHaveBeenCalledTimes(1));
    await expect(body.getByRole('dialog')).toBeVisible();
  },
};
