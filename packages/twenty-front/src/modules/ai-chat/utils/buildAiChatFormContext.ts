import { AI_CHAT_FORM_CONTEXT_LIMITS } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatFormContext } from '@/ai-chat/types/AiChatFormContext';
import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';

export const buildAiChatFormContext = ({
  formId,
  registration: { label, resource, readFields, lastFocusedFieldName },
}: {
  formId: string;
  registration: Pick<
    AiChatFormContextRegistration,
    'label' | 'resource' | 'readFields' | 'lastFocusedFieldName'
  >;
}): AiChatFormContext | null => {
  const fields = readFields()
    .slice(0, AI_CHAT_FORM_CONTEXT_LIMITS.maxFieldsPerForm)
    .map(({ name, label: fieldLabel, value, isChanged }) => ({
      name,
      label: fieldLabel,
      value: value.slice(0, AI_CHAT_FORM_CONTEXT_LIMITS.maxValueLength),
      isChanged,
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
    ...(isDefined(resource) ? { resource } : {}),
    fields,
    ...(isLastFocusedFieldDeclared ? { lastFocusedFieldName } : {}),
  };
};
