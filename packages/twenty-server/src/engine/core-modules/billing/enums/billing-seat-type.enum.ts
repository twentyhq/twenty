/* @license Enterprise */

import { registerEnumType } from '@nestjs/graphql';

export enum BillingSeatType {
  FULL = 'FULL',
  SUSPENDED = 'SUSPENDED',
}

registerEnumType(BillingSeatType, {
  name: 'BillingSeatType',
  description: 'The different kinds of seats a base product can bill',
});
