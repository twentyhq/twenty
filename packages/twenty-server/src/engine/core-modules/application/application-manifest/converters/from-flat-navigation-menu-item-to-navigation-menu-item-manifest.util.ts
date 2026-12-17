import { type NavigationMenuItemManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromConditionalAvailabilityNodeToExpression } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-node-to-expression.util';
import { type UniversalFlatNavigationMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-navigation-menu-item.type';

export const fromFlatNavigationMenuItemToNavigationMenuItemManifest = ({
  flatNavigationMenuItem,
}: {
  flatNavigationMenuItem: UniversalFlatNavigationMenuItem;
}): NavigationMenuItemManifest => {
  const conditionalAvailability = fromConditionalAvailabilityNodeToExpression({
    node: flatNavigationMenuItem.conditionalAvailability,
  });

  return {
    universalIdentifier: flatNavigationMenuItem.universalIdentifier,
    type: flatNavigationMenuItem.type,
    position: flatNavigationMenuItem.position,
    ...(isDefined(flatNavigationMenuItem.name)
      ? { name: flatNavigationMenuItem.name }
      : {}),
    ...(isDefined(flatNavigationMenuItem.icon)
      ? { icon: flatNavigationMenuItem.icon }
      : {}),
    ...(isDefined(flatNavigationMenuItem.color)
      ? { color: flatNavigationMenuItem.color }
      : {}),
    ...(isDefined(flatNavigationMenuItem.link)
      ? { link: flatNavigationMenuItem.link }
      : {}),
    ...(isDefined(flatNavigationMenuItem.nativePageKey)
      ? { nativePageKey: flatNavigationMenuItem.nativePageKey }
      : {}),
    ...(isDefined(flatNavigationMenuItem.builtInSectionKey)
      ? { builtInSectionKey: flatNavigationMenuItem.builtInSectionKey }
      : {}),
    ...(isDefined(flatNavigationMenuItem.visibleItemLimit)
      ? { visibleItemLimit: flatNavigationMenuItem.visibleItemLimit }
      : {}),
    ...(isDefined(conditionalAvailability) ? { conditionalAvailability } : {}),
    ...(isDefined(flatNavigationMenuItem.parentUniversalIdentifier)
      ? {
          parentUniversalIdentifier:
            flatNavigationMenuItem.parentUniversalIdentifier,
        }
      : {}),
    ...(isDefined(flatNavigationMenuItem.viewUniversalIdentifier)
      ? {
          viewUniversalIdentifier:
            flatNavigationMenuItem.viewUniversalIdentifier,
        }
      : {}),
    ...(isDefined(
      flatNavigationMenuItem.targetObjectMetadataUniversalIdentifier,
    )
      ? {
          targetObjectUniversalIdentifier:
            flatNavigationMenuItem.targetObjectMetadataUniversalIdentifier,
        }
      : {}),
    ...(isDefined(flatNavigationMenuItem.pageLayoutUniversalIdentifier)
      ? {
          pageLayoutUniversalIdentifier:
            flatNavigationMenuItem.pageLayoutUniversalIdentifier,
        }
      : {}),
  };
};
