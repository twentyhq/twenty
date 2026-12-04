import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { isWorkspaceProvisioned } from 'twenty-shared/workspace';

export const IsMinimalMetadataReadyEffect = () => {
  const isLogged = useIsLogged();
  const currentUser = useAtomStateValue(currentUserState);
  const currentUserWorkspace = useAtomStateValue(currentUserWorkspaceState);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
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
  const setIsMinimalMetadataReady = useSetAtomState(
    isMinimalMetadataReadyState,
  );

  useEffect(() => {
    if (!isLogged) {
      setIsMinimalMetadataReady(true);
      return;
    }

    const hasProvisionedWorkspace = isWorkspaceProvisioned(currentWorkspace);

    const areObjectsLoaded =
      areObjectMetadataItemsUpToDate && areFieldMetadataItemsUpToDate;

    if (!areObjectsLoaded) {
      setIsMinimalMetadataReady(false);
      return;
    }

    // A value cached by 2.55 has no records permissions, and missing permissions default to allow.
    const areRecordsPermissionsLoaded = isDefined(
      currentUserWorkspace?.objectRecordsPermissions,
    );

    const isReady =
      isDefined(currentUser) &&
      (!hasProvisionedWorkspace ||
        (areViewsUpToDate && areRecordsPermissionsLoaded));

    if (isReady) {
      setIsMinimalMetadataReady(true);
    }
  }, [
    isLogged,
    currentUser,
    currentUserWorkspace,
    currentWorkspace,
    areObjectMetadataItemsUpToDate,
    areFieldMetadataItemsUpToDate,
    areViewsUpToDate,
    setIsMinimalMetadataReady,
  ]);

  return null;
};
