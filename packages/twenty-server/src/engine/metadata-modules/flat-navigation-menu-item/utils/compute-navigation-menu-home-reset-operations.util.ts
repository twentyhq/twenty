import { STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import { dispatchIsActiveUpdateToAuthoredOverride } from 'src/engine/metadata-modules/overrides/utils/dispatch-is-active-update-to-authored-override.util';
import { resetAuthoredOverrides } from 'src/engine/metadata-modules/overrides/utils/reset-authored-overrides.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

const HOME_TAB_UNIVERSAL_IDENTIFIER =
  STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS.homeTab
    .universalIdentifier;

const RESET_PROPERTIES = [
  'parentId',
  'parentUniversalIdentifier',
  'position',
  'name',
  'icon',
  'color',
  'visibleItemLimit',
  'isActive',
  'overrides',
] as const satisfies (keyof FlatNavigationMenuItem)[];

type NavigationMenuItemPlacement = Pick<
  FlatNavigationMenuItem,
  'id' | 'type' | 'parentId'
>;

const isNavigationMenuItemInHome = <
  TNavigationMenuItem extends NavigationMenuItemPlacement,
>({
  navigationMenuItem,
  navigationMenuItemById,
}: {
  navigationMenuItem: TNavigationMenuItem;
  navigationMenuItemById: Map<string, TNavigationMenuItem>;
}): boolean => {
  const visitedIds = new Set<string>();
  let current: TNavigationMenuItem | undefined = navigationMenuItem;

  while (isDefined(current) && !visitedIds.has(current.id)) {
    if (current.type === NavigationMenuItemType.TAB) {
      return false;
    }

    visitedIds.add(current.id);
    current = isDefined(current.parentId)
      ? navigationMenuItemById.get(current.parentId)
      : undefined;
  }

  return true;
};

export const computeNavigationMenuHomeResetOperations = ({
  navigationMenuItems,
  standardNavigationMenuItems,
  workspaceCustomApplicationUniversalIdentifier,
  now,
}: {
  navigationMenuItems: FlatNavigationMenuItem[];
  standardNavigationMenuItems: FlatNavigationMenuItem[];
  workspaceCustomApplicationUniversalIdentifier: string;
  now: string;
}): {
  flatEntityToDelete: FlatNavigationMenuItem[];
  flatEntityToUpdate: FlatNavigationMenuItem[];
} => {
  const workspaceNavigationMenuItems = navigationMenuItems.filter(
    ({ userWorkspaceId }) => !isDefined(userWorkspaceId),
  );
  const existingById = new Map(
    workspaceNavigationMenuItems.map((item) => [item.id, item]),
  );
  const existingByUniversalIdentifier = new Map(
    workspaceNavigationMenuItems.map((item) => [
      item.universalIdentifier,
      item,
    ]),
  );
  const standardById = new Map(
    standardNavigationMenuItems.map((item) => [item.id, item]),
  );
  const standardByUniversalIdentifier = new Map(
    standardNavigationMenuItems.map((item) => [item.universalIdentifier, item]),
  );

  const isOwnedByWorkspace = ({
    applicationUniversalIdentifier,
  }: Pick<FlatNavigationMenuItem, 'applicationUniversalIdentifier'>) =>
    applicationUniversalIdentifier ===
    workspaceCustomApplicationUniversalIdentifier;

  const isInHomeByDefault = (universalIdentifier: string) => {
    const standardNavigationMenuItem =
      standardByUniversalIdentifier.get(universalIdentifier);

    return (
      isDefined(standardNavigationMenuItem) &&
      (universalIdentifier === HOME_TAB_UNIVERSAL_IDENTIFIER ||
        isNavigationMenuItemInHome({
          navigationMenuItem: standardNavigationMenuItem,
          navigationMenuItemById: standardById,
        }))
    );
  };

  const updatedById = new Map<string, FlatNavigationMenuItem>();

  for (const existing of workspaceNavigationMenuItems) {
    if (isOwnedByWorkspace(existing)) {
      continue;
    }

    const standard = standardByUniversalIdentifier.get(
      existing.universalIdentifier,
    );
    const isCurrentlyInHome = isNavigationMenuItemInHome({
      navigationMenuItem: existing,
      navigationMenuItemById: existingById,
    });

    if (
      !isDefined(standard) ||
      (!isCurrentlyInHome && !isInHomeByDefault(existing.universalIdentifier))
    ) {
      continue;
    }

    const standardParent = isDefined(standard.parentUniversalIdentifier)
      ? existingByUniversalIdentifier.get(standard.parentUniversalIdentifier)
      : undefined;

    if (
      isDefined(standard.parentUniversalIdentifier) &&
      !isDefined(standardParent)
    ) {
      updatedById.set(existing.id, {
        ...dispatchIsActiveUpdateToAuthoredOverride({
          metadataName: 'navigationMenuItem',
          flatEntity: existing,
          isActive: false,
          authorUniversalIdentifier:
            workspaceCustomApplicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
        }),
        updatedAt: now,
      });
      continue;
    }

    updatedById.set(existing.id, {
      ...resetAuthoredOverrides({
        metadataName: 'navigationMenuItem',
        flatEntity: existing,
        authorUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
      }),
      isActive: true,
      parentId: standardParent?.id ?? null,
      parentUniversalIdentifier: standard.parentUniversalIdentifier,
      position: standard.position,
      name: standard.name,
      icon: standard.icon,
      color: standard.color,
      visibleItemLimit: standard.visibleItemLimit,
      updatedAt: now,
    });
  }

  const resetById = new Map(
    workspaceNavigationMenuItems.map((item) => [
      item.id,
      updatedById.get(item.id) ?? item,
    ]),
  );

  const isPulledIntoHome = (item: FlatNavigationMenuItem) =>
    !updatedById.has(item.id) &&
    item.type !== NavigationMenuItemType.TAB &&
    !isNavigationMenuItemInHome({
      navigationMenuItem: item,
      navigationMenuItemById: existingById,
    }) &&
    isNavigationMenuItemInHome({
      navigationMenuItem: resetById.get(item.id) ?? item,
      navigationMenuItemById: resetById,
    });

  const getTab = (parentId: string | null) => {
    const visitedIds = new Set<string>();
    let parent = isDefined(parentId) ? existingById.get(parentId) : undefined;

    while (isDefined(parent) && !visitedIds.has(parent.id)) {
      if (parent.type === NavigationMenuItemType.TAB) {
        return parent;
      }

      visitedIds.add(parent.id);
      parent = isDefined(parent.parentId)
        ? existingById.get(parent.parentId)
        : undefined;
    }

    return undefined;
  };

  for (const item of workspaceNavigationMenuItems) {
    const parent = isDefined(item.parentId)
      ? existingById.get(item.parentId)
      : undefined;

    if (
      !isPulledIntoHome(item) ||
      (isDefined(parent) && isPulledIntoHome(parent))
    ) {
      continue;
    }

    const tab = getTab(item.parentId);
    const keptInTab: FlatNavigationMenuItem = {
      ...item,
      parentId: tab?.id ?? null,
      parentUniversalIdentifier: tab?.universalIdentifier ?? null,
      updatedAt: now,
    };

    updatedById.set(item.id, keptInTab);
    resetById.set(item.id, keptInTab);
  }

  const deletedIds = new Set(
    workspaceNavigationMenuItems
      .filter(
        (item) =>
          isOwnedByWorkspace(item) &&
          item.type !== NavigationMenuItemType.TAB &&
          isNavigationMenuItemInHome({
            navigationMenuItem: item,
            navigationMenuItemById: existingById,
          }),
      )
      .map(({ id }) => id),
  );

  const getSurvivingParent = (
    parentId: string | null,
  ): FlatNavigationMenuItem | undefined => {
    const visitedIds = new Set<string>();
    let parent = isDefined(parentId) ? resetById.get(parentId) : undefined;

    while (
      isDefined(parent) &&
      deletedIds.has(parent.id) &&
      !visitedIds.has(parent.id)
    ) {
      visitedIds.add(parent.id);
      parent = isDefined(parent.parentId)
        ? resetById.get(parent.parentId)
        : undefined;
    }

    return parent;
  };

  for (const item of resetById.values()) {
    if (
      deletedIds.has(item.id) ||
      !isDefined(item.parentId) ||
      !deletedIds.has(item.parentId)
    ) {
      continue;
    }

    const survivingParent = getSurvivingParent(item.parentId);

    updatedById.set(item.id, {
      ...item,
      parentId: survivingParent?.id ?? null,
      parentUniversalIdentifier: survivingParent?.universalIdentifier ?? null,
      updatedAt: now,
    });
  }

  for (const existing of workspaceNavigationMenuItems) {
    if (
      updatedById.has(existing.id) ||
      deletedIds.has(existing.id) ||
      isOwnedByWorkspace(existing) ||
      resolveEffectiveFlatEntity({
        metadataName: 'navigationMenuItem',
        flatEntity: existing,
      }).isActive ||
      !isNavigationMenuItemInHome({
        navigationMenuItem: existing,
        navigationMenuItemById: existingById,
      })
    ) {
      continue;
    }

    updatedById.set(existing.id, {
      ...resetAuthoredOverrides({
        metadataName: 'navigationMenuItem',
        flatEntity: existing,
        authorUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
      }),
      isActive: true,
      updatedAt: now,
    });
  }

  const getDepth = (item: FlatNavigationMenuItem) => {
    const visitedIds = new Set<string>([item.id]);
    let depth = 0;
    let parent = isDefined(item.parentId)
      ? existingById.get(item.parentId)
      : undefined;

    while (isDefined(parent) && !visitedIds.has(parent.id)) {
      visitedIds.add(parent.id);
      depth += 1;
      parent = isDefined(parent.parentId)
        ? existingById.get(parent.parentId)
        : undefined;
    }

    return depth;
  };

  return {
    flatEntityToDelete: workspaceNavigationMenuItems
      .filter(({ id }) => deletedIds.has(id))
      .sort((itemA, itemB) => getDepth(itemB) - getDepth(itemA)),
    flatEntityToUpdate: [...updatedById.values()].filter((updated) => {
      const existing = existingById.get(updated.id);

      return (
        !isDefined(existing) ||
        RESET_PROPERTIES.some(
          (property) =>
            JSON.stringify(existing[property]) !==
            JSON.stringify(updated[property]),
        )
      );
    }),
  };
};
