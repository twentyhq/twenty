/* @license Enterprise */

import { registerEnumType } from '@nestjs/graphql';

export enum BillingProductKey {
  FULL_SEAT = 'FULL_SEAT',
  RESOURCE_CREDIT = 'RESOURCE_CREDIT',
  APPLICATION = 'APPLICATION',
}

registerEnumType(BillingProductKey, {
  name: 'BillingProductKey',
  description: 'The different billing products available',
});
