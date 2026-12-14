import { SKILL_NAME_MAX_LENGTH } from 'src/database/commands/upgrade-version-command/2-70/constants/skill-name-max-length.constant';

const SKILL_NAME_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const isValidSkillName = (name: string): boolean =>
  name.length <= SKILL_NAME_MAX_LENGTH && SKILL_NAME_REGEX.test(name);
