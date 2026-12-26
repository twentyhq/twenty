export type RoleInputProblems = {
  problems: string[];
  report: (path: string, problem: string) => void;
  reportRepeated: (path: string, names: string[]) => void;
};

// Collects instead of throwing, so one call tells everything there is to fix
export const createRoleInputProblems = (): RoleInputProblems => {
  const problems: string[] = [];
  const report = (path: string, problem: string) => {
    problems.push(`${path}: ${problem}`);
  };

  return {
    problems,
    report,
    reportRepeated: (path, names) => {
      new Set(
        names.filter((name, index) => names.indexOf(name) !== index),
      ).forEach((name) => report(path, `"${name}" is listed twice.`));
    },
  };
};
