import { workerGeometryStore } from '@/polyfills/geometry/states/workerGeometryStore';
import { createMediaQueryEnvironmentSource } from '@/polyfills/media-query/utils/createMediaQueryEnvironmentSource';
import { getFrontComponentColorScheme } from '@/remote/environment/utils/getFrontComponentColorScheme';
import { subscribeToFrontComponentExecutionContextUpdates } from '@/remote/environment/utils/subscribeToFrontComponentExecutionContextUpdates';

export const mediaQueryEnvironmentSource = createMediaQueryEnvironmentSource({
  geometryStore: workerGeometryStore,
  getColorScheme: getFrontComponentColorScheme,
  subscribeToColorSchemeUpdates:
    subscribeToFrontComponentExecutionContextUpdates,
});
