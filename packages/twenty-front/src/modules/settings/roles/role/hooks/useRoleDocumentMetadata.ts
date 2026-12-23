import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { fieldMetadataItemsSelector } from '@/metadata-store/states/fieldMetadataItemsSelector';
import { flatObjectMetadataItemsSelector } from '@/object-metadata/states/flatObjectMetadataItemsSelector';
import { type RoleDocumentMetadata } from '@/settings/roles/role/utils/getRoleDocument';
import { settingsPermissionFlagDefinitionsState } from '@/settings/roles/states/settingsPermissionFlagDefinitionsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

// The unfiltered metadata store: a field the current user cannot read is still part of the role
export const useRoleDocumentMetadata = (): RoleDocumentMetadata => {
  const flatObjectMetadataItems = useAtomStateValue(
    flatObjectMetadataItemsSelector,
  );
  const fieldMetadataItems = useAtomStateValue(fieldMetadataItemsSelector);
  const settingsPermissionFlagDefinitions = useAtomStateValue(
    settingsPermissionFlagDefinitionsState,
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  return {
    objectMetadataItems: flatObjectMetadataItems,
    fieldMetadataItems,
    permissionFlags: settingsPermissionFlagDefinitions,
    applications: currentWorkspace?.installedApplications ?? [],
  };
};
