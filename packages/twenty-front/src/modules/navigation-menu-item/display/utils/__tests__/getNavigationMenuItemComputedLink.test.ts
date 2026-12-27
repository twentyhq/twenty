import { StandardObjectNameSingular } from 'twenty-shared/types';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type View } from '@/views/types/View';
import {
  NavigationMenuItemType,
  ViewKey,
  ViewType,
  type NavigationMenuItem,
} from '~/generated-metadata/graphql';

import { getNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/utils/getNavigationMenuItemComputedLink';

const objectMetadataItems = [
  { id: 'obj-1', namePlural: 'people' },
  { id: 'obj-2', namePlural: 'companies' },
  {
    id: 'obj-3',
    namePlural: 'inboxThreads',
    nameSingular: StandardObjectNameSingular.InboxThread,
  },
] as EnrichedObjectMetadataItem[];

const views: Pick<
  View,
  'id' | 'objectMetadataId' | 'key' | 'type' | 'position'
>[] = [
  {
    id: 'view-index',
    objectMetadataId: 'obj-1',
    key: ViewKey.INDEX,
    type: ViewType.TABLE,
    position: 0,
  },
  {
    id: 'view-inbox',
    objectMetadataId: 'obj-3',
    key: null,
    type: ViewType.TABLE,
    position: 0,
  },
];

const objectItem: NavigationMenuItem = {
  id: 'nav-1',
  type: NavigationMenuItemType.OBJECT,
  targetObjectMetadataId: 'obj-1',
  position: 0,
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

describe('getNavigationMenuItemComputedLink', () => {
  it('should link an object item to its last visited view when one is recorded', () => {
    const link = getNavigationMenuItemComputedLink({
      item: objectItem,
      objectMetadataItems,
      views,
      isAllViewsEnabled: false,
      lastVisitedViewPerObjectMetadataItem: { 'obj-1': 'view-custom' },
    });

    expect(link).toBe('/objects/people?viewId=view-custom');
  });

  // Regression: the link used to always force ?viewId=<index view>, ignoring
  // any last visited view. The last visited view now takes precedence, and the
  // index view is only the fallback when none is recorded.
  it('should fall back to the index view when no last visited view is recorded', () => {
    const link = getNavigationMenuItemComputedLink({
      item: objectItem,
      objectMetadataItems,
      views,
      isAllViewsEnabled: false,
      lastVisitedViewPerObjectMetadataItem: null,
    });

    expect(link).toBe('/objects/people?viewId=view-index');
  });

  it('should fall back to the index view rather than another object last visited view', () => {
    const link = getNavigationMenuItemComputedLink({
      item: objectItem,
      objectMetadataItems,
      views,
      isAllViewsEnabled: false,
      lastVisitedViewPerObjectMetadataItem: { 'obj-2': 'view-other' },
    });

    expect(link).toBe('/objects/people?viewId=view-index');
  });

  it.each([
    [false, '/objects/people?viewId=view-index'],
    [true, '/objects/people?viewId=view-index&singleView=true'],
  ])(
    'should open a view item on its own page only with All views on (%s)',
    (isAllViewsEnabled, expectedLink) => {
      const link = getNavigationMenuItemComputedLink({
        item: {
          ...objectItem,
          type: NavigationMenuItemType.VIEW,
          viewId: 'view-index',
        },
        objectMetadataItems,
        views,
        isAllViewsEnabled,
      });

      expect(link).toBe(expectedLink);
    },
  );

  it('should keep the link of an inbox view with All views on', () => {
    const link = getNavigationMenuItemComputedLink({
      item: {
        ...objectItem,
        type: NavigationMenuItemType.VIEW,
        viewId: 'view-inbox',
      },
      objectMetadataItems,
      views,
      isAllViewsEnabled: true,
    });

    expect(link).toBe('/objects/inboxThreads?viewId=view-inbox');
  });
});
