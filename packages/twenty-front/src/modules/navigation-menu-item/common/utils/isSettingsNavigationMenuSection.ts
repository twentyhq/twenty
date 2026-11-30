import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const isSettingsNavigationMenuSection = (
  item: Pick<NavigationMenuItem, 'builtInSectionKey'> | undefined,
) => item?.builtInSectionKey === 'settings';
