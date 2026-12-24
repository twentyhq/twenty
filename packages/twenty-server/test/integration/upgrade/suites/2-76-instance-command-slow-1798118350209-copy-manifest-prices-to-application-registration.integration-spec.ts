import { v4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { CopyManifestPricesToApplicationRegistrationSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-instance-command-slow-1798118350209-copy-manifest-prices-to-application-registration';

jest.useRealTimers();

const PRICE = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003061',
  label: 'Per connected account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  per: 'CONNECTED_ACCOUNT',
};

const PRICING_FLAG_KEY = 'IS_APPLICATION_REGISTRATION_PRICING_ENABLED';

const OTHER_PRICE = { ...PRICE, amountCents: 900 };

describe('2-76 slow instance command 1798118350209 - copy manifest prices to application registration (integration)', () => {
  const command =
    new CopyManifestPricesToApplicationRegistrationSlowInstanceCommand();
  let registrationIds: string[] = [];

  const insertRegistration = async ({
    manifest,
    billingPrices = null,
    ownerWorkspaceId = null,
  }: {
    manifest: object | null;
    billingPrices?: object[] | null;
    ownerWorkspaceId?: string | null;
  }) => {
    const id = v4();

    await globalThis.testDataSource.query(
      `INSERT INTO "core"."applicationRegistration"
         ("id", "universalIdentifier", "name", "oAuthClientId", "manifest", "billingPrices", "ownerWorkspaceId")
       VALUES ($1, $2, 'Manifest prices copy', $3, $4, $5, $6)`,
      [
        id,
        v4(),
        v4(),
        manifest,
        billingPrices === null ? null : JSON.stringify(billingPrices),
        ownerWorkspaceId,
      ],
    );
    registrationIds.push(id);

    return id;
  };

  const findBillingPrices = async (id: string) => {
    const [registration] = await globalThis.testDataSource.query(
      `SELECT "billingPrices" FROM "core"."applicationRegistration" WHERE "id" = $1`,
      [id],
    );

    return registration.billingPrices;
  };

  afterEach(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM "core"."applicationRegistration" WHERE "id" = ANY($1)`,
      [registrationIds],
    );
    registrationIds = [];
  });

  it('copies the prices declared by the manifest', async () => {
    const registrationId = await insertRegistration({
      manifest: { application: { billing: { prices: [PRICE] } } },
    });

    await command.runDataMigration(globalThis.testDataSource);

    expect(await findBillingPrices(registrationId)).toEqual([PRICE]);
  });

  it.each([
    ['no billing', { application: {} }],
    ['billing without prices', { application: { billing: {} } }],
    ['null prices', { application: { billing: { prices: null } } }],
  ])('stores no price for a manifest with %s', async (_label, manifest) => {
    const registrationId = await insertRegistration({ manifest });

    await command.runDataMigration(globalThis.testDataSource);

    expect(await findBillingPrices(registrationId)).toEqual([]);
  });

  it('leaves a registration without manifest untouched', async () => {
    const registrationId = await insertRegistration({ manifest: null });

    await command.runDataMigration(globalThis.testDataSource);

    expect(await findBillingPrices(registrationId)).toBeNull();
  });

  it('replaces stale stored prices and drops free units declared by the manifest', async () => {
    const registrationId = await insertRegistration({
      manifest: {
        application: { billing: { prices: [{ ...PRICE, freeQuantity: 5 }] } },
      },
      billingPrices: [OTHER_PRICE],
      ownerWorkspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    await command.runDataMigration(globalThis.testDataSource);

    expect(await findBillingPrices(registrationId)).toEqual([PRICE]);
  });

  it.each([
    ['keeps the stored prices of an owner with the flag on', true, OTHER_PRICE],
    ['replaces the prices of an owner with the flag off', false, PRICE],
  ])('%s', async (_label, flagValue, expectedPrice) => {
    const registrationId = await insertRegistration({
      manifest: { application: { billing: { prices: [PRICE] } } },
      billingPrices: [OTHER_PRICE],
      ownerWorkspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    await globalThis.testDataSource.query(
      `INSERT INTO "core"."featureFlag" ("key", "workspaceId", "value") VALUES ($1, $2, $3)`,
      [PRICING_FLAG_KEY, SEED_APPLE_WORKSPACE_ID, flagValue],
    );

    try {
      await command.runDataMigration(globalThis.testDataSource);
    } finally {
      await globalThis.testDataSource.query(
        `DELETE FROM "core"."featureFlag" WHERE "key" = $1 AND "workspaceId" = $2`,
        [PRICING_FLAG_KEY, SEED_APPLE_WORKSPACE_ID],
      );
    }

    expect(await findBillingPrices(registrationId)).toEqual([expectedPrice]);
  });
});
