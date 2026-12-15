import { Injectable } from '@nestjs/common';

import { MESSAGE_CAMPAIGN_DUPLICATED_FIELD_NAMES } from 'twenty-shared/constants';
import { MessageCampaignStatus } from 'twenty-shared/types';
import {
  appendCopySuffix,
  EMAIL_DOCUMENT_SCHEMA_VERSION,
  CANVAS_THEME_DEFAULTS,
  type EmailDocument,
  isDefined,
  parseEmailDocument,
} from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { ActorFromAuthContextService } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CampaignImageService } from 'src/modules/emailing/services/campaign-image.service';
import { CampaignVariableService } from 'src/modules/emailing/services/campaign-variable.service';
import { MessageCampaignWorkspaceEntity } from 'src/modules/emailing/standard-objects/message-campaign.workspace-entity';
import { collectCampaignVariableNamesOrThrow } from 'src/modules/emailing/utils/collect-campaign-variable-names-or-throw.util';
import { collectCampaignVariableNamesFromStringOrThrow } from 'src/modules/emailing/utils/collect-campaign-variable-names-from-string-or-throw.util';

export type SaveDraftCampaignArgs = {
  workspaceId: string;
  authContext: WorkspaceAuthContext;
  campaignId?: string;
  copyFromCampaignId?: string;
  name?: string;
  subject?: string;
  body?: unknown;
  fromAddress?: string;
  listId?: string;
  unsubscribeTopicId?: string;
};

export type SaveDraftCampaignResult = {
  campaignId: string;
  campaignName: string;
  created: boolean;
  blockCount?: number;
  variablesUsed: string[];
};

const DEFAULT_CAMPAIGN_NAME = 'Untitled campaign';

