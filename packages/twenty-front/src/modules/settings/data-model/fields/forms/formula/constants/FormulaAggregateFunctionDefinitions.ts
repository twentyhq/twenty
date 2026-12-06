import { msg } from '@lingui/core/macro';
import { FORMULA_JOIN_MAXIMUM_VALUE_COUNT } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';

import { type ValidationRuleSyntaxDefinition } from '@/validation-rules/types/ValidationRuleSyntaxDefinition';

export const FORMULA_AGGREGATE_FUNCTION_DEFINITIONS: ValidationRuleSyntaxDefinition[] =
  [
    {
      name: 'count',
      signature: doNotTranslate('count(relation, condition?)'),
      description: msg`The number of related records, or of those matching the condition. For example count(tasks, tasks.status == "TODO").`,
    },
    {
      name: 'countUnique',
      signature: doNotTranslate('countUnique(relation.field, condition?)'),
      description: msg`The number of different values of a field across the related records, or across those matching the condition. Empty values are not counted. For example countUnique(people.jobTitle).`,
    },
    {
      name: 'sum',
      signature: doNotTranslate('sum(relation.field, condition?)'),
      description: msg`The total of a number field over the related records, or over those matching the condition.`,
    },
    {
      name: 'avg',
      signature: doNotTranslate('avg(relation.field, condition?)'),
      description: msg`The average of a number field over the related records, or over those matching the condition.`,
    },
    {
      name: 'min',
      signature: doNotTranslate('min(relation.field, condition?)'),
      description: msg`The smallest number or earliest date among the related records. With plain values, such as min(a, b), the smallest of them.`,
    },
    {
      name: 'max',
      signature: doNotTranslate('max(relation.field, condition?)'),
      description: msg`The largest number or latest date among the related records. With plain values, such as max(a, b), the largest of them.`,
    },
    {
      name: 'join',
      signature: doNotTranslate('join(relation.field, condition?)'),
      description: msg`The values of a field across the related records, oldest record first, separated by commas. Empty values are skipped, and past ${FORMULA_JOIN_MAXIMUM_VALUE_COUNT} values the rest are counted, as in "+12". For example join(people.emails.primaryEmail).`,
    },
    {
      name: 'first',
      signature: doNotTranslate('first(relation.field, condition?)'),
      description: msg`The value of a field on the oldest related record that has one, or on the oldest of those matching the condition. For example first(people.emails.primaryEmail).`,
    },
    {
      name: 'last',
      signature: doNotTranslate('last(relation.field, condition?)'),
      description: msg`The value of a field on the newest related record that has one, or on the newest of those matching the condition. For example last(people.jobTitle).`,
    },
  ];
