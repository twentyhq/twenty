import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { isNonEmptyString } from '@sniptt/guards';
import { type InstalledApplicationManifest } from 'twenty-shared/application';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

export const defineInstalledApplication: DefineEntity<
  InstalledApplicationManifest
> = (config) => {
  const errors: string[] = [];

  if (
    !isNonEmptyString(config.universalIdentifier) ||
    !isValidUuid(config.universalIdentifier)
  ) {
    errors.push('InstalledApplication must have a UUID universalIdentifier');
  }

  if (isDefined(config.version) && !isNonEmptyString(config.version.trim())) {
    errors.push('InstalledApplication version must not be empty');
  }

  return createValidationResult({ config, errors });
};
