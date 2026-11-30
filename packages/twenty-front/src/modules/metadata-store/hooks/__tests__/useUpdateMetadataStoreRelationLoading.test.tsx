import { useUpdateMetadataStoreRelationLoading } from '@/metadata-store/hooks/useUpdateMetadataStoreRelationLoading';
import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

const renderWithStore = () => {
  const store = createStore();

  const { result } = renderHook(() => useUpdateMetadataStoreRelationLoading(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>{children}</JotaiProvider>
    ),
  });

  return { store, result };
};

describe('useUpdateMetadataStoreRelationLoading', () => {
  it('marks relations as loaded and keeps the ones already loaded', () => {
    const { store, result } = renderWithStore();

    act(() => {
      result.current.markRelationsAsLoaded({
        metadataEntityKey: 'views',
        ids: ['view-1'],
        relations: ['viewFields'],
      });
      result.current.markRelationsAsLoaded({
        metadataEntityKey: 'views',
        ids: ['view-1', 'view-2'],
        relations: ['viewSorts'],
      });
    });

    expect(
      store.get(metadataStoreRelationLoadingState.atomFamily('views')),
    ).toEqual({
      'view-1': { viewFields: true, viewSorts: true },
      'view-2': { viewSorts: true },
    });
  });

  it('prunes relation loading of ids that no longer exist', () => {
    const { store, result } = renderWithStore();

    act(() => {
      result.current.markRelationsAsLoaded({
        metadataEntityKey: 'objectMetadataItems',
        ids: ['company', 'deleted-object'],
        relations: ['views'],
      });
      result.current.pruneRelationLoading({
        metadataEntityKey: 'objectMetadataItems',
        existingIds: new Set(['company']),
      });
    });

    expect(
      store.get(
        metadataStoreRelationLoadingState.atomFamily('objectMetadataItems'),
      ),
    ).toEqual({ company: { views: true } });
  });
});
