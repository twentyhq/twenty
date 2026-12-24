import { FILTER_RANGE_HINT } from 'src/engine/core-modules/record-crud/constants/filter-range-hint.constant';

export const RECORD_FILTER_DESCRIPTION =
  'Conditions keyed by field name, each holding exactly one operator: { <field>: { eq | neq | in | gt | gte | lt | lte | like | ilike | startsWith | endsWith | is: "NULL" | "NOT_NULL" } }. ' +
  'Use eq for an exact value. A pattern like ilike: "%text%" also includes longer values. For bulk updates, preview the exact write filter before asking for approval. ' +
  'Composite fields take their sub-field: { name: { firstName: { ilike: "%ada%" } } }, { emails: { primaryEmail: { eq: "a@b.com" } } }, { amount: { amountMicros: { gt: 1000000 } } }. ' +
  'Filter a relation by its join column: { companyId: { eq: "<uuid>" } }, or by fields of the related record, one relation deep: { company: { name: { ilike: "%acme%" } } }. On a supported one-to-many relation this matches if any related record matches: { people: { jobTitle: { ilike: "%cto%" } } }. ' +
  'Multi-select and array fields use containsAny, containsIlike or isEmptyArray. ' +
  'Combine with { and: [...] }, { or: [...] }, { not: {...} }. ' +
  'Deleted records are excluded unless the filter includes deletedAt: { deletedAt: { is: "NOT_NULL" } } lists them. ' +
  FILTER_RANGE_HINT;
