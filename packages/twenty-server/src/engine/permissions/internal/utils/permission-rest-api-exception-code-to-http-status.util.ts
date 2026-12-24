import { assertUnreachable } from 'twenty-shared/utils';

import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';

export const permissionRestApiExceptionCodeToHttpStatus = (
  code: PermissionsExceptionCode,
): number => {
  switch (code) {
    case PermissionsExceptionCode.PERMISSION_DENIED:
    case PermissionsExceptionCode.NO_AUTHENTICATION_CONTEXT:
    case PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED:
    case PermissionsExceptionCode.PERMISSION_FLAG_NOT_GRANTED:
    case PermissionsExceptionCode.ROLE_LABEL_ALREADY_EXISTS:
    case PermissionsExceptionCode.CANNOT_UNASSIGN_LAST_ADMIN:
    case PermissionsExceptionCode.CANNOT_UPDATE_SELF_ROLE:
    case PermissionsExceptionCode.CANNOT_DELETE_OWN_ROLE:
    case PermissionsExceptionCode.CANNOT_REVOKE_OWN_SETTINGS_ACCESS:
    case PermissionsExceptionCode.CANNOT_DELETE_LAST_ADMIN_USER:
    case PermissionsExceptionCode.CANNOT_DELETE_LAST_SERVER_ADMIN:
    case PermissionsExceptionCode.ROLE_NOT_EDITABLE:
    case PermissionsExceptionCode.RECORD_NOT_EDITABLE:
    case PermissionsExceptionCode.DEFAULT_ROLE_CANNOT_BE_DELETED:
    case PermissionsExceptionCode.MEMBER_ROLE_CANNOT_BE_DELETED:
    case PermissionsExceptionCode.CUSTOM_ROLES_NOT_ENTITLED:
    case PermissionsExceptionCode.CANNOT_ADD_OBJECT_PERMISSION_ON_SYSTEM_OBJECT:
      return 403;
    case PermissionsExceptionCode.INVALID_ARG:
    case PermissionsExceptionCode.INVALID_SETTING:
    case PermissionsExceptionCode.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT:
    case PermissionsExceptionCode.CANNOT_GIVE_WRITING_PERMISSION_WITHOUT_READING_PERMISSION:
    case PermissionsExceptionCode.ONLY_FIELD_RESTRICTION_ALLOWED:
    case PermissionsExceptionCode.FIELD_RESTRICTION_ONLY_ALLOWED_ON_READABLE_OBJECT:
    case PermissionsExceptionCode.FIELD_RESTRICTION_ON_UPDATE_ONLY_ALLOWED_ON_UPDATABLE_OBJECT:
    case PermissionsExceptionCode.EMPTY_FIELD_PERMISSION_NOT_ALLOWED:
    case PermissionsExceptionCode.ROLE_MUST_HAVE_AT_LEAST_ONE_TARGET:
    case PermissionsExceptionCode.ROLE_CANNOT_BE_ASSIGNED_TO_USERS:
    case PermissionsExceptionCode.ROLE_UNIVERSAL_IDENTIFIER_RESERVED:
    case PermissionsExceptionCode.MARKETPLACE_APPLICATION_ROLE_ASSIGNABILITY:
    case PermissionsExceptionCode.MARKETPLACE_APPLICATION_ROLE_RESTRICTION:
      return 400;
    case PermissionsExceptionCode.ROLE_NOT_FOUND:
    case PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND:
    case PermissionsExceptionCode.FIELD_METADATA_NOT_FOUND:
    case PermissionsExceptionCode.FIELD_PERMISSION_NOT_FOUND:
    case PermissionsExceptionCode.PERMISSION_NOT_FOUND:
    case PermissionsExceptionCode.WORKSPACE_MEMBER_NOT_FOUND:
      return 404;
    case PermissionsExceptionCode.UPSERT_FIELD_PERMISSION_FAILED:
    case PermissionsExceptionCode.DEFAULT_ROLE_NOT_FOUND:
    case PermissionsExceptionCode.WORKSPACE_ID_ROLE_USER_WORKSPACE_MISMATCH:
    case PermissionsExceptionCode.TOO_MANY_ADMIN_CANDIDATES:
    case PermissionsExceptionCode.USER_WORKSPACE_ALREADY_HAS_ROLE:
    case PermissionsExceptionCode.ADMIN_ROLE_NOT_FOUND:
    case PermissionsExceptionCode.UNKNOWN_OPERATION_NAME:
    case PermissionsExceptionCode.UNKNOWN_REQUIRED_PERMISSION:
    case PermissionsExceptionCode.NO_ROLE_FOUND_FOR_USER_WORKSPACE:
    case PermissionsExceptionCode.NO_PERMISSIONS_FOUND_IN_DATASOURCE:
    case PermissionsExceptionCode.METHOD_NOT_ALLOWED:
    case PermissionsExceptionCode.RAW_SQL_NOT_ALLOWED:
    case PermissionsExceptionCode.OBJECT_PERMISSION_NOT_FOUND:
    case PermissionsExceptionCode.API_KEY_ROLE_NOT_FOUND:
    case PermissionsExceptionCode.JOIN_COLUMN_NAME_REQUIRED:
    case PermissionsExceptionCode.COMPOSITE_TYPE_NOT_FOUND:
    case PermissionsExceptionCode.USER_WORKSPACE_NOT_FOUND:
    case PermissionsExceptionCode.APPLICATION_ROLE_NOT_FOUND:
    case PermissionsExceptionCode.ROLE_BELONGS_TO_ANOTHER_APPLICATION:
    case PermissionsExceptionCode.RECORD_PERMISSION_QUERY_FAILED:
    case PermissionsExceptionCode.RLS_PREDICATE_FIELD_NOT_FOUND:
      return 500;
    case PermissionsExceptionCode.RECORD_PERMISSION_QUERY_INVALID:
    case PermissionsExceptionCode.RLS_VALIDATION_FAILED:
      return 400;
    default:
      return assertUnreachable(code);
  }
};
