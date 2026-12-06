import { type GraphColorRegistry } from '@ui/components/charts/internal/types/GraphColorRegistry';
import { type GraphColorScheme } from '@ui/components/charts/internal/types/GraphColorScheme';
import { isDefined } from '@ui/utilities/utils/isDefined';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

export const getColorSchemeByIndex = (
  registry: GraphColorRegistry,
  index: number,
): GraphColorScheme => {
  const schemes = Object.values(registry);
  const scheme = schemes[index % schemes.length];

  if (!isDefined(scheme)) {
    throw new Error(doNotTranslate('Graph color registry is empty'));
  }

  return scheme;
};
