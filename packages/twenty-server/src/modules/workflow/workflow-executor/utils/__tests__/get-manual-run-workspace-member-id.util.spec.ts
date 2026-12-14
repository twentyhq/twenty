import { FieldActorSource } from 'twenty-shared/types';

import { getManualRunWorkspaceMemberId } from 'src/modules/workflow/workflow-executor/utils/get-manual-run-workspace-member-id.util';

describe('getManualRunWorkspaceMemberId', () => {
  it('returns the member who started a manual run', () => {
    expect(
      getManualRunWorkspaceMemberId({
        source: FieldActorSource.MANUAL,
        workspaceMemberId: 'member-id',
      }),
    ).toBe('member-id');
  });

  it('returns null for a manual run with no member', () => {
    expect(
      getManualRunWorkspaceMemberId({
        source: FieldActorSource.MANUAL,
        workspaceMemberId: null,
      }),
    ).toBeNull();
  });

  it('returns null for an automatic run', () => {
    expect(
      getManualRunWorkspaceMemberId({
        source: FieldActorSource.WORKFLOW,
        workspaceMemberId: 'member-id',
      }),
    ).toBeNull();
  });
});
