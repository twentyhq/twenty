import { FIELD_SETTINGS_FORM_AI_CONFIG } from 'src/engine/metadata-modules/field-metadata/constants/field-settings-form-ai-config.constant';
import { SettingsFormAiFormType } from 'src/engine/metadata-modules/ai/ai-settings-form/enums/settings-form-ai-form-type.enum';
import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';
import { INDEX_SETTINGS_FORM_AI_CONFIG } from 'src/engine/metadata-modules/index-metadata/constants/index-settings-form-ai-config.constant';
import { OBJECT_SETTINGS_FORM_AI_CONFIG } from 'src/engine/metadata-modules/object-metadata/constants/object-settings-form-ai-config.constant';
import { ROLE_SETTINGS_FORM_AI_CONFIG } from 'src/engine/metadata-modules/role/constants/role-settings-form-ai-config.constant';
import { SKILL_SETTINGS_FORM_AI_CONFIG } from 'src/engine/metadata-modules/skill/constants/skill-settings-form-ai-config.constant';
import { VALIDATION_RULE_SETTINGS_FORM_AI_CONFIG } from 'src/engine/metadata-modules/validation-rule/constants/validation-rule-settings-form-ai-config.constant';
import { WEBHOOK_SETTINGS_FORM_AI_CONFIG } from 'src/engine/metadata-modules/webhook/constants/webhook-settings-form-ai-config.constant';

export const SETTINGS_FORM_AI_CONFIG_BY_FORM_TYPE: Record<
  SettingsFormAiFormType,
  SettingsFormAiConfig
> = {
  [SettingsFormAiFormType.VALIDATION_RULE]:
    VALIDATION_RULE_SETTINGS_FORM_AI_CONFIG,
  [SettingsFormAiFormType.FIELD]: FIELD_SETTINGS_FORM_AI_CONFIG,
  [SettingsFormAiFormType.INDEX]: INDEX_SETTINGS_FORM_AI_CONFIG,
  [SettingsFormAiFormType.OBJECT]: OBJECT_SETTINGS_FORM_AI_CONFIG,
  [SettingsFormAiFormType.ROLE]: ROLE_SETTINGS_FORM_AI_CONFIG,
  [SettingsFormAiFormType.SKILL]: SKILL_SETTINGS_FORM_AI_CONFIG,
  [SettingsFormAiFormType.WEBHOOK]: WEBHOOK_SETTINGS_FORM_AI_CONFIG,
};
