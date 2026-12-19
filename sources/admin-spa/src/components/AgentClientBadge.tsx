/**
 * Etiqueta de cliente de un agente (ChatGPT, Claude…). Es lo que el cliente
 * DECLARA; solo `verified` está comprobado con su firma, y la etiqueta lo dice.
 */
import React from "react";
import { useT } from "../lib/i18n.js";

type ClientLabel =
  | "chatgpt"
  | "claude"
  | "gemini"
  | "grok"
  | "script"
  | "other"
  | "unknown";

export interface AgentClient {
  readonly label: ClientLabel;
  readonly verified: boolean;
}

const CLASSES: Record<ClientLabel, string> = {
  chatgpt: "bg-blue-50 text-blue-700",
  claude: "bg-orange-50 text-orange-700",
  gemini: "bg-indigo-50 text-indigo-700",
  grok: "bg-slate-100 text-slate-700",
  script: "bg-gray-100 text-gray-700",
  other: "bg-gray-100 text-gray-700",
  unknown: "bg-gray-100 text-gray-500",
};

export const AgentClientBadge = ({
  client,
}: {
  client: AgentClient | null | undefined;
}): React.ReactElement => {
  const t = useT();
  if (!client) return <span className="text-gray-400">—</span>;
  const names = t.clientLabels as Record<string, string>;
  return (
    <span title={t.clientLabels.note}>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
          client.verified ? "bg-green-50 text-green-700" : CLASSES[client.label]
        }`}
      >
        {names[client.label] ?? names.unknown}
      </span>{" "}
      <span className="text-xs text-gray-500">
        ({client.verified ? t.clientLabels.verified : t.clientLabels.declared})
      </span>
    </span>
  );
};
