import { isNonEmptyArray } from 'twenty-shared/utils';

export const formatFieldNameCandidates = (fieldNames: string[]): string =>
  isNonEmptyArray(fieldNames) ? fieldNames.join(', ') : 'none';
