import { type SkillDTO } from 'src/engine/metadata-modules/skill/dtos/skill.dto';

export const toSkillToolResult = ({
  id,
  name,
  label,
  description,
  isActive,
}: Pick<SkillDTO, 'id' | 'name' | 'label' | 'description' | 'isActive'>) => ({
  id,
  name,
  label,
  description,
  isActive,
});
