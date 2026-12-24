import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

import { CALLER_CARD_TITLE } from 'src/constants/caller-card-title.constant';
import { OPPORTUNITY_OBJECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AircallApiService } from 'src/logic-functions/services/aircall-api.service';
import { AircallPersonMatchingService } from 'src/logic-functions/services/aircall-person-matching.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type AircallInsightCardLine } from 'src/logic-functions/types/aircall-insight-card-line.type';
import { type CallerDeal } from 'src/logic-functions/types/caller-deal.type';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildCallerCardLines } from 'src/logic-functions/utils/build-caller-card-lines.util';
import { findSelectOptionLabel } from 'src/logic-functions/utils/find-select-option-label.util';

const WON_STAGE = 'CUSTOMER';
const RECENT_DEALS_COUNT = 20;

export type AircallCallerCardOutcome = 'CARD_SENT' | 'SKIPPED_HIDDEN_NUMBER';

export class AircallCallerCardService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly metadataApiClient = new MetadataApiClient();
  private readonly personMatchingService = new AircallPersonMatchingService();

  constructor(
    private readonly aircallApiService: Pick<
      AircallApiService,
      'sendInsightCardOrThrow'
    >,
  ) {}

  async sendCardOrThrow({
    id,
    externalNumber,
  }: Pick<
    AircallCall,
    'id' | 'externalNumber'
  >): Promise<AircallCallerCardOutcome> {
    if (!isDefined(externalNumber)) {
      return 'SKIPPED_HIDDEN_NUMBER';
    }

    const person =
      await this.personMatchingService.findPersonByPhoneOrThrow(externalNumber);

    await this.aircallApiService.sendInsightCardOrThrow({
      callId: id,
      lines: isDefined(person)
        ? await this.buildPersonLinesOrThrow(person)
        : [
            { type: 'title', text: CALLER_CARD_TITLE },
            { type: 'shortText', label: 'Number', text: externalNumber },
            { type: 'shortText', label: 'Name', text: 'Not found in Twenty' },
          ],
    });

    return 'CARD_SENT';
  }

  private async buildPersonLinesOrThrow(
    person: MatchedPerson,
  ): Promise<AircallInsightCardLine[]> {
    const [{ companyName, deal }, { workspaceBaseUrl, stageOptions }] =
      await Promise.all([
        this.findCompanyNameAndOpenDealOrThrow(person),
        this.findWorkspaceDetailsOrThrow(),
      ]);

    return buildCallerCardLines({
      person,
      companyName,
      deal:
        isDefined(deal) && isDefined(deal.stage)
          ? {
              ...deal,
              stage:
                findSelectOptionLabel({
                  options: stageOptions,
                  value: deal.stage,
                }) ?? deal.stage,
            }
          : deal,
      workspaceBaseUrl,
    });
  }

  private async findCompanyNameAndOpenDealOrThrow({
    id,
    companyId,
  }: Pick<MatchedPerson, 'id' | 'companyId'>): Promise<{
    companyName: string | null;
    deal: CallerDeal | null;
  }> {
    const { companies, opportunities } = await this.coreApiClient.query({
      ...(isDefined(companyId) && {
        companies: {
          __args: { filter: { id: { eq: companyId } }, first: 1 },
          edges: { node: { name: true } },
        },
      }),
      opportunities: {
        __args: {
          filter: { pointOfContactId: { eq: id } },
          orderBy: [{ updatedAt: 'DescNullsLast' }],
          first: RECENT_DEALS_COUNT,
        },
        edges: { node: { id: true, name: true, stage: true } },
      },
    });

    if (!isDefined(opportunities)) {
      throw new AircallCallSyncError({
        message: 'Opportunities query returned no connection',
      });
    }

    // Filtered here because the query fails in a workspace that removed this stage
    const deal = opportunities.edges
      .map(({ node }: { node: CallerDeal }) => node)
      .find(({ stage }: Pick<CallerDeal, 'stage'>) => stage !== WON_STAGE);

    return {
      companyName: companies?.edges[0]?.node.name ?? null,
      deal: deal ?? null,
    };
  }

  private async findWorkspaceDetailsOrThrow(): Promise<{
    workspaceBaseUrl: string | undefined;
    stageOptions: unknown;
  }> {
    const { currentWorkspace, objects } = await this.metadataApiClient.query({
      currentWorkspace: {
        workspaceUrls: { customUrl: true, subdomainUrl: true },
      },
      objects: {
        __args: {
          filter: {
            universalIdentifier: {
              eq: OPPORTUNITY_OBJECT_UNIVERSAL_IDENTIFIER,
            },
          },
          paging: { first: 1 },
        },
        edges: { node: { fieldsList: { name: true, options: true } } },
      },
    });

    return {
      workspaceBaseUrl: [
        currentWorkspace?.workspaceUrls?.customUrl,
        currentWorkspace?.workspaceUrls?.subdomainUrl,
      ]
        .find(isNonEmptyString)
        ?.replace(/\/+$/, ''),
      stageOptions: objects.edges[0]?.node.fieldsList.find(
        ({ name }) => name === 'stage',
      )?.options,
    };
  }
}
