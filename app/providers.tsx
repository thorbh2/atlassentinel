"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { useState, type ReactNode } from "react";
import { RainbowKitProvider, getDefaultConfig, darkTheme } from "@rainbow-me/rainbowkit";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { studionetChain } from "@/lib/studionet";

// WalletConnect project id is optional for local dev: injected wallets (MetaMask)
// work without it. A real id is only required for the WalletConnect QR flow.
export const WALLETCONNECT_PROJECT_ID = (process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "").trim();

const config = getDefaultConfig({
  appName: "AtlasSentinel",
  // getDefaultConfig requires a non-empty id; use a local-dev placeholder if absent.
  projectId: WALLETCONNECT_PROJECT_ID || "atlassentinel-local-dev",
  chains: [studionetChain],
  ssr: true,
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          initialChain={studionetChain}
          theme={darkTheme({ accentColor: "#2DD4BF", accentColorForeground: "#071013", borderRadius: "small", overlayBlur: "small" })}
        >
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
