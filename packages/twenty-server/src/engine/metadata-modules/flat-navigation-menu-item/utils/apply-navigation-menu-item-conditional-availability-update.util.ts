import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { sanitizeOverridableEntityInput } from 'src/engine/metadata-modules/overrides/utils/sanitize-overridable-entity-input.util';

export const applyNavigationMenuItemConditionalAvailabilityUpdate = ({
  flatNavigationMenuItem,
  conditionalAvailability,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  flatNavigationMenuItem: FlatNavigationMenuItem;
  conditionalAvailability: ConditionalEvaluationNode | null;
  workspaceCustomApplicationUniversalIdentifier: string;
}): FlatNavigationMenuItem => {
  const { overrides, updatedEditableProperties } =
    sanitizeOverridableEntityInput({
      metadataName: 'navigationMenuItem',
      existingFlatEntity: flatNavigationMenuItem,
      updatedEditableProperties: { conditionalAvailability },
      shouldOverride: isCallerOverridingEntity({
        callerApplicationUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        entityApplicationUniversalIdentifier:
          flatNavigationMenuItem.applicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
        isSystemSideEffect: false,
      }),
      callerApplicationUniversalIdentifier:
        workspaceCustomApplicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
    });

  return {
    ...flatNavigationMenuItem,
    ...updatedEditableProperties,
    overrides,
  };
};
