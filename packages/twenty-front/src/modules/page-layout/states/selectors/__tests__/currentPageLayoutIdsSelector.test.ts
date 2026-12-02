import { createStore } from 'jotai';

import { currentCustomizableRecordPageLayoutSelector } from '@/layout-customization/states/currentCustomizableRecordPageLayoutSelector';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { currentPageLayoutPathnameState } from '@/page-layout/states/currentPageLayoutPathnameState';
import { currentPageLayoutIdsSelector } from '@/page-layout/states/selectors/currentPageLayoutIdsSelector';
import { PageLayoutType } from '~/generated-metadata/graphql';

describe('currentPageLayoutIdsSelector', () => {
  const createRecordPageStore = () => {
    const store = createStore();
    const objectNames = ['company', 'person'];

    store.set(metadataStoreState.atomFamily('objectMetadataItems'), {
      current: objectNames.map((nameSingular) => ({
        id: nameSingular,
        nameSingular,
      })),
      draft: [],
      status: 'up-to-date',
    });
    store.set(metadataStoreState.atomFamily('pageLayouts'), {
      current: objectNames.map((objectMetadataId) => ({
        id: objectMetadataId + '-layout',
        objectMetadataId,
        type: PageLayoutType.RECORD_PAGE,
      })),
      draft: [],
      status: 'up-to-date',
    });

    return store;
  };

  it.each([
    [
      '/object/company/a/split/object/person/b',
      'company-layout',
      'person-layout',
    ],
    ['/objects/companies/split/object/person/b', null, 'person-layout'],
    ['/object/company/a/split/objects/people', 'company-layout', null],
    [
      '/object/company/a/split/object/company/b',
      'company-layout',
      'company-layout',
    ],
    ['/object/company/a/split/settings/profile', 'company-layout', null],
    ['/page/inventory', 'inventory', null],
  ] as const)(
    'resolves both pane positions for %s',
    (pathname, first, second) => {
      const store = createRecordPageStore();
      store.set(currentPageLayoutPathnameState.atom, pathname);

      expect(store.get(currentPageLayoutIdsSelector.atom)).toEqual({
        first,
        second,
      });
    },
  );

  it.each([
    ['/object/company/a/split/object/person/b', null],
    ['/object/company/a/split/object/company/b', 'company-layout'],
    ['/object/company/a/split/object/dashboard/sales', 'company-layout'],
  ] as const)(
    'offers a layout reset only for one distinct record layout at %s',
    (pathname, expectedLayoutId) => {
      const store = createRecordPageStore();
      store.set(recordStoreFamilyState.atomFamily('sales'), {
        id: 'sales',
        __typename: 'Dashboard',
        pageLayoutId: 'sales-layout',
      });
      store.set(currentPageLayoutPathnameState.atom, pathname);

      expect(
        store.get(currentCustomizableRecordPageLayoutSelector.atom)?.id ?? null,
      ).toBe(expectedLayoutId);
    },
  );

  it('resolves a dashboard by record as soon as its data arrives', () => {
    const store = createRecordPageStore();
    store.set(
      currentPageLayoutPathnameState.atom,
      '/object/company/a/split/object/dashboard/sales',
    );

    expect(store.get(currentPageLayoutIdsSelector.atom)).toEqual({
      first: 'company-layout',
      second: null,
    });

    store.set(recordStoreFamilyState.atomFamily('sales'), {
      id: 'sales',
      __typename: 'Dashboard',
      pageLayoutId: 'sales-layout',
    });

    expect(store.get(currentPageLayoutIdsSelector.atom)).toEqual({
      first: 'company-layout',
      second: 'sales-layout',
    });
  });
});
