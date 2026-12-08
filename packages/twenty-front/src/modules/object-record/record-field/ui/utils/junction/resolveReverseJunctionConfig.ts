import { type JunctionObjectMetadataItem } from '@/object-record/record-field/ui/utils/junction/types/JunctionObjectMetadataItem';
import { resolveReverseJunctionConfig as sharedResolveReverseJunctionConfig } from 'twenty-shared/utils';

const resolve = sharedResolveReverseJunctionConfig<JunctionObjectMetadataItem>;

export const resolveReverseJunctionConfig = ({
  objectMetadataItems,
  ...args
}: Omit<Parameters<typeof resolve>[0], 'findObject'> & {
  objectMetadataItems: JunctionObjectMetadataItem[];
}) =>
  resolve({
    ...args,
    findObject: (id) => objectMetadataItems.find((object) => object.id === id),
  });
