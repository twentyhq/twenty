import { getCoreAgentRecordAccessLevels } from '@/object-core/agents/utils/getCoreAgentRecordAccessLevels';
import { getRoleWithCoreAgentRecordAccessLevel } from '@/object-core/agents/utils/getRoleWithCoreAgentRecordAccessLevel';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';

describe('getRoleWithCoreAgentRecordAccessLevel', () => {
  it('grants see along with edit on one object only', () => {
    const role = getRoleWithCoreAgentRecordAccessLevel({
      role: DEFAULT_SETTINGS_DRAFT_ROLE,
      level: 'edit',
      isEnabled: true,
      objectUniversalIdentifier: 'company',
    });

    expect(
      getCoreAgentRecordAccessLevels({
        role,
        objectUniversalIdentifier: 'company',
      }),
    ).toEqual(['see', 'edit']);
    expect(
      getCoreAgentRecordAccessLevels({
        role,
        objectUniversalIdentifier: 'person',
      }),
    ).toEqual([]);
  });

  it('removes every level of an object when see is turned off, even if all records stay readable', () => {
    const role = getRoleWithCoreAgentRecordAccessLevel({
      role: getRoleWithCoreAgentRecordAccessLevel({
        role: DEFAULT_SETTINGS_DRAFT_ROLE,
        level: 'edit',
        isEnabled: true,
      }),
      level: 'see',
      isEnabled: false,
      objectUniversalIdentifier: 'opportunity',
    });

    expect(getCoreAgentRecordAccessLevels({ role })).toEqual(['see', 'edit']);
    expect(
      getCoreAgentRecordAccessLevels({
        role,
        objectUniversalIdentifier: 'opportunity',
      }),
    ).toEqual([]);
  });

  it('keeps see when only edit is turned off', () => {
    const role = getRoleWithCoreAgentRecordAccessLevel({
      role: getRoleWithCoreAgentRecordAccessLevel({
        role: DEFAULT_SETTINGS_DRAFT_ROLE,
        level: 'edit',
        isEnabled: true,
      }),
      level: 'edit',
      isEnabled: false,
    });

    expect(getCoreAgentRecordAccessLevels({ role })).toEqual(['see']);
  });
});
