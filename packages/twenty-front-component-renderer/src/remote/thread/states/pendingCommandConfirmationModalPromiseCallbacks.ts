import { type CommandConfirmationModalPromiseCallbacks } from '@/remote/thread/types/CommandConfirmationModalPromiseCallbacks';

export const pendingCommandConfirmationModalPromiseCallbacks: {
  current: CommandConfirmationModalPromiseCallbacks | null;
} = { current: null };
