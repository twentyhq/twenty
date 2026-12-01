import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type AiChatAssistantProfile } from 'twenty-shared/ai';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Card } from 'twenty-ui/primitives/surfaces';
import { SettingsAiAssistantChoiceContent } from '~/pages/settings/ai/components/SettingsAiAssistantChoiceContent';
import { SettingsAiAssistantCustomizeMenu } from '~/pages/settings/ai/components/SettingsAiAssistantCustomizeMenu';

type SettingsAiAssistantCustomizeProps = {
  value: AiChatAssistantProfile;
  onChange: (value: Partial<AiChatAssistantProfile>) => void;
  disabled: boolean;
  isCustom: boolean;
  describedBy?: string;
};

export const SettingsAiAssistantCustomize = ({
  value,
  onChange,
  disabled,
  isCustom,
  describedBy,
}: SettingsAiAssistantCustomizeProps) => {
  const { t } = useLingui();
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Dropdown.Root type="panel" onOpenChange={() => setIsHovered(false)}>
      <Dropdown.Trigger
        disabled={disabled}
        onPointerEnter={(event) => setIsHovered(event.pointerType !== 'touch')}
        onPointerLeave={() => setIsHovered(false)}
        aria-label={t`Customize`}
        aria-pressed={isCustom}
        aria-describedby={describedBy}
        render={
          <Card.Root
            render={<button type="button" />}
            borderStyle={isCustom ? 'solid' : 'dashed'}
            isSelected={isCustom}
            fullWidth
          >
            <Card.Content>
              <SettingsAiAssistantChoiceContent
                isPreviewingIdle={
                  isHovered && !disabled && value.isAvatarAnimated
                }
                followsPointer={isCustom && !disabled && value.isAvatarAnimated}
                value={value}
                title={t`Customize`}
                description={t`Shape, color, face`}
                isCustomize
              />
            </Card.Content>
          </Card.Root>
        }
      />
      <Dropdown.Content
        aria-label={t`Customize assistant`}
        width={240}
        align="end"
        sideOffset={4}
      >
        <SettingsAiAssistantCustomizeMenu
          value={value}
          onChange={onChange}
          disabled={disabled}
        />
      </Dropdown.Content>
    </Dropdown.Root>
  );
};
