import { getSyncedDraftRole } from '@/settings/roles/role/utils/getSyncedDraftRole';
import { settingsInitialDraftRoleFamilyState } from '@/settings/roles/states/settingsInitialDraftRoleFamilyState';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { useRoutedFlowStateScopeId } from '@/ui/utilities/state/contexts/RoutedFlowStateScopeContext';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useStore } from 'jotai';
import { useEffect } from 'react';
import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type SettingsRoleDraftSyncEffectProps = {
  roleId: string;
  savedRoleManifest?: RoleManifest;
};

// SettingsRolesQueryEffect only fills the saved role, while role permission
// components render the draft, so the draft must be seeded and kept in sync
export const SettingsRoleDraftSyncEffect = ({
  roleId,
  savedRoleManifest,
}: SettingsRoleDraftSyncEffectProps) => {
  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const store = useStore();
  const routedFlowStateScopeId = useRoutedFlowStateScopeId();

  const savedRole = savedRoleManifest ?? settingsPersistedRole?.manifest;

  useEffect(() => {
    if (!isDefined(savedRole)) {
      return;
    }

    const draftRoleAtom = settingsDraftRoleFamilyState.getAtom(
      roleId,
      routedFlowStateScopeId,
    );
    const initialDraftRoleAtom = settingsInitialDraftRoleFamilyState.getAtom(
      roleId,
      routedFlowStateScopeId,
    );
    const currentDraftRole = store.get(draftRoleAtom);
    const initialDraftRole = store.get(initialDraftRoleAtom);

    const nextDraftRole = getSyncedDraftRole({
      draftRole: currentDraftRole,
      initialDraftRole,
      savedRole,
    });

    if (!isDeeplyEqual(currentDraftRole, nextDraftRole)) {
      store.set(draftRoleAtom, nextDraftRole);
    }

    if (!isDeeplyEqual(initialDraftRole, savedRole)) {
      store.set(initialDraftRoleAtom, savedRole);
    }
  }, [roleId, routedFlowStateScopeId, savedRole, store]);

  return null;
};
