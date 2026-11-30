import { type extractLinkedinEnrichPersonIds } from 'src/logic-functions/utils/extract-linkedin-enrich-person-ids.util';

export type LinkedinEnrichPeopleInput = {
  people?: Parameters<typeof extractLinkedinEnrichPersonIds>[0];
};
