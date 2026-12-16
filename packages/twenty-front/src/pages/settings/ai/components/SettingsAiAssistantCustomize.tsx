import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type AiChatAssistantProfile } from 'twenty-shared/ai';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Card } from 'twenty-ui/primitives/surfaces';
import { SettingsAiAssistantChoiceContent } from '~/pages/settings/ai/components/SettingsAiAssistantChoiceContent';
import { SettingsAiAssistantCustomizeMenu } from '~/pages/settings/ai/components/SettingsAiAssistantCustomizeMenu';
import { SETTINGS_AI_ASSISTANT_CUSTOMIZE_PLACEHOLDER } from '~/pages/settings/ai/constants/SettingsAiAssistantCustomizePlaceholder';

type SettingsAiAssistantCustomizeProps = {
  value: AiChatAssistantProfile;
  onChange: (value: Partial<AiChatAssistantProfile>) => void;
  disabled: boolean;
  isSaving: boolean;
  isCustom: boolean;
  describedBy?: string;
};

export const SettingsAiAssistantCustomize = ({
  value,
  onChange,
  disabled,
  isSaving,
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
                isPreviewingIdle={isHovered && !disabled}
                followsPointer={isCustom && !disabled}
                value={
                  isCustom ? value : SETTINGS_AI_ASSISTANT_CUSTOMIZE_PLACEHOLDER
                }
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
          disabled={disabled || isSaving}
        />
      </Dropdown.Content>
    </Dropdown.Root>
  );
};
