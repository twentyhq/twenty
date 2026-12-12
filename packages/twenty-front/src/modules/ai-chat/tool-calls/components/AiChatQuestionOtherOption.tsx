import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type KeyboardEvent } from 'react';
import { IconPencil } from 'twenty-ui/icon';
import { Input } from 'twenty-ui/primitives/input';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { useAiChatAskCardFieldFocus } from '@/ai-chat/tool-calls/hooks/useAiChatAskCardFieldFocus';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';

const StyledSection = styled.div`
  padding: ${themeCssVariables.spacing[1]};
`;

type AiChatQuestionOtherOptionProps = {
  isSelected: boolean;
  value: string;
  onChange: (value: string) => void;
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
};

export const AiChatQuestionOtherOption = ({
  isSelected,
  value,
  onChange,
  onClick,
  onKeyDown,
}: AiChatQuestionOtherOptionProps) => {
  const { t } = useLingui();
  const { handleFieldFocus, handleFieldBlur } = useAiChatAskCardFieldFocus();

  return (
    <>
      <DropdownMenuSeparator />
      <StyledSection>
        <ListItem
          render={<label />}
          isContentFullWidth
          selected={isSelected}
          indicator="check"
          startIcon={
            <IconPencil
              aria-hidden="true"
              color={themeCssVariables.font.color.light}
            />
          }
        >
          <Input
            variant="plain"
            hasFocusRing={false}
            aria-label={t`Your own response`}
            placeholder={t`Or write your own response`}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
            onClick={onClick}
            onFocus={handleFieldFocus}
            onBlur={handleFieldBlur}
          />
        </ListItem>
      </StyledSection>
    </>
  );
};
