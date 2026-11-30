import { type CurrentWorkspace } from './CurrentWorkspace';

export type SessionState =
  | { status: 'restoring' }
  | { status: 'signed-out'; errorMessage: string | null }
  | { status: 'connecting' }
  | { status: 'signed-in'; workspace: CurrentWorkspace };
