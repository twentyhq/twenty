import { type AiChatAssistantProfile } from 'twenty-shared/ai';

export const getSettingsAiAssistantPreset = ({
  value,
  presets,
}: {
  value: AiChatAssistantProfile;
  presets: readonly AiChatAssistantProfile[];
}) =>
  presets.find(
    (preset) =>
      preset.displayName === value.displayName &&
      preset.avatarShape === value.avatarShape &&
      preset.avatarColor === value.avatarColor &&
      preset.avatarFace === value.avatarFace,
  );
