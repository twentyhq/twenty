import { msg } from '@lingui/core/macro';
import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { isRecordFilterEmpty } from 'src/engine/api/common/common-query-runners/utils/is-record-filter-empty.util';
import { DEFAULT_ID_ORDER_BY_TIEBREAKER } from 'src/engine/api/common/constants/default-id-order-by-tiebreaker.constant';
import { type CommonBaseQueryRunnerContext } from 'src/engine/api/common/types/common-base-query-runner-context.type';
import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

const MAX_THREAD_BATCH_SIZE = 30;

@Injectable()
export class InboxThreadFilterService {
  constructor(
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
    private readonly commonFindManyRunner: CommonFindManyQueryRunnerService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async processBatchesOrThrow({
    authContext,
    filter,
    after: firstCursor,
    processBatch,
  }: {
    authContext: UserWorkspaceAuthContext;
    filter: Partial<ObjectRecordFilter>;
    after?: string;
    processBatch: (threadIds: string[]) => Promise<number>;
  }): Promise<{ skippedCount: number; nextCursor?: string }> {
    if (isRecordFilterEmpty(filter)) {
      throw new AiException(
        doNotTranslate('A non-empty filter is required for bulk chat actions'),
        AiExceptionCode.INVALID_AGENT_INPUT,
        {
          userFriendlyMessage: msg`Select the chats you want to update and try again.`,
        },
      );
    }

    const { queryRunnerContext } = await this.commonApiContextBuilder.build({
      authContext,
      objectName: StandardObjectNameSingular.InboxThread,
    });
    const maximumThreadCount = this.twentyConfigService.get(
      'MUTATION_MAXIMUM_AFFECTED_RECORDS',
    );

    let after = firstCursor;
    let skippedCount = 0;
    let processedThreadCount = 0;

    while (true) {
      const { records, pageInfo } = await this.findThreadPageOrThrow({
        filter,
        first: Math.min(
          MAX_THREAD_BATCH_SIZE,
          maximumThreadCount - processedThreadCount,
        ),
        after,
        queryRunnerContext,
      });

      const nextCursor = pageInfo.endCursor ?? undefined;
      const canAdvance = isNonEmptyString(nextCursor) && nextCursor !== after;

      if (pageInfo.hasNextPage && !canAdvance) {
        throw new AiException(
          doNotTranslate('Unable to load the next page of chat threads'),
          AiExceptionCode.INVALID_CHAT_CHANNEL_THREAD_CURSOR,
        );
      }

      if (isNonEmptyArray(records)) {
        skippedCount += await processBatch(records.map(({ id }) => id));
      }

      if (!pageInfo.hasNextPage) {
        return { skippedCount };
      }

      processedThreadCount += records.length;

      if (processedThreadCount >= maximumThreadCount) {
        return { skippedCount, nextCursor };
      }

      after = nextCursor;
    }
  }

  private async findThreadPageOrThrow({
    filter,
    first,
    after,
    queryRunnerContext,
  }: {
    filter: Partial<ObjectRecordFilter>;
    first: number;
    after: string | undefined;
    queryRunnerContext: CommonBaseQueryRunnerContext;
  }) {
    try {
      const { results } = await this.commonFindManyRunner.execute(
        {
          filter,
          first,
          orderBy: [DEFAULT_ID_ORDER_BY_TIEBREAKER],
          after,
          selectedFields: {
            fields: { id: true },
            aggregates: [],
            relations: {},
          },
        },
        queryRunnerContext,
      );

      return results;
    } catch (error) {
      if (
        !(error instanceof CommonQueryRunnerException) ||
        error.code !== CommonQueryRunnerExceptionCode.INVALID_ARGS_FILTER
      ) {
        throw error;
      }

      throw new AiException(
        error.message,
        AiExceptionCode.INVALID_AGENT_INPUT,
        { userFriendlyMessage: error.userFriendlyMessage },
      );
    }
  }
}
