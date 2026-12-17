import { msg } from '@lingui/core/macro';
import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { isRecordFilterEmpty } from 'src/engine/api/common/common-query-runners/utils/is-record-filter-empty.util';
import { DEFAULT_ID_ORDER_BY_TIEBREAKER } from 'src/engine/api/common/constants/default-id-order-by-tiebreaker.constant';
import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { hasValidInboxThreadFilterShape } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-valid-inbox-thread-filter-shape.util';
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
    processBatch,
  }: {
    authContext: UserWorkspaceAuthContext;
    filter: Partial<ObjectRecordFilter>;
    processBatch: (threadIds: string[]) => Promise<number>;
  }): Promise<number> {
    if (
      !hasValidInboxThreadFilterShape(filter) ||
      isRecordFilterEmpty(filter)
    ) {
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
    const batchSize = Math.min(
      MAX_THREAD_BATCH_SIZE,
      this.twentyConfigService.get('MUTATION_MAXIMUM_AFFECTED_RECORDS'),
    );

    let after: string | undefined;
    let skippedCount = 0;

    while (true) {
      const {
        results: { records, pageInfo },
      } = await this.commonFindManyRunner.execute(
        {
          filter,
          first: batchSize,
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
        return skippedCount;
      }

      after = nextCursor;
    }
  }
}
