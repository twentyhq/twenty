export type AsyncData<TData> =
  | { status: 'loading' }
  | { status: 'loaded'; data: TData }
  | { status: 'failed'; errorMessage: string; retry: () => void };
