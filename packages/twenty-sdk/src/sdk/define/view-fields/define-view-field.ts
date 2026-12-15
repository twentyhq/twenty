import { type StandaloneViewFieldManifest } from 'twenty-shared/application';

import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { type WithTextConditionalAvailability } from '@/sdk/define/conditional-availability/with-text-conditional-availability.type';
import { convertRuleExpressionsToText } from '@/sdk/define/conditional-availability/convert-rule-expressions-to-text';
import { validateConditionalAvailability } from '@/sdk/define/conditional-availability/validate-conditional-availability';

export const defineViewField: DefineEntity<
  WithTextConditionalAvailability<StandaloneViewFieldManifest>
> = (config) => {
  const errors: string[] = [];

  if (!config.universalIdentifier) {
    errors.push('View field must have a universalIdentifier');
  }

  if (!config.viewUniversalIdentifier) {
    errors.push('View field must have a viewUniversalIdentifier');
  }

  if (!config.fieldMetadataUniversalIdentifier) {
    errors.push('View field must have a fieldMetadataUniversalIdentifier');
  }

  errors.push(
    ...validateConditionalAvailability({
      metadataName: 'viewField',
      title: config.label ?? config.universalIdentifier,
      conditionalAvailability: config.conditionalAvailability,
    }),
  );

  return createValidationResult({
    config: convertRuleExpressionsToText(config),
    errors,
  });
};
