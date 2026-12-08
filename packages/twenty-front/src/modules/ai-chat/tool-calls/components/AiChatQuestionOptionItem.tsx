import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useRef, useState } from 'react';
import { type AskQuestionItem } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { getQuestionOptionNumberIcon } from '@/ai-chat/tool-calls/utils/getQuestionOptionNumberIcon';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

type AiChatQuestionOptionItemProps = {
  option: AskQuestionItem['options'][number];
  optionIndex: number;
  isSelected: boolean;
  isMultiSelect: boolean;
  onSelect: (optionIndex: number) => void;
};

export const AiChatQuestionOptionItem = ({
  option,
  optionIndex,
  isSelected,
  isMultiSelect,
  onSelect,
}: AiChatQuestionOptionItemProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const NumberIcon = getQuestionOptionNumberIcon(optionIndex);
  const description = [
    option.isRecommended ? t`Recommended` : undefined,
    option.description,
  ]
    .filter(isNonEmptyString)
    .join(' · ');
  const descriptionRef = useRef<HTMLSpanElement>(null);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  const handleTooltipOpenChange = (open: boolean) => {
    const descriptionSlot = descriptionRef.current?.parentElement;
    const isDescriptionCropped =
      isDefined(descriptionSlot) &&
      descriptionSlot.scrollWidth > descriptionSlot.clientWidth;

    setIsTooltipOpen(open && isDescriptionCropped);
  };

  return (
    <Tooltip
      content={description}
      open={isTooltipOpen}
      onOpenChange={handleTooltipOpenChange}
      delay={TooltipDelay.mediumDelay}
      side="left"
    >
      <ListItem
        role="option"
        aria-selected={isSelected}
        tabIndex={0}
        selected={isSelected}
        indicator={isMultiSelect ? 'checkbox' : 'check'}
        startIcon={
          isMultiSelect ? undefined : <NumberIcon size={theme.icon.size.md} />
        }
        description={
          isNonEmptyString(description) ? (
            <span ref={descriptionRef}>{description}</span>
          ) : undefined
        }
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onSelect(optionIndex)}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) {
            return;
          }

          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(optionIndex);
          }
        }}
      >
        <TextWithChatReferences text={option.label} />
      </ListItem>
    </Tooltip>
  );
};
