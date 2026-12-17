import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleWithToggledAuthorizedApplication } from '@/settings/roles/role-permissions/applications/utils/getRoleWithToggledAuthorizedApplication';

describe('getRoleWithToggledAuthorizedApplication', () => {
  const role = {
    ...DEFAULT_SETTINGS_DRAFT_ROLE,
    authorizedApplicationIds: ['exa-id'],
  };

  it('authorizes an application the role cannot use yet', () => {
    expect(
      getRoleWithToggledAuthorizedApplication({
        role,
        applicationId: 'linkedin-id',
      }).authorizedApplicationIds,
    ).toEqual(['exa-id', 'linkedin-id']);
  });

  it('removes an application the role can use', () => {
    expect(
      getRoleWithToggledAuthorizedApplication({
        role,
        applicationId: 'exa-id',
      }).authorizedApplicationIds,
    ).toEqual([]);
  });
});
