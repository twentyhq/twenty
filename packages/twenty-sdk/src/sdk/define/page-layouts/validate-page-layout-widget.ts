import { isDefined } from 'twenty-shared/utils';

import { type PageLayoutWidgetManifest } from '@/sdk/define/common/types/loose-shared-types.type';
import { isValidPostgresUuid } from '@/sdk/define/common/utils/is-valid-postgres-uuid';
import { type WithTextConditionalAvailability } from '@/sdk/define/conditional-availability/with-text-conditional-availability.type';
import { validateConditionalAvailability } from '@/sdk/define/conditional-availability/validate-conditional-availability';

export const validatePageLayoutWidget = (
  widget: WithTextConditionalAvailability<PageLayoutWidgetManifest>,
): string[] => {
  const errors = validateConditionalAvailability({
    metadataName: 'pageLayoutWidget',
    title: widget.title,
    conditionalAvailability: widget.conditionalAvailability,
  });

  if (!widget.universalIdentifier) {
    errors.push('PageLayoutWidget must have a universalIdentifier');
  }

  if (!widget.title) {
    errors.push('PageLayoutWidget must have a title');
  }

  if (!widget.type) {
    errors.push('PageLayoutWidget must have a type');
  }

  if (
    widget.configuration?.configurationType === 'FRONT_COMPONENT' &&
    isDefined(widget.configuration.headerCommandMenuItemUniversalIdentifiers)
  ) {
    const headerCommandMenuItemUniversalIdentifiers =
      widget.configuration.headerCommandMenuItemUniversalIdentifiers;

    for (const universalIdentifier of headerCommandMenuItemUniversalIdentifiers) {
      if (!isValidPostgresUuid(universalIdentifier)) {
        errors.push(
          `PageLayoutWidget header command menu item universalIdentifier "${universalIdentifier}" must be a UUID`,
        );
      }
    }

    if (
      new Set(headerCommandMenuItemUniversalIdentifiers).size !==
      headerCommandMenuItemUniversalIdentifiers.length
    ) {
      errors.push(
        'PageLayoutWidget header command menu item universalIdentifiers must be unique',
      );
    }
  }

  return errors;
};
