import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const getReorderedNavigationMenuTabPositions = ({
  tabs,
  fromIndex,
  toIndex,
}: {
  tabs: Pick<NavigationMenuItem, 'id' | 'position'>[];
  fromIndex: number;
  toIndex: number;
}): Map<string, number> => {
  const reorderedTabs = [...tabs];
  const [movedTab] = reorderedTabs.splice(fromIndex, 1);
  reorderedTabs.splice(toIndex, 0, movedTab);

  return new Map(
    reorderedTabs.map((tab, index) => [tab.id, tabs[index].position]),
  );
};
