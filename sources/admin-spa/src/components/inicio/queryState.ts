export type ViewState = "loading" | "ready" | "error" | "forbidden";

export interface DerivedView {
  readonly state: ViewState;
  /** Hay datos, pero la última actualización falló: se muestran los viejos. */
  readonly delayed: boolean;
}

/** 401/403 es «sin permiso»; cualquier otra cosa es un error a reintentar. */
export const failureState = (error: unknown): "error" | "forbidden" => {
  const status = (error as { status?: unknown } | null)?.status;
  return status === 401 || status === 403 ? "forbidden" : "error";
};

export const deriveView = (q: {
  readonly data: unknown;
  readonly isError: boolean;
  readonly error: unknown;
}): DerivedView => {
  if (q.data !== undefined) return { state: "ready", delayed: q.isError };
  if (q.isError) return { state: failureState(q.error), delayed: false };
  return { state: "loading", delayed: false };
};
