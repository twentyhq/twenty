import { type QueryRunner } from 'typeorm';
import { v4 } from 'uuid';

import { AddBillingPricesToApplicationRegistrationFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-instance-command-fast-1797859652981-add-billing-prices-to-application-registration';

jest.useRealTimers();

const PRICE = {
  universalIdentifier: '20202020-6b0e-4b1e-9d3a-000000003061',
  label: 'Per connected account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  per: 'CONNECTED_ACCOUNT',
};

describe('2-75 instance command 1797859652981 - add billing prices to application registration (integration)', () => {
  const command =
    new AddBillingPricesToApplicationRegistrationFastInstanceCommand();
  let queryRunner: QueryRunner;

  const insertRegistration = async (manifest: object | null) => {
    const id = v4();

    await queryRunner.query(
      `INSERT INTO "core"."applicationRegistration"
         ("id", "universalIdentifier", "name", "oAuthClientId", "manifest")
       VALUES ($1, $2, 'Billing prices backfill', $3, $4)`,
      [id, v4(), v4(), manifest],
    );

    return id;
  };

  const findBillingPrices = async (id: string) => {
    const [registration] = await queryRunner.query(
      `SELECT "billingPrices" FROM "core"."applicationRegistration" WHERE "id" = $1`,
      [id],
    );

    return registration.billingPrices;
  };

  beforeEach(async () => {
    queryRunner = globalThis.testDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    await command.down(queryRunner);
  });

  afterEach(async () => {
    await queryRunner.rollbackTransaction();
    await queryRunner.release();
  });

  it('copies the prices declared by the manifest of existing registrations', async () => {
    const pricedRegistrationId = await insertRegistration({
      application: { billing: { prices: [PRICE] } },
    });

    await command.up(queryRunner);

    expect(await findBillingPrices(pricedRegistrationId)).toEqual([PRICE]);
  });

  it.each([
    ['no billing', { application: {} }],
    ['billing without prices', { application: { billing: {} } }],
    ['null prices', { application: { billing: { prices: null } } }],
  ])('stores no price for a manifest with %s', async (_label, manifest) => {
    const registrationId = await insertRegistration(manifest);

    await command.up(queryRunner);

    expect(await findBillingPrices(registrationId)).toEqual([]);
  });

  it('leaves a registration without manifest untouched', async () => {
    const registrationId = await insertRegistration(null);

    await command.up(queryRunner);

    expect(await findBillingPrices(registrationId)).toBeNull();
  });

  it('drops the column on down', async () => {
    await command.up(queryRunner);
    await command.down(queryRunner);

    const columns = await queryRunner.query(
      `SELECT 1 FROM pg_attribute
        WHERE attrelid = to_regclass('core."applicationRegistration"')
          AND attname = 'billingPrices' AND NOT attisdropped`,
    );

    expect(columns).toEqual([]);
  });
});
