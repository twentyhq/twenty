import { type NavigateOptions } from 'react-router-dom';

import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';

export type AppNavigatorOptions = NavigateOptions & {
  onDestinationPageInitialization?: OnDestinationPageInitialization;
  shouldStayInPane?: boolean;
};
