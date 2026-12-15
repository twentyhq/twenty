import { msg } from '@lingui/core/macro';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { getNonToOneJoinAliases } from 'src/engine/api/common/utils/get-non-to-one-join-aliases.util';
import { type WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';

export const assertNoToManyJoinsOrThrow = (
  queryBuilder: Pick<WorkspaceSelectQueryBuilder, 'getJoinAliases'>,
) => {
  const nonToOneJoinAliases = getNonToOneJoinAliases(queryBuilder);

  if (nonToOneJoinAliases.length === 0) {
    return;
  }

  throw new CommonQueryRunnerException(
    `Cannot filter or order through ${nonToOneJoinAliases.join(', ')}: only to-one relations are supported`,
    CommonQueryRunnerExceptionCode.INVALID_QUERY_INPUT,
    {
      userFriendlyMessage: msg`Filtering or ordering through this relation is not supported.`,
    },
  );
};
