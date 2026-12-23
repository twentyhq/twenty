import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';

const buildRuntimeLimitingRole = (
  scope: RuntimeLimitingRole['scope'],
): RuntimeLimitingRole => ({
  scope,
  recordsPermissions: NO_ROLE_RECORDS_PERMISSIONS,
  roleAccess: MISSING_ROLE_ACCESS,
});

describe('buildRunLimits', () => {
  it('leaves a run started directly by a member unlimited', () => {
    expect(buildRunLimits({})).toEqual([]);
  });

  it('keeps the agent and the scope the run is started through', () => {
    expect(
      buildRunLimits({
        agentId: 'agent-id',
        runtimeLimitingRole: buildRuntimeLimitingRole({
          recordsPermissions: { canReadAllRecords: true },
        }),
      }),
    ).toEqual([
      { type: 'agent', agentId: 'agent-id' },
      {
        type: 'scope',
        scope: { recordsPermissions: { canReadAllRecords: true } },
      },
    ]);
  });

  it('adds to the limits the starter already inherited, once each', () => {
    expect(
      buildRunLimits({
        agentId: 'inner-agent-id',
        inheritedLimits: [
          { type: 'agent', agentId: 'outer-agent-id' },
          { type: 'agent', agentId: 'inner-agent-id' },
          { type: 'scope', runtimeLimitingRole: buildRuntimeLimitingRole({}) },
        ],
      }),
    ).toEqual([
      { type: 'agent', agentId: 'outer-agent-id' },
      { type: 'agent', agentId: 'inner-agent-id' },
      { type: 'scope', scope: {} },
    ]);
  });

  it.each([
    {
      name: 'keeps an OAuth client limited to a role',
      application: {
        id: 'application-id',
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        requestedRoleId: 'role-id',
      },
      expected: [{ type: 'application', applicationId: 'application-id' }],
    },
    {
      name: 'adds nothing for an OAuth client with the reach of its user',
      application: {
        id: 'application-id',
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        requestedRoleId: null,
      },
      expected: [],
    },
  ])('$name', ({ application, expected }) => {
    expect(buildRunLimits({ application })).toEqual(expected);
  });
});
