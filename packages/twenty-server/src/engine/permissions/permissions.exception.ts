import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { CustomException } from 'src/utils/custom-exception';

export enum PermissionsExceptionCode {
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  APPLICATION_NOT_AUTHORIZED = 'APPLICATION_NOT_AUTHORIZED',
  PERMISSION_FLAG_NOT_GRANTED = 'PERMISSION_FLAG_NOT_GRANTED',
  USER_WORKSPACE_NOT_FOUND = 'USER_WORKSPACE_NOT_FOUND',
  WORKSPACE_MEMBER_NOT_FOUND = 'WORKSPACE_MEMBER_NOT_FOUND',
  ROLE_NOT_FOUND = 'ROLE_NOT_FOUND',
  CANNOT_UNASSIGN_LAST_ADMIN = 'CANNOT_UNASSIGN_LAST_ADMIN',
  CANNOT_DELETE_LAST_ADMIN_USER = 'CANNOT_DELETE_LAST_ADMIN_USER',
  CANNOT_SUSPEND_LAST_ADMIN = 'CANNOT_SUSPEND_LAST_ADMIN',
  CANNOT_SUSPEND_SELF = 'CANNOT_SUSPEND_SELF',
  CANNOT_DELETE_LAST_SERVER_ADMIN = 'CANNOT_DELETE_LAST_SERVER_ADMIN',
  UNKNOWN_OPERATION_NAME = 'UNKNOWN_OPERATION_NAME_PERMISSIONS',
  CANNOT_UPDATE_SELF_ROLE = 'CANNOT_UPDATE_SELF_ROLE',
  CANNOT_DELETE_OWN_ROLE = 'CANNOT_DELETE_OWN_ROLE',
  CANNOT_REVOKE_OWN_SETTINGS_ACCESS = 'CANNOT_REVOKE_OWN_SETTINGS_ACCESS',
  NO_ROLE_FOUND_FOR_USER_WORKSPACE = 'NO_ROLE_FOUND_FOR_USER_WORKSPACE',
  INVALID_ARG = 'INVALID_ARG_PERMISSIONS',
  ROLE_LABEL_ALREADY_EXISTS = 'ROLE_LABEL_ALREADY_EXISTS',
  DEFAULT_ROLE_NOT_FOUND = 'DEFAULT_ROLE_NOT_FOUND',
  OBJECT_METADATA_NOT_FOUND = 'OBJECT_METADATA_NOT_FOUND_PERMISSIONS',
  INVALID_SETTING = 'INVALID_SETTING_PERMISSIONS',
  ROLE_NOT_EDITABLE = 'ROLE_NOT_EDITABLE',
  CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION = 'CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION',
  RECORD_NOT_EDITABLE = 'RECORD_NOT_EDITABLE',
  DEFAULT_ROLE_CANNOT_BE_DELETED = 'DEFAULT_ROLE_CANNOT_BE_DELETED',
  MEMBER_ROLE_CANNOT_BE_DELETED = 'MEMBER_ROLE_CANNOT_BE_DELETED',
  CUSTOM_ROLES_NOT_ENTITLED = 'CUSTOM_ROLES_NOT_ENTITLED',
  CANNOT_ADD_OBJECT_PERMISSION_ON_SYSTEM_OBJECT = 'CANNOT_ADD_OBJECT_PERMISSION_ON_SYSTEM_OBJECT',
  CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT = 'CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT',
  CANNOT_GIVE_WRITING_PERMISSION_WITHOUT_READING_PERMISSION = 'CANNOT_GIVE_WRITING_PERMISSION_WITHOUT_READING_PERMISSION',
  FIELD_METADATA_NOT_FOUND = 'FIELD_METADATA_NOT_FOUND',
  ONLY_FIELD_RESTRICTION_ALLOWED = 'ONLY_FIELD_RESTRICTION_ALLOWED',
  FIELD_RESTRICTION_ONLY_ALLOWED_ON_READABLE_OBJECT = 'FIELD_RESTRICTION_ONLY_ALLOWED_ON_READABLE_OBJECT',
  FIELD_RESTRICTION_ON_UPDATE_ONLY_ALLOWED_ON_UPDATABLE_OBJECT = 'FIELD_RESTRICTION_ON_UPDATE_ONLY_ALLOWED_ON_UPDATABLE_OBJECT',
  PERMISSION_NOT_FOUND = 'PERMISSION_NOT_FOUND',
  OBJECT_PERMISSION_NOT_FOUND = 'OBJECT_PERMISSION_NOT_FOUND',
  FIELD_PERMISSION_NOT_FOUND = 'FIELD_PERMISSION_NOT_FOUND',
  EMPTY_FIELD_PERMISSION_NOT_ALLOWED = 'EMPTY_FIELD_PERMISSION_NOT_ALLOWED',
  COMPOSITE_TYPE_NOT_FOUND = 'COMPOSITE_TYPE_NOT_FOUND',
  ROLE_MUST_HAVE_AT_LEAST_ONE_TARGET = 'ROLE_MUST_HAVE_AT_LEAST_ONE_TARGET',
  ROLE_CANNOT_BE_ASSIGNED_TO_USERS = 'ROLE_CANNOT_BE_ASSIGNED_TO_USERS',
  ROLE_BELONGS_TO_ANOTHER_APPLICATION = 'ROLE_BELONGS_TO_ANOTHER_APPLICATION',
  ROLE_UNIVERSAL_IDENTIFIER_RESERVED = 'ROLE_UNIVERSAL_IDENTIFIER_RESERVED',
  MARKETPLACE_APPLICATION_ROLE_ASSIGNABILITY = 'MARKETPLACE_APPLICATION_ROLE_ASSIGNABILITY',
  MARKETPLACE_APPLICATION_ROLE_RESTRICTION = 'MARKETPLACE_APPLICATION_ROLE_RESTRICTION',
  RECORD_PERMISSION_QUERY_INVALID = 'RECORD_PERMISSION_QUERY_INVALID',
  RLS_VALIDATION_FAILED = 'RLS_VALIDATION_FAILED',
  RLS_PREDICATE_FIELD_NOT_FOUND = 'RLS_PREDICATE_FIELD_NOT_FOUND',
  RECORD_PERMISSION_QUERY_FAILED = 'RECORD_PERMISSION_QUERY_FAILED',
}

