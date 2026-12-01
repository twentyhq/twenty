import { type ConditionalAvailabilityFilterVariable } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterVariable';
import { assertUnreachable } from 'twenty-shared/utils';

export const getConditionalAvailabilityFilterVariablePath = ({
  variable,
}: {
  variable: ConditionalAvailabilityFilterVariable;
}): string => {
  switch (variable) {
    case 'currentRole':
      return 'currentRole.universalIdentifier';
    case 'currentWorkspaceMember':
      return 'currentWorkspaceMember.id';
    case 'device':
      return 'device';
    case 'currentRecord':
      return 'currentRecord';
    default:
      return assertUnreachable(variable);
  }
};
