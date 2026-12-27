import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { type WithTextConditionalAvailability } from '@/sdk/define/conditional-availability/with-text-conditional-availability.type';
import { convertRuleExpressionsToText } from '@/sdk/define/conditional-availability/convert-rule-expressions-to-text';
import { validateConditionalAvailability } from '@/sdk/define/conditional-availability/validate-conditional-availability';
import {
  type NavigationMenuItemManifest,
  normalizeNavigationMenuItemManifest,
} from 'twenty-shared/application';

export const defineNavigationMenuItem: DefineEntity<
  WithTextConditionalAvailability<NavigationMenuItemManifest>
> = (config) => {
  const errors: string[] = [];

  if (!config.universalIdentifier) {
    errors.push('NavigationMenuItem must have a universalIdentifier');
  }

  if (typeof config.position !== 'number') {
    errors.push('NavigationMenuItem must have a position');
  }

  errors.push(
    ...validateConditionalAvailability({
      metadataName: 'navigationMenuItem',
      title: config.name ?? config.universalIdentifier,
      conditionalAvailability: config.conditionalAvailability,
    }),
  );

  return createValidationResult({
    config: convertRuleExpressionsToText(
      normalizeNavigationMenuItemManifest(config),
    ),
    errors,
  });
};
