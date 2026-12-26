import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { CALLER_CARD_TITLE } from 'src/constants/caller-card-title.constant';
import { type AircallInsightCardLine } from 'src/logic-functions/types/aircall-insight-card-line.type';
import { type CallerDeal } from 'src/logic-functions/types/caller-deal.type';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';

export const buildCallerCardLines = ({
  person,
  companyName,
  deal,
  workspaceBaseUrl,
}: {
  person: Pick<MatchedPerson, 'id' | 'name' | 'companyId'>;
  companyName: string | null;
  deal: Pick<CallerDeal, 'id' | 'name' | 'stage'> | null;
  workspaceBaseUrl: string | undefined;
}): AircallInsightCardLine[] => {
  const buildLink = (recordPath: string): string | undefined =>
    isDefined(workspaceBaseUrl)
      ? `${workspaceBaseUrl}/object/${recordPath}`
      : undefined;
  const personLink = buildLink(`person/${person.id}`);

  const fields = [
    { label: 'Name', text: person.name, link: personLink },
    {
      label: 'Company',
      text: companyName,
      link: buildLink(`company/${person.companyId}`),
    },
    ...(isDefined(deal)
      ? [
          {
            label: 'Deal',
            text: deal.name,
            link: buildLink(`opportunity/${deal.id}`),
          },
          { label: 'Stage', text: deal.stage },
        ]
      : []),
  ];

  return [
    { type: 'title', text: CALLER_CARD_TITLE, link: personLink },
    ...fields.flatMap(({ text, ...field }): AircallInsightCardLine[] =>
      isNonEmptyString(text) ? [{ type: 'shortText', text, ...field }] : [],
    ),
  ];
};
