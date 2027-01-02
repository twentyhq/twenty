import { useLoadStaleMetadataEntities } from '@/metadata-store/hooks/useLoadStaleMetadataEntities';
import { staleMetadataEntitiesLoadCountState } from '@/metadata-store/states/staleMetadataEntitiesLoadCountState';
import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { FIND_MANY_OBJECT_METADATA_ITEMS } from '@/object-metadata/graphql/queries';
import { useApolloClient } from '@apollo/client/react';
import { act, renderHook } from '@testing-library/react';
import { type DocumentNode } from 'graphql';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { createElement, type ReactNode } from 'react';
import {
  FindAllRecordFormPageLayoutsDocument,
  FindAllRecordPageLayoutsDocument,
  FindManyCommandMenuItemsDocument,
  FindManyFrontComponentsDocument,
  FindManyLogicFunctionsDocument,
  FindManyNavigationMenuItemsDocument,
} from '~/generated-metadata/graphql';

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: jest.fn(),
}));

const COMPANY_ID = '20202020-0000-4000-8000-000000000001';
const ROCKET_ID = '20202020-0000-4000-8000-000000000002';
const NAME_FIELD_ID = '20202020-0000-4000-8000-000000000003';

const LOADED_ENTITY_KEYS: MetadataEntityKey[] = [
  'objectMetadataItems',
  'fieldMetadataItems',
  'indexMetadataItems',
  'pageLayouts',
  'pageLayoutTabs',
  'pageLayoutWidgets',
  'logicFunctions',
  'navigationMenuItems',
  'commandMenuItems',
  'frontComponents',
];

const buildObjectsData = (objectMetadataIds: string[]) => ({
  objects: {
    edges: objectMetadataIds.map((id) => ({
      node: {
        id,
        labelIdentifierFieldMetadataId: NAME_FIELD_ID,
        fieldsList: [{ id: `${id}-field` }],
        indexMetadataList: [{ id: `${id}-index`, indexFieldMetadataList: [] }],
        searchFieldMetadataList: [],
      },
    })),
  },
});

const renderLoader = () => {
  const store = createStore();
  const pendingQueries = new Map<
    DocumentNode,
    { resolve: (data: unknown) => void; reject: (error: Error) => void }
  >();

  jest.mocked(useApolloClient).mockReturnValue({
    query: ({ query }: { query: DocumentNode }) =>
      new Promise((resolve, reject) => {
        pendingQueries.set(query, {
          resolve: (data) => resolve({ data }),
          reject,
        });
      }),
  } as unknown as ReturnType<typeof useApolloClient>);

  const { result } = renderHook(() => useLoadStaleMetadataEntities(), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(JotaiProvider, { store }, children),
  });

  const getEntry = (key: MetadataEntityKey) =>
    store.get(metadataStoreState.atomFamily(key));

  const getUpToDateKeys = () =>
    LOADED_ENTITY_KEYS.filter((key) => getEntry(key).status === 'up-to-date');

  const resolveQuery = ({
    query,
    data,
  }: {
    query: DocumentNode;
    data: unknown;
  }) => act(async () => pendingQueries.get(query)?.resolve(data));

  const rejectQuery = ({
    query,
    error,
  }: {
    query: DocumentNode;
    error: Error;
  }) => act(async () => pendingQueries.get(query)?.reject(error));

  const startLoading = (staleEntityKeys: MetadataEntityKey[]) => {
    const settled = jest.fn();
    const loading = result.current.loadStaleMetadataEntities(staleEntityKeys);

    loading.then(
      () => settled('fulfilled'),
      (error) => settled('rejected', error),
    );

    return { settled };
  };

  return {
    store,
    pendingQueries,
    getEntry,
    getUpToDateKeys,
    resolveQuery,
    rejectQuery,
    startLoading,
  };
};

