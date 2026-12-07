export const REACT_APP_SERVER_BASE_URL =
  window._env_?.REACT_APP_SERVER_BASE_URL || window.location.origin;

export const REACT_APP_FRONT_COMPONENT_SHARED_RUNTIME_ORIGIN:
  | string
  | undefined =
  import.meta.env.REACT_APP_FRONT_COMPONENT_SHARED_RUNTIME_ORIGIN || undefined;
