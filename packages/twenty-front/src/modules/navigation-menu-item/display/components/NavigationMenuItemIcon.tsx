import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { NavigationMenuItemIconWithOverlay } from '@/navigation-menu-item/display/components/NavigationMenuItemIconWithOverlay';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
import {
  type NativePageKey,
  NavigationMenuItemType,
} from 'twenty-shared/types';
import { isDefined, isSafeInternalPath } from 'twenty-shared/utils';
import { getIconTileColorShades } from 'twenty-ui/components/data-display';
import {
  IconCompass,
  IconLink,
  IconPerspective,
  IconWorld,
} from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

import { getNavigationMenuItemColor } from '@/navigation-menu-item/common/utils/getNavigationMenuItemColor';
import { recordIdentifierToObjectRecordIdentifier } from '@/navigation-menu-item/common/utils/recordIdentifierToObjectRecordIdentifier';
import { NavigationMenuItemAgentIcon } from '@/navigation-menu-item/display/automation/components/NavigationMenuItemAgentIcon';
import { CoreAgentRowIcon } from '@/object-core/agents/components/CoreAgentRowIcon';
import { NavigationMenuItemWorkflowIcon } from '@/navigation-menu-item/display/automation/components/NavigationMenuItemWorkflowIcon';
import { LinkIconWithLinkOverlay } from '@/navigation-menu-item/display/link/components/LinkIconWithLinkOverlay';
import { getNavigationMenuItemObjectNameSingular } from '@/navigation-menu-item/display/object/utils/getNavigationMenuItemObjectNameSingular';
import { getNativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/utils/getNativePageNavigationMenuItemConfig';
import { getNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/utils/getNavigationMenuItemComputedLink';
import { getNavigationMenuItemLabel } from '@/navigation-menu-item/display/utils/getNavigationMenuItemLabel';
import { ObjectIconWithViewOverlay } from '@/navigation-menu-item/display/view/components/ObjectIconWithViewOverlay';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { useGetStandardObjectIcon } from '@/object-metadata/hooks/useGetStandardObjectIcon';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

export const NavigationMenuItemIcon = ({
  navigationMenuItem,
}: {
  navigationMenuItem: NavigationMenuItem;
}) => {
  const { getIcon } = useIcons();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const views = useAtomStateValue(viewsSelector);

  const objectNameSingular =
    getNavigationMenuItemObjectNameSingular(
      navigationMenuItem,
      objectMetadataItems,
      views,
    ) ?? '';

  const { Icon: StandardIcon, IconColor } =
    useGetStandardObjectIcon(objectNameSingular);

  const isRecord = navigationMenuItem.type === NavigationMenuItemType.RECORD;

  const view = isDefined(navigationMenuItem.viewId)
    ? views.find((view) => view.id === navigationMenuItem.viewId)
    : undefined;
  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.nameSingular === objectNameSingular,
  );
  const objectIconForView =
    objectMetadataItem?.icon != null
      ? getIcon(objectMetadataItem.icon)
      : StandardIcon;

  const canShowViewOverlay =
    navigationMenuItem.type === NavigationMenuItemType.VIEW &&
    isDefined(view) &&
    isDefined(objectIconForView) &&
    isDefined(view?.icon);

  if (canShowViewOverlay) {
    return (
      <ObjectIconWithViewOverlay
        ObjectIcon={objectIconForView}
        ViewIcon={getIcon(view!.icon)}
        objectColor={getNavigationMenuItemColor(
          navigationMenuItem,
          objectMetadataItem,
        )}
      />
    );
  }

  if (navigationMenuItem.type === NavigationMenuItemType.PAGE_LAYOUT) {
    const PageLayoutIcon = isDefined(navigationMenuItem.icon)
      ? getIcon(navigationMenuItem.icon)
      : undefined;
    const pageLayoutColor = getNavigationMenuItemColor(navigationMenuItem);
    const pageLayoutIconStyle = getIconTileColorShades(pageLayoutColor);

    const pageIcon = isDefined(PageLayoutIcon) ? (
      <ColoredIcon Icon={PageLayoutIcon} color={pageLayoutColor} />
    ) : (
      <Avatar
        size="md"
        shape="rounded-square"
        name={navigationMenuItem.name ?? ''}
        color={pageLayoutIconStyle.iconColor}
        backgroundColor={pageLayoutIconStyle.backgroundColor}
      />
    );

    return isLayoutCustomizationModeEnabled ? (
      <NavigationMenuItemIconWithOverlay OverlayIcon={IconPerspective}>
        {pageIcon}
      </NavigationMenuItemIconWithOverlay>
    ) : (
      pageIcon
    );
  }

  if (navigationMenuItem.type === NavigationMenuItemType.WORKFLOW) {
    return (
      <NavigationMenuItemWorkflowIcon navigationMenuItem={navigationMenuItem} />
    );
  }

  if (navigationMenuItem.type === NavigationMenuItemType.AGENT) {
    return (
      <NavigationMenuItemAgentIcon navigationMenuItem={navigationMenuItem} />
    );
  }

  if (navigationMenuItem.type === NavigationMenuItemType.NATIVE_PAGE) {
    if (
      navigationMenuItem.nativePageKey === ('agents' satisfies NativePageKey) &&
      !isDefined(navigationMenuItem.icon)
    ) {
      return (
        <CoreAgentRowIcon avatarColor={navigationMenuItem.color} size={16} />
      );
    }

    const nativePageConfig =
      getNativePageNavigationMenuItemConfig(navigationMenuItem);

    return (
      <ColoredIcon
        Icon={
          isDefined(navigationMenuItem.icon)
            ? getIcon(navigationMenuItem.icon)
            : (nativePageConfig?.Icon ?? IconCompass)
        }
        color={getNavigationMenuItemColor(navigationMenuItem)}
      />
    );
  }

  if (navigationMenuItem.type === NavigationMenuItemType.LINK) {
    const computedLink = getNavigationMenuItemComputedLink({
      item: navigationMenuItem,
      objectMetadataItems,
      views,
    });

    if (isSafeInternalPath(computedLink)) {
      return (
        <ColoredIcon
          Icon={
            isDefined(navigationMenuItem.icon)
              ? getIcon(navigationMenuItem.icon)
              : IconLink
          }
          color={getNavigationMenuItemColor(navigationMenuItem)}
        />
      );
    }

    return (
      <LinkIconWithLinkOverlay
        link={computedLink}
        LinkIcon={IconLink}
        DefaultIcon={IconWorld}
        color={getNavigationMenuItemColor(navigationMenuItem)}
      />
    );
  }

  if (!isRecord) {
    return <ObjectMetadataIcon objectMetadataItem={objectMetadataItem} />;
  }

  const labelIdentifier = getNavigationMenuItemLabel(
    navigationMenuItem,
    objectMetadataItems,
    views,
  );

  const recordIdentifier =
    isRecord &&
    isDefined(navigationMenuItem.targetRecordIdentifier) &&
    isDefined(objectMetadataItem)
      ? recordIdentifierToObjectRecordIdentifier({
          recordIdentifier: navigationMenuItem.targetRecordIdentifier,
          objectMetadataItem,
        })
      : null;

  if (isDefined(recordIdentifier?.avatarGlyph)) {
    return (
      <RecordAvatar
        recordChipData={{
          recordId: recordIdentifier.id,
          name: labelIdentifier,
          avatarShape: recordIdentifier.avatarShape ?? 'circle',
          avatarUrl: '',
          avatarGlyph: recordIdentifier.avatarGlyph,
        }}
        size="md"
      />
    );
  }

  return (
    <Avatar
      size="md"
      shape={recordIdentifier?.avatarShape ?? 'rounded-square'}
      icon={
        isDefined(StandardIcon) ? (
          <StandardIcon
            color={IconColor ?? themeCssVariables.font.color.secondary}
          />
        ) : undefined
      }
      src={getAbsoluteImageUrl(recordIdentifier?.avatarUrl ?? '')}
      name={labelIdentifier}
      colorSeed={navigationMenuItem.targetRecordId ?? undefined}
    />
  );
};
