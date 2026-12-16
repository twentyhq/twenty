import { isDefined } from 'twenty-shared/utils';

import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

export const buildStandardSkillContentUpdates = <
  TFlatSkill extends Pick<FlatSkill, 'content'>,
>({
  existingFlatSkillMaps,
  standardContentByUniversalIdentifier,
}: {
  existingFlatSkillMaps: {
    byUniversalIdentifier: Partial<Record<string, TFlatSkill>>;
  };
  standardContentByUniversalIdentifier: Record<string, string>;
}): TFlatSkill[] =>
  Object.entries(standardContentByUniversalIdentifier).flatMap(
    ([universalIdentifier, standardContent]) => {
      const existingSkill =
        existingFlatSkillMaps.byUniversalIdentifier[universalIdentifier];

      if (
        !isDefined(existingSkill) ||
        existingSkill.content === standardContent
      ) {
        return [];
      }

      return [{ ...existingSkill, content: standardContent }];
    },
  );
