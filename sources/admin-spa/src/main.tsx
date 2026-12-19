import React from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  reconfigureApiClient,
  type EmbedMountSource,
} from "./lib/apiClient.js";
import { TokenRefreshError } from "./lib/tokenManager.js";
import { createHostTokenSource } from "./lib/hostTokenSource.js";
import { I18nProvider, type Locale } from "./lib/i18n.js";
import { SupportTicketButton } from "./components/SupportTicketButton.js";
import { NotConnectedGate } from "./components/NotConnectedGate.js";
import {
  resolveRoute,
  resolveSection,
  type PageSection,
  type Route,
} from "./lib/routing.js";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Never retry auth or "plugin not configured" errors — they won't resolve
        // on their own and retrying doubles the number of failed API calls per page.
        if (error instanceof TokenRefreshError && error.status === 503)
          return false;
        const e = error as { status?: number };
        if (typeof e.status === "number" && [401, 403, 503].includes(e.status))
          return false;
        return failureCount < 1;
      },
      staleTime: 60_000,
    },
  },
});

interface AppProps {
  initialSection?: PageSection;
  onRegisterNavigate?: (fn: (s: PageSection, hash?: string) => void) => void;
}

type PageComponent = React.ComponentType<{ initialTab?: string }>;

const sectionToPage = (
  section: PageSection
): Promise<{ default: PageComponent }> => {
  switch (section) {
    case "inicio":
      return import("./pages/Inicio.js");
    case "payment-methods":
      // Embed-native catalog page (connect/enable/disable). The previous
      // legacy `PaymentMethods.tsx` hit portal-JWT routes
      // (/v1/merchant/payment-methods + /:id/rotate) that 401 under embed auth,
      // so the section is repointed to the working embed-native page.
      return import("./pages/merchant/MerchantPaymentMethods.js");
    // `settings` es ahora la página padre Ajustes (General · Checkout ·
    // Certificación y WebMCP).
    case "settings":
      return import("./pages/Ajustes.js");
    case "mis-ventas":
      return import("./pages/MisVentas.js");
    case "mis-reglas":
      return import("./pages/MisReglas.js");
    case "agentes":
      return import("./pages/merchant/MerchantAgentsPanel.js");
    // `trust-center` es la página padre Confianza (Resumen · Preparación para
    // agentes · Seguridad y auditoría). Las secciones antiguas `agent-readiness`
    // y `seguridad` llegan aquí por `resolveRoute`, ya con su pestaña.
    default:
      return import("./pages/Confianza.js");
  }
};

const App = ({
  initialSection,
  onRegisterNavigate,
}: AppProps): React.ReactElement => {
  // La sección pedida se convierte en la pantalla real (y su pestaña) UNA vez,
  // al fijarla: así un hash viejo no cambia de pestaña a mitad de sesión.
  const [route, setRoute] = React.useState<Route>(() =>
    resolveRoute(
      initialSection ??
        resolveSection(
          document.getElementById("amcp-root")?.dataset["section"]
        ),
      window.location.hash
    )
  );

  const goTo = React.useCallback(
    (section: PageSection, hash?: string): void => {
      // Una navegación explícita no hereda el hash de la pestaña anterior; sólo
      // `merchant-center` lo necesita (sus pestañas antiguas viajaban en él).
      if (section !== "merchant-center" && window.location.hash !== "") {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );
      }
      // Hash pedido (p. ej. `#ventas-ia/<id>`): se fija DESPUÉS de limpiar el de la
      // pestaña anterior, para que la página de destino lo lea al montar. Si ya
      // estaba montada, `hashchange` le avisa (replaceState no lo dispara).
      if (hash !== undefined && hash !== "") {
        window.history.replaceState(null, "", hash);
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      }
      setRoute(resolveRoute(section, window.location.hash));
    },
    []
  );

  React.useEffect(() => {
    onRegisterNavigate?.(goTo);
  }, [onRegisterNavigate, goTo]);

  // React.lazy here yields NO bundle-splitting benefit. The Vite
  // build (vite.config.ts) emits a single IIFE with inlineDynamicImports:true,
  // so every dynamic import() is inlined into the one admin-spa bundle — the
  // lazy boundary never produces a separate chunk. It is kept ONLY for the
  // Suspense fallback ergonomics (shows "Loading..." while the section's
  // synchronous module factory resolves). Do not "optimize" by switching the
  // build to ESM/code-splitting without revisiting the bundle-size gate
  // (scripts/check-wp-bundle-size.sh), which assumes a single JS file.
  const Page = React.useMemo(
    () => React.lazy(() => sectionToPage(route.section)),
    [route.section]
  );

  return (
    <>
      <NotConnectedGate>
        <React.Suspense
          fallback={<div className="p-4 text-sm text-gray-500">Loading...</div>}
        >
          <Page
            {...(route.tab !== undefined ? { initialTab: route.tab } : {})}
          />
        </React.Suspense>
      </NotConnectedGate>
      <SupportTicketButton />
    </>
  );
};

