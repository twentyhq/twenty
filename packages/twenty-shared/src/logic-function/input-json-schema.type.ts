export type InputJsonSchema = {
  type?:
    | 'string'
    | 'number'
    | 'boolean'
    | 'object'
    | 'array'
    | 'integer'
    | 'null'
    | 'record'
    | 'records'
    | 'connection';
  description?: string;
  format?: string;
  enum?: unknown[];
  items?: InputJsonSchema;
  properties?: Record<string, InputJsonSchema>;
  required?: string[];
  additionalProperties?: boolean | InputJsonSchema;
  minimum?: number;
  maximum?: number;
  multiline?: boolean;
  label?: string;
  objectUniversalIdentifier?: string;
  connectionProviderUniversalIdentifier?: string;
};
