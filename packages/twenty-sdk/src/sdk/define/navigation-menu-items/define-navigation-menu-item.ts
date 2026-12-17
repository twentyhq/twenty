import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import {
  type NavigationMenuItemManifest,
  normalizeNavigationMenuItemManifest,
} from 'twenty-shared/application';
import { parseConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';

export const defineNavigationMenuItem: DefineEntity<
  NavigationMenuItemManifest
> = (config) => {
  const errors: string[] = [];

  if (!config.universalIdentifier) {
    errors.push('NavigationMenuItem must have a universalIdentifier');
  }

  if (typeof config.position !== 'number') {
    errors.push('NavigationMenuItem must have a position');
  }

  const conditionalAvailabilityValidation =
    parseConditionalEvaluationExpression({
      expression: config.conditionalAvailability,
      metadataName: 'navigationMenuItem',
    });

  if (!conditionalAvailabilityValidation.isValid) {
    errors.push(
      `NavigationMenuItem "${config.name ?? config.universalIdentifier}" has an invalid visibility rule: ${conditionalAvailabilityValidation.errorMessage}`,
    );
  }

  return createValidationResult({
    config: normalizeNavigationMenuItemManifest(config),
    errors,
  });
};
