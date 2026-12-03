import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { type ObjectPermissionQuestion } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-question.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';

export const getEffectiveObjectPermission = (
  question: ObjectPermissionQuestion,
): boolean =>
  getDeclaredObjectPermission(question) ??
  question.permissions.role[
    ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION[question.action]
  ];
