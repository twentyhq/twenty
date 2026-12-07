import { FRONT_COMPONENT_SHARED_RUNTIME_GLOBAL_KEY } from '@/remote/shared-runtime/constants/FrontComponentSharedRuntimeGlobalKey';
import { type FrontComponentSharedRuntimeApi } from '@/remote/shared-runtime/types/FrontComponentSharedRuntimeApi';

type SharedDependenciesNamespace = Record<string, unknown>;

const ACTIVATING_EVENT_TYPES = [
  'pointerdown',
  'pointerover',
  'focusin',
  'keydown',
];

const namespaceById = new Map<string, SharedDependenciesNamespace>();
const loadPromiseBySource = new Map<
  string,
  Promise<{ namespaceId: string; exportNames: string[] }>
>();
const surfaceWindows = new Set<Window>();
let activeSurfaceWindow: Window | null = null;

const nativeBodyDescriptor = Object.getOwnPropertyDescriptor(
  Document.prototype,
  'body',
);

Object.defineProperty(document, 'body', {
  configurable: true,
  get: () =>
    activeSurfaceWindow?.document.body ??
    nativeBodyDescriptor?.get?.call(document),
});

const sharedRuntimeApi: FrontComponentSharedRuntimeApi = {
  loadSharedDependencies: (source) => {
    const cachedLoadPromise = loadPromiseBySource.get(source);

    if (cachedLoadPromise !== undefined) {
      return cachedLoadPromise;
    }

    const namespaceId = `shared-dependencies-${loadPromiseBySource.size}`;
    const moduleBlobUrl = URL.createObjectURL(
      new Blob([source], { type: 'text/javascript' }),
    );

    const loadPromise = import(/* @vite-ignore */ moduleBlobUrl).then(
      (namespace: SharedDependenciesNamespace) => {
        namespaceById.set(namespaceId, namespace);

        return { namespaceId, exportNames: Object.keys(namespace) };
      },
    );

    loadPromiseBySource.set(source, loadPromise);

    return loadPromise;
  },
  getSharedDependencies: (namespaceId) => {
    const namespace = namespaceById.get(namespaceId);

    if (namespace === undefined) {
      throw new Error(`Shared dependencies ${namespaceId} are not loaded`);
    }

    return namespace;
  },
  registerSurface: (surfaceWindow) => {
    surfaceWindows.add(surfaceWindow);
    activeSurfaceWindow ??= surfaceWindow;

    for (const eventType of ACTIVATING_EVENT_TYPES) {
      surfaceWindow.addEventListener(
        eventType,
        () => {
          activeSurfaceWindow = surfaceWindow;
        },
        { capture: true, passive: true },
      );
    }
  },
  unregisterSurface: (surfaceWindow) => {
    surfaceWindows.delete(surfaceWindow);

    if (activeSurfaceWindow === surfaceWindow) {
      activeSurfaceWindow = surfaceWindows.values().next().value ?? null;
    }
  },
};

(window as unknown as Record<string, unknown>)[
  FRONT_COMPONENT_SHARED_RUNTIME_GLOBAL_KEY
] = sharedRuntimeApi;
