export type AiChatFormContextField = {
  name: string;
  label: string;
  value: string;
  isChanged: boolean;
};

export type AiChatFormContextResource = {
  type: string;
  id: string;
};

export type AiChatFormContext = {
  id: string;
  label: string;
  resource?: AiChatFormContextResource;
  fields: AiChatFormContextField[];
  lastFocusedFieldName?: string;
};
