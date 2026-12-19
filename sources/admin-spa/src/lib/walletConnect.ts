/**
 * Conexión de wallet x402 desde el panel: el comercio prueba que controla la
 * wallet firmando (EIP-191 `personal_sign`) un challenge emitido por el
 * servidor. La clave nunca sale de la extensión de la wallet.
 */

/** Redes que acepta el conector x402 (espejo de X402_SUPPORTED_CHAIN_IDS). */
export const X402_CHAIN_IDS: readonly number[] = [1, 8453, 84532];

export interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

export type WalletConnectErrorCode =
  | "no_wallet"
  | "no_account"
  | "unsupported_chain"
  | "rejected";

export class WalletConnectError extends Error {
  constructor(
    public readonly code: WalletConnectErrorCode,
    message: string
  ) {
    super(message);
    this.name = "WalletConnectError";
  }
}

export interface WalletConnectPayload {
  readonly flow: "wallet";
  readonly walletAddress: string;
  readonly chainId: number;
  readonly signature: string;
  readonly challenge: string;
}

export function getInjectedProvider(): Eip1193Provider | null {
  const w = globalThis as { ethereum?: Eip1193Provider };
  return w.ethereum && typeof w.ethereum.request === "function"
    ? w.ethereum
    : null;
}

function toHex(utf8: string): string {
  const bytes = new TextEncoder().encode(utf8);
  return (
    "0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  );
}

function isRejection(e: unknown): boolean {
  return (e as { code?: number } | null)?.code === 4001;
}

export async function buildWalletConnectPayload(deps: {
  readonly provider: Eip1193Provider | null;
  readonly fetchChallenge: () => Promise<string>;
}): Promise<WalletConnectPayload> {
  const { provider } = deps;
  if (!provider) {
    throw new WalletConnectError("no_wallet", "No browser wallet detected");
  }
  try {
    const accounts = (await provider.request({
      method: "eth_requestAccounts",
    })) as string[];
    const walletAddress = accounts?.[0];
    if (!walletAddress) {
      throw new WalletConnectError("no_account", "The wallet has no account");
    }
    const chainId = parseInt(
      (await provider.request({ method: "eth_chainId" })) as string,
      16
    );
    if (!X402_CHAIN_IDS.includes(chainId)) {
      throw new WalletConnectError(
        "unsupported_chain",
        `Network ${chainId} is not supported`
      );
    }
    const challenge = await deps.fetchChallenge();
    const signature = (await provider.request({
      method: "personal_sign",
      params: [toHex(challenge), walletAddress],
    })) as string;
    return { flow: "wallet", walletAddress, chainId, signature, challenge };
  } catch (e) {
    if (e instanceof WalletConnectError) throw e;
    if (isRejection(e)) {
      throw new WalletConnectError(
        "rejected",
        "Request rejected in the wallet"
      );
    }
    throw e;
  }
}
