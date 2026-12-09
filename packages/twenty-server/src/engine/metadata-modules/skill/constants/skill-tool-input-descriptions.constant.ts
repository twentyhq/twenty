import { SKILL_NAME_MAX_LENGTH } from 'twenty-shared/ai';

export const SKILL_NAME_DESCRIPTION = `Identifier passed to load_skills: lowercase letters, digits and single hyphens, up to ${SKILL_NAME_MAX_LENGTH} characters (e.g. "renewal-playbook").`;

export const SKILL_DESCRIPTION_DESCRIPTION =
  'One sentence on when to load the skill; list_skills shows it so agents can pick the right one.';

export const SKILL_CONTENT_DESCRIPTION =
  'The instructions, in Markdown, returned by load_skills.';
