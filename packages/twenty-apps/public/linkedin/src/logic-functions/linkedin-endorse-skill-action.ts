import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_ENDORSE_SKILL_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionProfileOrThrow } from 'src/logic-functions/utils/get-linkedin-action-profile-or-throw.util';
import { getLinkedinProfileSpecifics } from 'src/logic-functions/utils/get-linkedin-profile-specifics.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { endorseUnipileMemberSkill } from 'src/unipile/utils/endorse-unipile-member-skill.util';

type LinkedinEndorseSkillActionInput = {
  connectedAccountId?: unknown;
  recipientProfileUrl?: unknown;
  skillName?: unknown;
};

export const linkedinEndorseSkillActionHandler = async (
  {
    connectedAccountId,
    recipientProfileUrl,
    skillName,
  }: LinkedinEndorseSkillActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ status: 'endorsed' | 'alreadyEndorsed' }> => {
  const trimmedSkillName = isString(skillName) ? skillName.trim() : '';

  if (!isNonEmptyString(trimmedSkillName)) {
    throw new Error('skillName is required.');
  }

  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    context,
  });

  const profile = await getLinkedinActionProfileOrThrow({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
    sections: ['linkedin_skills'],
  });
  const { member_id: memberId, skills } = getLinkedinProfileSpecifics(profile);
  const skill = skills?.find(
    ({ name }) => name.toLowerCase() === trimmedSkillName.toLowerCase(),
  );

  if (!isDefined(skill)) {
    throw new Error(
      `"${trimmedSkillName}" is not among the skills of this profile.`,
    );
  }

  if (skill.endorsed === true) {
    return { status: 'alreadyEndorsed' };
  }

  if (!isNonEmptyString(memberId) || !isDefined(skill.endorsement_id)) {
    throw new Error('LinkedIn does not allow endorsing this skill.');
  }

  await endorseUnipileMemberSkill({
    accountId: unipileAccountId,
    memberId,
    skillId: String(skill.endorsement_id),
  });

  return { status: 'endorsed' };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ENDORSE_SKILL_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-endorse-skill-action',
  description:
    'Endorses a skill listed on a LinkedIn profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Endorse LinkedIn Skill',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Person (eg: john-ternus)',
          },
          skillName: {
            type: 'string',
            label: 'Skill (eg: Product Management)',
          },
        },
      },
    ],
    outputSchema: [
      { type: 'object', properties: { status: { type: 'string' } } },
    ],
  },
  handler: linkedinEndorseSkillActionHandler,
});
