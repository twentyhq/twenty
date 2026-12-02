import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { buildToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/build-tool-call-answer.util';

const WORKSPACE_ID = 'workspace-1';
const WORKSPACE_MEMBER_ID = 'workspace-member-1';
const OUTPUT = { decision: 'approve' };

const buildRequestAuthContext = ({
  userSessionVariant,
  application,
}: {
  userSessionVariant: 'standard' | 'playground';
  application?: RawAuthContext['application'];
}) =>
  buildUserAuthContext({
    workspace: { id: WORKSPACE_ID } as NonNullable<RawAuthContext['workspace']>,
    userWorkspaceId: 'user-workspace-1',
    user: { id: 'user-1' } as NonNullable<RawAuthContext['user']>,
    workspaceMemberId: WORKSPACE_MEMBER_ID,
    workspaceMember: { id: WORKSPACE_MEMBER_ID } as NonNullable<
      RawAuthContext['workspaceMember']
    >,
    userSessionVariant,
    application,
  });

describe('buildToolCallAnswer', () => {
  it('keeps the session and application the member answered from', () => {
    const answer = workspaceAuthContextStorage.run(
      buildRequestAuthContext({
        userSessionVariant: 'playground',
        application: { id: 'application-1' } as NonNullable<
          RawAuthContext['application']
        >,
      }),
      () =>
        buildToolCallAnswer({
          output: OUTPUT,
          workspaceMemberId: WORKSPACE_MEMBER_ID,
          workspaceId: WORKSPACE_ID,
        }),
    );

    expect(answer).toEqual({
      output: OUTPUT,
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      applicationId: 'application-1',
      userSessionVariant: 'playground',
    });
  });

  it('records a standard session with no application outside a member request', () => {
    expect(
      buildToolCallAnswer({
        output: OUTPUT,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        workspaceId: WORKSPACE_ID,
      }),
    ).toEqual({
      output: OUTPUT,
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      applicationId: null,
      userSessionVariant: 'standard',
    });
  });
});
