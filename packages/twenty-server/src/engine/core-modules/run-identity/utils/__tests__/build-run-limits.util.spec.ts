import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';

describe('buildRunLimits', () => {
  it('leaves a run started directly by a member unlimited', () => {
    expect(buildRunLimits({})).toEqual([]);
  });

  it('keeps the agent the run is started through on top of its scope', () => {
    expect(
      buildRunLimits({
        agentId: 'agent-id',
        limits: [
          {
            type: 'scope',
            scope: { recordsPermissions: { canReadAllRecords: true } },
          },
        ],
      }),
    ).toEqual([
      {
        type: 'scope',
        scope: { recordsPermissions: { canReadAllRecords: true } },
      },
      { type: 'agent', agentId: 'agent-id' },
    ]);
  });

  it('adds to the limits the starter already had, once each', () => {
    expect(
      buildRunLimits({
        agentId: 'inner-agent-id',
        limits: [
          { type: 'agent', agentId: 'outer-agent-id' },
          { type: 'agent', agentId: 'inner-agent-id' },
          { type: 'scope', scope: {} },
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
      name: 'keeps the OAuth client the run is started through',
      sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
      expected: [{ type: 'application', applicationId: 'application-id' }],
    },
    {
      name: 'adds nothing for an installed application',
      sourceType: ApplicationRegistrationSourceType.NPM,
      expected: [],
    },
  ])('$name', ({ sourceType, expected }) => {
    expect(
      buildRunLimits({ application: { id: 'application-id', sourceType } }),
    ).toEqual(expected);
  });
});