const resolveEverythingButObjects = async ({
  resolveQuery,
}: Pick<ReturnType<typeof renderLoader>, 'resolveQuery'>) => {
  await resolveQuery({
    query: FindAllRecordPageLayoutsDocument,
    data: { getPageLayouts: [] },
  });
  await resolveQuery({
    query: FindAllRecordFormPageLayoutsDocument,
    data: {
      getPageLayouts: [],
    },
  });
  await resolveQuery({
    query: FindManyLogicFunctionsDocument,
    data: {
      findManyLogicFunctions: [],
    },
  });
  await resolveQuery({
    query: FindManyNavigationMenuItemsDocument,
    data: {
      navigationMenuItems: [{ id: 'navigation-menu-item' }],
    },
  });
  await resolveQuery({
    query: FindManyCommandMenuItemsDocument,
    data: {
      commandMenuItems: [],
    },
  });
  await resolveQuery({
    query: FindManyFrontComponentsDocument,
    data: { frontComponents: [] },
  });
};

describe('useLoadStaleMetadataEntities', () => {
  it('should query only the stale groups, in parallel', () => {
    const { pendingQueries, startLoading } = renderLoader();

    startLoading(['fieldMetadataItems', 'pageLayoutTabs']);

    expect([...pendingQueries.keys()]).toEqual([
      FIND_MANY_OBJECT_METADATA_ITEMS,
      FindAllRecordPageLayoutsDocument,
      FindAllRecordFormPageLayoutsDocument,
    ]);
  });

  it('should have every group up to date once all queries are done', async () => {
    const loader = renderLoader();
    const { settled } = loader.startLoading(LOADED_ENTITY_KEYS);

    await loader.resolveQuery({
      query: FIND_MANY_OBJECT_METADATA_ITEMS,
      data: buildObjectsData([COMPANY_ID]),
    });
    await resolveEverythingButObjects(loader);

    expect(loader.getUpToDateKeys()).toEqual(LOADED_ENTITY_KEYS);
    expect(settled).toHaveBeenCalledWith('fulfilled');
  });

  it('should apply objects, fields and indexes together without waiting for the other queries', async () => {
    const { resolveQuery, getEntry, getUpToDateKeys, startLoading } =
      renderLoader();
    const { settled } = startLoading(LOADED_ENTITY_KEYS);

    await resolveQuery({
      query: FIND_MANY_OBJECT_METADATA_ITEMS,
      data: buildObjectsData([COMPANY_ID]),
    });

    expect(getUpToDateKeys()).toEqual([
      'objectMetadataItems',
      'fieldMetadataItems',
      'indexMetadataItems',
    ]);
    expect(getEntry('fieldMetadataItems').current).toEqual([
      { id: `${COMPANY_ID}-field`, objectMetadataId: COMPANY_ID },
    ]);
    expect(settled).not.toHaveBeenCalled();
  });

  it('should only mark the hash of an applied group as fresh', async () => {
    const { store, resolveQuery, getEntry, startLoading } = renderLoader();

    for (const key of ['navigationMenuItems', 'commandMenuItems'] as const) {
      store.set(metadataStoreState.atomFamily(key), {
        current: [{ id: 'outdated-item' }],
        draft: [],
        status: 'up-to-date',
        currentCollectionHash: 'outdated-hash',
        draftCollectionHash: 'server-hash',
      });
    }

    startLoading(['navigationMenuItems', 'commandMenuItems']);
    await resolveQuery({
      query: FindManyNavigationMenuItemsDocument,
      data: {
        navigationMenuItems: [{ id: 'navigation-menu-item' }],
      },
    });

    expect(getEntry('navigationMenuItems')).toMatchObject({
      current: [{ id: 'navigation-menu-item' }],
      currentCollectionHash: 'server-hash',
    });
    expect(getEntry('commandMenuItems')).toMatchObject({
      current: [{ id: 'outdated-item' }],
      currentCollectionHash: 'outdated-hash',
    });
  });

  it('should never expose a stale group as pending while other queries are running', async () => {
    const { store, resolveQuery, startLoading } = renderLoader();
    const objectsAtom = metadataStoreState.atomFamily('objectMetadataItems');
    const statusesAfterEachTick: string[] = [];

    store.set(objectsAtom, {
      current: [{ id: COMPANY_ID }],
      draft: [],
      status: 'up-to-date',
    });

    startLoading(LOADED_ENTITY_KEYS);
    store.sub(objectsAtom, () => {
      queueMicrotask(() =>
        statusesAfterEachTick.push(store.get(objectsAtom).status),
      );
    });
    await resolveQuery({
      query: FIND_MANY_OBJECT_METADATA_ITEMS,
      data: buildObjectsData([COMPANY_ID, ROCKET_ID]),
    });

    expect(new Set(statusesAfterEachTick)).toEqual(new Set(['up-to-date']));
  });

  it('should apply the other groups and rethrow when one query fails', async () => {
    const loader = renderLoader();
    const { settled } = loader.startLoading(LOADED_ENTITY_KEYS);
    const error = new Error('Objects query failed');

    await loader.rejectQuery({ query: FIND_MANY_OBJECT_METADATA_ITEMS, error });

    expect(settled).not.toHaveBeenCalled();
    expect(loader.store.get(staleMetadataEntitiesLoadCountState.atom)).toBe(1);

    await resolveEverythingButObjects(loader);

    expect(loader.getUpToDateKeys()).toEqual(
      LOADED_ENTITY_KEYS.filter(
        (key) =>
          ![
            'objectMetadataItems',
            'fieldMetadataItems',
            'indexMetadataItems',
          ].includes(key),
      ),
    );
    expect(settled).toHaveBeenCalledWith('rejected', error);
    expect(loader.store.get(staleMetadataEntitiesLoadCountState.atom)).toBe(0);
  });

  it('should count overlapping loads until each of them is done', async () => {
    const { store, resolveQuery, startLoading } = renderLoader();
    const getLoadCount = () =>
      store.get(staleMetadataEntitiesLoadCountState.atom);

    startLoading(['navigationMenuItems']);
    startLoading(['frontComponents']);

    expect(getLoadCount()).toBe(2);

    await resolveQuery({
      query: FindManyFrontComponentsDocument,
      data: { frontComponents: [] },
    });

    expect(getLoadCount()).toBe(1);

    await resolveQuery({
      query: FindManyNavigationMenuItemsDocument,
      data: { navigationMenuItems: [] },
    });

    expect(getLoadCount()).toBe(0);
  });

  it('should wait for both page layout queries before applying page layouts', async () => {
    const { resolveQuery, getUpToDateKeys, startLoading } = renderLoader();

    startLoading(['pageLayouts']);
    await resolveQuery({
      query: FindAllRecordPageLayoutsDocument,
      data: {
        getPageLayouts: [],
      },
    });

    expect(getUpToDateKeys()).toEqual([]);

    await resolveQuery({
      query: FindAllRecordFormPageLayoutsDocument,
      data: {
        getPageLayouts: [],
      },
    });

    expect(getUpToDateKeys()).toEqual([
      'pageLayouts',
      'pageLayoutTabs',
      'pageLayoutWidgets',
    ]);
  });

  it('should hold every group back while the pending views target an object that is not loaded', async () => {
    const loader = renderLoader();
    const { store, getEntry } = loader;

    store.set(metadataStoreState.atomFamily('objectMetadataItems'), {
      current: [{ id: COMPANY_ID }],
      draft: [],
      status: 'up-to-date',
    });
    store.set(metadataStoreState.atomFamily('views'), {
      current: [],
      draft: [{ id: 'rocket-view', objectMetadataId: ROCKET_ID }],
      status: 'draft-pending',
    });

    loader.startLoading(LOADED_ENTITY_KEYS);
    await resolveEverythingButObjects(loader);

    expect(getEntry('navigationMenuItems').current).toEqual([]);

    await loader.resolveQuery({
      query: FIND_MANY_OBJECT_METADATA_ITEMS,
      data: buildObjectsData([COMPANY_ID, ROCKET_ID]),
    });

    expect(loader.getUpToDateKeys()).toEqual(LOADED_ENTITY_KEYS);
    expect(getEntry('views').current).toEqual([
      { id: 'rocket-view', objectMetadataId: ROCKET_ID },
    ]);
  });
});
