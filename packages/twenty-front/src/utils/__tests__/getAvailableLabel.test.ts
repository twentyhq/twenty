import { getAvailableLabel } from '~/utils/getAvailableLabel';

describe('getAvailableLabel', () => {
  it.each([
    [[], 'Untitled agent Agent Role'],
    [['Untitled agent Agent Role'], 'Untitled agent Agent Role 2'],
    [
      ['Untitled agent Agent Role', 'Untitled agent Agent Role 2'],
      'Untitled agent Agent Role 3',
    ],
  ])(
    'picks a label nothing else uses when %j are taken',
    (takenLabels, expectedLabel) => {
      expect(
        getAvailableLabel({
          label: 'Untitled agent Agent Role',
          takenLabels,
        }),
      ).toBe(expectedLabel);
    },
  );
});
