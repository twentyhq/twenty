import { v4 } from 'uuid';

import { BackfillApplicationRegistrationBillingPricesSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-instance-command-slow-1797860480661-backfill-application-registration-billing-prices';

jest.useRealTimers();

const PRICE = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003061',
  label: 'Per connected account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  per: 'CONNECTED_ACCOUNT',
};

const OTHER_PRICE = { ...PRICE, amountCents: 900 };

describe('2-75 slow instance command 1797860480661 - backfill application registration billing prices (integration)', () => {
  const command =
    new BackfillApplicationRegistrationBillingPricesSlowInstanceCommand();
  let registrationIds: string[] = [];

  const insertRegistration = async ({
    manifest,
    billingPrices = null,
  }: {
    manifest: object | null;
    billingPrices?: object[] | null;
  }) => {
    const id = v4();

    await globalThis.testDataSource.query(
      `INSERT INTO "core"."applicationRegistration"
         ("id", "universalIdentifier", "name", "oAuthClientId", "manifest", "billingPrices")
       VALUES ($1, $2, 'Billing prices backfill', $3, $4, $5)`,
      [
        id,
        v4(),
        v4(),
        manifest,
        billingPrices === null ? null : JSON.stringify(billingPrices),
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

  it('keeps prices already stored on the registration', async () => {
    const registrationId = await insertRegistration({
      manifest: { application: { billing: { prices: [PRICE] } } },
      billingPrices: [OTHER_PRICE],
    });

    await command.runDataMigration(globalThis.testDataSource);

    expect(await findBillingPrices(registrationId)).toEqual([OTHER_PRICE]);
  });
});
