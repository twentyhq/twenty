import { computeDependencyFileChecksum } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

const LAYER_KEY_LENGTH = 12;

// Undefined when nothing is declared, so that those layers keep the name they were built under.
export const getLogicFunctionExternalDependenciesLayerKey = ({
  logicFunctionExternalDependencies,
}: Pick<FlatApplication, 'logicFunctionExternalDependencies'>):
  | string
  | undefined =>
  isDefined(logicFunctionExternalDependencies)
    ? computeDependencyFileChecksum(
        JSON.stringify([...logicFunctionExternalDependencies].sort()),
      ).slice(0, LAYER_KEY_LENGTH)
    : undefined;
