import { type NavigateOptions } from 'react-router-dom';

import { type InitializeDestinationPage } from '@/app/types/InitializeDestinationPage';

export type AppNavigatorOptions = NavigateOptions & {
  initializeDestinationPage?: InitializeDestinationPage;
};
