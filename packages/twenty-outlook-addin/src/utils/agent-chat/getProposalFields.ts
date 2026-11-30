import { isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type ProposalField } from '../../types/ProposalField';
import { formatFieldName } from './formatFieldName';
import { formatFieldValue } from './formatFieldValue';

// Shown in the card title already, or plumbing the person does not need to review
const HIDDEN_ARGUMENT_NAMES = new Set(['objectName', 'id', 'recordId']);

// Record tools nest the values in a records array; a single record is shown flat
const getReviewedValues = (
  proposalArguments: Record<string, unknown>,
): Record<string, unknown> => {
  const { records } = proposalArguments;

  if (Array.isArray(records) && records.length === 1 && isObject(records[0])) {
    return records[0] as Record<string, unknown>;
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
