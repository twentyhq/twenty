import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { useIsOnAuthOrOnboardingPage } from '@/auth/hooks/useIsOnAuthOrOnboardingPage';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { useLoadMinimalMetadata } from '@/metadata-store/hooks/useLoadMinimalMetadata';
import { useLoadStaleMetadataEntities } from '@/metadata-store/hooks/useLoadStaleMetadataEntities';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useReloadStaleViews } from '@/views/hooks/useReloadStaleViews';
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

  const { loadMinimalMetadata } = useLoadMinimalMetadata();
  const { loadStaleMetadataEntities } = useLoadStaleMetadataEntities();
  const { reloadStaleViews } = useReloadStaleViews();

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
      const result = await loadMinimalMetadata();

      if (!isDefined(result) || result.staleEntityKeys.length === 0) {
        return;
      }

      await Promise.all([
        reloadStaleViews({
          minimalViews: result.minimalViews,
          staleEntityKeys: result.staleEntityKeys,
        }),
        loadStaleMetadataEntities(result.staleEntityKeys),
      ]);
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
    reloadStaleViews,
  ]);

  return null;
};
