import { type FieldMetadataType } from 'twenty-shared/types';
import { isFieldMetadataDateKind, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

const MAX_FILTER_SUMMARY_LENGTH = 320;
const DATE_OPERATORS = new Set(['eq', 'neq', 'gt', 'gte', 'lt', 'lte']);
const DATE_BOUND = z.union([
  z.iso.date(),
  z.iso.datetime({ offset: true, local: true }),
]);

export const buildFilterSummary = ({
  filter,
  readableFields,
  fieldNameToType,
}: {
  filter: unknown;
  readableFields: ReadonlySet<string>;
  fieldNameToType: ReadonlyMap<string, FieldMetadataType>;
}) => {
  const filterFieldNames = new Set<string>();

  const describeCondition = (condition: unknown): string => {
    if (Array.isArray(condition)) {
      return condition.map(describeCondition).filter(Boolean).join(', ');
    }

    if (!isPlainObject(condition)) {
      return '';
    }

    const parts: string[] = [];

    for (const [field, predicate] of Object.entries(condition)) {
      if (field === 'and' || field === 'or' || field === 'not') {
        const nested = describeCondition(predicate);

        if (nested) {
          parts.push(`${field}(${nested})`);
        }

        continue;
      }

      if (!readableFields.has(field) || field === 'searchVector') {
        continue;
      }

      filterFieldNames.add(field);

      if (
        isFieldMetadataDateKind(fieldNameToType.get(field)) &&
        isPlainObject(predicate)
      ) {
        const [[operator, value] = []] = Object.entries(predicate);

        if (
          operator &&
          DATE_OPERATORS.has(operator) &&
          DATE_BOUND.safeParse(value).success
        ) {
          parts.push(`${field} ${operator} ${value}`);
          continue;
        }
      }

      parts.push(field);
    }

    return parts.length > 1 ? `and(${parts.join(', ')})` : parts.join('');
  };

  const summary = describeCondition(filter);
  const names = [...filterFieldNames];

  return {
    filterFieldNames: names,
    filterSummary:
      summary.length > MAX_FILTER_SUMMARY_LENGTH
        ? `${names.slice(0, 4).join(', ')} (summary shortened, conditions omitted)`
        : summary,
  };
};
