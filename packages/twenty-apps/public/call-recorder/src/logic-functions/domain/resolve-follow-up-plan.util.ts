import { isArray, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { SEND_EMAIL_TOOL_NAME } from 'src/constants/send-email-tool-name';
import { buildFollowUpAttendeeReference } from 'src/logic-functions/domain/build-follow-up-attendee-reference.util';
import { buildFollowUpToolArgumentsSchema } from 'src/logic-functions/domain/build-follow-up-tool-arguments-schema.util';
import { type FollowUpAttendee } from 'src/logic-functions/types/follow-up-attendee.type';
import { type FollowUpPlannerAction } from 'src/logic-functions/types/follow-up-planner-action.type';
import { type FollowUpProposal } from 'src/logic-functions/types/follow-up-proposal.type';
import { type ProposableFollowUpTool } from 'src/logic-functions/types/proposable-follow-up-tool.type';
import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RECIPIENT_FIELD_NAMES = ['to', 'cc', 'bcc'];

type ResolvedFollowUpAction = {
  workspaceMemberId: string;
  proposal: FollowUpProposal;
};

const collectStrings = (value: unknown): string[] => {
  if (isString(value)) {
    return [value];
  }

  if (isArray(value)) {
    return value.flatMap(collectStrings);
  }

  const record = asRecord(value);

  return isDefined(record) ? Object.values(record).flatMap(collectStrings) : [];
};

const listEmailRecipients = (
  actionArguments: Record<string, unknown>,
): string[] => {
  const recipients = asRecord(actionArguments.recipients);

  return EMAIL_RECIPIENT_FIELD_NAMES.flatMap((fieldName) => {
    const value = recipients?.[fieldName];

    return isString(value)
      ? value
          .split(',')
          .map((recipient) => recipient.trim().toLowerCase())
          .filter(isNonEmptyString)
      : [];
  });
};

const hasOnlyKnownIds = ({
  actionArguments,
  knownIds,
}: {
  actionArguments: Record<string, unknown>;
  knownIds: ReadonlySet<string>;
}): boolean =>
  collectStrings(actionArguments).every((value) => {
    const trimmedValue = value.trim().toLowerCase();

    return !UUID_PATTERN.test(trimmedValue) || knownIds.has(trimmedValue);
  });

const hasOnlyKnownRecipients = ({
  action,
  knownEmails,
}: {
  action: Pick<FollowUpPlannerAction, 'tool' | 'arguments'>;
  knownEmails: ReadonlySet<string>;
}): boolean => {
  if (action.tool !== SEND_EMAIL_TOOL_NAME) {
    return true;
  }

  const recipients = listEmailRecipients(action.arguments);

  return (
    recipients.length > 0 &&
    recipients.every((recipient) => knownEmails.has(recipient))
  );
};

const resolveFollowUpAction = ({
  action,
  ownerWorkspaceMemberIdByReference,
  toolByName,
  knownIds,
  knownEmails,
}: {
  action: FollowUpPlannerAction;
  ownerWorkspaceMemberIdByReference: ReadonlyMap<string, string>;
  toolByName: ReadonlyMap<
    string,
    Pick<ProposableFollowUpTool, 'name' | 'inputSchema'>
  >;
  knownIds: ReadonlySet<string>;
  knownEmails: ReadonlySet<string>;
}): ResolvedFollowUpAction | undefined => {
  const workspaceMemberId = ownerWorkspaceMemberIdByReference.get(action.owner);
  const tool = toolByName.get(action.tool);
  const argumentsSchema = isDefined(tool)
    ? buildFollowUpToolArgumentsSchema(tool)
    : undefined;
  const summary = action.summary.trim();

  if (
    !isDefined(workspaceMemberId) ||
    !isDefined(argumentsSchema) ||
    !argumentsSchema.safeParse(action.arguments).success ||
    !isNonEmptyString(summary) ||
    !hasOnlyKnownIds({ actionArguments: action.arguments, knownIds }) ||
    !hasOnlyKnownRecipients({ action, knownEmails })
  ) {
    return undefined;
  }

  return {
    workspaceMemberId,
    proposal: { toolName: action.tool, arguments: action.arguments, summary },
  };
};

export const resolveFollowUpPlan = ({
  actions,
  attendees,
  recipientWorkspaceMemberIds,
  tools,
}: {
  actions: FollowUpPlannerAction[];
  attendees: Pick<
    FollowUpAttendee,
    'email' | 'personId' | 'workspaceMemberId'
  >[];
  recipientWorkspaceMemberIds: ReadonlySet<string>;
  tools: Pick<ProposableFollowUpTool, 'name' | 'inputSchema'>[];
}): {
  proposalsByWorkspaceMemberId: Record<string, FollowUpProposal[]>;
  droppedActionCount: number;
} => {
  const toolByName = new Map(tools.map((tool) => [tool.name, tool]));
  const knownIds = new Set(
    attendees
      .flatMap((attendee) => [attendee.personId, attendee.workspaceMemberId])
      .filter(isNonEmptyString)
      .map((id) => id.toLowerCase()),
  );
  const knownEmails = new Set(
    attendees
      .map((attendee) => attendee.email?.trim().toLowerCase())
      .filter(isNonEmptyString),
  );
  const ownerWorkspaceMemberIdByReference = new Map(
    attendees.flatMap<[string, string]>((attendee, index) =>
      isNonEmptyString(attendee.workspaceMemberId) &&
      recipientWorkspaceMemberIds.has(attendee.workspaceMemberId)
        ? [[buildFollowUpAttendeeReference(index), attendee.workspaceMemberId]]
        : [],
    ),
  );

  const resolvedActions = actions
    .map((action) =>
      resolveFollowUpAction({
        action,
        ownerWorkspaceMemberIdByReference,
        toolByName,
        knownIds,
        knownEmails,
      }),
    )
    .filter(isDefined);

  const proposalsByWorkspaceMemberId = resolvedActions.reduce<
    Record<string, FollowUpProposal[]>
  >(
    (proposals, { workspaceMemberId, proposal }) => ({
      ...proposals,
      [workspaceMemberId]: [...(proposals[workspaceMemberId] ?? []), proposal],
    }),
    {},
  );

  return {
    proposalsByWorkspaceMemberId,
    droppedActionCount: actions.length - resolvedActions.length,
  };
};
