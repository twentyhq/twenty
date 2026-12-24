import { t } from '@lingui/core/macro';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from '@/metadata-store/types/FlatCommandMenuItem';
import { getNavigationMenuItemLabel } from '@/navigation-menu-item/display/utils/getNavigationMenuItemLabel';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { type RoleVisibilityItem } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityItem';
import { getRoleVisibilityRule } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityRule';
import { type View } from '@/views/types/View';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type PageLayoutForVisibility = Pick<
  PageLayout,
  'name' | 'type' | 'objectMetadataId'
> & {
  tabs: (Pick<
    PageLayoutTab,
    'id' | 'title' | 'icon' | 'conditionalAvailability'
  > & {
    widgets: Pick<
      PageLayoutWidget,
      'id' | 'title' | 'conditionalAvailability'
    >[];
  })[];
};

type ObjectMetadataItemForVisibility = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'labelPlural' | 'labelSingular' | 'nameSingular'
>;

const getPageLayoutName = ({
  pageLayout,
  objectMetadataItems,
}: {
  pageLayout: PageLayoutForVisibility;
  objectMetadataItems: ObjectMetadataItemForVisibility[];
}) => {
  const objectLabel = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.id === pageLayout.objectMetadataId,
  )?.labelSingular;

  if (!isDefined(objectLabel)) {
    return pageLayout.name;
  }

  switch (pageLayout.type) {
    case PageLayoutType.RECORD_PAGE:
      return t`${objectLabel} page`;
    case PageLayoutType.RECORD_FORM:
      return t`${objectLabel} form`;
    default:
      return pageLayout.name;
  }
};

export const getRoleVisibilityItems = ({
  roleUniversalIdentifier,
  allRoleUniversalIdentifiers,
  commandMenuItems,
  navigationMenuItems,
  pageLayouts,
  objectMetadataItems,
  views,
}: {
  roleUniversalIdentifier: string;
  allRoleUniversalIdentifiers: string[];
  commandMenuItems: Pick<
    FlatCommandMenuItem,
    | 'id'
    | 'label'
    | 'icon'
    | 'conditionalAvailability'
    | 'availabilityObjectMetadataId'
  >[];
  navigationMenuItems: NavigationMenuItem[];
  pageLayouts: PageLayoutForVisibility[];
  objectMetadataItems: ObjectMetadataItemForVisibility[];
  views: Pick<View, 'id' | 'name' | 'objectMetadataId' | 'key'>[];
}): RoleVisibilityItem[] => {
  const getRule = (
    conditionalAvailability: ConditionalEvaluationNode | null | undefined,
  ) =>
    getRoleVisibilityRule({
      conditionalAvailability,
      roleUniversalIdentifier,
      allRoleUniversalIdentifiers,
    });

  const commandMenuVisibilityItems = commandMenuItems.flatMap(
    (commandMenuItem): RoleVisibilityItem[] => {
      const rule = getRule(commandMenuItem.conditionalAvailability);

      if (!isDefined(rule)) {
        return [];
      }

      const objectLabel = objectMetadataItems.find(
        (objectMetadataItem) =>
          objectMetadataItem.id ===
          commandMenuItem.availabilityObjectMetadataId,
      )?.labelPlural;
      const location = objectLabel ?? t`Everywhere`;

      return [
        {
          id: commandMenuItem.id,
          kind: 'commandMenuItem',
          name: commandMenuItem.label,
          icon: commandMenuItem.icon ?? null,
          where: t`Command menu · ${location}`,
          rule,
        },
      ];
    },
  );

  const workspaceNavigationMenuItems = navigationMenuItems.filter(
    (navigationMenuItem) => !isDefined(navigationMenuItem.userWorkspaceId),
  );

  const navigationMenuVisibilityItems = workspaceNavigationMenuItems.flatMap(
    (navigationMenuItem): RoleVisibilityItem[] => {
      const rule = getRule(navigationMenuItem.conditionalAvailability);

      if (!isDefined(rule)) {
        return [];
      }

      const folder = workspaceNavigationMenuItems.find(
        (candidate) => candidate.id === navigationMenuItem.parentId,
      );
      const folderName = isDefined(folder)
        ? getNavigationMenuItemLabel(folder, objectMetadataItems, views)
        : undefined;

      return [
        {
          id: navigationMenuItem.id,
          kind: 'navigationMenuItem',
          name: getNavigationMenuItemLabel(
            navigationMenuItem,
            objectMetadataItems,
            views,
          ),
          icon: navigationMenuItem.icon ?? null,
          where: isDefined(folderName)
            ? t`Sidebar · ${folderName}`
            : t`Sidebar`,
          rule,
        },
      ];
    },
  );

  const pageLayoutVisibilityItems = pageLayouts.flatMap((pageLayout) => {
    const pageLayoutName = getPageLayoutName({
      pageLayout,
      objectMetadataItems,
    });

    return pageLayout.tabs.flatMap((tab): RoleVisibilityItem[] => {
      const tabRule = getRule(tab.conditionalAvailability);
      const tabItems: RoleVisibilityItem[] = isDefined(tabRule)
        ? [
            {
              id: tab.id,
              kind: 'pageLayoutTab',
              name: tab.title,
              icon: tab.icon ?? null,
              where: t`Tab · ${pageLayoutName}`,
              rule: tabRule,
            },
          ]
        : [];

      const widgetItems = tab.widgets.flatMap(
        (widget): RoleVisibilityItem[] => {
          const widgetRule = getRule(widget.conditionalAvailability);

          return isDefined(widgetRule)
            ? [
                {
                  id: widget.id,
                  kind: 'pageLayoutWidget',
                  name: widget.title,
                  icon: null,
                  where: t`Widget · ${pageLayoutName}`,
                  rule: widgetRule,
                },
              ]
            : [];
        },
      );

      return [...tabItems, ...widgetItems];
    });
  });

  return [
    ...navigationMenuVisibilityItems,
    ...pageLayoutVisibilityItems,
    ...commandMenuVisibilityItems,
  ].sort((itemA, itemB) => itemA.name.localeCompare(itemB.name));
};
