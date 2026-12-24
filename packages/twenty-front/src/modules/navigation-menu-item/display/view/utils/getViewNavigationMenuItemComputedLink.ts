import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SINGLE_VIEW_SEARCH_PARAMETER } from '@/views/single-view/constants/SingleViewSearchParameter';
import { type View } from '@/views/types/View';
import { isAllViewsEnabledForObject } from '@/views/all-views/utils/isAllViewsEnabledForObject';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const getViewNavigationMenuItemComputedLink = (
  item: Pick<NavigationMenuItem, 'viewId'>,
  objectMetadataItems: EnrichedObjectMetadataItem[],
  views: Pick<View, 'id' | 'objectMetadataId' | 'key'>[],
  isAllViewsEnabled: boolean,
): string => {
  const view = views.find((view) => view.id === item.viewId);
  if (!isDefined(view)) {
    return '';
  }
  const objectMetadataItem = objectMetadataItems.find(
    (meta) => meta.id === view.objectMetadataId,
  );
  if (!isDefined(objectMetadataItem)) {
    return '';
  }
  return getAppPath(
    AppPath.RecordIndexPage,
    { objectNamePlural: objectMetadataItem.namePlural },
    {
      viewId: item.viewId!,
      [SINGLE_VIEW_SEARCH_PARAMETER]: isAllViewsEnabledForObject({
        isAllViewsEnabled,
        objectNameSingular: objectMetadataItem.nameSingular,
      })
        ? true
        : undefined,
    },
  );
};
