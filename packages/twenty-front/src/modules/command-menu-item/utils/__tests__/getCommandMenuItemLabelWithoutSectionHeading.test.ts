import { getCommandMenuItemLabelWithoutSectionHeading } from '@/command-menu-item/utils/getCommandMenuItemLabelWithoutSectionHeading';

const OBJECT_METADATA_ITEMS = [
  { id: 'person-id', labelSingular: '人', labelPlural: '人' },
];

describe('getCommandMenuItemLabelWithoutSectionHeading', () => {
  it('should use the plural label of the object a Go to command opens, whatever the word order of its label', () => {
    expect(
      getCommandMenuItemLabelWithoutSectionHeading({
        section: 'GO_TO',
        sectionHeading: '移動先',
        commandMenuItem: {
          label: '人に移動',
          navigationTargetObjectMetadataId: 'person-id',
        },
        objectMetadataItems: OBJECT_METADATA_ITEMS,
      }),
    ).toBe('人');
  });

  it('should drop the heading from a Go to command that opens no object', () => {
    expect(
      getCommandMenuItemLabelWithoutSectionHeading({
        section: 'GO_TO',
        sectionHeading: 'Go to',
        commandMenuItem: { label: 'Go to Settings' },
        objectMetadataItems: OBJECT_METADATA_ITEMS,
      }),
    ).toBe('Settings');
  });
});
