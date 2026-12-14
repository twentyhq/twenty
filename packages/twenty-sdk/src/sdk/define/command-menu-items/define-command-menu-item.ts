import { type CommandMenuItemConfig } from '@/sdk/define/command-menu-items/command-menu-item-config';
import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { normalizeCommandMenuItemManifest } from 'twenty-shared/application';
import { DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const defineCommandMenuItem: DefineEntity<CommandMenuItemConfig> = (
  config,
) => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!config.universalIdentifier) {
    errors.push('CommandMenuItem must have a universalIdentifier');
  }

  if (!config.label) {
    errors.push('CommandMenuItem must have a label');
  }

  if (!config.frontComponentUniversalIdentifier) {
    errors.push(
      'CommandMenuItem must have a frontComponentUniversalIdentifier (the universalIdentifier of the front component this command opens)',
    );
  }

  if (
    isDefined(config.availabilityCoreObjectName) &&
    isDefined(config.availabilityNativePageKey) &&
    config.availabilityNativePageKey !==
      DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.nativePageKey
  ) {
    errors.push(
      'CommandMenuItem availabilityCoreObjectName is deprecated and conflicts with availabilityNativePageKey, remove it',
    );
  } else if (isDefined(config.availabilityCoreObjectName)) {
    warnings.push(
      "CommandMenuItem availabilityCoreObjectName is deprecated, use availabilityNativePageKey: 'workflows' instead",
    );
  }

  if (config.icon) {
    warnings.push(
      'CommandMenuItem icon will be ignored in favor of application icon, you should remove it',
    );
  }

  return createValidationResult({
    config: normalizeCommandMenuItemManifest(config),
    errors,
    warnings,
  });
};
