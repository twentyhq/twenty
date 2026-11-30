import { Button } from 'twenty-ui/primitives/input';

import { i18n } from '../../shared/i18n';
import { type SkillChip } from '../../types/SkillChip';
import { getSkillChips } from '../../utils/getSkillChips';

type SkillChipsProps = {
  isDisabled: boolean;
  onSelect: (skillChip: SkillChip) => void;
};

export const SkillChips = ({ isDisabled, onSelect }: SkillChipsProps) => (
  <div className="skill-chips" role="group" aria-label={i18n._('Suggestions')}>
    {getSkillChips().map((skillChip) => (
      <Button
        key={skillChip.label}
        variant="outline"
        size="sm"
        disabled={isDisabled}
        onClick={() => onSelect(skillChip)}
      >
        {skillChip.label}
      </Button>
    ))}
  </div>
);
