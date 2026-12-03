import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

export const buildStandardSkillContentUpdate = ({
  skill,
  standardContent,
}: {
  skill: FlatSkill;
  standardContent: string;
}): FlatSkill | undefined =>
  skill.content === standardContent
    ? undefined
    : { ...skill, content: standardContent };
