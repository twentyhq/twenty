import { Injectable } from '@nestjs/common';

import { createHmac, timingSafeEqual } from 'crypto';

import { isDefined } from 'twenty-shared/utils';

import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-module-token-period-ms.constant';

const TOKEN_PATTERN = /^(\d+)\.([\w-]+)$/;

// A deterministic token, unlike a JWT, keeps module URLs stable for a whole period, so hosts can cache them
@Injectable()
export class FrontComponentMcpAppModuleTokenService {
  constructor(private readonly jwtWrapperService: JwtWrapperService) {}

  createToken({
    workspaceId,
    frontComponentId,
  }: {
    workspaceId: string;
    frontComponentId: string;
  }): string {
    const period = this.getCurrentPeriod();

    return `${period}.${this.sign({ workspaceId, frontComponentId, period })}`;
  }

  isTokenValid({
    workspaceId,
    frontComponentId,
    token,
  }: {
    workspaceId: string;
    frontComponentId: string;
    token: string;
  }): boolean {
    const match = TOKEN_PATTERN.exec(token);

    if (!isDefined(match)) {
      return false;
    }

    const [, periodText, signature] = match;
    const period = Number(periodText);
    const currentPeriod = this.getCurrentPeriod();

    if (period !== currentPeriod && period !== currentPeriod - 1) {
      return false;
    }

    const signatureBuffer = Buffer.from(signature);
    const expectedSignatureBuffer = Buffer.from(
      this.sign({ workspaceId, frontComponentId, period }),
    );

    return (
      signatureBuffer.length === expectedSignatureBuffer.length &&
      timingSafeEqual(signatureBuffer, expectedSignatureBuffer)
    );
  }

  private getCurrentPeriod(): number {
    return Math.floor(
      Date.now() / FRONT_COMPONENT_MCP_APP_MODULE_TOKEN_PERIOD_MS,
    );
  }

  private sign({
    workspaceId,
    frontComponentId,
    period,
  }: {
    workspaceId: string;
    frontComponentId: string;
    period: number;
  }): string {
    const key = this.jwtWrapperService.generateAppSecret(
      JwtTokenTypeEnum.FRONT_COMPONENT_MODULE_TOKEN,
      workspaceId,
    );

    return createHmac('sha256', key)
      .update(`${frontComponentId}:${period}`)
      .digest('base64url');
  }
}
