import { isDefined } from 'twenty-shared/utils';

import { setFrontComponentEnvironmentVariables } from '@/remote/environment/utils/setFrontComponentEnvironmentVariables';
import { type FrontComponentRenderContext } from '@/types/FrontComponentRenderContext';

export const setFrontComponentEnvironmentVariablesFromRenderContext = (
  renderContext: Pick<
    FrontComponentRenderContext,
    | 'apiUrl'
    | 'functionsBaseUrl'
    | 'applicationAccessToken'
    | 'applicationVariables'
  >,
): void => {
  if (isDefined(renderContext.applicationVariables)) {
    setFrontComponentEnvironmentVariables({
      applicationVariables: JSON.stringify(renderContext.applicationVariables),
    });
  }

  if (isDefined(renderContext.apiUrl)) {
    setFrontComponentEnvironmentVariables({
      TWENTY_API_URL: renderContext.apiUrl,
    });
  }

  if (isDefined(renderContext.functionsBaseUrl)) {
    setFrontComponentEnvironmentVariables({
      TWENTY_FUNCTIONS_URL: renderContext.functionsBaseUrl,
    });
  }

  if (isDefined(renderContext.applicationAccessToken)) {
    setFrontComponentEnvironmentVariables({
      TWENTY_APP_ACCESS_TOKEN: renderContext.applicationAccessToken,
    });
  }
};
