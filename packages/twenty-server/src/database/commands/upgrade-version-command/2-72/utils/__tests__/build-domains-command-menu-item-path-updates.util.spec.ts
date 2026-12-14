import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildDomainsCommandMenuItemPathUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-domains-command-menu-item-path-updates.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const CREATED_AT = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-09T00:00:00.000Z';
const DOMAINS_UNIVERSAL_IDENTIFIER = '2d071684-fb5e-4222-b560-4c7ab2597fb4';

const buildCommandMenuItem = (
  overrides: Partial<FlatCommandMenuItem>,
): FlatCommandMenuItem => ({
  id: 'command-menu-item-id',
  universalIdentifier: 'command-menu-item-universal-identifier',
  applicationId: 'application-id',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  label: 'Label',
  shortLabel: null,
  icon: null,
  position: 0,
  isPinned: false,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  conditionalAvailabilityExpression: null,
  conditionalPinnedExpression: null,
  conditionalAvailability: null,
  conditionalPinned: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: EngineComponentKey.NAVIGATION,
  payload: null,
  hotKeys: null,
  workflowVersionId: null,
  coreWorkflowVersionId: null,
  availabilityNativePageKey: null,
  availabilityObjectMetadataId: null,
  availabilityObjectMetadataUniversalIdentifier: null,
  navigationTargetObjectMetadataId: null,
  navigationTargetObjectMetadataUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  isActive: true,
  isSystemSideEffect: false,
  overrides: null,
  universalOverrides: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  ...overrides,
});

describe('buildDomainsCommandMenuItemPathUpdates', () => {
  it('should repoint the standard Domains command to the subdomain page', () => {
    const domainsCommandMenuItem = buildCommandMenuItem({
      universalIdentifier: DOMAINS_UNIVERSAL_IDENTIFIER,
      payload: { path: '/settings/domains' },
    });

    expect(
      buildDomainsCommandMenuItemPathUpdates({
        commandMenuItems: [
          domainsCommandMenuItem,
          buildCommandMenuItem({ payload: { path: '/settings/billing' } }),
        ],
        now: NOW,
      }),
    ).toEqual([
      {
        ...domainsCommandMenuItem,
        payload: { path: '/settings/general/subdomain' },
        updatedAt: NOW,
      },
    ]);
  });

  it('should leave a Domains command that no longer uses the former path', () => {
    expect(
      buildDomainsCommandMenuItemPathUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: DOMAINS_UNIVERSAL_IDENTIFIER,
            payload: { path: '/settings/general' },
          }),
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });

  it('should leave commands of other applications', () => {
    expect(
      buildDomainsCommandMenuItemPathUpdates({
        commandMenuItems: [
          buildCommandMenuItem({
            universalIdentifier: DOMAINS_UNIVERSAL_IDENTIFIER,
            applicationUniversalIdentifier: 'custom-application',
            payload: { path: '/settings/domains' },
          }),
        ],
        now: NOW,
      }),
    ).toEqual([]);
  });
});
