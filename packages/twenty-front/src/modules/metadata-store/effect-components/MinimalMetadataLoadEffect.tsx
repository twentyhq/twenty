import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { useIsOnAuthOrOnboardingPage } from '@/auth/hooks/useIsOnAuthOrOnboardingPage';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { MINIMAL_METADATA_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/MinimalMetadataRetryDelayInMs';
import { useInvalidateMetadataStore } from '@/metadata-store/hooks/useInvalidateMetadataStore';
import { useLoadMinimalMetadata } from '@/metadata-store/hooks/useLoadMinimalMetadata';
import { useLoadStaleMetadataEntities } from '@/metadata-store/hooks/useLoadStaleMetadataEntities';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { minimalMetadataLoadedVersionState } from '@/metadata-store/states/minimalMetadataLoadedVersionState';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useReplaceStaleViewsWithMinimalViews } from '@/views/hooks/useReplaceStaleViewsWithMinimalViews';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { isWorkspaceProvisioned } from 'twenty-shared/workspace';

export const MinimalMetadataLoadEffect = () => {
  const isLogged = useIsLogged();
  const isCurrentUserLoaded = useAtomStateValue(isCurrentUserLoadedState);
  const currentUser = useAtomStateValue(currentUserState);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const metadataLoadedVersion = useAtomStateValue(metadataLoadedVersionState);
  const [lastLoadedVersion, setLastLoadedVersion] = useState<number>(-1);
  const setMinimalMetadataLoadedVersion = useSetAtomState(
    minimalMetadataLoadedVersionState,
  );

  const { loadMinimalMetadata } = useLoadMinimalMetadata();
  const { loadStaleMetadataEntities } = useLoadStaleMetadataEntities();
  const { replaceStaleViewsWithMinimalViews } =
    useReplaceStaleViewsWithMinimalViews();
  const { invalidateMetadataStore } = useInvalidateMetadataStore();

  const areObjectMetadataItemsUpToDate = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'objectMetadataItems',
  );
  const areFieldMetadataItemsUpToDate = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'fieldMetadataItems',
  );
  const areViewsUpToDate = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'views',
  );

  const isOnAuthOrOnboardingPage = useIsOnAuthOrOnboardingPage();

  const isProvisionedWorkspace = isWorkspaceProvisioned(currentWorkspace);
  const shouldLoadRealMetadata =
    isLogged && isProvisionedWorkspace && !isOnAuthOrOnboardingPage;

  useEffect(() => {
    if (!isCurrentUserLoaded && !isDefined(currentUser)) {
      return;
    }

    if (!shouldLoadRealMetadata) {
      return;
    }

    if (metadataLoadedVersion === lastLoadedVersion) {
      return;
    }

    setLastLoadedVersion(metadataLoadedVersion);

    const performLoad = async () => {
      try {
        const result = await loadMinimalMetadata();

        if (!isDefined(result) || result.staleEntityKeys.length === 0) {
          return;
        }

        replaceStaleViewsWithMinimalViews({
          minimalViews: result.minimalViews,
          staleEntityKeys: result.staleEntityKeys,
        });
        setMinimalMetadataLoadedVersion(metadataLoadedVersion);

        await loadStaleMetadataEntities(result.staleEntityKeys);
      } finally {
        setMinimalMetadataLoadedVersion(metadataLoadedVersion);
      }
    };

    performLoad();
  }, [
    isCurrentUserLoaded,
    currentUser,
    shouldLoadRealMetadata,
    lastLoadedVersion,
    metadataLoadedVersion,
    loadMinimalMetadata,
    loadStaleMetadataEntities,
    replaceStaleViewsWithMinimalViews,
    setMinimalMetadataLoadedVersion,
  ]);

  const shouldRetryMinimalMetadataLoad =
    shouldLoadRealMetadata &&
    (isCurrentUserLoaded || isDefined(currentUser)) &&
    !(
      areObjectMetadataItemsUpToDate &&
      areFieldMetadataItemsUpToDate &&
      areViewsUpToDate
    );

  useEffect(() => {
    if (!shouldRetryMinimalMetadataLoad) {
      return;
    }

    const retryTimeout = setTimeout(
      () =>
        invalidateMetadataStore([
          'objectMetadataItems',
          'fieldMetadataItems',
          'views',
        ]),
      MINIMAL_METADATA_RETRY_DELAY_IN_MS,
    );

    return () => clearTimeout(retryTimeout);
  }, [
    shouldRetryMinimalMetadataLoad,
    metadataLoadedVersion,
    invalidateMetadataStore,
  ]);

  return null;
};
