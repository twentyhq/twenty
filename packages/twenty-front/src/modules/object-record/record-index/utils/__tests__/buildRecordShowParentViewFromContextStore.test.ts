import { createStore } from 'jotai';

import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreIsSingleViewComponentState } from '@/context-store/states/contextStoreIsSingleViewComponentState';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';
import { buildRecordShowParentViewFromContextStore } from '@/object-record/record-index/utils/buildRecordShowParentViewFromContextStore';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { setTestViewsInMetadataStore } from '~/testing/utils/setTestViewsInMetadataStore';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');
const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const companiesView = {
  ...mockedViews[0],
  objectMetadataId: companyObjectMetadataItem.id,
};
const instance = { instanceId: 'companies-page' };

const createStoreOnSingleView = () => {
  const store = createStore();

  setTestViewsInMetadataStore(store, [companiesView]);
  store.set(
    contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(instance),
    companyObjectMetadataItem.id,
  );
  store.set(
    contextStoreCurrentViewIdComponentState.atomFamily(instance),
    companiesView.id,
  );
  store.set(contextStoreIsSingleViewComponentState.atomFamily(instance), true);

  return store;
};

describe('buildRecordShowParentViewFromContextStore', () => {
  it('should remember that the view was opened alone', () => {
    expect(
      buildRecordShowParentViewFromContextStore({
        store: createStoreOnSingleView(),
        contextStoreInstanceId: instance.instanceId,
        objectMetadataItem: companyObjectMetadataItem,
      }),
    ).toMatchObject({
      parentViewId: companiesView.id,
      isParentSingleView: true,
    });
  });

  it('should not carry it to a list of another object', () => {
    expect(
      buildRecordShowParentView({
        store: createStoreOnSingleView(),
        recordIndexId: 'people-of-company',
        objectMetadataItem: personObjectMetadataItem,
        currentViewId: companiesView.id,
        isSingleView: true,
      }),
    ).toMatchObject({ parentViewId: undefined, isParentSingleView: false });
  });
});
