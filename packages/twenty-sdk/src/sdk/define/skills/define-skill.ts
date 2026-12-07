import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { isValidSkillName, SKILL_NAME_MAX_LENGTH } from 'twenty-shared/ai';
import { type SkillManifest } from 'twenty-shared/application';

export const defineSkill: DefineEntity<SkillManifest> = (config) => {
  const errors: string[] = [];

  if (!config.universalIdentifier) {
    errors.push('Skill must have a universalIdentifier');
  }

  if (!config.name) {
    errors.push('Skill must have a name');
  } else if (!isValidSkillName(config.name)) {
    errors.push(
      `Skill name "${config.name}" must be lowercase letters, digits and single hyphens, up to ${SKILL_NAME_MAX_LENGTH} characters`,
    );
  }

  if (!config.label) {
    errors.push('Skill must have a label');
  }

  if (!config.content) {
    errors.push('Skill must have content');
  }

  return createValidationResult({ config, errors });
};
