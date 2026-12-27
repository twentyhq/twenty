import { msg } from '@lingui/core/macro';
import { GraphQLScalarType } from 'graphql';
import {
  type RoleManifest,
  roleManifestSchema,
} from 'twenty-shared/application';
import { isPlainObject } from 'twenty-shared/utils';

import { ValidationError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

export const RoleManifestScalarType = new GraphQLScalarType<
  RoleManifest,
  Record<string, unknown>
>({
  name: 'RoleManifest',
  description: 'A role as an application manifest declares it',
  serialize(value) {
    if (!isPlainObject(value)) {
      throw new ValidationError('RoleManifest must be an object');
    }

    return value;
  },
  parseValue(value) {
    const parsedRole = roleManifestSchema.safeParse(value);

    if (!parsedRole.success) {
      throw new ValidationError(`Invalid role: ${parsedRole.error.message}`, {
        userFriendlyMessage: msg`The role could not be saved because it is invalid.`,
      });
    }

    return parsedRole.data;
  },
});
