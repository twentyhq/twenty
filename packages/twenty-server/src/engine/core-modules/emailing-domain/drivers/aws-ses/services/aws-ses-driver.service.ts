import { Logger } from '@nestjs/common';

import { resolveCname } from 'node:dns/promises';
import { VerifyDomainDkimCommand } from '@aws-sdk/client-ses';
import {
  AlreadyExistsException,
  CreateEmailIdentityCommand,
  CreateTenantCommand,
  CreateTenantResourceAssociationCommand,
  DeleteConfigurationSetCommand,
  DeleteEmailIdentityCommand,
  DeleteTenantCommand,
  DeleteTenantResourceAssociationCommand,
  GetEmailIdentityCommand,
  type GetEmailIdentityCommandOutput,
  NotFoundException,
  PutEmailIdentityDkimAttributesCommand,
} from '@aws-sdk/client-sesv2';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type AwsSesDriverConfig } from 'src/engine/core-modules/emailing-domain/drivers/interfaces/driver-config.interface';
import {
  type EmailingDomainDriverInterface,
  type EmailingDomainResourceInput,
  type EmailingDomainVerificationResult,
} from 'src/engine/core-modules/emailing-domain/drivers/interfaces/emailing-domain-driver.interface';
import { type EmailingDomainSendEmailBatchRequest } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-request.type';
import { type EmailingDomainSendEmailBatchResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-result.type';
import { type EmailingDomainSendEmailRequest } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-input.type';
import { type EmailingDomainSendEmailResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-result.type';
import { getUnsubscribeBaseUrl } from 'src/engine/core-modules/emailing-domain/drivers/utils/get-unsubscribe-base-url.util';
import { type UnsubscribeContentService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-content.service';

import { AWS_SES_RESOURCE_NAME_PREFIX } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/constants/aws-ses-resource-name-prefix.constant';
import { AWS_SES_TENANT_TAG_KEY } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/constants/aws-ses-tenant-tag-key.constant';
import { buildAwsSesVerificationRecords } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/utils/build-aws-ses-verification-records.util';
import { type AwsSesClientProvider } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/providers/aws-ses-client.provider';
import { type AwsSesAccountService } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/services/aws-ses-account.service';
import { type AwsSesHandleErrorService } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/services/aws-ses-handle-error.service';
import { AwsSesRegisterDomainService } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/services/aws-ses-register-domain.service';
import { type AwsSesSendEmailService } from 'src/engine/core-modules/emailing-domain/drivers/aws-ses/services/aws-ses-send-email.service';
import {
  EmailingDomainDriverException,
  EmailingDomainDriverExceptionCode,
} from 'src/engine/core-modules/emailing-domain/drivers/exceptions/emailing-domain-driver.exception';
import { EmailingDomainStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-status.type';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { type VerificationRecord } from 'src/engine/core-modules/emailing-domain/drivers/types/verifications-record.type';
import { isMissingDnsRecordError } from 'src/engine/core-modules/emailing-domain/utils/is-missing-dns-record-error.util';

export class AwsSesDriver implements EmailingDomainDriverInterface {
  private readonly logger = new Logger(AwsSesDriver.name);

  constructor(
    private readonly config: AwsSesDriverConfig,
    private readonly awsSesClientProvider: AwsSesClientProvider,
    private readonly awsSesAccountService: AwsSesAccountService,
    private readonly awsSesHandleErrorService: AwsSesHandleErrorService,
    private readonly awsSesRegisterDomainService: AwsSesRegisterDomainService,
    private readonly awsSesSendEmailService: AwsSesSendEmailService,
    private readonly unsubscribeContentService: UnsubscribeContentService,
  ) {}

  async verifyDomain(
    input: EmailingDomainResourceInput,
  ): Promise<EmailingDomainVerificationResult> {
    try {
      this.logger.log(`Starting domain verification for: ${input.domain}`);

      const tenantName = this.buildTenantName(input.workspaceId);

      const { isVerified, status, verificationRecords } =
        await this.createOrUpdateEmailIdentity(input.domain, tenantName);

      if (isVerified) {
        await this.enableDkimSigning(input.domain);
      }

      if (status === EmailingDomainStatus.VERIFIED) {
        await this.assertProductionAccessOrThrow();
      }

      return {
        status,
        verificationRecords: this.withRecordStatus(verificationRecords, status),
      };
    } catch (error) {
      if (
        error instanceof EmailingDomainDriverException ||
        error instanceof EmailingDomainException
      ) {
        throw error;
      }

      this.logger.error(`Failed to verify domain ${input.domain}: ${error}`);
      this.awsSesHandleErrorService.handleAwsSesError(error, 'verifyDomain');
    }
  }

  async getDomainStatus(
    input: EmailingDomainResourceInput,
  ): Promise<EmailingDomainVerificationResult> {
    try {
      this.logger.log(`Getting domain status for: ${input.domain}`);

      const sesClient = this.awsSesClientProvider.getSESClient();

      const getIdentityCommand = new GetEmailIdentityCommand({
        EmailIdentity: input.domain,
      });

      const identityResponse = await sesClient.send(getIdentityCommand);

      const status = this.determineVerificationStatus(identityResponse);
      const verificationRecords = buildAwsSesVerificationRecords({
        domain: input.domain,
        dkimTokens: identityResponse.DkimAttributes?.Tokens ?? [],
        mailFromDomain: identityResponse.MailFromAttributes?.MailFromDomain,
        region: this.config.region,
      });

      if (status === EmailingDomainStatus.VERIFIED) {
        await this.assertProductionAccessOrThrow();
      }

      return {
        status,
        verificationRecords: this.withRecordStatus(verificationRecords, status),
      };
    } catch (error) {
      if (error instanceof EmailingDomainDriverException) {
        throw error;
      }

      if (error instanceof NotFoundException) {
        return {
          status: EmailingDomainStatus.FAILED,
          verificationRecords: [],
        };
      }

      this.logger.error(
        `Failed to get domain status ${input.domain}: ${error}`,
      );
      this.awsSesHandleErrorService.handleAwsSesError(error, 'getDomainStatus');
    }
  }

  async assertDomainIsAvailableOrThrow(
    input: EmailingDomainResourceInput,
  ): Promise<void> {
    const identity = await this.findEmailIdentity(input.domain).catch((error) =>
      this.awsSesHandleErrorService.handleAwsSesError(
        error,
        'assertDomainIsAvailableOrThrow',
      ),
    );

    if (isDefined(identity)) {
      this.assertIdentityCreatedForTenantOrThrow(
        identity,
        input.domain,
        this.buildTenantName(input.workspaceId),
      );
    }
  }

  async provisionWorkspace(workspaceId: string): Promise<void> {
    const tenantName = this.buildTenantName(workspaceId);

    await this.ensureTenantExists(tenantName);

    await this.awsSesRegisterDomainService.provisionWorkspaceResources(
      {
        tenantName,
        configurationSetName: this.buildConfigurationSetName(workspaceId),
      },
      this.config,
    );
  }

  async registerDomain(input: EmailingDomainResourceInput): Promise<void> {
    await this.awsSesRegisterDomainService.registerDomain(input.domain);
  }

  async retryVerification(input: EmailingDomainResourceInput): Promise<void> {
    try {
      const identity = await this.findEmailIdentity(input.domain);

      if (identity?.DkimAttributes?.Status !== 'FAILED') {
        return;
      }

      const areDkimRecordsPublished = await this.areDkimRecordsPublished({
        domain: input.domain,
        dkimTokens: identity.DkimAttributes.Tokens ?? [],
      });

      if (!areDkimRecordsPublished) {
        return;
      }

      await this.awsSesClientProvider
        .getSESv1Client()
        .send(new VerifyDomainDkimCommand({ Domain: input.domain }));

      this.logger.log(`Retried DKIM verification for domain: ${input.domain}`);
    } catch (error) {
      this.awsSesHandleErrorService.handleAwsSesError(
        error,
        'retryVerification',
      );
    }
  }

  async sendEmail(
    input: EmailingDomainSendEmailRequest,
  ): Promise<EmailingDomainSendEmailResult> {
    const unsubscribeBaseUrl = getUnsubscribeBaseUrl(
      input.emailingDomain,
      input.sendKind,
    );
    const emailToSend = this.unsubscribeContentService.addTo(
      input,
      unsubscribeBaseUrl,
    );

    return this.awsSesSendEmailService.sendEmail(emailToSend, {
      tenantName: this.buildTenantName(input.workspaceId),
      configurationSetName: this.buildConfigurationSetName(input.workspaceId),
    });
  }

  async sendEmailBatch(
    input: EmailingDomainSendEmailBatchRequest,
  ): Promise<EmailingDomainSendEmailBatchResult> {
    const unsubscribeBaseUrl = getUnsubscribeBaseUrl(
      input.emailingDomain,
      input.sendKind,
    );
    const batchToSend = this.unsubscribeContentService.addToBatch(
      input,
      unsubscribeBaseUrl,
    );

    return this.awsSesSendEmailService.sendEmailBatch(batchToSend, {
      tenantName: this.buildTenantName(input.workspaceId),
      configurationSetName: this.buildConfigurationSetName(input.workspaceId),
    });
  }

  async cleanupDomain(input: EmailingDomainResourceInput): Promise<void> {
    const sesClient = this.awsSesClientProvider.getSESClient();
    const tenantName = this.buildTenantName(input.workspaceId);
    const identityArn = `arn:aws:ses:${this.config.region}:${this.config.accountId}:identity/${input.domain}`;

    await sesClient
      .send(
        new DeleteTenantResourceAssociationCommand({
          TenantName: tenantName,
          ResourceArn: identityArn,
        }),
      )
      .catch((error) => {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      });

    const identity = await this.findEmailIdentity(input.domain);

    if (!this.isIdentityCreatedForTenant(identity, tenantName)) {
      this.logger.log(
        `Keeping SES identity ${input.domain}: it was not created for tenant ${tenantName}`,
      );

      return;
    }

    await sesClient
      .send(new DeleteEmailIdentityCommand({ EmailIdentity: input.domain }))
      .catch((error) => {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      });
  }

  async deprovisionWorkspace(workspaceId: string): Promise<void> {
    const sesClient = this.awsSesClientProvider.getSESClient();
    const tenantName = this.buildTenantName(workspaceId);
    const configurationSetName = this.buildConfigurationSetName(workspaceId);
    const configurationSetArn = `arn:aws:ses:${this.config.region}:${this.config.accountId}:configuration-set/${configurationSetName}`;

    await sesClient
      .send(
        new DeleteTenantResourceAssociationCommand({
          TenantName: tenantName,
          ResourceArn: configurationSetArn,
        }),
      )
      .catch((error) => {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      });

    await sesClient
      .send(
        new DeleteConfigurationSetCommand({
          ConfigurationSetName: configurationSetName,
        }),
      )
      .catch((error) => {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      });

    await sesClient
      .send(new DeleteTenantCommand({ TenantName: tenantName }))
      .catch((error) => {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      });
  }

  private buildTenantName(workspaceId: string): string {
    return `${AWS_SES_RESOURCE_NAME_PREFIX}-${workspaceId}`;
  }

  private buildConfigurationSetName(workspaceId: string): string {
    return `${AWS_SES_RESOURCE_NAME_PREFIX}-${workspaceId}`;
  }

  private async ensureTenantExists(tenantName: string): Promise<void> {
    const sesClient = this.awsSesClientProvider.getSESClient();

    try {
      await sesClient.send(new CreateTenantCommand({ TenantName: tenantName }));
      this.logger.log(`Created tenant: ${tenantName}`);
    } catch (error) {
      if (error instanceof AlreadyExistsException) {
        this.logger.log(`Tenant already exists: ${tenantName}`);

        return;
      }
      throw error;
    }
  }

  private async createOrUpdateEmailIdentity(
    domain: string,
    tenantName: string,
  ): Promise<{
    isVerified: boolean;
    status: EmailingDomainStatus;
    verificationRecords: VerificationRecord[];
  }> {
    const sesClient = this.awsSesClientProvider.getSESClient();

    try {
      const getIdentityCommand = new GetEmailIdentityCommand({
        EmailIdentity: domain,
      });
      const existingIdentity = await sesClient.send(getIdentityCommand);

      this.assertIdentityCreatedForTenantOrThrow(
        existingIdentity,
        domain,
        tenantName,
      );

      const isVerified = existingIdentity.VerifiedForSendingStatus === true;
      const status = this.determineVerificationStatus(existingIdentity);
      const verificationRecords = buildAwsSesVerificationRecords({
        domain,
        dkimTokens: existingIdentity.DkimAttributes?.Tokens ?? [],
        mailFromDomain: existingIdentity.MailFromAttributes?.MailFromDomain,
        region: this.config.region,
      });

      await this.associateResourceWithTenant(domain, tenantName);

      return { isVerified, status, verificationRecords };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return await this.createNewEmailIdentity(domain, tenantName);
      }
      throw error;
    }
  }

  private async findEmailIdentity(
    domain: string,
  ): Promise<GetEmailIdentityCommandOutput | null> {
    return this.awsSesClientProvider
      .getSESClient()
      .send(new GetEmailIdentityCommand({ EmailIdentity: domain }))
      .catch((error) => {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }

        return null;
      });
  }

  private assertIdentityCreatedForTenantOrThrow(
    identity: GetEmailIdentityCommandOutput,
    domain: string,
    tenantName: string,
  ): void {
    if (this.isIdentityCreatedForTenant(identity, tenantName)) {
      return;
    }

    this.logger.warn(
      `Refusing SES identity ${domain}: it was not created for tenant ${tenantName}`,
    );

    throw new EmailingDomainException(
      `SES identity ${domain} was not created for tenant ${tenantName}`,
      EmailingDomainExceptionCode.EMAILING_DOMAIN_ALREADY_REGISTERED,
    );
  }

  private isIdentityCreatedForTenant(
    identity: GetEmailIdentityCommandOutput | null,
    tenantName: string,
  ): boolean {
    return (
      identity?.Tags?.some(
        (tag) => tag.Key === AWS_SES_TENANT_TAG_KEY && tag.Value === tenantName,
      ) ?? false
    );
  }

  private async createNewEmailIdentity(
    domain: string,
    tenantName: string,
  ): Promise<{
    isVerified: boolean;
    status: EmailingDomainStatus;
    verificationRecords: VerificationRecord[];
  }> {
    const sesClient = this.awsSesClientProvider.getSESClient();

    const createCommand = new CreateEmailIdentityCommand({
      EmailIdentity: domain,
      Tags: [{ Key: AWS_SES_TENANT_TAG_KEY, Value: tenantName }],
    });

    const createResponse = await sesClient.send(createCommand);
    const dkimTokens = createResponse.DkimAttributes?.Tokens ?? [];

    await this.associateResourceWithTenant(domain, tenantName);

    const verificationRecords = buildAwsSesVerificationRecords({
      domain,
      dkimTokens,
      region: this.config.region,
    });

    return {
      isVerified: false,
      status: EmailingDomainStatus.PENDING,
      verificationRecords,
    };
  }

  private async associateResourceWithTenant(
    domain: string,
    tenantName: string,
  ): Promise<void> {
    const sesClient = this.awsSesClientProvider.getSESClient();

    try {
      await sesClient.send(
        new CreateTenantResourceAssociationCommand({
          TenantName: tenantName,
          ResourceArn: `arn:aws:ses:${this.config.region}:${this.config.accountId}:identity/${domain}`,
        }),
      );
      this.logger.log(`Associated domain ${domain} with tenant ${tenantName}`);
    } catch (error) {
      if (error instanceof AlreadyExistsException) {
        this.logger.log(
          `Domain ${domain} already associated with tenant ${tenantName}`,
        );

        return;
      }
      throw error;
    }
  }

  private async assertProductionAccessOrThrow(): Promise<void> {
    const { isProductionAccessEnabled } =
      await this.awsSesAccountService.getAccountState();

    if (isProductionAccessEnabled) {
      return;
    }

    throw new EmailingDomainDriverException(
      'AWS SES account is in the sandbox and cannot send to unverified recipients',
      EmailingDomainDriverExceptionCode.SANDBOX_ACCOUNT,
    );
  }

  private async areDkimRecordsPublished({
    domain,
    dkimTokens,
  }: {
    domain: string;
    dkimTokens: string[];
  }): Promise<boolean> {
    const dkimRecords = buildAwsSesVerificationRecords({
      domain,
      dkimTokens,
      region: this.config.region,
    }).filter((record) => record.type === 'CNAME');

    if (!isNonEmptyArray(dkimRecords)) {
      return false;
    }

    for (const dkimRecord of dkimRecords) {
      const cnameTargets = await this.resolveCnameTargets(dkimRecord.key);

      if (!cnameTargets.includes(dkimRecord.value)) {
        return false;
      }
    }

    return true;
  }

  private async resolveCnameTargets(hostname: string): Promise<string[]> {
    try {
      const cnameTargets = await resolveCname(hostname);

      return cnameTargets.map((cnameTarget) => cnameTarget.toLowerCase());
    } catch (error) {
      if (!isMissingDnsRecordError(error)) {
        this.logger.warn(
          `Could not resolve the CNAME record of ${hostname}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }

      return [];
    }
  }

  private async enableDkimSigning(domain: string): Promise<void> {
    const sesClient = this.awsSesClientProvider.getSESClient();

    const dkimCommand = new PutEmailIdentityDkimAttributesCommand({
      EmailIdentity: domain,
      SigningEnabled: true,
    });

    await sesClient.send(dkimCommand);
    this.logger.log(`Enabled DKIM signing for domain: ${domain}`);
  }

  private determineVerificationStatus(identityResponse: {
    VerifiedForSendingStatus?: boolean;
    DkimAttributes?: {
      SigningEnabled?: boolean;
      Status?: string;
    };
  }): EmailingDomainStatus {
    const isVerified = identityResponse.VerifiedForSendingStatus === true;
    const isDkimEnabled =
      identityResponse.DkimAttributes?.SigningEnabled === true;
    const dkimStatus = identityResponse.DkimAttributes?.Status;

    if (isVerified && isDkimEnabled && dkimStatus === 'SUCCESS') {
      return EmailingDomainStatus.VERIFIED;
    }

    if (dkimStatus === 'FAILED') {
      return EmailingDomainStatus.FAILED;
    }

    return EmailingDomainStatus.PENDING;
  }

  private withRecordStatus(
    records: VerificationRecord[],
    status: EmailingDomainStatus,
  ): VerificationRecord[] {
    const recordStatus =
      status === EmailingDomainStatus.VERIFIED
        ? 'success'
        : status === EmailingDomainStatus.FAILED
          ? 'error'
          : 'pending';

    return records.map((record) => ({ ...record, status: recordStatus }));
  }
}
