import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

export const fallBackWhenPermissionDenied =
  <TFallback>(fallback: TFallback) =>
  (error: unknown): TFallback => {
    if (
      error instanceof PermissionsException &&
      error.code === PermissionsExceptionCode.PERMISSION_DENIED
    ) {
      return fallback;
    }

    throw error;
  };
