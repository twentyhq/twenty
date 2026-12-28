import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';

// The conversation is gone, or the member can no longer write in it
export const isConversationAccessLostError = (error: unknown): boolean =>
  error instanceof AuthException ||
  error instanceof PermissionsException ||
  (error instanceof AiException &&
    error.code === AiExceptionCode.THREAD_NOT_FOUND);
