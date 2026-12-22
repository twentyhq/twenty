import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { buildWorkflowRunLimits } from 'src/modules/workflow/workflow-executor/utils/build-workflow-run-limits.util';

const buildRuntimeLimitingRole = (
  scope: RuntimeLimitingRole['scope'],
): RuntimeLimitingRole => ({
  scope,
  recordsPermissions: NO_ROLE_RECORDS_PERMISSIONS,
  permissionFlags: {},
});

describe('buildWorkflowRunLimits', () => {
  it('leaves a run started directly by a member unlimited', () => {
    expect(buildWorkflowRunLimits({})).toEqual([]);
  });

  it('keeps the agent and the scope the run is started through', () => {
    expect(
      buildWorkflowRunLimits({
        agentId: 'agent-id',
        runtimeLimitingRole: buildRuntimeLimitingRole({
          canReadAllObjectRecords: true,
        }),
      }),
    ).toEqual([
      { type: 'agent', agentId: 'agent-id' },
      { type: 'scope', scope: { canReadAllObjectRecords: true } },
    ]);
  });

  it('adds to the limits the starter already inherited, once each', () => {
    expect(
      buildWorkflowRunLimits({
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
    expect(buildWorkflowRunLimits({ application })).toEqual(expected);
  });
});
