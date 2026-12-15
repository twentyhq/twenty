import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { type InboxChannelManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { isNonEmptyString } from '@sniptt/guards';

export const defineInboxChannel: DefineEntity<InboxChannelManifest> = (
  config,
) => {
  const errors: string[] = [];

  if (!isNonEmptyString(config.universalIdentifier)) {
    errors.push('InboxChannel must have a universalIdentifier');
  }

  if (!isNonEmptyString(config.name?.trim())) {
    errors.push('InboxChannel must have a name');
  }

  return createValidationResult({
    config: {
      ...config,
      name: config.name?.trim(),
      ...(isDefined(config.roleUniversalIdentifiers)
        ? {
            roleUniversalIdentifiers: [
              ...new Set(config.roleUniversalIdentifiers),
            ],
          }
        : {}),
    },
    errors,
  });
};
