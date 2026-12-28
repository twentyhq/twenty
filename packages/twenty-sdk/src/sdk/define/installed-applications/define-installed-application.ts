import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { isNonEmptyString } from '@sniptt/guards';
import {
  INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION,
  type InstalledApplicationManifest,
} from 'twenty-shared/application';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

const EXACT_VERSION_REGEX = /^\d+\.\d+\.\d+(-[\w.-]+)?(\+[\w.-]+)?$/;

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

  if (
    isDefined(config.version) &&
    config.version !== INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION &&
    !EXACT_VERSION_REGEX.test(config.version)
  ) {
    errors.push(
      `InstalledApplication version must be an exact version, such as "1.2.0", or "${INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION}"`,
    );
  }

  return createValidationResult({ config, errors });
};
