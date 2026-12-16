import { isNonEmptyString } from '@sniptt/guards';
import { type Nullable } from 'twenty-shared/types';
import { compareNonEmptyStrings } from '~/utils/compareNonEmptyStrings';

export const isViewAnyFieldFilterDifferentFromAnyFieldFilter = ({
  viewAnyFieldFilterValue,
  anyFieldFilterValue,
}: {
  viewAnyFieldFilterValue: Nullable<string>;
  anyFieldFilterValue: string;
}) =>
  isNonEmptyString(anyFieldFilterValue)
    ? !compareNonEmptyStrings(viewAnyFieldFilterValue, anyFieldFilterValue)
    : isNonEmptyString(viewAnyFieldFilterValue);
