/* @license Enterprise */

import { registerEnumType } from '@nestjs/graphql';

export enum BillingProductKey {
  FULL_SEAT = 'FULL_SEAT',
  BASE_PRODUCT = 'BASE_PRODUCT',
  RESOURCE_CREDIT = 'RESOURCE_CREDIT',
  APPLICATION = 'APPLICATION',
  SUSPENDED_SEAT = 'SUSPENDED_SEAT',
}

registerEnumType(BillingProductKey, {
  name: 'BillingProductKey',
  description: 'The different billing products available',
});
