/* @license Enterprise */

import { BadRequestException } from '@nestjs/common';

import { resolveChargeCreditsUsedMicroOrThrow } from 'src/engine/core-modules/billing/app-billing/utils/resolve-charge-credits-used-micro-or-throw.util';

describe('resolveChargeCreditsUsedMicroOrThrow', () => {
  it('charges the accepted amount for each unit when the application sends none', () => {
    expect(
      resolveChargeCreditsUsedMicroOrThrow({
        charge: { operation: 'enrichPerson', quantity: 3 },
        acceptedCreditsPerUnitMicro: 50_000,
      }),
    ).toBe(150_000);
  });

  it('charges nothing for a recording its free minutes fully cover', () => {
    expect(
      resolveChargeCreditsUsedMicroOrThrow({
        charge: { operation: 'recordCall', creditsUsedMicro: 0, quantity: 30 },
        acceptedCreditsPerUnitMicro: 20_000,
      }),
    ).toBe(0);
  });

  it('charges only the minutes beyond the free ones of a partly free recording', () => {
    expect(
      resolveChargeCreditsUsedMicroOrThrow({
        charge: {
          operation: 'recordCall',
          creditsUsedMicro: 333_333,
          quantity: 30,
        },
        acceptedCreditsPerUnitMicro: 20_000,
      }),
    ).toBe(333_333);
  });

  it('charges what the application sends when no amount was accepted', () => {
    expect(
      resolveChargeCreditsUsedMicroOrThrow({
        charge: {
          operation: 'enrichPerson',
          creditsUsedMicro: 250_000,
          quantity: 1,
        },
        acceptedCreditsPerUnitMicro: undefined,
      }),
    ).toBe(250_000);
  });

  it('accepts a free accepted amount', () => {
    expect(
      resolveChargeCreditsUsedMicroOrThrow({
        charge: { operation: 'enrichPerson', quantity: 3 },
        acceptedCreditsPerUnitMicro: 0,
      }),
    ).toBe(0);
  });

  it.each([
    [
      'an operation without an accepted amount',
      { operation: 'enrichPerson', quantity: 1 },
      'Billable operation "enrichPerson" has no amount set: send creditsUsedMicro.',
    ],
    [
      'no operation',
      { quantity: 1 },
      'creditsUsedMicro is required when no operation is given.',
    ],
  ])('refuses a charge without an amount for %s', (_case, charge, message) => {
    expect(() =>
      resolveChargeCreditsUsedMicroOrThrow({
        charge,
        acceptedCreditsPerUnitMicro: undefined,
      }),
    ).toThrow(new BadRequestException(message));
  });

  it.each([-50_000, 0.5, Number.NaN])(
    'refuses to charge an accepted amount of %s',
    (acceptedCreditsPerUnitMicro) => {
      expect(() =>
        resolveChargeCreditsUsedMicroOrThrow({
          charge: { operation: 'enrichPerson', quantity: 3 },
          acceptedCreditsPerUnitMicro,
        }),
      ).toThrow(
        new BadRequestException(
          'Billable operation "enrichPerson" has an invalid amount set.',
        ),
      );
    },
  );

  it('refuses a quantity that takes the accepted amount above the maximum of a charge', () => {
    expect(() =>
      resolveChargeCreditsUsedMicroOrThrow({
        charge: { operation: 'enrichPerson', quantity: 10_000 },
        acceptedCreditsPerUnitMicro: 1_000_000,
      }),
    ).toThrow(
      new BadRequestException(
        'Billable operation "enrichPerson" exceeds the maximum credits of a single charge.',
      ),
    );
  });
});
