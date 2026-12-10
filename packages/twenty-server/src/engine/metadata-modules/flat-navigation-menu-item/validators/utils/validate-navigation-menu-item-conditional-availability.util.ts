import { t } from '@lingui/core/macro';
import { validateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';

import { NavigationMenuItemExceptionCode } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getConditionalAvailabilityUserFriendlyMessage } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-conditional-availability-user-friendly-message.util';

export const validateNavigationMenuItemConditionalAvailability = ({
  conditionalAvailability,
}: {
  conditionalAvailability: unknown;
}): FlatEntityValidationError<NavigationMenuItemExceptionCode>[] => {
  const validationResult = validateConditionalEvaluationNode({
    node: conditionalAvailability,
    metadataName: 'navigationMenuItem',
  });

  if (validationResult.isValid) {
    return [];
  }

  const untranslatedErrorMessage = doNotTranslate(
    validationResult.errorMessage,
  );

  return [
    {
      code: NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      message: t`Invalid visibility restriction: ${untranslatedErrorMessage}`,
      userFriendlyMessage:
        getConditionalAvailabilityUserFriendlyMessage(validationResult),
      value: validationResult,
    },
  ];
};
