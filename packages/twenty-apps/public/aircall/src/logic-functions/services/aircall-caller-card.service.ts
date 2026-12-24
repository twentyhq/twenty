import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { enqueueJobs } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { CALLER_CARD_TITLE } from 'src/constants/caller-card-title.constant';
import {
  AIRCALL_SEND_CALLER_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  OPPORTUNITY_OBJECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { AircallPersonMatchingService } from 'src/logic-functions/services/aircall-person-matching.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type AircallCallerCardJob } from 'src/logic-functions/types/aircall-caller-card-job.type';
import { type AircallInsightCardLine } from 'src/logic-functions/types/aircall-insight-card-line.type';
import { type CallerDeal } from 'src/logic-functions/types/caller-deal.type';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildCallerCardLines } from 'src/logic-functions/utils/build-caller-card-lines.util';
import { findSelectOptionLabel } from 'src/logic-functions/utils/find-select-option-label.util';

const WON_STAGE = 'CUSTOMER';

export type AircallCallerCardOutcome = 'CARD_QUEUED' | 'SKIPPED_HIDDEN_NUMBER';

export class AircallCallerCardService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly metadataApiClient = new MetadataApiClient();
  private readonly personMatchingService = new AircallPersonMatchingService();

  async queueCardOrThrow({
    call: { id, externalNumber },
    connectedAccountId,
  }: {
    call: Pick<AircallCall, 'id' | 'externalNumber'>;
    connectedAccountId: string;
  }): Promise<AircallCallerCardOutcome> {
    if (!isDefined(externalNumber)) {
      return 'SKIPPED_HIDDEN_NUMBER';
    }

    const person =
      await this.personMatchingService.findPersonByPhoneOrThrow(externalNumber);

    const payload: AircallCallerCardJob = {
      connectedAccountId,
      aircallCallId: id,
      lines: isDefined(person)
        ? await this.buildPersonLinesOrThrow(person)
        : [
            { type: 'title', text: CALLER_CARD_TITLE },
            { type: 'shortText', label: 'Number', text: externalNumber },
            { type: 'shortText', label: 'Name', text: 'Not found in Twenty' },
          ],
    };

    // Stops copies that Aircall delivers at once; the job itself stops a copy that comes after the queue dropped this id
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        AIRCALL_SEND_CALLER_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload, jobId: `aircall-caller-card-${id}` }],
    });

    return 'CARD_QUEUED';
  }

  private async buildPersonLinesOrThrow(
    person: MatchedPerson,
  ): Promise<AircallInsightCardLine[]> {
    const { workspaceBaseUrl, stageOptions } =
      await this.findWorkspaceDetailsOrThrow();
    const { companyName, deal } = await this.findCompanyNameAndOpenDealOrThrow({
      person,
      stageOptions,
    });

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
    person: { id, companyId },
    stageOptions,
  }: {
    person: Pick<MatchedPerson, 'id' | 'companyId'>;
    stageOptions: unknown;
  }): Promise<{
    companyName: string | null;
    deal: CallerDeal | null;
  }> {
    // Filtering on a stage that the workspace removed makes the query fail
    const hasWonStage = isDefined(
      findSelectOptionLabel({ options: stageOptions, value: WON_STAGE }),
    );

    const { companies, opportunities } = await this.coreApiClient.query({
      ...(isDefined(companyId) && {
        companies: {
          __args: { filter: { id: { eq: companyId } }, first: 1 },
          edges: { node: { name: true } },
        },
      }),
      opportunities: {
        __args: {
          filter: {
            pointOfContactId: { eq: id },
            ...(hasWonStage && { stage: { neq: WON_STAGE } }),
          },
          orderBy: [{ updatedAt: 'DescNullsLast' }],
          first: 1,
        },
        edges: { node: { id: true, name: true, stage: true } },
      },
    });

    if (!isDefined(opportunities)) {
      throw new AircallCallSyncError({
        message: 'Opportunities query returned no connection',
      });
    }

    return {
      companyName: companies?.edges[0]?.node.name ?? null,
      deal: opportunities.edges[0]?.node ?? null,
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
