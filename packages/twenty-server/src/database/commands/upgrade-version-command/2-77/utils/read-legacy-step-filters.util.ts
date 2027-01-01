import { type StepFilter } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

export const readLegacyStepFilters = (filter: unknown): StepFilter[] =>
  isPlainObject(filter) && Array.isArray(filter.stepFilters)
    ? filter.stepFilters
    : [];
