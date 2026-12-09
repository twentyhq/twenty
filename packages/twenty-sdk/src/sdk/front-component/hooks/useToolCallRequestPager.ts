import { isDefined } from 'twenty-shared/utils';

import { frontComponentHostCommunicationApi } from '../globals/frontComponentHostCommunicationApi';
import { type FrontComponentExecutionContext } from '../types/FrontComponentExecutionContext';
import { type FrontComponentToolCallRequestPager } from '../types/FrontComponentToolCallRequestPager';
import { useFrontComponentExecutionContext } from './useFrontComponentExecutionContext';

const selectToolCallRequestPager = (
  context: FrontComponentExecutionContext,
): FrontComponentToolCallRequestPager | null =>
  context.toolCallRequestPager ?? null;

const changeToolCallRequestIndex = (index: number) => {
  const changeToolCallRequestIndexFunction =
    frontComponentHostCommunicationApi.changeToolCallRequestIndex;

  if (!isDefined(changeToolCallRequestIndexFunction)) {
    throw new Error('changeToolCallRequestIndexFunction is not set');
  }

  return changeToolCallRequestIndexFunction(index);
};

export const useToolCallRequestPager = () => {
  const toolCallRequestPager = useFrontComponentExecutionContext(
    selectToolCallRequestPager,
  );

  return isDefined(toolCallRequestPager)
    ? { ...toolCallRequestPager, onIndexChange: changeToolCallRequestIndex }
    : null;
};
