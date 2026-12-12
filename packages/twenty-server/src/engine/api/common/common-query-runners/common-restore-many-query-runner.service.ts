import { Injectable } from '@nestjs/common';

import { CommonFilteredMutationManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-filtered-mutation-many-query-runner.service';
import { type CommonBaseQueryRunnerContext } from 'src/engine/api/common/types/common-base-query-runner-context.type';
import {
  type CommonInput,
  CommonQueryNames,
  type DeleteManyQueryArgs,
  type DestroyManyQueryArgs,
  type RestoreManyQueryArgs,
} from 'src/engine/api/common/types/common-query-args.type';

@Injectable()
export class CommonRestoreManyQueryRunnerService extends CommonFilteredMutationManyQueryRunnerService {
  protected readonly operationName = CommonQueryNames.RESTORE_MANY;
  protected readonly mutationKind = 'restore';

  // Active rows matching the filter are left alone: restoring them would report them as restored
  async computeArgs(
    args: CommonInput<
      DeleteManyQueryArgs | DestroyManyQueryArgs | RestoreManyQueryArgs
    >,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ) {
    return super.computeArgs(
      {
        ...args,
        filter: { and: [args.filter, { deletedAt: { is: 'NOT_NULL' } }] },
      },
      queryRunnerContext,
    );
  }
}
