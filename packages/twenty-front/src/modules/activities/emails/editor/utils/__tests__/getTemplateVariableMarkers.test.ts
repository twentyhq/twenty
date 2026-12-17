import { getTemplateVariableMarkers } from '@/activities/emails/editor/utils/getTemplateVariableMarkers';

const KNOWN_VARIABLE_NAMES = new Set(['name.firstName', 'fullName']);

describe('getTemplateVariableMarkers', () => {
  it('marks nothing when every variable is known and well formed', () => {
    expect(
      getTemplateVariableMarkers({
        html: '<p>Hi {{name.firstName | default: "there"}}, {{ fullName }}</p>',
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toEqual([]);
  });

  it('marks a variable that is not available', () => {
    expect(
      getTemplateVariableMarkers({
        html: '<p>\n<style>{{name.lastNamex}}</style>',
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toMatchObject([
      {
        message: 'name.lastNamex is not an available variable.',
        startLineNumber: 2,
        startColumn: 8,
        endColumn: 26,
      },
    ]);
  });

  it('marks an unclosed variable up to the end of its line', () => {
    expect(
      getTemplateVariableMarkers({
        html: '<p>{{fullName there</p>\n<p>Bye</p>',
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toMatchObject([
      {
        message:
          'Write a variable as {{jobTitle}} or {{jobTitle | default: "there"}}.',
        startLineNumber: 1,
        startColumn: 4,
        endColumn: 24,
      },
    ]);
  });
});
