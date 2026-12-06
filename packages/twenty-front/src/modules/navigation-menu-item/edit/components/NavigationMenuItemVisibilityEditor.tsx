import { ConditionalAvailabilityVisibilitySettings } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityVisibilitySettings';
import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuItemVisibilityEditorProps = {
  item: Pick<NavigationMenuItem, 'id' | 'conditionalAvailability'>;
};

export const NavigationMenuItemVisibilityEditor = ({
  item,
}: NavigationMenuItemVisibilityEditorProps) => {
  const { updateItem } = useNavigationMenuItemEditController('workspace');
  const filterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId: null,
  });

  return (
    <ConditionalAvailabilityVisibilitySettings
      instanceId={item.id}
      conditionalAvailability={item.conditionalAvailability}
      filterFields={filterFields}
      onConditionalAvailabilityChange={(conditionalAvailability) =>
        updateItem(item.id, { conditionalAvailability })
      }
    />
  );
};
