import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type AskQuestionItem } from 'twenty-shared/ai';
import { ListItem } from 'twenty-ui/primitives/navigation';
import {
  OverflowingTextTooltipModeProvider,
  OverflowingTextWithTooltip,
} from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { getQuestionOptionNumberIcon } from '@/ai-chat/tool-calls/utils/getQuestionOptionNumberIcon';

const StyledDescription = styled.span`
  display: inline-block;
  max-width: calc(100% - ${themeCssVariables.spacing[3]});
  vertical-align: bottom;
`;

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

  return (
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
          <OverflowingTextTooltipModeProvider mode="measure-on-open">
            <OverflowingTextWithTooltip
              text={description}
              render={<StyledDescription />}
            />
          </OverflowingTextTooltipModeProvider>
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
  );
};
