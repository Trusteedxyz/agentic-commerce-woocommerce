/**
 * W3C `registerTool` dual-form registration, promise-aware.
 *
 * The W3C draft declares `Promise<undefined> registerTool(tool, options)` that
 * REJECTS (duplicate name, empty name/description, invalid schema,
 * InvalidStateError, NotAllowedError, SecurityError) — source:
 * https://webmachinelearning.github.io/webmcp/ (draft of 2026-11-24). A
 * try/catch around the call alone never sees those rejections, so a refused
 * tool was reported as registered. This helper awaits a thenable result.
 *
 * Order (unchanged): spec form `registerTool(tool, { signal })`, then Chrome
 * 146 permissive form `registerTool({ ...tool, signal })`. A synchronous throw
 * on the first form still runs the second form synchronously.
 *
 * Decision on "already registered": if the first form is accepted late-rejected
 * as a duplicate, the second form will reject too and the outcome is an error.
 * We do NOT treat a duplicate as success: the existing registration belongs to
 * someone else and our AbortController cannot remove it.
 *
 * TWIN: packages/webmcp-sdk/src/register-w3c.ts is a hand-kept copy (the
 * CDN bundle must not import the SDK). Keep both identical.
 */

export type W3cRegisterOutcome =
  | { ok: true; mode: "w3c-spec-form" | "w3c-chrome-form" }
  | { ok: false; errorName: string };

type Attempt =
  | { threw: true; error: unknown }
  | { threw: false; settled: Promise<void> };

function start(call: () => unknown): Attempt {
  try {
    return {
      threw: false,
      settled: Promise.resolve(call()).then(() => undefined),
    };
  } catch (error) {
    return { threw: true, error };
  }
}

const nameOf = (e: unknown): string =>
  (e as { name?: string } | undefined)?.name || "RegisterToolTypeError";

export async function registerW3cDual(
  register: (tool: object, options?: { signal?: AbortSignal }) => unknown,
  baseTool: object,
  signal: AbortSignal
): Promise<W3cRegisterOutcome> {
  let firstErr: unknown;
  const spec = start(() => register(baseTool, { signal }));
  if (spec.threw) {
    firstErr = spec.error;
  } else {
    try {
      await spec.settled;
      return { ok: true, mode: "w3c-spec-form" };
    } catch (err) {
      firstErr = err;
    }
  }
  const chrome = start(() => register({ ...baseTool, signal }));
  if (chrome.threw) {
    return { ok: false, errorName: nameOf(chrome.error ?? firstErr) };
  }
  try {
    await chrome.settled;
    return { ok: true, mode: "w3c-chrome-form" };
  } catch (err) {
    return { ok: false, errorName: nameOf(err ?? firstErr) };
  }
}

// --- `window.toolManager` (WebMCP CG, PR #416/#417) -------------------------
// Sin `naturalLanguageProperties` la tool se registra pero NO se expone al
// agente del navegador. No se pasa `exposedTo` (default [] = solo mismo origen).

type ToolManagerLike = { registerTool: (t: object, o?: object) => unknown };

/** `window.toolManager` si existe y trae `registerTool`. */
export function getToolManager(): ToolManagerLike | undefined {
  const tm =
    typeof window !== "undefined"
      ? (window as unknown as { toolManager?: Partial<ToolManagerLike> })
          .toolManager
      : undefined;
  return typeof tm?.registerTool === "function"
    ? (tm as ToolManagerLike)
    : undefined;
}

/** Forma `ToolManagerTool`: `description`/`inputSchema`/`outputSchema` van dentro de `naturalLanguageProperties`. */
export function toolManagerForm(tool: object): object {
  const {
    name,
    execute,
    title,
    description,
    inputSchema = { type: "object", properties: {} },
    outputSchema = { type: "object" },
    annotations,
  } = tool as Record<string, unknown>;
  // Un miembro `undefined` de un diccionario WebIDL cuenta como ausente.
  return {
    name,
    execute,
    naturalLanguageProperties: {
      title,
      description,
      inputSchema,
      outputSchema,
      annotations,
    },
  };
}

/**
 * toolManager si existe (sin caer a modelContext si falla: el error se
 * informa como `ok:false` para la telemetría); si no, la ruta modelContext.
 */
export async function registerOnBestHost(
  tool: object,
  signal: AbortSignal,
  modelContextRegister?: (
    tool: object,
    options?: { signal?: AbortSignal }
  ) => unknown
): Promise<W3cRegisterOutcome> {
  const tm = getToolManager();
  if (tm) {
    try {
      await tm.registerTool(toolManagerForm(tool), { signal });
      return { ok: true, mode: "w3c-spec-form" };
    } catch (err) {
      return { ok: false, errorName: nameOf(err) };
    }
  }
  if (!modelContextRegister) return { ok: false, errorName: "NoHost" };
  return registerW3cDual(modelContextRegister, tool, signal);
}
