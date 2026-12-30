import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

export const getCoreLogicFunctionLink = ({ id }: { id: string }) =>
  getAppPath(AppPath.LogicFunctionShowPage, { logicFunctionId: id });
