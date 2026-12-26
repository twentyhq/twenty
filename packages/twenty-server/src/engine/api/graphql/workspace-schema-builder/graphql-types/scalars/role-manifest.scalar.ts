import { GraphQLScalarType } from 'graphql';
import { isPlainObject } from 'twenty-shared/utils';

import { ValidationError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

const refuseInput = (): never => {
  throw new ValidationError('RoleManifest is not accepted as input');
};

export const RoleManifestScalarType = new GraphQLScalarType<
  never,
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
  parseValue: refuseInput,
  parseLiteral: refuseInput,
});
