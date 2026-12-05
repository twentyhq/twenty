import { Injectable } from '@nestjs/common';
import { ObjectRecord } from 'twenty-shared/types';
import { capitalize } from 'twenty-shared/utils';

import { parseFieldsRestRequest } from 'src/engine/api/rest/input-request-parsers/fields-parser-utils/parse-fields-rest-request.util';
import { type CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { pickRestResponseFields } from 'src/engine/api/rest/core/utils/pick-rest-response-fields.util';
import { CommonCreateOneQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-create-one-query-runner.service';
import { RestApiBaseHandler } from 'src/engine/api/rest/core/handlers/rest-api-base.handler';
import { parseDepthRestRequest } from 'src/engine/api/rest/input-request-parsers/depth-parser-utils/parse-depth-rest-request.util';
import { parseIncludeRestRequest } from 'src/engine/api/rest/input-request-parsers/include-parser-utils/parse-include-rest-request.util';
import { parseUpsertRestRequest } from 'src/engine/api/rest/input-request-parsers/upsert-parser-utils/parse-upsert-rest-request.util';
import { AuthenticatedRequest } from 'src/engine/api/rest/types/authenticated-request.type';
import { workspaceQueryRunnerRestApiExceptionHandler } from 'src/engine/api/rest/utils/workspace-query-runner-rest-api-exception-handler.util';

@Injectable()
export class RestApiCreateOneHandler extends RestApiBaseHandler {
  constructor(
    private readonly commonCreateOneQueryRunnerService: CommonCreateOneQueryRunnerService,
  ) {
    super();
  }

  async handle(request: AuthenticatedRequest) {
    try {
      const { data, depth, include, requestedFields, upsert } =
        this.parseRequestArgs(request);

      const {
        authContext,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatIndexMaps,
        objectIdByNameSingular,
      } = await this.buildCommonOptions(request);

      const { selectedFields } = await this.computeRecordSelectedFields({
        requestedFields,
        depth,
        include,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        authContext,
      });

      const { results: record } =
        await this.commonCreateOneQueryRunnerService.execute(
          { data, selectedFields, upsert },
          {
            authContext,
            flatObjectMetadata,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
            flatIndexMaps,
            objectIdByNameSingular,
          },
        );

      return this.formatRestResponse({
        record,
        objectNameSingular: flatObjectMetadata.nameSingular,
        selectedFields,
      });
    } catch (error) {
      return workspaceQueryRunnerRestApiExceptionHandler(error);
    }
  }

  private formatRestResponse({
    record,
    objectNameSingular,
    selectedFields,
  }: {
    record: ObjectRecord;
    objectNameSingular: string;
    selectedFields: CommonSelectedFields;
  }) {
    return {
      data: {
        [`create${capitalize(objectNameSingular)}`]: pickRestResponseFields({
          record,
          selectedFields,
        }),
      },
    };
  }

  private parseRequestArgs(request: AuthenticatedRequest) {
    return {
      requestedFields: parseFieldsRestRequest(request),
      data: request.body,
      depth: parseDepthRestRequest(request),
      include: parseIncludeRestRequest(request),
      upsert: parseUpsertRestRequest(request),
    };
  }
}
