import { SKILL_NAME_MAX_LENGTH } from '@/ai/constants/skill-name-max-length.const';
import { SKILL_NAME_REGEX } from '@/ai/constants/skill-name-regex.const';

export const isValidSkillName = (name: string): boolean =>
  name.length <= SKILL_NAME_MAX_LENGTH && SKILL_NAME_REGEX.test(name);
