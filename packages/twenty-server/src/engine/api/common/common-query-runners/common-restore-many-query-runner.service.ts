import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { CommonFilteredMutationManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-filtered-mutation-many-query-runner.service';
import { isRecordFilterEmpty } from 'src/engine/api/common/common-query-runners/utils/is-record-filter-empty.util';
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

  // Active rows matching the filter are left alone: restoring them would report them as restored.
  // An empty filter stays empty so the bulk-mutation guard still rejects it.
  async computeArgs(
    args: CommonInput<
      DeleteManyQueryArgs | DestroyManyQueryArgs | RestoreManyQueryArgs
    >,
    queryRunnerContext: CommonBaseQueryRunnerContext,
  ) {
    if (!isDefined(args.filter) || isRecordFilterEmpty(args.filter)) {
      return super.computeArgs(args, queryRunnerContext);
    }

    return super.computeArgs(
      {
        ...args,
        filter: { and: [args.filter, { deletedAt: { is: 'NOT_NULL' } }] },
      },
      queryRunnerContext,
    );
  }
}
