import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';

import { buildStandardPermissionFlagPresentationUpdates } from 'src/database/commands/upgrade-version-command/2-75/utils/build-standard-permission-flag-presentation-updates.util';
import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';

const NOW = '2026-12-23T00:00:00.000Z';

const buildFlatPermissionFlag = (
  overrides: Partial<FlatPermissionFlag>,
): FlatPermissionFlag => ({
  id: 'permission-flag-id',
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  universalIdentifier: SystemPermissionFlag.WORKSPACE,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  key: 'WORKSPACE',
  label: 'Workspace',
  description: 'Set global workspace preferences',
  icon: 'IconSettings',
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

describe('buildStandardPermissionFlagPresentationUpdates', () => {
  it('relabels the developers flag and keeps the rest of the row', () => {
    const developersFlag = buildFlatPermissionFlag({
      universalIdentifier: SystemPermissionFlag.API_KEYS_AND_WEBHOOKS,
      key: 'API_KEYS_AND_WEBHOOKS',
      label: 'MCP & APIs',
      description: 'Manage MCP, API keys, and webhooks',
      icon: 'IconPlug',
    });

    expect(
      buildStandardPermissionFlagPresentationUpdates({
        flatPermissionFlagsByUniversalIdentifier: {
          [developersFlag.universalIdentifier]: developersFlag,
        },
        now: NOW,
      }),
    ).toEqual([
      {
        ...developersFlag,
        label: 'Developers',
        description: 'Manage API keys, webhooks, and apps',
        icon: 'IconCode',
        updatedAt: NOW,
      },
    ]);
  });

  it('sets who a flag is for and where it sits', () => {
    const billingFlag = buildFlatPermissionFlag({
      universalIdentifier: SystemPermissionFlag.BILLING,
      key: 'BILLING',
    });

    expect(
      buildStandardPermissionFlagPresentationUpdates({
        flatPermissionFlagsByUniversalIdentifier: {
          [billingFlag.universalIdentifier]: billingFlag,
        },
        now: NOW,
      }),
    ).toEqual([
      {
        ...billingFlag,
        isRelevantForAgents: false,
        isRelevantForApiKeys: false,
        position: 12,
        updatedAt: NOW,
      },
    ]);
  });

  it('leaves up to date flags and flags of other applications alone', () => {
    const workspaceFlag = buildFlatPermissionFlag({ position: 1 });
    const applicationFlag = buildFlatPermissionFlag({
      universalIdentifier: SystemPermissionFlag.BILLING,
      applicationUniversalIdentifier: 'other-application',
    });

    expect(
      buildStandardPermissionFlagPresentationUpdates({
        flatPermissionFlagsByUniversalIdentifier: {
          [workspaceFlag.universalIdentifier]: workspaceFlag,
          [applicationFlag.universalIdentifier]: applicationFlag,
        },
        now: NOW,
      }),
    ).toEqual([]);
  });
});
