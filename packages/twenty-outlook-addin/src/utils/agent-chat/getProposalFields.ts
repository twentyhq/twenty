import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type ProposalField } from '../../types/ProposalField';
import { getEmailBodyText } from '../email/getEmailBodyText';
import { formatFieldName } from './formatFieldName';
import { formatFieldValue } from './formatFieldValue';

// Shown in the card title or its Applies to row instead
const HIDDEN_ARGUMENT_NAMES = new Set([
  'objectName',
  'id',
  'recordId',
  'ids',
  'filter',
  // The proposal summary already names the mailbox, and its id means nothing to a person
  'connectedAccountId',
]);

// send_email and draft_email take the body as plain text, HTML or a rich-text document
const EMAIL_BODY_ARGUMENT_NAME = 'body';

type ReviewedGroup = {
  label: string | null;
  values: Record<string, unknown>;
};

const getReviewedGroups = (
  proposalArguments: Record<string, unknown>,
): ReviewedGroup[] => {
  const { records, data } = proposalArguments;

  if (isPlainObject(data)) {
    return [{ label: null, values: data }];
  }

  if (!Array.isArray(records) || !records.every(isPlainObject)) {
    return [{ label: null, values: proposalArguments }];
  }

  if (records.length === 1) {
    return [{ label: null, values: records[0] }];
  }

  return records.map((values, index) => ({
    label: i18n._('Record {number}', { number: index + 1 }),
    values,
  }));
};

export const getProposalFields = (
  proposalArguments: Record<string, unknown>,
): ProposalField[] =>
  getReviewedGroups(proposalArguments).flatMap(
    ({ label: groupLabel, values }, groupIndex) =>
      Object.entries(values)
        .filter(([name]) => !HIDDEN_ARGUMENT_NAMES.has(name))
        .map(([name, rawValue]) => {
          const emailBodyText =
            name === EMAIL_BODY_ARGUMENT_NAME
              ? getEmailBodyText(rawValue)
              : null;
          const formattedValue = isDefined(emailBodyText)
            ? emailBodyText
            : formatFieldValue(rawValue, { isTruncated: false });
          const value = isNonEmptyString(formattedValue)
            ? formattedValue
            : null;

          return {
            key: `${groupIndex}-${name}`,
            name,
            groupLabel,
            label: formatFieldName(name),
            value: value ?? i18n._('Empty'),
            rawValue,
            isEmpty: !isDefined(value),
          };
        }),
  );
