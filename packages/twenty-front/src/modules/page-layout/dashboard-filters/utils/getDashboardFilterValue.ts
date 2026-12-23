import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const INITIAL_OPERAND_BY_FILTER_TYPE: Partial<
  Record<PageLayoutFilterType, ViewFilterOperand>
> = {
  [PageLayoutFilterType.NUMBER]: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
  [PageLayoutFilterType.TEXT]: ViewFilterOperand.CONTAINS,
};

export const getDashboardFilterValue = ({
  type,
  defaultValue,
}: Pick<
  PageLayoutFilter,
  'type' | 'defaultValue'
>): PageLayoutFilterDefaultValue =>
  defaultValue ?? {
    operand: INITIAL_OPERAND_BY_FILTER_TYPE[type] ?? ViewFilterOperand.IS,
    value: '',
  };
