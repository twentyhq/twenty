import { InjectRepository } from '@nestjs/typeorm';
import { Inject, Injectable } from '@nestjs/common';

import { type Repository } from 'typeorm';
import { addMilliseconds } from 'date-fns';
import { assertIsDefinedOrThrow, isNonEmptyArray } from 'twenty-shared/utils';
import ms from 'ms';

import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { isWorkspaceDeletionRequestPending } from 'src/engine/core-modules/workspace/utils/is-workspace-deletion-request-pending.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type ApplicationAccessTokenJwtPayload } from 'src/engine/core-modules/auth/types/application-access-token-jwt-payload.type';
import { type ApplicationRefreshTokenJwtPayload } from 'src/engine/core-modules/auth/types/application-refresh-token-jwt-payload.type';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { type AuthToken } from 'src/engine/core-modules/auth/dto/auth-token.dto';
import { WorkspaceNotFoundDefaultError } from 'src/engine/core-modules/workspace/workspace.exception';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const APPLICATION_REFRESH_TOKEN_INVALID_OR_EXPIRED_MESSAGE =
  'Application refresh token invalid or expired';

@Injectable()
export class ApplicationTokenService {
  constructor(
    @Inject(JwtWrapperService)
    private readonly jwtWrapperService: JwtWrapperService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async generateApplicationAccessToken({
    workspaceId,
    applicationId,
    userWorkspaceId,
    userId,
    agentId,
    limits,
    expiresIn,
  }: {
    workspaceId: string;
    applicationId: string;
    userWorkspaceId?: string;
    userId?: string;
    agentId?: string;
    limits?: AccessLimit[];
    expiresIn?: string;
  }): Promise<AuthToken> {
    await this.validateWorkspaceAndApplication(workspaceId, applicationId);

    return this.signApplicationToken({
      workspaceId,
      applicationId,
      userWorkspaceId,
      userId,
      agentId,
      limits,
      tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
      expiresIn:
        expiresIn ??
        this.twentyConfigService.get('APPLICATION_ACCESS_TOKEN_EXPIRES_IN'),
    });
  }

  async generateWorkspaceDeletionApplicationAccessToken({
    workspaceId,
    applicationId,
    workspaceDeletionRequestTimestamp,
  }: {
    workspaceId: string;
    applicationId: string;
    workspaceDeletionRequestTimestamp: string;
  }): Promise<AuthToken> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
      withDeleted: true,
    });

    if (
      !isWorkspaceDeletionRequestPending(
        workspace,
        workspaceDeletionRequestTimestamp,
      )
    ) {
      throw new AuthException(
        'Workspace deletion request not found',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    const application = await this.applicationRepository.findOne(workspaceId, {
      where: { id: applicationId },
    });

    assertIsDefinedOrThrow(
      application,
      new ApplicationException(
        'Application not found',
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      ),
    );

    const expiresIn = this.twentyConfigService.get(
      'APPLICATION_ACCESS_TOKEN_EXPIRES_IN',
    );

    return this.signApplicationToken({
      workspaceId,
      applicationId,
      tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
      expiresIn,
      workspaceDeletionRequestTimestamp,
    });
  }

  async generateApplicationTokenPair({
    workspaceId,
    applicationId,
    userWorkspaceId,
    userId,
    applicationAuthorizationId,
  }: {
    workspaceId: string;
    applicationId: string;
    userWorkspaceId?: string;
    userId?: string;
    applicationAuthorizationId?: string;
  }): Promise<{
    applicationAccessToken: AuthToken;
    applicationRefreshToken: AuthToken;
  }> {
    await this.validateWorkspaceAndApplication(workspaceId, applicationId);

    const accessTokenExpiresIn = this.twentyConfigService.get(
      'APPLICATION_ACCESS_TOKEN_EXPIRES_IN',
    );
    const refreshTokenExpiresIn = this.twentyConfigService.get(
      'APPLICATION_REFRESH_TOKEN_EXPIRES_IN',
    );

    const [applicationAccessToken, applicationRefreshToken] = await Promise.all(
      [
        this.signApplicationToken({
          workspaceId,
          applicationId,
          userWorkspaceId,
          userId,
          applicationAuthorizationId,
          tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
          expiresIn: accessTokenExpiresIn,
        }),
        this.signApplicationToken({
          workspaceId,
          applicationId,
          userWorkspaceId,
          userId,
          tokenType: JwtTokenTypeEnum.APPLICATION_REFRESH,
          expiresIn: refreshTokenExpiresIn,
        }),
      ],
    );

    return { applicationAccessToken, applicationRefreshToken };
  }

  async validateApplicationRefreshToken(
    refreshToken: string,
  ): Promise<ApplicationRefreshTokenJwtPayload> {
    try {
      await this.jwtWrapperService.verifyJwtToken(refreshToken);

      const payload =
        this.jwtWrapperService.decode<ApplicationRefreshTokenJwtPayload>(
          refreshToken,
          { json: true },
        );

      if (payload.type !== JwtTokenTypeEnum.APPLICATION_REFRESH) {
        throw new AuthException(
          'Expected an application refresh token',
          AuthExceptionCode.INVALID_JWT_TOKEN_TYPE,
        );
      }

      return payload;
    } catch (error) {
      if (
        error instanceof AuthException &&
        (error.code === AuthExceptionCode.UNAUTHENTICATED ||
          error.code === AuthExceptionCode.INVALID_JWT_TOKEN_TYPE)
      ) {
        throw new AuthException(
          APPLICATION_REFRESH_TOKEN_INVALID_OR_EXPIRED_MESSAGE,
          AuthExceptionCode.APPLICATION_REFRESH_TOKEN_INVALID_OR_EXPIRED,
        );
      }

      throw error;
    }
  }

  async validateApplicationRefreshTokenForSessionOrThrow({
    applicationRefreshToken,
    workspaceId,
    userId,
    userWorkspaceId,
  }: {
    applicationRefreshToken: string;
    workspaceId: string;
    userId: string;
    userWorkspaceId: string;
  }): Promise<ApplicationRefreshTokenJwtPayload> {
    const applicationRefreshTokenPayload =
      await this.validateApplicationRefreshToken(applicationRefreshToken);

    if (applicationRefreshTokenPayload.workspaceId !== workspaceId) {
      throw new ApplicationException(
        'Refresh token workspace does not match authenticated workspace',
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    const hasMismatchedUser = applicationRefreshTokenPayload.userId !== userId;
    const hasMismatchedUserWorkspace =
      applicationRefreshTokenPayload.userWorkspaceId !== userWorkspaceId;

    if (hasMismatchedUser || hasMismatchedUserWorkspace) {
      throw new ApplicationException(
        'Refresh token does not match authenticated session',
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    return applicationRefreshTokenPayload;
  }

  async validateApplicationAccessToken(
    token: string,
  ): Promise<ApplicationAccessTokenJwtPayload> {
    try {
      await this.jwtWrapperService.verifyJwtToken(token);

      const payload =
        this.jwtWrapperService.decode<ApplicationAccessTokenJwtPayload>(token, {
          json: true,
        });

      if (payload.type !== JwtTokenTypeEnum.APPLICATION_ACCESS) {
        throw new AuthException(
          'Expected an application access token',
          AuthExceptionCode.INVALID_JWT_TOKEN_TYPE,
        );
      }

      return payload;
    } catch (error) {
      if (error instanceof AuthException) {
        throw error;
      }

      throw new AuthException(
        'Invalid application access token',
        AuthExceptionCode.UNAUTHENTICATED,
      );
    }
  }

  decodeToken(token: string): (
    | ApplicationAccessTokenJwtPayload
    | ApplicationRefreshTokenJwtPayload
  ) & {
    exp?: number;
    iat?: number;
  } {
    return this.jwtWrapperService.decode(token, { json: true });
  }

  async renewApplicationTokens(payload: {
    workspaceId: string;
    applicationId: string;
    userWorkspaceId?: string;
    userId?: string;
    applicationAuthorizationId?: string;
  }): Promise<{
    applicationAccessToken: AuthToken;
    applicationRefreshToken: AuthToken;
  }> {
    return this.generateApplicationTokenPair({
      workspaceId: payload.workspaceId,
      applicationId: payload.applicationId,
      userWorkspaceId: payload.userWorkspaceId,
      userId: payload.userId,
      applicationAuthorizationId: payload.applicationAuthorizationId,
    });
  }

  private async validateWorkspaceAndApplication(
    workspaceId: string,
    applicationId: string,
  ): Promise<void> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
    });

    assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

    const application = await this.applicationRepository.findOne(workspaceId, {
      where: { id: applicationId },
    });

    assertIsDefinedOrThrow(
      application,
      new ApplicationException(
        'Application not found',
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      ),
    );
  }

  private async signApplicationToken({
    workspaceId,
    applicationId,
    userWorkspaceId,
    userId,
    agentId,
    limits,
    applicationAuthorizationId,
    tokenType,
    expiresIn,
    workspaceDeletionRequestTimestamp,
  }: {
    workspaceId: string;
    applicationId: string;
    userWorkspaceId?: string;
    userId?: string;
    agentId?: string;
    limits?: AccessLimit[];
    applicationAuthorizationId?: string;
    tokenType:
      | JwtTokenTypeEnum.APPLICATION_ACCESS
      | JwtTokenTypeEnum.APPLICATION_REFRESH;
    expiresIn: string;
    workspaceDeletionRequestTimestamp?: string;
  }): Promise<AuthToken> {
    const expiresAt = addMilliseconds(new Date().getTime(), ms(expiresIn));

    const jwtPayload:
      | ApplicationAccessTokenJwtPayload
      | ApplicationRefreshTokenJwtPayload = {
      sub: applicationId,
      applicationId,
      workspaceId,
      type: tokenType,
      ...(workspaceDeletionRequestTimestamp
        ? { workspaceDeletionRequestTimestamp }
        : {}),
      ...(userWorkspaceId ? { userWorkspaceId } : {}),
      ...(userId ? { userId } : {}),
      ...(agentId ? { agentId } : {}),
      ...(isNonEmptyArray(limits) ? { limits } : {}),
      ...(applicationAuthorizationId ? { applicationAuthorizationId } : {}),
    };

    return {
      token: await this.jwtWrapperService.signAsyncOrThrow(jwtPayload, {
        expiresIn,
      }),
      expiresAt,
    };
  }
}
