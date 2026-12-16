import { isDefined } from 'twenty-shared/utils';

import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import {
  SkillException,
  SkillExceptionCode,
} from 'src/engine/metadata-modules/skill/skill.exception';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

export const computeStandardSkillContentByUniversalIdentifierOrThrow = ({
  universalIdentifiers,
  existingSkill,
}: {
  universalIdentifiers: string[];
  existingSkill: Pick<FlatSkill, 'workspaceId' | 'applicationId'>;
}): Record<string, string> => {
  const standardFlatSkillMaps =
    computeTwentyStandardApplicationAllFlatEntityMaps({
      now: new Date().toISOString(),
      workspaceId: existingSkill.workspaceId,
      twentyStandardApplicationId: existingSkill.applicationId,
    }).allFlatEntityMaps.flatSkillMaps;

  return Object.fromEntries(
    universalIdentifiers.map((universalIdentifier) => {
      const standardContent =
        standardFlatSkillMaps.byUniversalIdentifier[universalIdentifier]
          ?.content;

      if (!isDefined(standardContent)) {
        throw new SkillException(
          `Standard skill ${universalIdentifier} is missing from the standard application definition`,
          SkillExceptionCode.SKILL_NOT_FOUND,
        );
      }

      return [universalIdentifier, standardContent];
    }),
  );
};
