import { defineFrontComponent } from 'twenty-sdk/define';
import { Command, useSelectedRecordIds } from 'twenty-sdk/front-component';

import { LINKEDIN_ENRICH_PEOPLE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { requestLinkedinPeopleEnrichment } from 'src/front-components/utils/request-linkedin-people-enrichment.util';

const LinkedinEnrichPeople = () => {
  const personIds = useSelectedRecordIds();

  return (
    <Command execute={() => requestLinkedinPeopleEnrichment({ personIds })} />
  );
};

export default defineFrontComponent({
  universalIdentifier:
    LINKEDIN_ENRICH_PEOPLE_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-enrich-people-effect',
  description: 'Enriches the selected people from their LinkedIn profile.',
  component: LinkedinEnrichPeople,
  isHeadless: true,
});
