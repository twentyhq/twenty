import { type UserSessionVariant } from 'src/engine/core-modules/auth/types/user-session-variant.type';
import { buildToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/build-tool-call-answer.util';

const WORKSPACE_ID = 'workspace-1';
const WORKSPACE_MEMBER_ID = 'workspace-member-1';
const OUTPUT = { decision: 'approve' };
const PLAYGROUND_SESSION: UserSessionVariant = 'playground';

const buildRequestAuthContext = (workspaceMemberId: string) => ({
  workspace: { id: WORKSPACE_ID },
  workspaceMemberId,
  userSessionVariant: PLAYGROUND_SESSION,
  application: { id: 'application-1' },
});

describe('buildToolCallAnswer', () => {
  it('keeps the session and application the member answered from', () => {
    expect(
      buildToolCallAnswer({
        output: OUTPUT,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        workspaceId: WORKSPACE_ID,
        turnApplicationId: null,
        requestAuthContext: buildRequestAuthContext(WORKSPACE_MEMBER_ID),
      }),
    ).toEqual({
      output: OUTPUT,
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      applicationId: 'application-1',
      userSessionVariant: 'playground',
    });
  });

  it('keeps the application of the turn when the member answers from their own session', () => {
    expect(
      buildToolCallAnswer({
        output: OUTPUT,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        workspaceId: WORKSPACE_ID,
        turnApplicationId: 'application-2',
        requestAuthContext: {
          ...buildRequestAuthContext(WORKSPACE_MEMBER_ID),
          application: undefined,
        },
      }),
    ).toEqual({
      output: OUTPUT,
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      applicationId: 'application-2',
      userSessionVariant: 'playground',
    });
  });

  it('keeps the application of the turn outside a member request', () => {
    expect(
      buildToolCallAnswer({
        output: OUTPUT,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        workspaceId: WORKSPACE_ID,
        turnApplicationId: 'application-2',
        requestAuthContext: undefined,
      }),
    ).toEqual({
      output: OUTPUT,
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      applicationId: 'application-2',
      userSessionVariant: 'standard',
    });
  });

  it('records a standard session with no application outside a member request', () => {
    expect(
      buildToolCallAnswer({
        output: OUTPUT,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        workspaceId: WORKSPACE_ID,
        turnApplicationId: null,
        requestAuthContext: undefined,
      }),
    ).toEqual({
      output: OUTPUT,
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      applicationId: null,
      userSessionVariant: 'standard',
    });
  });

  it('does not take the session or application of another member request', () => {
    expect(
      buildToolCallAnswer({
        output: OUTPUT,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
        workspaceId: WORKSPACE_ID,
        turnApplicationId: null,
        requestAuthContext: buildRequestAuthContext('workspace-member-2'),
      }),
    ).toEqual({
      output: OUTPUT,
      workspaceMemberId: WORKSPACE_MEMBER_ID,
      applicationId: null,
      userSessionVariant: 'standard',
    });
  });
});
