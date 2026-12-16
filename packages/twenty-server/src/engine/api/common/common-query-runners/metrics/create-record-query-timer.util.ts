import * as Sentry from '@sentry/node';
import { isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type RecordQueryBatchKind } from 'src/engine/api/common/common-query-runners/metrics/get-record-query-batch-kind.util';
import { type CommonQueryNames } from 'src/engine/api/common/types/common-query-args.type';
import { isQueryCanceledError } from 'src/engine/api/graphql/workspace-query-runner/utils/is-query-canceled-error.util';
import { RECORD_QUERY_PHASE_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/record-query-phase-duration-ms-bucket-boundaries.constant';
import { type MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { type ApiType } from 'src/engine/core-modules/usage/types/api-type.type';
import { WorkspaceQueryExecutorExceptionCode } from 'src/engine/workspace-query-executor/exceptions/workspace-query-executor.exception';

type RecordQueryPhase =
  | 'prepare'
  | 'workspace_context'
  | 'execute'
  | 'insert'
  | 'upsert'
  | 'readback'
  | 'enrich'
  | 'page'
  | 'record'
  | 'total_count'
  | 'total_count_with_aggregates'
  | 'aggregates'
  | 'relations'
  | 'relation_aggregates'
  | 'relation_ids'
  | 'relation_hydrate_one'
  | 'relation_hydrate_many';

export type RecordQueryFormulaMode =
  | 'none'
  | 'ordinary'
  | 'query_time'
  | 'stored'
  | 'mixed';

export type RecordQueryFormulaKind =
  `sort_${RecordQueryFormulaMode}_filter_${RecordQueryFormulaMode}`;

// The collector allowlists actionType. Renaming it would aggregate different record operations together.
type RecordQueryPhaseAttributes = {
  actionType: CommonQueryNames;
  channel_type: ApiType;
  phase: RecordQueryPhase;
  kind?: RecordQueryFormulaKind | RecordQueryBatchKind;
};

export type RecordQueryTimer = <TResult>(options: {
  phase: RecordQueryPhase;
  run: () => TResult | Promise<TResult>;
  kind?: RecordQueryFormulaKind | RecordQueryBatchKind;
}) => Promise<TResult>;

const getRecordQueryFailureOutcome = (error: unknown) => {
  if (!isObject(error)) {
    return 'error';
  }

  if (
    'code' in error &&
    error.code === WorkspaceQueryExecutorExceptionCode.QUERY_READ_TIMEOUT
  ) {
    return 'timeout';
  }

  if (!isQueryCanceledError(error)) {
    return 'error';
  }

  const driverError =
    'cause' in error && isObject(error.cause) ? error.cause : error;

  return 'message' in driverError &&
    driverError.message === 'canceling statement due to statement timeout'
    ? 'timeout'
    : 'canceled';
};

const runWithRecordQuerySpan = async <TResult>({
  attributes,
  run,
}: {
  attributes: RecordQueryPhaseAttributes;
  run: () => TResult | Promise<TResult>;
}): Promise<TResult> => {
  let execution: Promise<TResult> | undefined;

  try {
    if (Sentry.getActiveSpan()?.isRecording()) {
      return await Sentry.startSpan(
        {
          op: 'record.query',
          name: `${attributes.actionType} ${attributes.phase}`,
          attributes,
          onlyIfParent: true,
        },
        () => {
          execution = Promise.resolve().then(run);

          return execution;
        },
      );
    }
  } catch {
    // A tracing failure after the callback starts must not replay the query.
    if (isDefined(execution)) {
      return execution;
    }
  }

  return run();
};

export const createRecordQueryTimer =
  ({
    metricsService,
    operation,
    apiType,
  }: {
    metricsService: Pick<MetricsService, 'recordHistogram'>;
    operation: CommonQueryNames;
    apiType: ApiType | undefined;
  }): RecordQueryTimer =>
  async ({ phase, run, kind }) => {
    if (!isDefined(apiType)) {
      return run();
    }

    const attributes = {
      actionType: operation,
      channel_type: apiType,
      phase,
      ...(isDefined(kind) && { kind }),
    };
    const startedAt = performance.now();
    let outcome = 'success';

    try {
      return await runWithRecordQuerySpan({ attributes, run });
    } catch (error) {
      outcome = getRecordQueryFailureOutcome(error);

      throw error;
    } finally {
      try {
        metricsService.recordHistogram({
          key: MetricsKeys.RecordQueryPhaseDurationMs,
          value: performance.now() - startedAt,
          unit: 'ms',
          attributes: { ...attributes, outcome },
          bucketBoundaries: RECORD_QUERY_PHASE_DURATION_MS_BUCKET_BOUNDARIES,
        });
      } catch {
        // Telemetry must not replace the result or error of a record operation.
      }
    }
  };
