import { getRouteContextStoreValues } from '@/context-store/utils/getRouteContextStoreValues';
import { ViewKey } from '@/views/types/ViewKey';
import { ViewType } from '@/views/types/ViewType';

const companyObjectMetadataItem = {
  id: 'company-object',
  namePlural: 'companies',
  nameSingular: 'company',
  isActive: true,
  isSystem: false,
};

const views = [
  {
    id: 'company-index-view',
    objectMetadataId: 'company-object',
    key: ViewKey.INDEX,
    type: ViewType.TABLE,
    position: 0,
  },
  {
    id: 'company-first-view',
    objectMetadataId: 'company-object',
    key: null,
    type: ViewType.TABLE,
    position: 1,
  },
  {
    id: 'company-second-view',
    objectMetadataId: 'company-object',
    key: null,
    type: ViewType.KANBAN,
    position: 2,
  },
];

const getCompanyIndexValues = ({
  lastVisitedViewId,
  isActive = true,
  isViewsMetadataUpToDate = true,
}: {
  lastVisitedViewId: string;
  isActive?: boolean;
  isViewsMetadataUpToDate?: boolean;
}) =>
  getRouteContextStoreValues({
    pathname: '/objects/companies',
    routeParams: { objectNamePlural: 'companies' },
    viewIdFromQueryParams: null,
    objectMetadataItems: [{ ...companyObjectMetadataItem, isActive }],
    views,
    lastVisitedViewPerObjectMetadataItem: {
      'company-object': lastVisitedViewId,
    },
    isViewsMetadataUpToDate,
  });

describe('getRouteContextStoreValues', () => {
  it('should open the last visited view of the object', () => {
    expect(
      getCompanyIndexValues({ lastVisitedViewId: 'company-second-view' }),
    ).toMatchObject({
      shouldComputeContextStore: true,
      objectMetadataItem: companyObjectMetadataItem,
      viewId: 'company-second-view',
      isRecordIndexPage: true,
    });
  });

  it('should fall back to the first selectable view when the last visited one is the index view', () => {
    expect(
      getCompanyIndexValues({ lastVisitedViewId: 'company-index-view' }).viewId,
    ).toBe('company-first-view');
  });

  it('should ignore the last visited view of an inactive object', () => {
    expect(
      getCompanyIndexValues({
        lastVisitedViewId: 'company-second-view',
        isActive: false,
      }).viewId,
    ).toBe('company-first-view');
  });

  it('should not compute the context store while views are loading', () => {
    expect(
      getCompanyIndexValues({
        lastVisitedViewId: 'company-second-view',
        isViewsMetadataUpToDate: false,
      }).shouldComputeContextStore,
    ).toBe(false);
  });
});
