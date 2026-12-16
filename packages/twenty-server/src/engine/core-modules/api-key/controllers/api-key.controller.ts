import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { type QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { ApiPath } from 'twenty-shared/types';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { isMetadataRestRequest } from 'src/engine/api/rest/metadata/utils/is-metadata-rest-request.util';
import { paginateMetadataRestItems } from 'src/engine/api/rest/metadata/utils/paginate-metadata-rest-items.util';
import { type AuthenticatedRequest } from 'src/engine/api/rest/types/authenticated-request.type';
import { type ApiKeyEntity } from 'src/engine/core-modules/api-key/api-key.entity';
import { CreateApiKeyInput } from 'src/engine/core-modules/api-key/dtos/create-api-key.input';
import { UpdateApiKeyBodyInput } from 'src/engine/core-modules/api-key/dtos/update-api-key-body.input';
import { ApiKeyService } from 'src/engine/core-modules/api-key/services/api-key.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { PermissionsRestApiExceptionFilter } from 'src/engine/permissions/utils/permissions-rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { API_KEY_READ_ACCESS_POLICY } from 'src/engine/core-modules/api-key/constants/api-key-read-access-policy.constant';
import { API_KEY_ROLE_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/api-key/constants/api-key-role-write-access-policy.constant';
import { API_KEY_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/api-key/constants/api-key-write-access-policy.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

// rest/apiKeys is deprecated in favor of rest/metadata/apiKeys and will be removed
@Controller([`${ApiPath.Rest}/apiKeys`, `${ApiPath.Rest}/metadata/apiKeys`])
@UseGuards(JwtAuthGuard)
@UseFilters(
  RestApiExceptionFilter,
  PermissionsRestApiExceptionFilter,
  AuthRestApiExceptionFilter,
)
export class ApiKeyController {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  @Get()
  @UseGuards(AccessPolicyGuard(API_KEY_READ_ACCESS_POLICY))
  async findAll(
    @Req() request: AuthenticatedRequest,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    const apiKeys = await this.apiKeyService.findActiveByWorkspaceId(
      workspace.id,
    );

    return isMetadataRestRequest(request)
      ? paginateMetadataRestItems({ items: apiKeys, request })
      : apiKeys;
  }

  @Get(':id')
  @UseGuards(AccessPolicyGuard(API_KEY_READ_ACCESS_POLICY))
  async findOne(
    @Param('id') id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ApiKeyEntity | null> {
    return this.apiKeyService.findById(id, workspace.id);
  }

  // Creating a key assigns it a role, so it also requires ROLES to prevent
  // binding a role above the caller's own.
  @UseGuards(AccessPolicyGuard(API_KEY_ROLE_WRITE_ACCESS_POLICY))
  @Post()
  @UsePipes(new ValidationPipe())
  async create(
    @Body() createApiKeyDto: CreateApiKeyInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ApiKeyEntity> {
    return this.apiKeyService.create({
      name: createApiKeyDto.name,
      expiresAt: new Date(createApiKeyDto.expiresAt),
      revokedAt: createApiKeyDto.revokedAt
        ? new Date(createApiKeyDto.revokedAt)
        : undefined,
      workspaceId: workspace.id,
      roleId: createApiKeyDto.roleId,
    });
  }

  @UseGuards(AccessPolicyGuard(API_KEY_WRITE_ACCESS_POLICY))
  @Patch(':id')
  @UsePipes(new ValidationPipe())
  async update(
    @Param('id') id: string,
    @Body() updateApiKeyDto: UpdateApiKeyBodyInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ApiKeyEntity | null> {
    const updateData: QueryDeepPartialEntity<ApiKeyEntity> = {};

    if (updateApiKeyDto.name !== undefined) {
      updateData.name = updateApiKeyDto.name;
    }
    if (updateApiKeyDto.expiresAt !== undefined) {
      updateData.expiresAt = new Date(updateApiKeyDto.expiresAt);
    }
    if (updateApiKeyDto.revokedAt !== undefined) {
      updateData.revokedAt = updateApiKeyDto.revokedAt
        ? new Date(updateApiKeyDto.revokedAt)
        : null;
    }

    return this.apiKeyService.update(id, workspace.id, updateData);
  }

  @UseGuards(AccessPolicyGuard(API_KEY_WRITE_ACCESS_POLICY))
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ApiKeyEntity | null> {
    return this.apiKeyService.revoke(id, workspace.id);
  }
}
