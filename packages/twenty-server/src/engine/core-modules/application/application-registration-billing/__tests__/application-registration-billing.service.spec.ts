import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { type Repository } from 'typeorm';

import { ApplicationRegistrationBillingService } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.service';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';

const OWNER_WORKSPACE_ID = '6f1b5d8e-1d1e-4b1a-9a43-2f4cbbd0e101';
const APPLICATION_REGISTRATION_ID = '6f1b5d8e-1d1e-4b1a-9a43-2f4cbbd0e102';

const buildPrice = (amountCents: number): ApplicationBillingPrice => ({
  universalIdentifier: 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21',
  label: 'Platform fee',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents,
});

const MANIFEST_PRICES = [buildPrice(1000)];
const REGISTRATION_PRICES = [buildPrice(2500)];

describe('ApplicationRegistrationBillingService', () => {
  const isFeatureEnabled = jest.fn();
  const findOne = jest.fn();

  const service = new ApplicationRegistrationBillingService(
    { findOne } as unknown as Repository<ApplicationRegistrationEntity>,
    { isFeatureEnabled } as unknown as FeatureFlagService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('resolves the manifest prices while the owner workspace has the flag off', async () => {
    isFeatureEnabled.mockResolvedValue(false);

    await expect(
      service.resolveBillingPrices({
        registration: {
          billingPrices: REGISTRATION_PRICES,
          ownerWorkspaceId: OWNER_WORKSPACE_ID,
        },
        manifestBillingPrices: MANIFEST_PRICES,
      }),
    ).resolves.toEqual(MANIFEST_PRICES);
    expect(isFeatureEnabled).toHaveBeenCalledWith(
      FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
      OWNER_WORKSPACE_ID,
    );
  });

  it('resolves the registration prices once the owner workspace has the flag on', async () => {
    isFeatureEnabled.mockResolvedValue(true);

    await expect(
      service.resolveBillingPrices({
        registration: {
          billingPrices: REGISTRATION_PRICES,
          ownerWorkspaceId: OWNER_WORKSPACE_ID,
        },
        manifestBillingPrices: MANIFEST_PRICES,
      }),
    ).resolves.toEqual(REGISTRATION_PRICES);
  });

  it('resolves no price when the developer emptied the registration prices', async () => {
    isFeatureEnabled.mockResolvedValue(true);

    await expect(
      service.resolveBillingPrices({
        registration: {
          billingPrices: [],
          ownerWorkspaceId: OWNER_WORKSPACE_ID,
        },
        manifestBillingPrices: MANIFEST_PRICES,
      }),
    ).resolves.toEqual([]);
  });

  it.each<[string, ApplicationBillingPrice[] | null, string | null]>([
    ['has no prices stored', null, OWNER_WORKSPACE_ID],
    ['has no owner workspace', REGISTRATION_PRICES, null],
  ])(
    'resolves the manifest prices when the registration %s',
    async (_, billingPrices, ownerWorkspaceId) => {
      isFeatureEnabled.mockResolvedValue(true);

      await expect(
        service.resolveBillingPrices({
          registration: { billingPrices, ownerWorkspaceId },
          manifestBillingPrices: MANIFEST_PRICES,
        }),
      ).resolves.toEqual(MANIFEST_PRICES);
    },
  );

  it.each<[string, boolean, string | null, boolean]>([
    ['the flag is on', true, OWNER_WORKSPACE_ID, true],
    ['the flag is off', false, OWNER_WORKSPACE_ID, false],
    ['the registration has no owner workspace', true, null, false],
  ])(
    'resolves the operation amounts only when %s',
    async (_, isFlagEnabled, ownerWorkspaceId, isResolved) => {
      const billingOperationAmounts = {
        enrichPerson: { creditsPerUnitMicro: 50_000 },
      };

      isFeatureEnabled.mockResolvedValue(isFlagEnabled);

      await expect(
        service.resolveBillingOperationAmounts({
          billingOperationAmounts,
          ownerWorkspaceId,
        }),
      ).resolves.toEqual(isResolved ? billingOperationAmounts : null);
    },
  );

  it('resolves by registration id without loading the manifest', async () => {
    isFeatureEnabled.mockResolvedValue(true);
    findOne.mockResolvedValue({
      id: APPLICATION_REGISTRATION_ID,
      billingPrices: REGISTRATION_PRICES,
      ownerWorkspaceId: OWNER_WORKSPACE_ID,
    });

    await expect(
      service.resolveBillingPricesByRegistrationId({
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        manifestBillingPrices: MANIFEST_PRICES,
      }),
    ).resolves.toEqual(REGISTRATION_PRICES);
    expect(findOne).toHaveBeenCalledWith({
      where: { id: APPLICATION_REGISTRATION_ID },
      select: { id: true, billingPrices: true, ownerWorkspaceId: true },
    });
  });
});
