export type MicrosoftGraphBatchResponse<TBody> = {
  responses: {
    id: string;
    status: number;
    headers?: Record<string, string>;
    body?: TBody;
  }[];
};
