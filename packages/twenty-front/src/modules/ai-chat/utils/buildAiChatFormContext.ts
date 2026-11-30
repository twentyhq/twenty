import { AI_CHAT_FORM_CONTEXT_LIMITS } from '@/ai-chat/constants/AiChatFormContextLimits';
import { type AiChatFormContext } from '@/ai-chat/types/AiChatFormContext';
import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';

export const buildAiChatFormContext = ({
  formId,
  registration: { label, readFields, lastFocusedFieldName },
}: {
  formId: string;
  registration: AiChatFormContextRegistration;
}): AiChatFormContext | null => {
  const fields = readFields()
    .slice(0, AI_CHAT_FORM_CONTEXT_LIMITS.maxFieldsPerForm)
    .map((field) => ({
      ...field,
      value: field.value.slice(0, AI_CHAT_FORM_CONTEXT_LIMITS.maxValueLength),
    }));
  const isLastFocusedFieldDeclared = fields.some(
    ({ name }) => name === lastFocusedFieldName,
  );

  if (
    !isLastFocusedFieldDeclared &&
    !fields.some(({ isChanged }) => isChanged)
  ) {
    return null;
  }

  return {
    id: formId,
    label,
    fields,
    ...(isLastFocusedFieldDeclared ? { lastFocusedFieldName } : {}),
  };
};
