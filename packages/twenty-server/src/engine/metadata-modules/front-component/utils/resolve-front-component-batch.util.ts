import { isDefined } from 'twenty-shared/utils';

import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';

export const resolveFrontComponentBatch = ({
  frontComponents,
  loadVariables,
}: {
  frontComponents: (FrontComponentDTO | null)[];
  loadVariables?: (applicationId: string) => Promise<Record<string, string>>;
}) => {
  const variablesByApplicationId = new Map<
    string,
    Promise<Record<string, string>>
  >();

  return frontComponents.map(async (frontComponent) => {
    if (!isDefined(frontComponent) || !isDefined(loadVariables)) {
      return frontComponent;
    }

    const { applicationId } = frontComponent;
    const variables =
      variablesByApplicationId.get(applicationId) ??
      loadVariables(applicationId);

    variablesByApplicationId.set(applicationId, variables);

    return { ...frontComponent, applicationVariables: await variables };
  });
};
