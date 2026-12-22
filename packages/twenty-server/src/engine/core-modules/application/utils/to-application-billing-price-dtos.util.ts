import {
  type ApplicationBillingPrice,
  isApplicationBillingPrice,
} from 'twenty-shared/application';

import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { toApplicationBillingPriceDto } from 'src/engine/core-modules/application/utils/to-application-billing-price-dto.util';

export const toApplicationBillingPriceDtos = (
  prices: ApplicationBillingPrice[] | undefined,
): ApplicationBillingPriceDTO[] =>
  (prices ?? [])
    .filter(isApplicationBillingPrice)
    .map(toApplicationBillingPriceDto);
