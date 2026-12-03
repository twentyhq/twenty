import { removeCommandMenuSectionHeadingPrefix } from '@/command-menu-item/utils/removeCommandMenuSectionHeadingPrefix';

describe('removeCommandMenuSectionHeadingPrefix', () => {
  it('should remove the section heading at the start of the label', () => {
    expect(
      removeCommandMenuSectionHeadingPrefix({
        label: 'Go to People',
        sectionHeading: 'Go to',
      }),
    ).toBe('People');
  });

  it('should ignore case', () => {
    expect(
      removeCommandMenuSectionHeadingPrefix({
        label: 'go to billing',
        sectionHeading: 'Go to',
      }),
    ).toBe('billing');
  });

  it('should keep a label that does not start with the heading', () => {
    expect(
      removeCommandMenuSectionHeadingPrefix({
        label: 'Open next record',
        sectionHeading: 'Go to',
      }),
    ).toBe('Open next record');
  });

  it('should keep a label that is only the heading', () => {
    expect(
      removeCommandMenuSectionHeadingPrefix({
        label: 'Go to ',
        sectionHeading: 'Go to',
      }),
    ).toBe('Go to ');
  });
});
