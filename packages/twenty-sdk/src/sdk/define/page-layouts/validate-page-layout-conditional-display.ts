import { isArray, isNonEmptyString } from '@sniptt/guards';
import { PAGE_LAYOUT_CONDITIONAL_EVALUATION_CONFIGURATION } from 'twenty-shared/conditional-evaluation';
import { type PageLayoutWidgetConditionalDisplay } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

// Their later arguments read each item, not the widget context
const ITEM_SCOPED_OPERATIONS = new Set([
  'map',
  'filter',
  'reduce',
  'all',
  'some',
  'none',
]);

const getVariableRootName = (operand: unknown): string | undefined => {
  const path = isArray(operand) ? operand[0] : operand;

  return isNonEmptyString(path) ? path.split('.')[0] : undefined;
};

const collectVariableRootNames = (logic: unknown): string[] => {
  if (isArray(logic)) {
    return logic.flatMap(collectVariableRootNames);
  }

  if (!isPlainObject(logic)) {
    return [];
  }

  return Object.entries(logic).flatMap(([operation, operand]) => {
    if (operation === 'var') {
      const rootName = getVariableRootName(operand);
      const defaultValue = isArray(operand) ? operand.slice(1) : [];

      return [
        ...(isDefined(rootName) ? [rootName] : []),
        ...collectVariableRootNames(defaultValue),
      ];
    }

    if (ITEM_SCOPED_OPERATIONS.has(operation) && isArray(operand)) {
      return collectVariableRootNames(operand[0]);
    }

    return collectVariableRootNames(operand);
  });
};

export const validatePageLayoutConditionalDisplay = ({
  title,
  conditionalDisplay,
}: {
  title: string;
  conditionalDisplay?: PageLayoutWidgetConditionalDisplay;
}): string[] => {
  const unknownRootNames = new Set(
    collectVariableRootNames(conditionalDisplay).filter(
      (rootName) =>
        !Object.prototype.hasOwnProperty.call(
          PAGE_LAYOUT_CONDITIONAL_EVALUATION_CONFIGURATION.variables,
          rootName,
        ),
    ),
  );

  return [...unknownRootNames].map(
    (rootName) =>
      `pageLayoutWidget "${title}" has a conditionalDisplay reading unknown variable "${rootName}"`,
  );
};
