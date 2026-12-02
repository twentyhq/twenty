import { IconSparkles } from 'twenty-ui/icon';

import { i18n } from '../../shared/i18n';
import { type SkillChip } from '../../types/SkillChip';
import { getSkillChips } from '../../utils/getSkillChips';
import { EmptyState } from '../EmptyState';
import { SkillChips } from './SkillChips';

type AssistantIntroProps = {
  isDisabled: boolean;
  onSelectSkillChip: (skillChip: SkillChip) => void;
};

export const AssistantIntro = ({
  isDisabled,
  onSelectSkillChip,
}: AssistantIntroProps) => (
  <div className="assistant-intro">
    <EmptyState
      icon={<IconSparkles />}
      title={i18n._('Assistant')}
      description={i18n._(
        'Ask your Twenty agent about this email and its sender.',
      )}
    />
    <SkillChips
      skillChips={getSkillChips()}
      isDisabled={isDisabled}
      onSelect={onSelectSkillChip}
    />
  </div>
);
