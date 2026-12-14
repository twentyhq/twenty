import { AsyncLocalStorage } from 'async_hooks';

export type LogContext = {
  workerId: number;
};

const logContextStorage = new AsyncLocalStorage<LogContext>();

export const getLogContext = (): LogContext | undefined =>
  logContextStorage.getStore();

export const withLogContext = <T>(context: LogContext, fn: () => T): T =>
  logContextStorage.run(context, fn);
