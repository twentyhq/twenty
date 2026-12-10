const { execFile } = require('child_process');
const { cp } = require('fs/promises');
const { join } = require('path');
const { promisify } = require('util');

const execFilePromise = promisify(execFile);
const YARN_ENGINE_RELATIVE_PATH = '.yarn/releases/yarn-4.9.2.cjs';
const INHERITED_ENVIRONMENT_VARIABLE_NAMES = [
  'PATH',
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'NO_PROXY',
  'NODE_EXTRA_CA_CERTS',
];

const getInheritedEnvironment = () =>
  Object.fromEntries(
    INHERITED_ENVIRONMENT_VARIABLE_NAMES.filter(
      (name) => process.env[name] !== undefined,
    ).map((name) => [name, process.env[name]]),
  );

const installYarnDependencies = async ({
  directory,
  yarnEngineDirectory,
  args,
  env = {},
  timeout,
}) => {
  await cp(yarnEngineDirectory, directory, { recursive: true });

  return execFilePromise(
    process.execPath,
    [join(directory, YARN_ENGINE_RELATIVE_PATH), ...args],
    {
      cwd: directory,
      env: {
        ...getInheritedEnvironment(),
        HOME: directory,
        YARN_CACHE_FOLDER: join(directory, '.yarn-cache'),
        YARN_ENABLE_GLOBAL_CACHE: 'false',
        ...env,
      },
      timeout,
    },
  );
};

module.exports = { installYarnDependencies };
