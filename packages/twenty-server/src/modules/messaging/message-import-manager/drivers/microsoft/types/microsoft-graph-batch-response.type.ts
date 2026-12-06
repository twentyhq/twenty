export type MicrosoftGraphBatchResponse<TBody> = {
  responses: {
    id: string;
    status: number;
    headers?: { 'Retry-After'?: string };
    body?: TBody;
  }[];
};
