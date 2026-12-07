import { isNonEmptyString } from '@sniptt/guards';
import { tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

// JSON strings are valid YAML double-quoted scalars, so any name or description survives the frontmatter
export const buildSkillMarkdown = (
  skill: Pick<FlatSkill, 'name' | 'label' | 'description' | 'content'>,
): string =>
  [
    '---',
    `name: ${JSON.stringify(skill.name)}`,
    `description: ${JSON.stringify(
      isNonEmptyString(skill.description) ? skill.description : skill.label,
    )}`,
    '---',
    '',
    tipTapDocumentToMarkdown(skill.content),
    '',
  ].join('\n');
