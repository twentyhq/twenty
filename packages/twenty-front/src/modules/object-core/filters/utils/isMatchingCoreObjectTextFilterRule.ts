import { ViewFilterOperand, type StepFilter } from 'twenty-shared/types';
import { normalizeSearchText } from 'twenty-ui/utilities';

export const isMatchingCoreObjectTextFilterRule = ({
  text,
  stepFilter,
}: {
  text: string;
  stepFilter: Pick<StepFilter, 'operand' | 'value'>;
}): boolean => {
  const normalizedText = normalizeSearchText(text.trim());
  const normalizedValue = normalizeSearchText(stepFilter.value.trim());

  switch (stepFilter.operand) {
    case ViewFilterOperand.CONTAINS:
      return normalizedText.includes(normalizedValue);
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return !normalizedText.includes(normalizedValue);
    case ViewFilterOperand.IS:
      return text === stepFilter.value;
    case ViewFilterOperand.IS_NOT:
      return text !== stepFilter.value;
    case ViewFilterOperand.IS_EMPTY:
      return normalizedText === '';
    case ViewFilterOperand.IS_NOT_EMPTY:
      return normalizedText !== '';
    default:
      return true;
  }
};
