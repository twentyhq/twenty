import { LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-attachment-deadline-margin-milliseconds.constant';
import { LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS } from 'src/constants/linkedin-enrich-people-timeout-seconds.constant';

export const getLinkedinEnrichPeopleDeadline = (): number =>
  Date.now() +
  LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS * 1000 -
  LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
