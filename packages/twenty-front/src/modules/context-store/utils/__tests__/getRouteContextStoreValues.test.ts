import { AppPath } from 'twenty-shared/types';

import { getRouteContextStoreValues } from '@/context-store/utils/getRouteContextStoreValues';
import { ViewType } from '@/views/types/ViewType';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');

const getValuesOnCompaniesPage = (viewIdFromQueryParams: string | null) =>
  getRouteContextStoreValues({
    pathname: '/objects/companies',
    routePath: AppPath.RecordIndexPage,
    routeParams: { objectNamePlural: 'companies' },
    viewIdFromQueryParams,
    isSingleViewInQueryParams: true,
    objectMetadataItems: [companyObjectMetadataItem],
    views: [
      {
        id: 'companies-view',
        objectMetadataId: companyObjectMetadataItem.id,
        key: null,
        type: ViewType.TABLE,
        position: 0,
      },
      {
        id: 'people-view',
        objectMetadataId: 'person-object',
        key: null,
        type: ViewType.TABLE,
        position: 0,
      },
    ],
    lastVisitedViewPerObjectMetadataItem: null,
    isViewsMetadataUpToDate: true,
  });

describe('getRouteContextStoreValues', () => {
  it('should open a view alone only when the URL names a view of the object', () => {
    expect(getValuesOnCompaniesPage('companies-view')).toMatchObject({
      viewId: 'companies-view',
      isSingleView: true,
    });
    expect(getValuesOnCompaniesPage(null)).toMatchObject({
      viewId: 'companies-view',
      isSingleView: false,
    });
    expect(getValuesOnCompaniesPage('people-view')).toMatchObject({
      viewId: 'companies-view',
      isSingleView: false,
    });
  });
});
