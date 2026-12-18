import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { createEmptyConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/createEmptyConditionalAvailabilityFilter';
import { doNotTranslate } from 'twenty-shared/i18n';
import { v4 } from 'uuid';

export const createEmptyConditionalAvailabilityFilterGroup =
  (): ConditionalAvailabilityFilterGroup => ({
    type: 'filterGroup',
    id: v4(),
    logicalOperator: doNotTranslate('AND'),
    children: [
      createEmptyConditionalAvailabilityFilter({ variable: 'currentRole' }),
    ],
  });
