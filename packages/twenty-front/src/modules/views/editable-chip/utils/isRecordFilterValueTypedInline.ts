import {
  isDefined,
  isRecordFilterOperandExpectingValue,
} from 'twenty-shared/utils';

import { NUMBER_FILTER_TYPES } from '@/object-record/object-filter-dropdown/constants/NumberFilterTypes';
import { TEXT_FILTER_TYPES } from '@/object-record/object-filter-dropdown/constants/TextFilterTypes';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';

const INLINE_VALUE_FILTER_TYPES: readonly string[] = [
  ...TEXT_FILTER_TYPES,
  ...NUMBER_FILTER_TYPES,
  ...(['ACTOR', 'ADDRESS', 'CURRENCY'] satisfies RecordFilter['type'][]),
];

const PICKED_VALUE_SUB_FIELD_NAMES: readonly RecordFilter['subFieldName'][] = [
  'source',
  'workspaceMemberId',
  'addressCountry',
  'currencyCode',
];

export const isRecordFilterValueTypedInline = ({
  type,
  operand,
  subFieldName,
}: Pick<RecordFilter, 'type' | 'operand' | 'subFieldName'>) =>
  INLINE_VALUE_FILTER_TYPES.includes(type) &&
  !(
    isDefined(subFieldName) &&
    PICKED_VALUE_SUB_FIELD_NAMES.includes(subFieldName)
  ) &&
  isRecordFilterOperandExpectingValue(operand);