@Injectable()
export class MessageCampaignDraftService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly campaignVariableService: CampaignVariableService,
    private readonly campaignImageService: CampaignImageService,
    private readonly actorFromAuthContextService: ActorFromAuthContextService,
  ) {}

  async saveDraft({
    workspaceId,
    authContext,
    campaignId,
    copyFromCampaignId,
    name,
    subject,
    body,
    fromAddress,
    listId,
    unsubscribeTopicId,
  }: SaveDraftCampaignArgs): Promise<SaveDraftCampaignResult> {
    if (isDefined(campaignId) && isDefined(copyFromCampaignId)) {
      throw new EmailingDomainException(
        'Pass id to edit a draft or copyFromId to copy a campaign, not both',
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    const stampedDocument = isDefined(body)
      ? this.parseAndStampDocument(body)
      : undefined;

    const variablesUsed = [
      ...new Set([
        ...(isDefined(stampedDocument)
          ? collectCampaignVariableNamesOrThrow(stampedDocument)
          : []),
        ...(isDefined(subject)
          ? collectCampaignVariableNamesFromStringOrThrow(subject)
          : []),
      ]),
    ].sort();

    if (variablesUsed.length > 0) {
      await this.campaignVariableService.assertKnownVariables(
        workspaceId,
        variablesUsed,
      );
    }

    const storedBody = isDefined(stampedDocument)
      ? await this.campaignImageService.storeImagesOrThrow({
          document: stampedDocument,
          workspaceId,
        })
      : undefined;

    const changedFields: Partial<MessageCampaignWorkspaceEntity> = {
      ...(isDefined(name) && { name }),
      ...(isDefined(subject) && { subject }),
      ...(isDefined(storedBody) && {
        bodyTemplate: JSON.stringify(storedBody.document),
      }),
      ...(isDefined(fromAddress) && {
        fromAddress: { primaryEmail: fromAddress, additionalEmails: null },
      }),
      ...(isDefined(listId) && { listId }),
      ...(isDefined(unsubscribeTopicId) && { unsubscribeTopicId }),
    };

    return this.workspaceOrmManager
      .executeInWorkspaceContext(async () => {
        const campaignRepository = this.workspaceOrmManager.getRepository(
          MessageCampaignWorkspaceEntity,
        );

        if (!isDefined(campaignId)) {
          const copiedFields = isDefined(copyFromCampaignId)
            ? await this.findCopiedFieldsOrThrow({
                campaignRepository,
                campaignId: copyFromCampaignId,
              })
            : {};

          const createdCampaign = {
            id: v4(),
            name: DEFAULT_CAMPAIGN_NAME,
            ...copiedFields,
            ...changedFields,
            status: MessageCampaignStatus.DRAFT,
          };

          const [createdCampaignWithActor] =
            await this.actorFromAuthContextService.injectActorFieldsOnCreate({
              records: [createdCampaign],
              objectMetadataNameSingular: 'messageCampaign',
              authContext,
            });

          await campaignRepository.insert(createdCampaignWithActor);

          return {
            campaignId: createdCampaign.id,
            campaignName: createdCampaign.name,
            created: true,
            blockCount: stampedDocument?.content?.length,
            variablesUsed,
          };
        }

        if (Object.keys(changedFields).length === 0) {
          throw new EmailingDomainException(
            'Nothing to update: provide a name, subject, body, fromAddress, listId or unsubscribeTopicId',
            EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
          );
        }

        const campaign = await campaignRepository.findOne({
          where: { id: campaignId },
        });

        if (!isDefined(campaign)) {
          throw new EmailingDomainException(
            `Campaign ${campaignId} not found`,
            EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_FOUND,
          );
        }

        if (campaign.status !== MessageCampaignStatus.DRAFT) {
          throw new EmailingDomainException(
            `Campaign ${campaignId} is ${campaign.status}; only draft campaigns can be edited`,
            EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
          );
        }

        const { affected } = await campaignRepository.update(
          { id: campaignId, status: MessageCampaignStatus.DRAFT },
          changedFields,
        );

        if (affected !== 1) {
          throw new EmailingDomainException(
            `Campaign ${campaignId} is no longer an editable draft`,
            EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
          );
        }

        return {
          campaignId,
          campaignName: name ?? campaign.name,
          created: false,
          blockCount: stampedDocument?.content?.length,
          variablesUsed,
        };
      }, authContext)
      .catch(async (error) => {
        if (error instanceof EmailingDomainException) {
          await this.campaignImageService.deleteCopiedImages({
            fileIds: storedBody?.copiedFileIds ?? [],
            workspaceId,
          });
        }

        throw error;
      });
  }

  private async findCopiedFieldsOrThrow({
    campaignRepository,
    campaignId,
  }: {
    campaignRepository: WorkspaceRepository<MessageCampaignWorkspaceEntity>;
    campaignId: string;
  }): Promise<Partial<MessageCampaignWorkspaceEntity>> {
    const campaign = await campaignRepository.findOne({
      where: { id: campaignId },
    });

    if (!isDefined(campaign)) {
      throw new EmailingDomainException(
        `Campaign ${campaignId} not found`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_FOUND,
      );
    }

    return {
      name: appendCopySuffix(campaign.name),
      ...Object.fromEntries(
        MESSAGE_CAMPAIGN_DUPLICATED_FIELD_NAMES.map((fieldName) => [
          fieldName,
          campaign[fieldName],
        ]),
      ),
    };
  }

  private parseAndStampDocument(body: unknown): EmailDocument {
    const parseResult = parseEmailDocument(body);

    if (!parseResult.success) {
      throw new EmailingDomainException(
        `Invalid email document: ${parseResult.error}`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    return this.stampDocumentDefaults(parseResult.document);
  }

  private stampDocumentDefaults(document: EmailDocument): EmailDocument {
    return {
      ...document,
      attrs: {
        ...document.attrs,
        schemaVersion:
          document.attrs?.schemaVersion ?? EMAIL_DOCUMENT_SCHEMA_VERSION,
        canvasTheme: isDefined(document.attrs?.canvasTheme)
          ? document.attrs.canvasTheme
          : CANVAS_THEME_DEFAULTS,
      },
    };
  }
}
