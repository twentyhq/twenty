const { execFile } = require('child_process');
const { cp } = require('fs/promises');
const { join } = require('path');
const { promisify } = require('util');

const execFilePromise = promisify(execFile);
const YARN_ENGINE_RELATIVE_PATH = '.yarn/releases/yarn-4.9.2.cjs';
const CHILD_PROCESS_INHERITED_ENVIRONMENT_VARIABLE_NAMES = [
  'PATH',
  'LANG',
  'LC_ALL',
  'LC_CTYPE',
  'TZ',
  'NODE_ENV',
  'NODE_EXTRA_CA_CERTS',
  'NODE_USE_SYSTEM_CA',
  'NODE_USE_ENV_PROXY',
  'NODE_TLS_REJECT_UNAUTHORIZED',
  'SSL_CERT_FILE',
  'SSL_CERT_DIR',
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'NO_PROXY',
  'http_proxy',
  'https_proxy',
  'no_proxy',
];
const YARN_INHERITED_ENVIRONMENT_VARIABLE_NAMES = [
  ...CHILD_PROCESS_INHERITED_ENVIRONMENT_VARIABLE_NAMES,
  'LD_LIBRARY_PATH',
  'YARN_HTTP_PROXY',
  'YARN_HTTPS_PROXY',
  'YARN_HTTPS_CA_FILE_PATH',
];

const getYarnInstallEnvironment = ({
  directory,
  env = {},
  hostEnvironment = process.env,
}) => ({
  ...Object.fromEntries(
    YARN_INHERITED_ENVIRONMENT_VARIABLE_NAMES.filter(
      (name) => hostEnvironment[name] !== undefined,
    ).map((name) => [name, hostEnvironment[name]]),
  ),
  HOME: directory,
  YARN_CACHE_FOLDER: join(directory, '.yarn-cache'),
  YARN_ENABLE_GLOBAL_CACHE: 'false',
  ...env,
});

const installYarnDependencies = async ({
  directory,
  yarnEngineDirectory,
  args,
  env,
  timeout,
}) => {
  await cp(yarnEngineDirectory, directory, { recursive: true });

  return execFilePromise(
    process.execPath,
    [join(directory, YARN_ENGINE_RELATIVE_PATH), ...args],
    {
      cwd: directory,
      env: getYarnInstallEnvironment({ directory, env }),
      timeout,
    },
  );
};

module.exports = {
  CHILD_PROCESS_INHERITED_ENVIRONMENT_VARIABLE_NAMES,
  getYarnInstallEnvironment,
  installYarnDependencies,
};
