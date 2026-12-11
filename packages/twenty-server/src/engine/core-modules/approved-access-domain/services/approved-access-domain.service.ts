import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { SendApprovedAccessDomainValidation, renderEmail } from 'twenty-emails';
import { FileFolder, SettingsPath } from 'twenty-shared/types';
import {
  getDomainFromEmail,
  getSettingsPath,
  isDefined,
  isWorkDomain,
} from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ApprovedAccessDomainEntity } from 'src/engine/core-modules/approved-access-domain/approved-access-domain.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import {
  ApprovedAccessDomainException,
  ApprovedAccessDomainExceptionCode,
} from 'src/engine/core-modules/approved-access-domain/approved-access-domain.exception';
import { approvedAccessDomainValidator } from 'src/engine/core-modules/approved-access-domain/approved-access-domain.validate';
import { APPROVED_ACCESS_DOMAIN_VALIDATION_EMAIL_THROTTLE } from 'src/engine/core-modules/approved-access-domain/constants/approved-access-domain-validation-email-throttle.constant';
import { buildApprovedAccessDomainValidationEmailThrottleKey } from 'src/engine/core-modules/approved-access-domain/utils/build-approved-access-domain-validation-email-throttle-key.util';
import { type ApprovedAccessDomainJwtPayload } from 'src/engine/core-modules/auth/types/approved-access-domain-jwt-payload.type';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { EmailService } from 'src/engine/core-modules/email/email.service';
import { EnterprisePlanService } from 'src/engine/core-modules/enterprise/services/enterprise-plan.service';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { decodeJwtHeader } from 'src/engine/core-modules/jwt/utils/decode-jwt-header.util';
import { isAsymmetricJwtHeader } from 'src/engine/core-modules/jwt/utils/is-asymmetric-jwt-header.util';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { ThrottlerException } from 'src/engine/core-modules/throttler/throttler.exception';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { truncateFullName } from 'src/engine/core-modules/user/utils/truncate-full-name.util';
import { truncateWorkspaceDisplayName } from 'src/engine/core-modules/workspace/utils/truncate-workspace-display-name.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

const APPROVED_ACCESS_DOMAIN_TOKEN_EXPIRES_IN = '7d';

@Injectable()
export class ApprovedAccessDomainService {
  private readonly logger = new Logger(ApprovedAccessDomainService.name);

  constructor(
    @InjectWorkspaceScopedRepository(ApprovedAccessDomainEntity)
    private readonly approvedAccessDomainRepository: WorkspaceScopedRepository<ApprovedAccessDomainEntity>,
    // Cross-workspace lookups for token validation and SSO discovery.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(ApprovedAccessDomainEntity)
    private readonly approvedAccessDomainRepositoryUnscoped: Repository<ApprovedAccessDomainEntity>,
    private readonly emailService: EmailService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly fileUrlService: FileUrlService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly jwtWrapperService: JwtWrapperService,
    private readonly i18nService: I18nService,
    private readonly throttlerService: ThrottlerService,
    private readonly enterprisePlanService: EnterprisePlanService,
  ) {}

