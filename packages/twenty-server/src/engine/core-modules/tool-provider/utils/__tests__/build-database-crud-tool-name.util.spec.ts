import { buildDatabaseCrudToolName } from 'src/engine/core-modules/tool-provider/utils/build-database-crud-tool-name.util';

const SURVEY_RESULT_NAMES = {
  nameSingular: 'surveyResult',
  namePlural: 'surveyResults',
};

describe('buildDatabaseCrudToolName', () => {
  it('should name plural operations after the snake-cased plural name', () => {
    expect(
      buildDatabaseCrudToolName({
        operation: 'find_many',
        ...SURVEY_RESULT_NAMES,
      }),
    ).toBe('find_many_survey_results');
  });

  it('should name singular operations after the snake-cased singular name', () => {
    expect(
      buildDatabaseCrudToolName({
        operation: 'find_one',
        ...SURVEY_RESULT_NAMES,
      }),
    ).toBe('find_one_survey_result');
  });
});
