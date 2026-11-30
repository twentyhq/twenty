import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { runAgent } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { CALL_RECORDING_FOLLOW_UP_PLANNER_AGENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { fetchProposableFollowUpTools } from 'src/logic-functions/data/fetch-proposable-follow-up-tools.util';
import { buildFollowUpPlannerPrompt } from 'src/logic-functions/domain/build-follow-up-planner-prompt.util';
import { parseFollowUpPlannerResponse } from 'src/logic-functions/domain/parse-follow-up-planner-response.util';
import { resolveFollowUpPlan } from 'src/logic-functions/domain/resolve-follow-up-plan.util';
import { type CallRecordingFollowUpPlan } from 'src/logic-functions/types/call-recording-follow-up-plan.type';
import { type FollowUpAttendee } from 'src/logic-functions/types/follow-up-attendee.type';

// Never throws: a failed plan must not keep the notes or the recap from going out.
export const planCallRecordingFollowUps = async ({
  metadataClient,
  title,
  startsAt,
  attendees,
  recipientWorkspaceMemberIds,
  notesMarkdown,
  transcript,
  isToolEnabled,
}: {
  metadataClient: Pick<MetadataApiClient, 'query'>;
  title?: string;
  startsAt?: string;
  attendees: FollowUpAttendee[];
  recipientWorkspaceMemberIds: ReadonlySet<string>;
  notesMarkdown: string;
  transcript: unknown;
  isToolEnabled: (toolName: string) => boolean;
}): Promise<CallRecordingFollowUpPlan> => {
  if (recipientWorkspaceMemberIds.size === 0) {
    return { status: 'SKIPPED', reason: 'no-recipients' };
  }

  try {
    const tools = await fetchProposableFollowUpTools({
      client: metadataClient,
      isToolEnabled,
    });

    if (tools.length === 0) {
      return { status: 'SKIPPED', reason: 'no-tools' };
    }

    const prompt = buildFollowUpPlannerPrompt({
      title,
      startsAt,
      attendees,
      recipientWorkspaceMemberIds,
      tools,
      notesMarkdown,
      transcript,
    });

    if (!isDefined(prompt)) {
      return { status: 'SKIPPED', reason: 'no-transcript' };
    }

    const actions = parseFollowUpPlannerResponse(
      await runAgent({
        agentUniversalIdentifier:
          CALL_RECORDING_FOLLOW_UP_PLANNER_AGENT_UNIVERSAL_IDENTIFIER,
        input: prompt,
      }),
    );

    if (!isDefined(actions)) {
      return { status: 'FAILED', reason: 'unreadable planner response' };
    }

    return {
      status: 'PLANNED',
      ...resolveFollowUpPlan({
        actions,
        attendees,
        recipientWorkspaceMemberIds,
        tools,
      }),
    };
  } catch (error) {
    return {
      status: 'FAILED',
      reason: error instanceof Error ? error.message : String(error),
    };
  }
};
