import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { MINIMAL_METADATA_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/MinimalMetadataRetryDelayInMs';
import { MinimalMetadataLoadEffect } from '@/metadata-store/effect-components/MinimalMetadataLoadEffect';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import {
  metadataStoreState,
  type MetadataEntityKey,
  type MetadataStoreItem,
} from '@/metadata-store/states/metadataStoreState';
import { act, render } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const mockLoadMinimalMetadata = jest.fn().mockResolvedValue(null);

jest.mock('@/auth/hooks/useIsLogged', () => ({
  useIsLogged: () => true,
}));

jest.mock('@/auth/hooks/useIsOnAuthOrOnboardingPage', () => ({
  useIsOnAuthOrOnboardingPage: () => false,
}));

jest.mock('@/metadata-store/hooks/useLoadMinimalMetadata', () => ({
  useLoadMinimalMetadata: () => ({
    loadMinimalMetadata: mockLoadMinimalMetadata,
  }),
}));

jest.mock('@/metadata-store/hooks/useLoadStaleMetadataEntities', () => ({
  useLoadStaleMetadataEntities: () => ({
    loadStaleMetadataEntities: jest.fn(),
  }),
}));

jest.mock('@/views/hooks/useReplaceStaleViewsWithMinimalViews', () => ({
  useReplaceStaleViewsWithMinimalViews: () => ({
    replaceStaleViewsWithMinimalViews: jest.fn(),
  }),
}));

const OBJECT_METADATA_ID = 'object-metadata-id';

const UP_TO_DATE_ENTRIES: Partial<
  Record<MetadataEntityKey, MetadataStoreItem>
> = {
  objectMetadataItems: {
    current: [{ id: OBJECT_METADATA_ID }],
    draft: [],
    status: 'up-to-date',
    currentCollectionHash: 'objects-hash',
  },
  fieldMetadataItems: {
    current: [{ id: 'field-id', objectMetadataId: OBJECT_METADATA_ID }],
    draft: [],
    status: 'up-to-date',
    currentCollectionHash: 'fields-hash',
  },
  views: {
    current: [{ id: 'view-id', objectMetadataId: OBJECT_METADATA_ID }],
    draft: [],
    status: 'up-to-date',
    currentCollectionHash: 'views-hash',
  },
};

const renderEffectWithStore = (
  entries: Partial<Record<MetadataEntityKey, MetadataStoreItem>>,
) => {
  const store = createStore();

  store.set(isCurrentUserLoadedState.atom, true);
  store.set(currentWorkspaceState.atom, mockCurrentWorkspace);

  for (const [key, entry] of Object.entries(entries)) {
    store.set(metadataStoreState.atomFamily(key as MetadataEntityKey), entry);
  }

  render(
    <JotaiProvider store={store}>
      <MinimalMetadataLoadEffect />
    </JotaiProvider>,
  );

  return store;
};

const waitForRetryDelay = () =>
  act(async () => {
    jest.advanceTimersByTime(MINIMAL_METADATA_RETRY_DELAY_IN_MS);
  });

describe('MinimalMetadataLoadEffect', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockLoadMinimalMetadata.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should reload metadata while fields stay pending', async () => {
    const store = renderEffectWithStore({
      ...UP_TO_DATE_ENTRIES,
      fieldMetadataItems: {
        current: [],
        draft: [{ id: 'orphan-field-id', objectMetadataId: 'unknown-id' }],
        status: 'draft-pending',
        currentCollectionHash: 'fields-hash',
      },
    });

    await waitForRetryDelay();

    expect(store.get(metadataLoadedVersionState.atom)).toBe(1);
    expect(
      store.get(metadataStoreState.atomFamily('fieldMetadataItems'))
        .currentCollectionHash,
    ).toBeUndefined();
    expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(2);

    await waitForRetryDelay();

    expect(store.get(metadataLoadedVersionState.atom)).toBe(2);
    expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(3);
  });

  it('should not reload metadata that is up to date', async () => {
    const store = renderEffectWithStore(UP_TO_DATE_ENTRIES);

    await waitForRetryDelay();

    expect(store.get(metadataLoadedVersionState.atom)).toBe(0);
    expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(1);
  });
});
