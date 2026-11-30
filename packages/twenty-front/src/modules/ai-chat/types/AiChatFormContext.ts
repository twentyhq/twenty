export type AiChatFormContextField = {
  name: string;
  label: string;
  value: string;
  isChanged: boolean;
};

export type AiChatFormContext = {
  id: string;
  label: string;
  fields: AiChatFormContextField[];
  lastFocusedFieldName?: string;
};
