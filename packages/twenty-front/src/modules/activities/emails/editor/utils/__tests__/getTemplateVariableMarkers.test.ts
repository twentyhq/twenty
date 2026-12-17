import { getTemplateVariableMarkers } from '@/activities/emails/editor/utils/getTemplateVariableMarkers';

const TEMPLATE_VARIABLES = [{ name: 'name.firstName' }, { name: 'fullName' }];

describe('getTemplateVariableMarkers', () => {
  it('marks nothing when every variable is known and well formed', () => {
    expect(
      getTemplateVariableMarkers({
        html: '<p>Hi {{name.firstName | default: "there"}}, {{ fullName }}</p>',
        templateVariables: TEMPLATE_VARIABLES,
      }),
    ).toEqual([]);
  });

  it('marks a variable that is not available', () => {
    expect(
      getTemplateVariableMarkers({
        html: '<p>\n<style>{{name.lastNamex}}</style>',
        templateVariables: TEMPLATE_VARIABLES,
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
        templateVariables: TEMPLATE_VARIABLES,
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
