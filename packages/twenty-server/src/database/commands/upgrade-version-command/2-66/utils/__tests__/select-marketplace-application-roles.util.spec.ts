import {
  APPLICATION,
  buildFlatRoleTarget,
  buildRoleTargetAndAgentMaps,
} from 'src/database/commands/upgrade-version-command/2-66/utils/__tests__/marketplace-application-role.fixtures';
import { findOutsideHolderFlatRoleTargets } from 'src/database/commands/upgrade-version-command/2-66/utils/select-marketplace-application-roles.util';

const findHolders = (
  flatRoleTargets: ReturnType<typeof buildFlatRoleTarget>[],
) =>
  findOutsideHolderFlatRoleTargets({
    flatRole: { universalIdentifier: 'role' },
    flatRoleTargetMaps: buildRoleTargetAndAgentMaps({
      flatRoleTargets,
      agents: [],
    }).flatRoleTargetMaps,
    ownAgentUniversalIdentifiers: new Set(['own-agent']),
  }).map(({ universalIdentifier }) => universalIdentifier);

describe('findOutsideHolderFlatRoleTargets', () => {
  it('counts another application agent as a holder, but not the application own agent', () => {
    expect(
      findHolders([
        buildFlatRoleTarget({
          universalIdentifier: 'own-agent-target',
          roleUniversalIdentifier: 'role',
          agentUniversalIdentifier: 'own-agent',
        }),
        buildFlatRoleTarget({
          universalIdentifier: 'custom-agent-target',
          roleUniversalIdentifier: 'role',
          agentUniversalIdentifier: 'custom-agent',
        }),
      ]),
    ).toEqual(['custom-agent-target']);
  });

  it('never counts an application target as a holder', () => {
    expect(
      findHolders([
        buildFlatRoleTarget({
          universalIdentifier: 'application-target',
          roleUniversalIdentifier: 'role',
          targetApplicationUniversalIdentifier: APPLICATION,
        }),
      ]),
    ).toEqual([]);
  });
});