/**
 * Extended mount options allow non-WP hosts (PS, Odoo) to supply their
 * own token broker and source flag so API calls use the correct X-Embed-Source.
 */
interface MountOptions {
  section?: string;
  /** Identifies the embedding host for audit attribution. Defaults to "wp-embed". */
  source?: EmbedMountSource;
  /** Override the API base URL. Falls back to VITE_TRUSTEED_API_URL. */
  apiBase?: string;
  /** Async function that returns a Bearer token, or null to skip auth. */
  getToken?: () => Promise<string | null>;
  /**
   * A11 — pide un token NUEVO (el servidor respondió 401). Los hosts que usan
   * `TrusteedEmbed.createTokenSource` pasan su `refresh`. Sin él, un 401 no se
   * reintenta.
   */
  refreshToken?: () => Promise<string | null>;
  /**
   * D-H2: Admin-panel locale injected by the embedding host (e.g. PrestaShop
   * passes Context->language->locale via data-amcp-locale → trusteed-init.js).
   * Accepts BCP-47 / underscore forms ("es-ES", "en_US"); the base subtag is
   * normalized and only "es" maps to Spanish, everything else to English.
   * When omitted, the SPA falls back to detectLocale() (host config globals →
   * navigator.language), preserving the previous behavior.
   */
  locale?: string;
}

/**
 * D-H2: Normalize a host-supplied locale string ("es-ES", "en_US", "ES") to a
 * supported {@link Locale}. Returns undefined for unknown/empty values so the
 * caller can fall back to detectLocale().
 */
const normalizeLocale = (raw: string | undefined): Locale | undefined => {
  if (raw === undefined || raw === "") return undefined;
  const base = raw.split(/[-_]/)[0]?.toLowerCase();
  if (base === "es") return "es";
  if (base === "en") return "en";
  return undefined;
};

const mount = (rootEl: HTMLElement, opts?: MountOptions): void => {
  const section =
    opts?.section !== undefined ? resolveSection(opts.section) : undefined;

  // D-H2: forced locale from the embedding host, or undefined to auto-detect.
  const locale = normalizeLocale(opts?.locale);

  if (opts?.getToken !== undefined || opts?.source !== undefined) {
    reconfigureApiClient({
      source: opts.source ?? "wp-embed",
      baseUrl: opts.apiBase,
      getToken: opts.getToken ?? (() => Promise.resolve(null)),
      ...(opts.refreshToken !== undefined
        ? { refreshToken: opts.refreshToken }
        : {}),
    });
  }

  // navigateSection: lets external hosts (PS, Odoo) switch sections without a
  // full page reload. Captured via onRegisterNavigate callback from App.
  let _setSection: ((s: PageSection, hash?: string) => void) | null = null;
  const navigateSection = (raw: string, hash?: string): void => {
    _setSection?.(resolveSection(raw), hash);
  };

  createRoot(rootEl).render(
    <React.StrictMode>
      <I18nProvider locale={locale}>
        <QueryClientProvider client={queryClient}>
          <App
            initialSection={section}
            onRegisterNavigate={(fn) => {
              _setSection = fn;
            }}
          />
        </QueryClientProvider>
      </I18nProvider>
    </React.StrictMode>
  );

  // Expose on TrusteedEmbed so Inicio.tsx navigate() can call it.
  const global = window as unknown as {
    TrusteedEmbed: {
      mount: typeof mount;
      navigateSection: typeof navigateSection;
    };
  };
  global.TrusteedEmbed.navigateSection = navigateSection;
};

// Expose global for external hosts (PS, Odoo, etc.)
// `createTokenSource` — A11/B13: los hosts PrestaShop, Magento y Odoo guardan
// su token con esta implementación (caché hasta la caducidad real, una sola
// petición en vuelo, `refresh` tras un 401) en vez de con su copia a mano.
(
  window as unknown as {
    TrusteedEmbed: {
      mount: typeof mount;
      navigateSection?: (s: string, hash?: string) => void;
      createTokenSource: typeof createHostTokenSource;
      build: { readonly source: string };
    };
  }
).TrusteedEmbed = {
  mount,
  createTokenSource: createHostTokenSource,
  // A9 — de qué fuente salió este bundle. Lo lee el gate de frescura de CI (y
  // soporte, desde la consola del navegador de un comerciante).
  build: {
    source:
      typeof __AMCP_SPA_SOURCE_MARK__ === "string"
        ? __AMCP_SPA_SOURCE_MARK__
        : "amcp-spa-src-sha256:dev",
  },
};

// Auto-mount for WP (backward compat).
// Skipped when data-auto-mount="false" is set — non-WP hosts call mount() explicitly
// with their own source/getToken after loading admin-spa.js.
const root = document.getElementById("amcp-root");
if (root !== null && root.dataset["autoMount"] !== "false") {
  mount(root);
}
