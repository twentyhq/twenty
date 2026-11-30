import { RestApiClient } from 'twenty-client-sdk/rest';
import { enqueueSnackbar, t } from 'twenty-sdk/front-component';

import { LINKEDIN_ENRICH_PEOPLE_ROUTE_PATH } from 'src/constants/linkedin-enrich-people-route-path.constant';
import { buildLinkedinPeopleEnrichmentSnackbar } from 'src/front-components/utils/build-linkedin-people-enrichment-snackbar.util';
import { type LinkedinEnrichPeopleRouteResponse } from 'src/types/linkedin-enrich-people-route-response.type';

export const requestLinkedinPeopleEnrichment = async ({
  personIds,
}: {
  personIds: string[];
}): Promise<void> => {
  if (personIds.length === 0) {
    return;
  }

  try {
    const response =
      await new RestApiClient().post<LinkedinEnrichPeopleRouteResponse>(
        `/s${LINKEDIN_ENRICH_PEOPLE_ROUTE_PATH}`,
        { personIds },
      );

    await enqueueSnackbar(buildLinkedinPeopleEnrichmentSnackbar(response));
  } catch {
    await enqueueSnackbar({
      message: t('LinkedIn enrichment failed.'),
      variant: 'error',
    });
  }
};
