import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';

import { buildStandardPermissionFlagDescriptionUpdates } from 'src/database/commands/upgrade-version-command/2-76/utils/build-standard-permission-flag-description-updates.util';
import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';

const NOW = '2026-12-27T00:00:00.000Z';

const buildFlatPermissionFlag = (
  overrides: Partial<FlatPermissionFlag>,
): FlatPermissionFlag => ({
  id: 'permission-flag-id',
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  universalIdentifier: SystemPermissionFlag.SSO_BYPASS,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  key: 'SSO_BYPASS',
  label: 'SSO Bypass',
  description: 'Enable bypass options',
  icon: 'IconShield',
  permissionType: 'settings',
  isRelevantForUsers: true,
  isRelevantForAgents: true,
  isRelevantForApiKeys: true,
  position: 0,
  rolePermissionFlagIds: [],
  rolePermissionFlagUniversalIdentifiers: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const buildUpdates = (permissionFlag: FlatPermissionFlag) =>
  buildStandardPermissionFlagDescriptionUpdates({
    flatPermissionFlagsByUniversalIdentifier: {
      [permissionFlag.universalIdentifier]: permissionFlag,
    },
    now: NOW,
  });

describe('buildStandardPermissionFlagDescriptionUpdates', () => {
  it('rewords the description and keeps the rest of the row', () => {
    const permissionFlag = buildFlatPermissionFlag({});

    expect(buildUpdates(permissionFlag)).toEqual([
      {
        ...permissionFlag,
        description:
          'Log in with another method when single sign-on is required',
        updatedAt: NOW,
      },
    ]);
  });

  it('leaves reworded flags and flags of other applications alone', () => {
    expect(
      buildUpdates(
        buildFlatPermissionFlag({
          description:
            'Log in with another method when single sign-on is required',
        }),
      ),
    ).toEqual([]);
    expect(
      buildUpdates(
        buildFlatPermissionFlag({
          applicationUniversalIdentifier: 'other-application',
        }),
      ),
    ).toEqual([]);
  });
});
