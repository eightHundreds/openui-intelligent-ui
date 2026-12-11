import { katexCss, promptText } from "./.generated-assets.js";

const STYLE_ID = "openui-intelligent-ui-styles";
const ROOT_ID = "openui-root";
const roots = new WeakMap();
let rendererPromise;

function loadRenderer() {
  if (!rendererPromise) {
    rendererPromise = Promise.all([
      import("react"),
      import("react-dom/client"),
      import("@openuidev/react-lang"),
      import("@openuidev/intelligent-ui-library"),
    ]).then(([React, ReactDOM, ReactLang, IntelligentUI]) => ({
      createElement: React.createElement,
      createRoot: ReactDOM.createRoot,
      Renderer: ReactLang.Renderer,
      library: IntelligentUI.library,
    }));
  }
  return rendererPromise;
}

const BASE_CSS = `
.openui-root{max-width:780px;margin:32px auto;padding:24px;border:1px solid #e7e5e4;border-radius:16px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.04);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB",sans-serif;color:#1c1917}
@media(max-width:520px){.openui-root{margin:16px 12px;padding:16px;border-radius:12px}}
`;

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = katexCss + BASE_CSS;
  (document.head || document.documentElement).appendChild(style);
}

function ensureRoot() {
  const existing = document.getElementById(ROOT_ID);
  if (existing) return existing;
  if (!document.body) return null;
  const element = document.createElement("div");
  element.id = ROOT_ID;
  element.className = "openui-root";
  document.body.appendChild(element);
  return element;
}

function resolveTarget(target) {
  if (target == null) return ensureRoot();
  if (typeof target === "string") {
    const element = document.querySelector(target);
    if (!element) throw new Error(`[openui] render target not found: ${target}`);
    return element;
  }
  return target;
}

function getErrorPanel(target) {
  const parent = target.parentElement;
  if (!parent) return null;

  let panel = parent.querySelector(":scope > .openui-error-panel");
  if (!panel) {
    panel = document.createElement("pre");
    panel.className = "openui-error-panel";
    panel.hidden = true;
    panel.style.cssText = [
      "margin:16px 0 0",
      "padding:12px 14px",
      "border:1px solid #f0b4b4",
      "border-radius:10px",
      "background:#fff5f5",
      "color:#8a1f1f",
      "font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace",
      "white-space:pre-wrap",
      "word-break:break-word",
    ].join(";");
    parent.appendChild(panel);
  }
  return panel;
}

function formatError(error) {
  const where = [error.statementId, error.component, error.path]
    .filter(Boolean)
    .join(" / ");
  const lines = [`[${error.severity ?? "error"}] ${error.code}: ${error.message}`];
  if (where) lines.push(`  at: ${where}`);
  if (error.hint) lines.push(`  hint: ${error.hint}`);
  return lines.join("\n");
}

function render(lang, target, options = {}) {
  const element = resolveTarget(target);
  if (!element) {
    if (typeof document !== "undefined") {
      document.addEventListener("DOMContentLoaded", () => render(lang, target, options), { once: true });
    }
    return { ready: Promise.resolve(), rerender() {}, unmount() {} };
  }

  ensureStyles();

  const panel = options.showErrors === false ? null : getErrorPanel(element);

  const handleErrors = (errors) => {
    globalThis.__OPENUI_LAST_ERRORS__ = errors;
    if (panel) {
      if (errors && errors.length > 0) {
        panel.textContent = errors.map(formatError).join("\n\n");
        panel.hidden = false;
      } else {
        panel.textContent = "";
        panel.hidden = true;
      }
    }
    if (errors && errors.length > 0) console.error("[openui]", errors);
    options.onError?.(errors);
  };

  let cancelled = false;
  let root = null;
  const ready = loadRenderer().then(({ createElement, createRoot, Renderer, library }) => {
    if (cancelled) return;
    root = roots.get(element);
    if (!root) {
      root = createRoot(element);
      roots.set(element, root);
    }
    root.render(
      createElement(Renderer, {
        response: lang,
        library,
        onError: handleErrors,
        onStateUpdate: options.onStateUpdate,
        initialState: options.initialState,
        onParseResult: options.onParseResult,
      }),
    );
  });

  return {
    ready,
    rerender(nextLang) {
      render(nextLang, element, options);
    },
    unmount() {
      cancelled = true;
      const mounted = root ?? roots.get(element);
      if (mounted) {
        mounted.unmount();
        roots.delete(element);
      }
    },
  };
}

function renderAll() {
  const scripts = document.querySelectorAll(
    'script[type="text/openui"], script[type="application/openui-lang"]',
  );
  for (const script of scripts) {
    if (script.dataset.openuiRendered) continue;
    const lang = script.textContent ?? "";
    if (!lang.trim()) continue;
    script.dataset.openuiRendered = "1";

    let target = script.dataset.target || null;
    if (!target) {
      const host = document.createElement("div");
      host.className = "openui-root";
      script.insertAdjacentElement("afterend", host);
      target = host;
    }
    render(lang, target);
  }
}

function boot() {
  renderAll();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}

const api = {
  render,
  renderAll,
  prompt: () => promptText,
  promptText,
  version: __OPENUI_BUNDLE_VERSION__,
};

globalThis.OpenUI = api;
globalThis.__IntelligentUI = api;
