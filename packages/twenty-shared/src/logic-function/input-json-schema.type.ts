import { type InputSelectOptionsSource } from '@/workflow/types/InputSelectOptionsSource';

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
    | 'records';
  description?: string;
  format?: string;
  enum?: unknown[];
  optionsSource?: InputSelectOptionsSource;
  items?: InputJsonSchema;
  properties?: Record<string, InputJsonSchema>;
  required?: string[];
  additionalProperties?: boolean | InputJsonSchema;
  minimum?: number;
  maximum?: number;
  multiline?: boolean;
  label?: string;
  objectUniversalIdentifier?: string;
  optionsLogicFunctionUniversalIdentifier?: string;
};
