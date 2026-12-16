import { buildCallRecordingTranscriptLines } from 'src/logic-functions/domain/build-call-recording-transcript-lines.util';
import { buildFollowUpAttendeeReference } from 'src/logic-functions/domain/build-follow-up-attendee-reference.util';
import { type FollowUpAttendee } from 'src/logic-functions/types/follow-up-attendee.type';
import { type ProposableFollowUpTool } from 'src/logic-functions/types/proposable-follow-up-tool.type';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

const describeAttendee = ({
  attendee,
  index,
  recipientWorkspaceMemberIds,
}: {
  attendee: FollowUpAttendee;
  index: number;
  recipientWorkspaceMemberIds: ReadonlySet<string>;
}): string => {
  const details = [
    attendee.name ?? 'Unnamed attendee',
    isNonEmptyString(attendee.email) ? `<${attendee.email}>` : undefined,
    attendee.isOrganizer ? 'organizer' : undefined,
    isNonEmptyString(attendee.workspaceMemberId)
      ? `workspace member id ${attendee.workspaceMemberId}`
      : undefined,
    isNonEmptyString(attendee.workspaceMemberId) &&
    recipientWorkspaceMemberIds.has(attendee.workspaceMemberId)
      ? 'receives the recap'
      : undefined,
    isNonEmptyString(attendee.personId)
      ? `person id ${attendee.personId}`
      : undefined,
  ].filter(isNonEmptyString);

  return `- ${buildFollowUpAttendeeReference(index)}: ${details.join(', ')}`;
};

const describeTool = (tool: ProposableFollowUpTool): string =>
  `### ${tool.name}\n${tool.description}\nInput schema: ${JSON.stringify(tool.inputSchema)}`;

export const buildFollowUpPlannerPrompt = ({
  title,
  startsAt,
  attendees,
  recipientWorkspaceMemberIds,
  tools,
  notesMarkdown,
  transcript,
}: {
  title?: string;
  startsAt?: string;
  attendees: FollowUpAttendee[];
  recipientWorkspaceMemberIds: ReadonlySet<string>;
  tools: ProposableFollowUpTool[];
  notesMarkdown: string;
  transcript: unknown;
}): string | undefined => {
  const transcriptLines = buildCallRecordingTranscriptLines(transcript);

  if (transcriptLines.length === 0) {
    return undefined;
  }

  const meeting = [
    isNonEmptyString(title) ? title.trim() : 'Untitled meeting',
    isNonEmptyString(startsAt) ? `on ${startsAt}` : undefined,
  ]
    .filter(isNonEmptyString)
    .join(' ');

  return [
    `Meeting: ${meeting}`,
    `Attendees:\n${attendees
      .map((attendee, index) =>
        describeAttendee({ attendee, index, recipientWorkspaceMemberIds }),
      )
      .join('\n')}`,
    `Tools you may propose:\n\n${tools.map(describeTool).join('\n\n')}`,
    `Notes:\n${notesMarkdown.trim()}`,
    `Transcript:\n${transcriptLines.join('\n')}`,
  ].join('\n\n');
};
