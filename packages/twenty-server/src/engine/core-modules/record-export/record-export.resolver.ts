import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Context, Subscription } from '@nestjs/graphql';

import { type Request } from 'express';
import { PermissionFlagType } from 'twenty-shared/constants';

import { workspaceQueryRunnerGraphqlApiExceptionHandler } from 'src/engine/api/graphql/workspace-query-runner/utils/workspace-query-runner-graphql-api-exception-handler.util';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { CreateRecordExportInput } from 'src/engine/core-modules/record-export/dtos/create-record-export.input';
import { ExportQueryResultsInput } from 'src/engine/core-modules/record-export/dtos/export-query-results.input';
import { RecordExportDTO } from 'src/engine/core-modules/record-export/dtos/record-export.dto';
import { RecordExportExceptionFilter } from 'src/engine/core-modules/record-export/record-export-exception-filter';
import { RecordExportWorkspaceService } from 'src/engine/core-modules/record-export/services/record-export.workspace-service';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@MetadataResolver()
@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: true,
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
    },
    requiredPermissionFlags: [PermissionFlagType.EXPORT_CSV],
  }),
)
@UsePipes(ResolverValidationPipe)
@UseFilters(
  PreventNestToAutoLogGraphqlErrorsFilter,
  RecordExportExceptionFilter,
)
export class RecordExportResolver {
  constructor(
    private readonly recordExportWorkspaceService: RecordExportWorkspaceService,
  ) {}

  @Subscription(() => RecordExportDTO, {
    resolve: (payload: RecordExportDTO) => payload,
    deprecationReason:
      'Use exportQueryResults, which exports the fields a findMany query selects, including fields of related records.',
  })
  async exportRecords(
    @Args('input') input: CreateRecordExportInput,
    @Context() context: { req: Request },
  ): Promise<AsyncIterableIterator<RecordExportDTO>> {
    return this.stream({ parameters: input, request: context.req });
  }

  @Subscription(() => RecordExportDTO, {
    resolve: (payload: RecordExportDTO) => payload,
  })
  async exportQueryResults(
    @Args('input') input: ExportQueryResultsInput,
    @Context() context: { req: Request },
  ): Promise<AsyncIterableIterator<RecordExportDTO>> {
    return this.stream({ parameters: input, request: context.req });
  }

  // The first page is read before the stream starts, so query runner errors surface here
  private async stream({
    parameters,
    request,
  }: {
    parameters: CreateRecordExportInput | ExportQueryResultsInput;
    request: Request;
  }): Promise<AsyncIterableIterator<RecordExportDTO>> {
    try {
      return await this.recordExportWorkspaceService.stream({
        parameters,
        authContext: getWorkspaceAuthContext(),
        requestTokenHash:
          this.recordExportWorkspaceService.getRequestTokenHashOrThrow(request),
      });
    } catch (error) {
      return workspaceQueryRunnerGraphqlApiExceptionHandler(error);
    }
  }
}
