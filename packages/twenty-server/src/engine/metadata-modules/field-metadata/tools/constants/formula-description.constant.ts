import {
  FORMULA_AGGREGATE_FUNCTION_NAMES,
  FORMULA_FIELD_METADATA_TYPES,
} from 'twenty-shared/constants';

const FIELD_AGGREGATE_FUNCTION_NAMES = FORMULA_AGGREGATE_FUNCTION_NAMES.filter(
  (functionName) => functionName !== 'count',
);

export const FORMULA_EXPRESSION_DESCRIPTION = [
  'Formula computing the field value from other fields of the same record, read-only for record writes.',
  'Reference fields by name, with dot access for a composite part (amount.amountMicros) or a field of a many-to-one related record (company.name).',
  `Aggregate a one-to-many relation with count(relation, condition?), or with ${FIELD_AGGREGATE_FUNCTION_NAMES.join(', ')} taking (relation.field, condition?), e.g. count(tasks), sum(opportunities.amount.amountMicros, opportunities.stage == 'CUSTOMER'), join(people.emails.primaryEmail).`,
  'Same operators and functions as validation rules.',
  '$currentWorkspaceMember is the workspace member reading the record, null when no member is behind the read, such as with an API key; a workflow run reads as the member it acts as, if any. Formulas of the workspaceMember object cannot read it. It reads like a to-one relation: compare it with a relation to a member (owner == $currentWorkspaceMember), or read one of its fields ($currentWorkspaceMember.userEmail). Guard with isDefined($currentWorkspaceMember) when the compared value can be empty, as two empty values are equal.',
].join(' ');

export const FORMULA_EXPRESSION_TO_SAVE_DESCRIPTION = `${FORMULA_EXPRESSION_DESCRIPTION} Check the expression with validate_formula_expression first.`;

export const FORMULA_CURRENCY_CODE_EXPRESSION_DESCRIPTION =
  'Required for a CURRENCY formula, whose expression is the amount in micros: the currency code as text, e.g. "USD" or amount.currencyCode.';

export const FORMULA_EVALUATION_DESCRIPTION = [
  'When the value is computed.',
  'QUERY_TIME: on every read, never written, so it is absent from events, webhooks and workflow triggers and other formulas cannot read it.',
  'WRITE_TIME: by the write of its record, so the saved record, its event and its triggers carry it at once; it reads fields of its own record and other WRITE_TIME formulas (no relation, no STORED formula).',
  'STORED: in the background, a moment after a write of the record or of a related record it reads; an aggregate must be STORED, while a many-to-one lookup can also be QUERY_TIME.',
  'WRITE_TIME and STORED cannot read now, updatedAt or $currentWorkspaceMember.',
  'On update, leave it out to keep the current evaluation. On creation, leaving it out gives QUERY_TIME, so an aggregate must say STORED.',
].join(' ');

export const FORMULA_DESCRIPTION = `Makes the field a formula field. Only for types ${FORMULA_FIELD_METADATA_TYPES.join(', ')}. Formula fields cannot be unique or the record label. On update, leave it out to keep the formula, or send null to remove it.`;
