import { StandardObjectNameSingular } from 'twenty-shared/types';
import { ViewSortDirection } from '~/generated-metadata/graphql';

type NewViewDefaultSort = {
  fieldName: string;
  direction: ViewSortDirection;
};

export const NEW_VIEW_DEFAULT_SORTS_BY_OBJECT_NAME_SINGULAR: Partial<
  Record<string, NewViewDefaultSort[]>
> = {
  [StandardObjectNameSingular.AgentChatThread]: [
    { fieldName: 'lastActivityAt', direction: ViewSortDirection.DESC },
  ],
};
