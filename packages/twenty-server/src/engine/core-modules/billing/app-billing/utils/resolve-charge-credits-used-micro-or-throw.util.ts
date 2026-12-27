/* @license Enterprise */

import { BadRequestException } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import {
  type ChargeDto,
  MAX_CREDITS_USED_MICRO_PER_CHARGE,
} from 'src/engine/core-modules/billing/app-billing/dtos/charge.dto';

export const resolveChargeCreditsUsedMicroOrThrow = ({
  charge,
  acceptedCreditsPerUnitMicro,
}: {
  charge: Pick<ChargeDto, 'operation' | 'creditsUsedMicro' | 'quantity'>;
  acceptedCreditsPerUnitMicro: number | undefined;
}): number => {
  // A sent amount is kept: it may net out an allowance (free minutes) that an amount per unit cannot express
  if (isDefined(charge.creditsUsedMicro)) {
    return charge.creditsUsedMicro;
  }

  if (!isDefined(acceptedCreditsPerUnitMicro)) {
    throw new BadRequestException(
      isDefined(charge.operation)
        ? `Billable operation "${charge.operation}" has no amount set: send creditsUsedMicro.`
        : 'creditsUsedMicro is required when no operation is given.',
    );
  }

  // jsonb is untrusted: a negative or fractional amount would record a refund or a non-integer charge
  if (
    !Number.isInteger(acceptedCreditsPerUnitMicro) ||
    acceptedCreditsPerUnitMicro < 0
  ) {
    throw new BadRequestException(
      `Billable operation "${charge.operation}" has an invalid amount set.`,
    );
  }

  const creditsUsedMicro = acceptedCreditsPerUnitMicro * charge.quantity;

  if (creditsUsedMicro > MAX_CREDITS_USED_MICRO_PER_CHARGE) {
    throw new BadRequestException(
      `Billable operation "${charge.operation}" exceeds the maximum credits of a single charge.`,
    );
  }

  return creditsUsedMicro;
};
