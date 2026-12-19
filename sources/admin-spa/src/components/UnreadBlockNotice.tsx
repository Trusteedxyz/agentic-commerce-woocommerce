/**
 * «no lo hemos podido leer», dicho como tal.
 *
 * Con la base fallando, coherencia y afirmaciones llegaban con `lastRunAt:
 * null` y el externo vacío, y esta pantalla decía «todavía no lo hemos
 * comprobado»: una avería nuestra con la cara del estado inicial normal. La API
 * marca esos bloques en `unreadBlocks` (`isBlockUnread`, `merchant-contracts`)
 * y aquí se dice lo que pasa EN LUGAR del estado inicial.
 */

import React from "react";
import {
  isBlockUnread,
  type ReadableBlock,
} from "@agenticmcpstores/merchant-contracts";

import type { Translations } from "../lib/i18n.js";

type Copy = Translations["agentReadiness"];

/** El aviso de bloque sin leer, o lo que se pintaría si se hubiera leído. */
export function UnreadOr({
  c,
  snap,
  block,
  children,
}: {
  c: Copy;
  snap: { readonly unreadBlocks?: readonly string[] | undefined } | undefined;
  block: ReadableBlock;
  children: React.ReactNode;
}): React.ReactElement {
  if (snap === undefined || !isBlockUnread(snap, block)) return <>{children}</>;
  return (
    <div role="status">
      <p>{c.unreadBlock.title}</p>
      <small>{c.unreadBlock.hint}</small>
    </div>
  );
}
