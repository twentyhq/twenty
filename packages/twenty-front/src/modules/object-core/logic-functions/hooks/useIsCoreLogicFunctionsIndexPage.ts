import { matchPath, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const useIsCoreLogicFunctionsIndexPage = () => {
  const location = useLocation();

  return isDefined(
    matchPath(AppPath.LogicFunctionIndexPage, location.pathname),
  );
};
