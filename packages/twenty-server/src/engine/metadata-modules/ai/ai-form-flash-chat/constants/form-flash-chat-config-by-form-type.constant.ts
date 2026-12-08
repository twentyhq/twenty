import { FormFlashChatFormType } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/enums/form-flash-chat-form-type.enum';
import { type FormFlashChatConfig } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/types/form-flash-chat-config.type';
import { VALIDATION_RULE_FORM_FLASH_CHAT_CONFIG } from 'src/engine/metadata-modules/validation-rule/constants/validation-rule-form-flash-chat-config.constant';

export const FORM_FLASH_CHAT_CONFIG_BY_FORM_TYPE: Record<
  FormFlashChatFormType,
  FormFlashChatConfig
> = {
  [FormFlashChatFormType.VALIDATION_RULE]:
    VALIDATION_RULE_FORM_FLASH_CHAT_CONFIG,
};
