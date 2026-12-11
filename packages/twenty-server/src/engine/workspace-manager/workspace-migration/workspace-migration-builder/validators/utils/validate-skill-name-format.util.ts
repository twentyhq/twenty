import { msg, t } from '@lingui/core/macro';
import { isValidSkillName, SKILL_NAME_MAX_LENGTH } from 'twenty-shared/ai';

import { SkillExceptionCode } from 'src/engine/metadata-modules/skill/skill.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateSkillNameFormat = (
  name: string,
): FlatEntityValidationError<SkillExceptionCode>[] => {
  if (isValidSkillName(name)) {
    return [];
  }

  return [
    {
      code: SkillExceptionCode.INVALID_SKILL_INPUT,
      message: t`Skill name "${name}" must be lowercase letters, digits and single hyphens, up to ${SKILL_NAME_MAX_LENGTH} characters`,
      userFriendlyMessage: msg`Skill name must be lowercase letters, digits and single hyphens, up to ${SKILL_NAME_MAX_LENGTH} characters`,
    },
  ];
};
