import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type ProposalField } from '../../types/ProposalField';
import { formatFieldName } from './formatFieldName';
import { formatFieldValue } from './formatFieldValue';

// Shown in the card title or its Applies to row instead
const HIDDEN_ARGUMENT_NAMES = new Set([
  'objectName',
  'id',
  'recordId',
  'ids',
  'filter',
]);

// Record tools nest the values in data or a records array; a single record is shown flat
const getReviewedValues = (
  proposalArguments: Record<string, unknown>,
): Record<string, unknown> => {
  const { records, data } = proposalArguments;

  if (isPlainObject(data)) {
    return data;
  }

  const onlyRecord =
    Array.isArray(records) && records.length === 1 ? records[0] : null;

  if (isPlainObject(onlyRecord)) {
    return onlyRecord;
  }

  return proposalArguments;
};

export const getProposalFields = (
  proposalArguments: Record<string, unknown>,
): ProposalField[] =>
  Object.entries(getReviewedValues(proposalArguments))
    .filter(([name]) => !HIDDEN_ARGUMENT_NAMES.has(name))
    .map(([name, rawValue]) => {
      const value = formatFieldValue(rawValue, { isTruncated: false });

      return {
        name,
        label: formatFieldName(name),
        value: value ?? i18n._('Empty'),
        rawValue,
        isEmpty: !isDefined(value),
      };
    });
