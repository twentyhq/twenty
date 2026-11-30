export type AiChatFormContextField = {
  name: string;
  label: string;
  value: string;
  isChanged: boolean;
};

export type AiChatFormContext = {
  label: string;
  fields: AiChatFormContextField[];
  lastFocusedFieldName?: string;
};
