import { getRoleWithCoreAgentOperation } from '@/object-core/agents/utils/getRoleWithCoreAgentOperation';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';

describe('getRoleWithCoreAgentOperation', () => {
  it('grants see along with edit on one object only', () => {
    const role = getRoleWithCoreAgentOperation({
      role: DEFAULT_SETTINGS_DRAFT_ROLE,
      operation: 'canUpdateAllRecords',
      isEnabled: true,
      objectUniversalIdentifier: 'company',
    });

    expect(
      getObjectOperations({
        role,
        objectUniversalIdentifier: 'company',
      }),
    ).toEqual(['canReadAllRecords', 'canUpdateAllRecords']);
    expect(
      getObjectOperations({
        role,
        objectUniversalIdentifier: 'person',
      }),
    ).toEqual([]);
  });

  it('removes every operation of an object when see is turned off, even if all records stay readable', () => {
    const role = getRoleWithCoreAgentOperation({
      role: getRoleWithCoreAgentOperation({
        role: DEFAULT_SETTINGS_DRAFT_ROLE,
        operation: 'canUpdateAllRecords',
        isEnabled: true,
      }),
      operation: 'canReadAllRecords',
      isEnabled: false,
      objectUniversalIdentifier: 'opportunity',
    });

    expect(getObjectOperations({ role })).toEqual([
      'canReadAllRecords',
      'canUpdateAllRecords',
    ]);
    expect(
      getObjectOperations({
        role,
        objectUniversalIdentifier: 'opportunity',
      }),
    ).toEqual([]);
  });

  it('keeps see when only edit is turned off', () => {
    const role = getRoleWithCoreAgentOperation({
      role: getRoleWithCoreAgentOperation({
        role: DEFAULT_SETTINGS_DRAFT_ROLE,
        operation: 'canUpdateAllRecords',
        isEnabled: true,
      }),
      operation: 'canUpdateAllRecords',
      isEnabled: false,
    });

    expect(getObjectOperations({ role })).toEqual(['canReadAllRecords']);
  });
});
