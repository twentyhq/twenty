import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { useIsOnAuthOrOnboardingPage } from '@/auth/hooks/useIsOnAuthOrOnboardingPage';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { hasAuthenticatedOnboardedUserState } from '@/auth/states/hasAuthenticatedOnboardedUserState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { useLoadMinimalMetadata } from '@/metadata-store/hooks/useLoadMinimalMetadata';
import { useLoadStaleMetadataEntities } from '@/metadata-store/hooks/useLoadStaleMetadataEntities';
import { minimalMetadataLoadedVersionState } from '@/metadata-store/states/minimalMetadataLoadedVersionState';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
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
  const hasAuthenticatedOnboardedUser = useAtomStateValue(
    hasAuthenticatedOnboardedUserState,
  );
  const metadataLoadedVersion = useAtomStateValue(metadataLoadedVersionState);
  const [lastLoadedVersion, setLastLoadedVersion] = useState<number>(-1);
  const setMinimalMetadataLoadedVersion = useSetAtomState(
    minimalMetadataLoadedVersionState,
  );

  const { loadMinimalMetadata } = useLoadMinimalMetadata();
  const { loadStaleMetadataEntities } = useLoadStaleMetadataEntities();
  const { replaceStaleViewsWithMinimalViews } =
    useReplaceStaleViewsWithMinimalViews();

  const isOnAuthOrOnboardingPage = useIsOnAuthOrOnboardingPage();

  const isProvisionedWorkspace = isWorkspaceProvisioned(currentWorkspace);
  const shouldLoadRealMetadata =
    isLogged &&
    isProvisionedWorkspace &&
    (!isOnAuthOrOnboardingPage || hasAuthenticatedOnboardedUser);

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

  return null;
};
