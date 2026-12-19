import React, { useEffect, useState } from "react";
import { useT } from "../lib/i18n.js";
import { isWordPressHost } from "../lib/host.js";
import { getActiveEmbedSource } from "../lib/apiClient.js";
import { tokenManager, TokenRefreshError } from "../lib/tokenManager.js";

type Phase = "checking" | "ready" | "not_connected";

/**
 * Tienda sin conectar (WordPress): el broker de tokens responde 503
 * `not_configured`. En vez de que cada tarjeta diga «No se pudo cargar», se
 * avisa una vez y se lleva al ajuste. El token obtenido queda en `tokenManager`,
 * así que las pantallas no repiten la petición. Cualquier otro fallo (401, red)
 * deja pasar: cada pantalla ya enseña su propio error.
 */
export const NotConnectedGate = ({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement => {
  const t = useT();
  const probe = isWordPressHost() && getActiveEmbedSource() === "wp-embed";
  const [phase, setPhase] = useState<Phase>(probe ? "checking" : "ready");

  useEffect(() => {
    if (!probe) return;
    let alive = true;
    void (async () => {
      try {
        if ((await tokenManager.getToken()) === null)
          await tokenManager.refresh();
        if (alive) setPhase("ready");
      } catch (err) {
        const notConnected =
          err instanceof TokenRefreshError &&
          err.status === 503 &&
          err.code === "not_configured";
        if (alive) setPhase(notConnected ? "not_connected" : "ready");
      }
    })();
    return () => {
      alive = false;
    };
  }, [probe]);

  if (phase === "checking")
    return <div className="p-4 text-sm text-gray-500">{t.common.loading}</div>;
  if (phase === "ready") return <>{children}</>;
  return (
    <div className="max-w-xl p-6" role="alert">
      <h1 className="text-lg font-semibold text-gray-900">
        {t.notConnected.title}
      </h1>
      <p className="mt-2 text-sm text-gray-700">
        {t.notConnected.body}{" "}
        <a
          href="admin.php?page=agenticmcp-settings"
          className="font-semibold text-blue-600 underline"
        >
          {t.notConnected.link}
        </a>
      </p>
    </div>
  );
};
