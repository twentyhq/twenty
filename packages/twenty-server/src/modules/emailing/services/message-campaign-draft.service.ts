import { Injectable } from '@nestjs/common';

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
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CampaignVariableService } from 'src/modules/emailing/services/campaign-variable.service';
import { MessageCampaignWorkspaceEntity } from 'src/modules/emailing/standard-objects/message-campaign.workspace-entity';
import { collectCampaignVariableNamesOrThrow } from 'src/modules/emailing/utils/collect-campaign-variable-names-or-throw.util';
import { collectCampaignVariableNamesFromStringOrThrow } from 'src/modules/emailing/utils/collect-campaign-variable-names-from-string-or-throw.util';

export type SaveDraftCampaignArgs = {
  workspaceId: string;
  authContext: WorkspaceAuthContext;
  campaignId?: string;
  name?: string;
  subject?: string;
  body?: unknown;
};

export type SaveDraftCampaignResult = {
  campaignId: string;
  campaignName: string;
  created: boolean;
  blockCount?: number;
  variablesUsed: string[];
};

export type DuplicatedCampaign = {
  id: string;
  name: string;
  status: MessageCampaignStatus;
};

const DEFAULT_CAMPAIGN_NAME = 'Untitled campaign';

// A role-scoped read validates every selected column, so reading the whole row would refuse over fields never copied
const DUPLICATED_CAMPAIGN_COLUMNS: (keyof MessageCampaignWorkspaceEntity)[] = [
  'name',
  'subject',
  'bodyTemplate',
  'fromAddress',
  'listId',
  'unsubscribeTopicId',
];

@Injectable()
export class MessageCampaignDraftService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly campaignVariableService: CampaignVariableService,
    private readonly actorFromAuthContextService: ActorFromAuthContextService,
  ) {}

  // Statistics and schedule stay behind: the copy is a fresh draft of the same email
  async duplicateAsDraft({
    authContext,
    campaignId,
  }: {
    authContext: WorkspaceAuthContext;
    campaignId: string;
  }): Promise<DuplicatedCampaign> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const campaignRepository = this.workspaceOrmManager.getRepository(
        MessageCampaignWorkspaceEntity,
      );

      const campaign = await campaignRepository.findOne({
        where: { id: campaignId },
        select: DUPLICATED_CAMPAIGN_COLUMNS,
      });

      if (!isDefined(campaign)) {
        throw new EmailingDomainException(
          `Campaign ${campaignId} not found`,
          EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_FOUND,
        );
      }

      const duplicatedCampaign: DuplicatedCampaign = {
        id: v4(),
        name: appendCopySuffix(campaign.name),
        status: MessageCampaignStatus.DRAFT,
      };

      const [duplicatedCampaignWithActor] =
        await this.actorFromAuthContextService.injectActorFieldsOnCreate({
          records: [
            {
              ...duplicatedCampaign,
              subject: campaign.subject,
              bodyTemplate: campaign.bodyTemplate,
              fromAddress: campaign.fromAddress,
              listId: campaign.listId,
              unsubscribeTopicId: campaign.unsubscribeTopicId,
            },
          ],
          objectMetadataNameSingular: 'messageCampaign',
          authContext,
        });

      await campaignRepository.insert(duplicatedCampaignWithActor);

      return duplicatedCampaign;
    }, authContext);
  }

  async saveDraft({
    workspaceId,
    authContext,
    campaignId,
    name,
    subject,
    body,
  }: SaveDraftCampaignArgs): Promise<SaveDraftCampaignResult> {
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

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const campaignRepository = await this.workspaceOrmManager.getRepository(
        MessageCampaignWorkspaceEntity,
      );

      if (!isDefined(campaignId)) {
        const createdCampaignId = v4();
        const campaignName = name ?? DEFAULT_CAMPAIGN_NAME;

        await campaignRepository.insert({
          id: createdCampaignId,
          name: campaignName,
          status: MessageCampaignStatus.DRAFT,
          ...(isDefined(subject) && { subject }),
          ...(isDefined(stampedDocument) && {
            bodyTemplate: JSON.stringify(stampedDocument),
          }),
        });

        return {
          campaignId: createdCampaignId,
          campaignName,
          created: true,
          blockCount: stampedDocument?.content?.length,
          variablesUsed,
        };
      }

      if (!isDefined(name) && !isDefined(subject) && !isDefined(body)) {
        throw new EmailingDomainException(
          'Nothing to update: provide a name, subject or body',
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
        {
          ...(isDefined(name) && { name }),
          ...(isDefined(subject) && { subject }),
          ...(isDefined(stampedDocument) && {
            bodyTemplate: JSON.stringify(stampedDocument),
          }),
        },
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
    }, authContext);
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
