import { dispatchMetadataOperationBrowserEvent } from '@/browser-event/utils/dispatchMetadataOperationBrowserEvent';
import { MetadataStoreSSEEffect } from '@/metadata-store/effect-components/MetadataStoreSSEEffect';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { SSE_RESYNC_DEBOUNCE_TIME_IN_MS } from '@/sse-db-event/constants/SseResyncDebounceTimeInMs';
import { act, render } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

const OBJECT_METADATA_ID = 'object-metadata-id';
const KNOWN_VIEW_ID = 'known-view-id';
const RESHARED_VIEW_ID = 'reshared-view-id';
const MISSED_OBJECT_METADATA_ID = 'missed-object-metadata-id';

const renderEffectWithStore = () => {
  const store = createStore();

  store.set(metadataStoreState.atomFamily('objectMetadataItems'), {
    current: [{ id: OBJECT_METADATA_ID }],
    draft: [],
    status: 'up-to-date',
    currentCollectionHash: 'objects-hash',
  });

  store.set(metadataStoreState.atomFamily('views'), {
    current: [{ id: KNOWN_VIEW_ID, objectMetadataId: OBJECT_METADATA_ID }],
    draft: [],
    status: 'up-to-date',
    currentCollectionHash: 'views-hash-1',
  });

  render(
    <JotaiProvider store={store}>
      <MetadataStoreSSEEffect />
    </JotaiProvider>,
  );

  return store;
};

const dispatchViewUpdate = (viewId: string) =>
  act(() => {
    dispatchMetadataOperationBrowserEvent({
      metadataName: 'view',
      operation: {
        type: 'update',
        updatedRecord: { id: viewId, objectMetadataId: OBJECT_METADATA_ID },
      },
      updatedCollectionHash: 'views-hash-2',
    });
  });

const dispatchCreate = (
  metadataName: 'objectMetadata' | 'fieldMetadata',
  createdRecord: Record<string, unknown>,
) =>
  act(() => {
    dispatchMetadataOperationBrowserEvent({
      metadataName,
      operation: { type: 'create', createdRecord },
      updatedCollectionHash: `${metadataName}-hash-2`,
    });
  });

const dispatchFieldOfMissedObject = () =>
  dispatchCreate('fieldMetadata', {
    id: 'field-metadata-id',
    objectMetadataId: MISSED_OBJECT_METADATA_ID,
  });

const waitForEventBurstToEnd = () =>
  act(() => {
    jest.advanceTimersByTime(SSE_RESYNC_DEBOUNCE_TIME_IN_MS);
  });

describe('MetadataStoreSSEEffect', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('should reload metadata when a change is still held after the event burst', () => {
    jest.useFakeTimers();
    const store = renderEffectWithStore();

    dispatchFieldOfMissedObject();

    expect(
      store.get(metadataStoreState.atomFamily('fieldMetadataItems')).status,
    ).toBe('draft-pending');

    waitForEventBurstToEnd();

    expect(store.get(metadataLoadedVersionState.atom)).toBe(1);
    expect(
      store.get(metadataStoreState.atomFamily('objectMetadataItems'))
        .currentCollectionHash,
    ).toBeUndefined();
  });

  it('should not reload metadata when a later event completes the held change', () => {
    jest.useFakeTimers();
    const store = renderEffectWithStore();

    dispatchFieldOfMissedObject();
    dispatchCreate('objectMetadata', { id: MISSED_OBJECT_METADATA_ID });

    waitForEventBurstToEnd();

    expect(
      store.get(metadataStoreState.atomFamily('fieldMetadataItems')).status,
    ).toBe('up-to-date');
    expect(store.get(metadataLoadedVersionState.atom)).toBe(0);
  });

  it('should invalidate a key when an update brings a record the store does not have', () => {
    const store = renderEffectWithStore();

    dispatchViewUpdate(RESHARED_VIEW_ID);

    const viewsEntry = store.get(metadataStoreState.atomFamily('views'));

    expect(viewsEntry.current).toContainEqual(
      expect.objectContaining({ id: RESHARED_VIEW_ID }),
    );
    expect(viewsEntry.currentCollectionHash).toBeUndefined();
    expect(store.get(metadataLoadedVersionState.atom)).toBe(1);
  });

  it('should only upsert a record the store already has', () => {
    const store = renderEffectWithStore();

    dispatchViewUpdate(KNOWN_VIEW_ID);

    const viewsEntry = store.get(metadataStoreState.atomFamily('views'));

    expect(viewsEntry.currentCollectionHash).toBe('views-hash-2');
    expect(store.get(metadataLoadedVersionState.atom)).toBe(0);
  });

  it('should not invalidate a key that has not been loaded yet', () => {
    const store = renderEffectWithStore();

    act(() => {
      dispatchMetadataOperationBrowserEvent({
        metadataName: 'viewField',
        operation: {
          type: 'update',
          updatedRecord: { id: 'view-field-id', viewId: KNOWN_VIEW_ID },
        },
        updatedCollectionHash: 'view-fields-hash',
      });
    });

    expect(store.get(metadataLoadedVersionState.atom)).toBe(0);
  });
});
