import { type ModelInputFile } from 'src/engine/core-modules/tool/types/model-input-file.type';

export type ToolOutput<T = object> = {
  success: boolean;
  message: string;
  error?: string;
  result?: T;
  warnings?: string[];
  status?: number;
  statusText?: string;
  headers?: Record<string, string>;
  modelInputFile?: ModelInputFile;
};
