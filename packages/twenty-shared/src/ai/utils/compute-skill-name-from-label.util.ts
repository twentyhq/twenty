import { transliterate } from 'transliteration';

import { SKILL_NAME_MAX_LENGTH } from '@/ai/constants/skill-name-max-length.const';

export const computeSkillNameFromLabel = (label: string): string =>
  transliterate(label)
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, SKILL_NAME_MAX_LENGTH)
    .replace(/-$/, '');
