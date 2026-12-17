import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { type FieldCurrencyFormat } from '@/object-record/record-field/ui/types/FieldMetadata';

export const CURRENCY_FORMAT_SELECT_OPTIONS: {
  label: MessageDescriptor;
  value: FieldCurrencyFormat;
}[] = [
  { label: msg`Short`, value: 'short' },
  { label: msg`Full`, value: 'full' },
];