const getPermissionsExceptionUserFriendlyMessage = (
  code: PermissionsExceptionCode,
) => {
  switch (code) {
    case PermissionsExceptionCode.PERMISSION_DENIED:
      return msg`You do not have permission to perform this action.`;
    case PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED:
      return msg`Your role does not give access to this app.`;
    case PermissionsExceptionCode.PERMISSION_FLAG_NOT_GRANTED:
      return msg`Your role does not grant the permissions this action requires.`;
    case PermissionsExceptionCode.USER_WORKSPACE_NOT_FOUND:
      return msg`User workspace not found.`;
    case PermissionsExceptionCode.WORKSPACE_MEMBER_NOT_FOUND:
      return msg`Workspace member not found.`;
    case PermissionsExceptionCode.ROLE_NOT_FOUND:
      return msg`Role not found.`;
    case PermissionsExceptionCode.CANNOT_UNASSIGN_LAST_ADMIN:
      return msg`Cannot remove the last admin from the workspace.`;
    case PermissionsExceptionCode.CANNOT_DELETE_LAST_ADMIN_USER:
      return msg`Cannot delete the last admin user.`;
    case PermissionsExceptionCode.CANNOT_SUSPEND_LAST_ADMIN:
      return msg`You cannot suspend the last active admin. Make someone else an admin first.`;
    case PermissionsExceptionCode.CANNOT_SUSPEND_SELF:
      return msg`You cannot suspend yourself. Ask another admin to do it.`;
    case PermissionsExceptionCode.CANNOT_DELETE_LAST_SERVER_ADMIN:
      return msg`Cannot remove the last server admin. Grant server admin access to another user in the Admin Panel first.`;
    case PermissionsExceptionCode.UNKNOWN_OPERATION_NAME:
      return msg`Unknown operation.`;
    case PermissionsExceptionCode.CANNOT_UPDATE_SELF_ROLE:
      return msg`You cannot update your own role.`;
    case PermissionsExceptionCode.CANNOT_DELETE_OWN_ROLE:
      return msg`You cannot delete a role you are assigned to. Ask another administrator to delete it.`;
    case PermissionsExceptionCode.CANNOT_REVOKE_OWN_SETTINGS_ACCESS:
      return msg`You cannot remove settings access from your own role. Ask another administrator to make this change.`;
    case PermissionsExceptionCode.NO_ROLE_FOUND_FOR_USER_WORKSPACE:
      return msg`No role found for this user in the workspace.`;
    case PermissionsExceptionCode.INVALID_ARG:
      return msg`Invalid argument provided.`;
    case PermissionsExceptionCode.ROLE_LABEL_ALREADY_EXISTS:
      return msg`A role with this label already exists.`;
    case PermissionsExceptionCode.DEFAULT_ROLE_NOT_FOUND:
      return msg`Default role not found.`;
    case PermissionsExceptionCode.OBJECT_METADATA_NOT_FOUND:
      return msg`Object metadata not found.`;
    case PermissionsExceptionCode.INVALID_SETTING:
      return msg`Invalid permission setting.`;
    case PermissionsExceptionCode.ROLE_NOT_EDITABLE:
      return msg`This role cannot be edited.`;
    case PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION:
      return msg`The app asks for this permission, so it can't be turned off.`;
    case PermissionsExceptionCode.RECORD_NOT_EDITABLE:
      return msg`You do not have permission to change this record.`;
    case PermissionsExceptionCode.DEFAULT_ROLE_CANNOT_BE_DELETED:
      return msg`The default role cannot be deleted.`;
    case PermissionsExceptionCode.MEMBER_ROLE_CANNOT_BE_DELETED:
      return msg`The Member role cannot be deleted.`;
    case PermissionsExceptionCode.CUSTOM_ROLES_NOT_ENTITLED:
      return msg`Custom roles are part of the Organization plan.`;
    case PermissionsExceptionCode.CANNOT_ADD_OBJECT_PERMISSION_ON_SYSTEM_OBJECT:
      return msg`Cannot add permissions on system objects.`;
    case PermissionsExceptionCode.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT:
      return msg`Cannot give write permission on non-readable objects.`;
    case PermissionsExceptionCode.CANNOT_GIVE_WRITING_PERMISSION_WITHOUT_READING_PERMISSION:
      return msg`Cannot give write permission without read permission.`;
    case PermissionsExceptionCode.FIELD_METADATA_NOT_FOUND:
      return msg`Field metadata not found.`;
    case PermissionsExceptionCode.ONLY_FIELD_RESTRICTION_ALLOWED:
      return msg`Only field restrictions are allowed.`;
    case PermissionsExceptionCode.FIELD_RESTRICTION_ONLY_ALLOWED_ON_READABLE_OBJECT:
      return msg`Field restrictions only apply to readable objects.`;
    case PermissionsExceptionCode.FIELD_RESTRICTION_ON_UPDATE_ONLY_ALLOWED_ON_UPDATABLE_OBJECT:
      return msg`Update field restrictions only apply to updatable objects.`;
    case PermissionsExceptionCode.PERMISSION_NOT_FOUND:
      return msg`Permission not found.`;
    case PermissionsExceptionCode.OBJECT_PERMISSION_NOT_FOUND:
      return msg`Object permission not found.`;
    case PermissionsExceptionCode.FIELD_PERMISSION_NOT_FOUND:
      return msg`Field permission not found.`;
    case PermissionsExceptionCode.EMPTY_FIELD_PERMISSION_NOT_ALLOWED:
      return msg`Empty field permissions are not allowed.`;
    case PermissionsExceptionCode.COMPOSITE_TYPE_NOT_FOUND:
      return msg`Composite type not found.`;
    case PermissionsExceptionCode.ROLE_MUST_HAVE_AT_LEAST_ONE_TARGET:
      return msg`Role must have at least one target.`;
    case PermissionsExceptionCode.ROLE_CANNOT_BE_ASSIGNED_TO_USERS:
      return msg`This role cannot be assigned to users.`;
    case PermissionsExceptionCode.ROLE_BELONGS_TO_ANOTHER_APPLICATION:
      return msg`Cannot target a role owned by another application.`;
    case PermissionsExceptionCode.ROLE_UNIVERSAL_IDENTIFIER_RESERVED:
      return msg`This role identifier is reserved for the workspace.`;
    case PermissionsExceptionCode.MARKETPLACE_APPLICATION_ROLE_ASSIGNABILITY:
      return msg`A marketplace application role can only be assigned to agents.`;
    case PermissionsExceptionCode.MARKETPLACE_APPLICATION_ROLE_RESTRICTION:
      return msg`A marketplace application cannot declare row-level rules or field permissions.`;
    case PermissionsExceptionCode.RLS_VALIDATION_FAILED:
      return msg`Record does not satisfy security constraints.`;
    case PermissionsExceptionCode.RLS_PREDICATE_FIELD_NOT_FOUND:
      return msg`Data structure is invalid.`;
    case PermissionsExceptionCode.RECORD_PERMISSION_QUERY_INVALID:
    case PermissionsExceptionCode.RECORD_PERMISSION_QUERY_FAILED:
      return STANDARD_ERROR_MESSAGE;
    default:
      assertUnreachable(code);
  }
};

