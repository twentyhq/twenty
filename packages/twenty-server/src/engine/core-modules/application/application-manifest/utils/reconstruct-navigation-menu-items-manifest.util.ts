import { type NavigationMenuItemManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { createExportCoverage } from 'src/engine/core-modules/application/application-manifest/utils/create-export-coverage.util';
import { fromFlatNavigationMenuItemToNavigationMenuItemManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-navigation-menu-item-to-navigation-menu-item-manifest.util';
import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { getUnsupportedNavigationMenuItemReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unsupported-navigation-menu-item-reason.util';
import { MANIFEST_ENTITY_REGISTRY } from 'src/engine/core-modules/application/application-manifest/utils/find-manifest-entity-descriptor-by-universal-identifier.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';

const NAVIGATION_MENU_ITEM_LABEL =
  MANIFEST_ENTITY_REGISTRY.navigationMenuItem.entityKind;

export const reconstructNavigationMenuItemsManifest = ({
  applicationAllFlatEntityMaps,
  allFlatEntityMaps,
  exportedObjectUniversalIdentifiers,
  resolvableViewUniversalIdentifiers,
  resolvablePageLayoutUniversalIdentifiers,
}: {
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  allFlatEntityMaps: AllFlatEntityMaps;
  exportedObjectUniversalIdentifiers: ReadonlySet<string>;
  resolvableViewUniversalIdentifiers: ReadonlySet<string>;
  resolvablePageLayoutUniversalIdentifiers: ReadonlySet<string>;
}): {
  navigationMenuItems: NavigationMenuItemManifest[];
  coverage: ApplicationExportCoverageEntry[];
} => {
  const coverage = createExportCoverage();
  const exportableFlatNavigationMenuItems: FlatNavigationMenuItem[] = [];

  for (const flatNavigationMenuItem of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatNavigationMenuItemMaps,
  )) {
    const {
      universalIdentifier,
      userWorkspaceId,
      targetRecordId,
      workflowId,
      agentId,
    } = flatNavigationMenuItem;

    if (isDefined(userWorkspaceId)) {
      coverage.addExcluded(
        'navigationMenuItem',
        { universalIdentifier },
        'personal navigation item',
      );
      continue;
    }

    if (isDefined(targetRecordId)) {
      coverage.addExcluded(
        'navigationMenuItem',
        { universalIdentifier },
        'navigation item pinned to a record',
      );
      continue;
    }

    if (isDefined(workflowId) || isDefined(agentId)) {
      coverage.addExcluded(
        'navigationMenuItem',
        { universalIdentifier },
        'navigation item pinned to a workflow or an agent',
      );
      continue;
    }

    const unsupportedReason = getUnsupportedNavigationMenuItemReason({
      flatNavigationMenuItem,
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      exportedObjectUniversalIdentifiers,
      resolvableViewUniversalIdentifiers,
      resolvablePageLayoutUniversalIdentifiers,
    });

    if (isDefined(unsupportedReason)) {
      coverage.addUnsupported(
        'navigationMenuItem',
        { universalIdentifier },
        unsupportedReason,
      );
      continue;
    }

    exportableFlatNavigationMenuItems.push(flatNavigationMenuItem);
  }

  const exportedUniversalIdentifiers = new Set(
    exportableFlatNavigationMenuItems.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  );
  const isFolderResolvable = ({
    parentUniversalIdentifier,
  }: FlatNavigationMenuItem) => {
    if (!isDefined(parentUniversalIdentifier)) {
      return true;
    }

    if (
      isDefined(
        applicationAllFlatEntityMaps.flatNavigationMenuItemMaps
          .byUniversalIdentifier[parentUniversalIdentifier],
      )
    ) {
      return exportedUniversalIdentifiers.has(parentUniversalIdentifier);
    }

    return isDefined(
      allFlatEntityMaps.flatNavigationMenuItemMaps.byUniversalIdentifier[
        parentUniversalIdentifier
      ],
    );
  };

  let orphanedFlatNavigationMenuItems =
    exportableFlatNavigationMenuItems.filter(
      (flatNavigationMenuItem) => !isFolderResolvable(flatNavigationMenuItem),
    );

  while (orphanedFlatNavigationMenuItems.length > 0) {
    for (const { universalIdentifier } of orphanedFlatNavigationMenuItems) {
      exportedUniversalIdentifiers.delete(universalIdentifier);
      coverage.addUnsupported(
        'navigationMenuItem',
        { universalIdentifier },
        `${NAVIGATION_MENU_ITEM_LABEL} in a folder that is not exported`,
      );
    }

    orphanedFlatNavigationMenuItems = exportableFlatNavigationMenuItems.filter(
      (flatNavigationMenuItem) =>
        exportedUniversalIdentifiers.has(
          flatNavigationMenuItem.universalIdentifier,
        ) && !isFolderResolvable(flatNavigationMenuItem),
    );
  }

  const navigationMenuItems = exportableFlatNavigationMenuItems
    .filter(({ universalIdentifier }) =>
      exportedUniversalIdentifiers.has(universalIdentifier),
    )
    .map((flatNavigationMenuItem) => {
      coverage.addExported('navigationMenuItem', flatNavigationMenuItem);

      return fromFlatNavigationMenuItemToNavigationMenuItemManifest({
        flatNavigationMenuItem,
      });
    });

  return { navigationMenuItems, coverage: coverage.entries };
};
