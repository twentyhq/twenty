export class WorkspaceMigrationRunnerEntityTranspilationError extends Error {
  universalIdentifier: string;
  transpilationError: Error;

  constructor({
    universalIdentifier,
    transpilationError,
  }: {
    universalIdentifier: string;
    transpilationError: Error;
  }) {
    super(transpilationError.message);

    this.universalIdentifier = universalIdentifier;
    this.transpilationError = transpilationError;
  }
}