export class PermissionsException extends CustomException<PermissionsExceptionCode> {
  constructor(
    message: string,
    code: PermissionsExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ?? getPermissionsExceptionUserFriendlyMessage(code),
    });
  }
}

export enum PermissionsExceptionMessage {
  PERMISSION_DENIED = 'Entity performing the request does not have permission',
  USER_WORKSPACE_NOT_FOUND = 'User workspace not found',
  WORKSPACE_MEMBER_NOT_FOUND = 'Workspace member not found',
  ROLE_NOT_FOUND = 'Role not found',
  CANNOT_UNASSIGN_LAST_ADMIN = 'Cannot unassign admin role from last admin of the workspace',
  CANNOT_DELETE_LAST_ADMIN_USER = 'Cannot delete account: user is the unique admin of a workspace',
  CANNOT_SUSPEND_LAST_ADMIN = 'Cannot suspend the last active admin of a workspace',
  CANNOT_SUSPEND_SELF = 'Cannot suspend yourself',
  NO_ADMIN_TO_TAKE_OVER_REMOVED_MEMBER = 'No admin is left to take over the removed member',
  CANNOT_DELETE_LAST_SERVER_ADMIN = 'Cannot remove the last server admin',
  UNKNOWN_OPERATION_NAME = 'Unknown operation name, cannot determine required permission',
  CANNOT_UPDATE_SELF_ROLE = 'Cannot update self role',
  CANNOT_DELETE_OWN_ROLE = 'Cannot delete a role assigned to the acting user',
  CANNOT_REVOKE_OWN_SETTINGS_ACCESS = 'Cannot revoke settings access from the acting user role',
  NO_ROLE_FOUND_FOR_USER_WORKSPACE = 'No role found for userWorkspace',
  ROLE_LABEL_ALREADY_EXISTS = 'A role with this label already exists',
  DEFAULT_ROLE_NOT_FOUND = 'Default role not found',
  OBJECT_METADATA_NOT_FOUND = 'Object metadata not found',
  INVALID_SETTING = 'Invalid permission setting (unknown value)',
  ROLE_NOT_EDITABLE = 'Role is not editable',
  RECORD_NOT_EDITABLE = 'Record is not editable',
  DEFAULT_ROLE_CANNOT_BE_DELETED = 'Default role cannot be deleted',
  MEMBER_ROLE_CANNOT_BE_DELETED = 'Member role cannot be deleted',
  CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT = 'Cannot give update permission to non-readable object',
  CANNOT_GIVE_WRITING_PERMISSION_WITHOUT_READING_PERMISSION = 'Cannot give writing permission without reading permission',
  FIELD_METADATA_NOT_FOUND = 'Field metadata not found',
  ONLY_FIELD_RESTRICTION_ALLOWED = 'Field permission can only introduce a restriction',
  OBJECT_PERMISSION_NOT_FOUND = 'Object permission not found',
  ROLE_CANNOT_BE_ASSIGNED_TO_USERS = 'Role cannot be assigned to users',
}
