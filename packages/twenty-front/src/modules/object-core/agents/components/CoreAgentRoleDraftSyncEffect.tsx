import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { coreAgentDraftRoleFamilyState } from '@/object-core/agents/states/coreAgentDraftRoleFamilyState';
import { coreAgentInitialDraftRoleFamilyState } from '@/object-core/agents/states/coreAgentInitialDraftRoleFamilyState';
import { getSyncedDraftRole } from '@/settings/roles/role/utils/getSyncedDraftRole';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type CoreAgentRoleDraftSyncEffectProps = {
  agentId: string;
  roleId: string;
};

export const CoreAgentRoleDraftSyncEffect = ({
  agentId,
  roleId,
}: CoreAgentRoleDraftSyncEffectProps) => {
  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const store = useStore();

  const savedRole = settingsPersistedRole?.manifest;

  useEffect(() => {
    if (!isDefined(savedRole)) {
      return;
    }

    const draftRoleAtom = coreAgentDraftRoleFamilyState.atomFamily(agentId);
    const initialDraftRoleAtom =
      coreAgentInitialDraftRoleFamilyState.atomFamily(agentId);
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
  }, [agentId, savedRole, store]);

  return null;
};
