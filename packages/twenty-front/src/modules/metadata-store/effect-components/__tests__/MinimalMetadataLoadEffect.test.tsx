import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { MINIMAL_METADATA_MAX_RETRY_ATTEMPTS } from '@/metadata-store/constants/MinimalMetadataMaxRetryAttempts';
import { MINIMAL_METADATA_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/MinimalMetadataRetryDelayInMs';
import { MinimalMetadataLoadEffect } from '@/metadata-store/effect-components/MinimalMetadataLoadEffect';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { act, render } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const mockLoadMinimalMetadata = jest.fn().mockResolvedValue(null);
const mockCaptureMessage = jest.fn();

jest.mock('@sentry/react', () => ({
  ...jest.requireActual('@sentry/react'),
  captureMessage: (message: string) => mockCaptureMessage(message),
}));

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

const renderEffectWithStore = async ({
  isMinimalMetadataReady,
}: {
  isMinimalMetadataReady: boolean;
}) => {
  const store = createStore();

  store.set(currentUserState.atom, mockedUserData);
  store.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  store.set(isMinimalMetadataReadyState.atom, isMinimalMetadataReady);
  store.set(metadataStoreState.atomFamily('fieldMetadataItems'), {
    current: [],
    draft: [{ id: 'orphan-field-id', objectMetadataId: 'unknown-id' }],
    status: 'draft-pending',
    currentCollectionHash: 'fields-hash',
  });

  await act(async () => {
    render(
      <JotaiProvider store={store}>
        <MinimalMetadataLoadEffect />
      </JotaiProvider>,
    );
  });

  return store;
};

const advanceTimersBy = (durationInMs: number) =>
  act(async () => {
    jest.advanceTimersByTime(durationInMs);
  });

describe('MinimalMetadataLoadEffect', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockLoadMinimalMetadata.mockClear();
    mockCaptureMessage.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should reload metadata with a growing delay while the metadata gate stays closed', async () => {
    const store = await renderEffectWithStore({
      isMinimalMetadataReady: false,
    });

    await advanceTimersBy(MINIMAL_METADATA_RETRY_DELAY_IN_MS);

    expect(store.get(metadataLoadedVersionState.atom)).toBe(1);
    expect(
      store.get(metadataStoreState.atomFamily('fieldMetadataItems'))
        .currentCollectionHash,
    ).toBeUndefined();
    expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(2);

    await advanceTimersBy(MINIMAL_METADATA_RETRY_DELAY_IN_MS);

    expect(store.get(metadataLoadedVersionState.atom)).toBe(1);

    await advanceTimersBy(MINIMAL_METADATA_RETRY_DELAY_IN_MS);

    expect(store.get(metadataLoadedVersionState.atom)).toBe(2);
    expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(3);
  });

  it('should stop and report once the last retry leaves the gate closed', async () => {
    const store = await renderEffectWithStore({
      isMinimalMetadataReady: false,
    });

    for (
      let attempt = 0;
      attempt < MINIMAL_METADATA_MAX_RETRY_ATTEMPTS;
      attempt++
    ) {
      await advanceTimersBy(MINIMAL_METADATA_RETRY_DELAY_IN_MS * 2 ** attempt);
    }

    expect(store.get(metadataLoadedVersionState.atom)).toBe(
      MINIMAL_METADATA_MAX_RETRY_ATTEMPTS,
    );
    expect(mockCaptureMessage).toHaveBeenCalledTimes(1);

    await advanceTimersBy(MINIMAL_METADATA_RETRY_DELAY_IN_MS * 100);

    expect(store.get(metadataLoadedVersionState.atom)).toBe(
      MINIMAL_METADATA_MAX_RETRY_ATTEMPTS,
    );
  });

  it('should not reload metadata once the metadata gate is open', async () => {
    const store = await renderEffectWithStore({ isMinimalMetadataReady: true });

    await advanceTimersBy(MINIMAL_METADATA_RETRY_DELAY_IN_MS);

    expect(store.get(metadataLoadedVersionState.atom)).toBe(0);
    expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(1);
  });
});
