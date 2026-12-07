type FrontComponentSharedRuntime = {
  iframe: HTMLIFrameElement;
  frameName: string;
  referenceCount: number;
};

const sharedRuntimeByKey = new Map<string, FrontComponentSharedRuntime>();

export const acquireFrontComponentSharedRuntime = ({
  sharedRuntimeOrigin,
  sharedRuntimeKey,
}: {
  sharedRuntimeOrigin: string;
  sharedRuntimeKey: string;
}): { frameName: string; release: () => void } => {
  let sharedRuntime = sharedRuntimeByKey.get(sharedRuntimeKey);

  if (sharedRuntime === undefined) {
    const iframe = document.createElement('iframe');
    const frameName = `front-component-runtime-${crypto.randomUUID()}`;

    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.tabIndex = -1;
    iframe.name = frameName;
    iframe.style.position = 'fixed';
    iframe.style.top = '0';
    iframe.style.left = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.border = 'none';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.src = `${sharedRuntimeOrigin}/front-component-shell/runtime.html`;

    document.body.append(iframe);
    sharedRuntime = { iframe, frameName, referenceCount: 0 };
    sharedRuntimeByKey.set(sharedRuntimeKey, sharedRuntime);
  }

  const acquiredRuntime = sharedRuntime;

  acquiredRuntime.referenceCount += 1;

  return {
    frameName: acquiredRuntime.frameName,
    release: () => {
      acquiredRuntime.referenceCount -= 1;

      if (acquiredRuntime.referenceCount === 0) {
        acquiredRuntime.iframe.remove();
        sharedRuntimeByKey.delete(sharedRuntimeKey);
      }
    },
  };
};
