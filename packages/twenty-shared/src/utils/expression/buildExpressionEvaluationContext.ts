import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { compositeTypeDefinitions } from '@/types/composite-types/composite-type-definitions';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';
import { getExpressionPreviousValueFieldPath } from '@/utils/expression/getExpressionPreviousValueFieldPath';
import {
  expressionCompositeFieldTypeByValue,
  expressionNullPlaceholders,
} from '@/utils/expression/expressionValueRegistry';

type EvaluationContainer = Record<string, unknown>;

const normalizeLeafValue = (
  value: unknown,
  field: ExpressionFieldDescriptor | undefined,
): unknown => {
  if (!isDefined(value)) {
    return field?.type === FieldMetadataType.BOOLEAN ? false : null;
  }

  return value instanceof Date ? value.toISOString() : value;
};

const isEvaluationContainer = (value: unknown): value is EvaluationContainer =>
  isPlainObject(value) && !(value instanceof Date);

const registerCompositeValue = (
  value: unknown,
  field: ExpressionFieldDescriptor | undefined,
) => {
  if (
    isDefined(field) &&
    isEvaluationContainer(value) &&
    compositeTypeDefinitions.has(field.type)
  ) {
    expressionCompositeFieldTypeByValue.set(value, field.type);
  }
};

const descendIntoContainer = (
  container: EvaluationContainer,
  key: string,
  ownedContainers: WeakSet<object>,
): EvaluationContainer | null => {
  const value = container[key];

  if (!isDefined(value)) {
    const nullPlaceholder: EvaluationContainer = {};

    expressionNullPlaceholders.add(nullPlaceholder);
    ownedContainers.add(nullPlaceholder);
    container[key] = nullPlaceholder;

    return nullPlaceholder;
  }

  if (!isEvaluationContainer(value)) {
    return null;
  }

  if (ownedContainers.has(value)) {
    return value;
  }

  const ownedCopy = { ...value };

  const compositeFieldType = expressionCompositeFieldTypeByValue.get(value);

  if (isDefined(compositeFieldType)) {
    expressionCompositeFieldTypeByValue.set(ownedCopy, compositeFieldType);
  }

  ownedContainers.add(ownedCopy);
  container[key] = ownedCopy;

  return ownedCopy;
};

export const buildExpressionEvaluationContext = ({
  record,
  previousRecord,
  fieldByName,
  identifierPaths,
  now,
  isPreviousRecordContext = false,
}: {
  record: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  fieldByName: ReadonlyMap<string, ExpressionFieldDescriptor>;
  identifierPaths: string[];
  now: string;
  isPreviousRecordContext?: boolean;
}): EvaluationContainer => {
  const context: EvaluationContainer = {};
  const ownedContainers = new WeakSet<object>();

  const previousValuePaths = isPreviousRecordContext
    ? []
    : identifierPaths
        .map(getExpressionPreviousValueFieldPath)
        .filter(isDefined);

  if (previousValuePaths.length > 0) {
    context[EXPRESSION_PREVIOUS_VARIABLE_NAME] =
      buildExpressionEvaluationContext({
        record: previousRecord ?? {},
        fieldByName: isDefined(previousRecord) ? fieldByName : new Map(),
        identifierPaths: previousValuePaths,
        now,
        isPreviousRecordContext: true,
      });
  }

  for (const path of identifierPaths) {
    const segments = path.split('.');
    const [rootSegment] = segments;

    if (!isDefined(rootSegment)) {
      continue;
    }

    // After previous. every name is a field, as after a relation
    if (!isPreviousRecordContext) {
      if (rootSegment === EXPRESSION_PREVIOUS_VARIABLE_NAME) {
        continue;
      }

      if (rootSegment === EXPRESSION_NOW_VARIABLE_NAME) {
        context[EXPRESSION_NOW_VARIABLE_NAME] = now;
        continue;
      }
    }

    const rootField = fieldByName.get(rootSegment);

    if (!(rootSegment in context)) {
      const rootValue = normalizeLeafValue(record[rootSegment], rootField);

      registerCompositeValue(rootValue, rootField);
      context[rootSegment] = rootValue;
    }

    let container: EvaluationContainer | null = context;

    for (const [index, segment] of segments.entries()) {
      if (!isDefined(container)) {
        break;
      }

      if (index === segments.length - 1) {
        container[segment] = normalizeLeafValue(
          container[segment],
          index === 0
            ? rootField
            : rootField?.relationTargetFields?.find(
                (field) => field.name === segment,
              ),
        );
        break;
      }

      container = descendIntoContainer(container, segment, ownedContainers);

      const nextSegment = segments[index + 1];

      if (index === 0 && isDefined(container) && isDefined(nextSegment)) {
        const targetField = rootField?.relationTargetFields?.find(
          (field) => field.name === nextSegment,
        );

        registerCompositeValue(container[nextSegment], targetField);
      }
    }
  }

  return context;
};