  async sendApprovedAccessDomainValidationEmail(
    sender: WorkspaceMemberWorkspaceEntity,
    to: string,
    workspace: WorkspaceEntity,
    approvedAccessDomain: ApprovedAccessDomainEntity,
  ) {
    if (approvedAccessDomain.isValidated) {
      throw new ApprovedAccessDomainException(
        'Approved access domain has already been validated',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_ALREADY_VERIFIED,
        {
          userFriendlyMessage: msg`Approved access domain has already been validated`,
        },
      );
    }

    if (getDomainFromEmail(to) !== approvedAccessDomain.domain) {
      throw new ApprovedAccessDomainException(
        'Approved access domain does not match email domain',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_DOES_NOT_MATCH_DOMAIN_EMAIL,
        {
          userFriendlyMessage: msg`Approved access domain does not match email domain`,
        },
      );
    }

    const link = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
      pathname: getSettingsPath(SettingsPath.WorkspaceMembersPage),
      searchParams: {
        wtdId: approvedAccessDomain.id,
        validationToken: await this.mintValidationToken({
          approvedAccessDomain,
          workspaceId: workspace.id,
        }),
      },
      hash: 'invite',
    });

    if (!isDefined(sender.userEmail)) {
      throw new Error(`Sender ${sender.id} has an empty userEmail`);
    }

    const logo = isDefined(workspace.logoFileId)
      ? await this.fileUrlService.signFileByIdUrl({
          fileId: workspace.logoFileId,
          workspaceId: workspace.id,
          fileFolder: FileFolder.CorePicture,
        })
      : undefined;

    const senderName = truncateFullName(sender.name);

    const emailTemplate = SendApprovedAccessDomainValidation({
      link: link.toString(),
      workspace: {
        name: truncateWorkspaceDisplayName(workspace.displayName),
        logo,
      },
      domain: approvedAccessDomain.domain,
      sender: {
        email: sender.userEmail,
        firstName: senderName.firstName,
        lastName: senderName.lastName,
      },
      serverUrl: this.twentyConfigService.get('SERVER_URL'),
      locale: sender.locale,
    });
    const html = await renderEmail(emailTemplate);
    const text = await renderEmail(emailTemplate, {
      plainText: true,
    });

    const i18n = this.i18nService.getI18nInstance(sender.locale);

    await this.emailService.send({
      from: {
        name: `${senderName.firstName} ${senderName.lastName} (via Twenty)`,
        address: this.twentyConfigService.get('EMAIL_FROM_ADDRESS'),
      },
      replyTo: sender.userEmail,
      to,
      subject: i18n._(msg`Approve your access domain`),
      text,
      html,
    });
  }

  private async mintValidationToken({
    approvedAccessDomain,
    workspaceId,
  }: {
    approvedAccessDomain: ApprovedAccessDomainEntity;
    workspaceId: string;
  }): Promise<string> {
    return this.jwtWrapperService.signAsyncOrThrow(
      {
        sub: approvedAccessDomain.id,
        type: JwtTokenTypeEnum.APPROVED_ACCESS_DOMAIN,
        workspaceId,
        approvedAccessDomainId: approvedAccessDomain.id,
        domain: approvedAccessDomain.domain,
      },
      { expiresIn: APPROVED_ACCESS_DOMAIN_TOKEN_EXPIRES_IN },
    );
  }

  private async verifyValidationTokenOrThrow(
    validationToken: string,
  ): Promise<ApprovedAccessDomainJwtPayload> {
    if (!isAsymmetricJwtHeader(decodeJwtHeader(validationToken))) {
      throw new ApprovedAccessDomainException(
        'Invalid approved access domain validation token',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_VALIDATION_TOKEN_INVALID,
      );
    }

    let payload: ApprovedAccessDomainJwtPayload;

    try {
      payload = (await this.jwtWrapperService.verifyJwtToken(
        validationToken,
      )) as ApprovedAccessDomainJwtPayload;
    } catch (error) {
      this.logger.warn(
        `Rejected approved-access-domain validation token: ${
          error instanceof Error ? error.message : 'unknown reason'
        }`,
      );

      throw new ApprovedAccessDomainException(
        'Invalid approved access domain validation token',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_VALIDATION_TOKEN_INVALID,
      );
    }

    if (payload.type !== JwtTokenTypeEnum.APPROVED_ACCESS_DOMAIN) {
      throw new ApprovedAccessDomainException(
        'Invalid approved access domain validation token',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_VALIDATION_TOKEN_INVALID,
      );
    }

    return payload;
  }

  async validateApprovedAccessDomain({
    validationToken,
    approvedAccessDomainId,
  }: {
    validationToken: string;
    approvedAccessDomainId: string;
  }) {
    const payload = await this.verifyValidationTokenOrThrow(validationToken);

    if (payload.approvedAccessDomainId !== approvedAccessDomainId) {
      throw new ApprovedAccessDomainException(
        'Invalid approved access domain validation token',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_VALIDATION_TOKEN_INVALID,
      );
    }

    const approvedAccessDomain =
      await this.approvedAccessDomainRepositoryUnscoped.findOneBy({
        id: approvedAccessDomainId,
      });

    approvedAccessDomainValidator.assertIsDefinedOrThrow(approvedAccessDomain);

    if (
      payload.domain !== approvedAccessDomain.domain ||
      payload.workspaceId !== approvedAccessDomain.workspaceId
    ) {
      throw new ApprovedAccessDomainException(
        'Invalid approved access domain validation token',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_VALIDATION_TOKEN_INVALID,
      );
    }

    if (approvedAccessDomain.isValidated) {
      throw new ApprovedAccessDomainException(
        'Approved access domain has already been validated',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_ALREADY_VALIDATED,
        {
          userFriendlyMessage: msg`Approved access domain has already been validated`,
        },
      );
    }

    await this.approvedAccessDomainRepository.update(
      approvedAccessDomain.workspaceId,
      { id: approvedAccessDomain.id },
      { isValidated: true },
    );

    return { ...approvedAccessDomain, isValidated: true };
  }

  async createApprovedAccessDomain(
    domain: string,
    inWorkspace: WorkspaceEntity,
    fromWorkspaceMember: WorkspaceMemberWorkspaceEntity,
    emailToValidateDomain: string,
  ): Promise<ApprovedAccessDomainEntity> {
    if (!isWorkDomain(domain)) {
      throw new ApprovedAccessDomainException(
        'Approved access domain must be a company domain',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_MUST_BE_A_COMPANY_DOMAIN,
      );
    }

    const existing = await this.approvedAccessDomainRepository.findOne(
      inWorkspace.id,
      { where: { domain } },
    );

    if (existing) {
      throw new ApprovedAccessDomainException(
        'Approved access domain already registered.',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_ALREADY_REGISTERED,
        {
          userFriendlyMessage: msg`Approved access domain already registered.`,
        },
      );
    }

    await this.throttleValidationEmailSendingOrThrow(inWorkspace.id);

    const approvedAccessDomain =
      await this.approvedAccessDomainRepository.insertAndReturnOne(
        inWorkspace.id,
        { domain },
      );

    await this.sendApprovedAccessDomainValidationEmail(
      fromWorkspaceMember,
      emailToValidateDomain,
      inWorkspace,
      approvedAccessDomain,
    );

    return approvedAccessDomain;
  }

  private async throttleValidationEmailSendingOrThrow(workspaceId: string) {
    const isSelfHostedEnterprise =
      this.enterprisePlanService.isValid() &&
      !this.twentyConfigService.isBillingEnabled();

    if (isSelfHostedEnterprise) {
      return;
    }

    try {
      await this.throttlerService.tokenBucketThrottleOrThrow(
        buildApprovedAccessDomainValidationEmailThrottleKey(workspaceId),
        1,
        APPROVED_ACCESS_DOMAIN_VALIDATION_EMAIL_THROTTLE.limit,
        APPROVED_ACCESS_DOMAIN_VALIDATION_EMAIL_THROTTLE.ttlInMs,
      );
    } catch (error) {
      if (!(error instanceof ThrottlerException)) {
        throw error;
      }

      throw new ApprovedAccessDomainException(
        'Approved access domain validation email rate limit exceeded',
        ApprovedAccessDomainExceptionCode.APPROVED_ACCESS_DOMAIN_RATE_LIMIT_EXCEEDED,
      );
    }
  }

  async deleteApprovedAccessDomain(
    workspace: WorkspaceEntity,
    approvedAccessDomainId: string,
  ) {
    const approvedAccessDomain =
      await this.approvedAccessDomainRepository.findOne(workspace.id, {
        where: { id: approvedAccessDomainId },
      });

    approvedAccessDomainValidator.assertIsDefinedOrThrow(approvedAccessDomain);

    await this.approvedAccessDomainRepository.delete(workspace.id, {
      id: approvedAccessDomain.id,
    });
  }

  async getApprovedAccessDomains(workspace: WorkspaceEntity) {
    return this.approvedAccessDomainRepository.find(workspace.id);
  }

  async findValidatedApprovedAccessDomainWithWorkspacesAndSsoIdentityProvidersDomain(
    domain: string,
  ) {
    return this.approvedAccessDomainRepositoryUnscoped.find({
      relations: [
        'workspace',
        'workspace.workspaceSsoIdentityProviders',
        'workspace.approvedAccessDomains',
      ],
      where: {
        domain,
        isValidated: true,
      },
    });
  }
}
