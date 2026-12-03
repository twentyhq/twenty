import { Question, QuestionSet } from 'nest-commander';
import { isNonEmptyString } from 'twenty-shared/utils';

@QuestionSet({
  name: 'confirm',
})
export class ConfirmationQuestion {
  @Question({
    type: 'confirm',
    name: 'confirmation',
    message:
      "You are about to delete data from database. Are you sure to continue? Consider the '--dry-run' option first",
  })
  parseConfirm(val: string): boolean {
    return isNonEmptyString(val);
  }
}
