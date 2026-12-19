"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { EIP1193Provider } from "viem";
import { useAccount, useBalance, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Droplets,
  LogOut,
  PlusCircle,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { addrUrl, monadTestnet } from "@/lib/chain";
import { addMonadTestnet } from "@/lib/addChain";
import { explainError, FAUCET_URL } from "@/lib/errors";
import { Wordmark } from "./Logo";
import { Button } from "./ui";
import { useToast } from "./Toaster";

const NAV = [
  { href: "/#hizmetler", label: "Hizmetler" },
  { href: "/#nasil", label: "Nasıl çalışır" },
  { href: "/#projeler", label: "Projeler" },
  { href: "/me", label: "Portföyüm" },
];

export function ConnectBar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={`stage-dim sticky top-0 z-40 transition-all duration-500 ease-[var(--ease-soft)] ${
        scrolled ? "border-b border-line bg-canvas/75 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" aria-label="MilestoneX ana sayfa" className="transition-opacity hover:opacity-80">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex h-10 items-center rounded-full px-4 text-sm font-medium transition-colors duration-150 hover:bg-white/[0.08] hover:text-ink ${
                pathname === n.href ? "bg-white/[0.08] text-ink" : "text-ink-2"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <WalletButton />
      </div>
    </header>
  );
}

function WalletButton() {
  const { address, chainId, isConnected, connector } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const { data: bal } = useBalance({ address, chainId: monadTestnet.id, query: { enabled: !!address } });
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hasWallet, setHasWallet] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setHasWallet(typeof window !== "undefined" && "ethereum" in window), []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const wrongChain = isConnected && chainId !== monadTestnet.id;

  async function addNetwork() {
    try {
      const provider = (await connector?.getProvider()) as EIP1193Provider | undefined;
      if (!provider) throw new Error("Cüzdan sağlayıcısı bulunamadı.");
      await addMonadTestnet(provider);
      toast.show({ kind: "success", title: "Monad Testnet eklendi" });
    } catch (e) {
      toast.show({ kind: "error", title: "Ağ eklenemedi", body: explainError(e) });
    }
  }

  async function toMonad() {
    try {
      await switchChainAsync({ chainId: monadTestnet.id });
    } catch {
      // Wallet doesn't know the chain (or refused): try adding it explicitly.
      await addNetwork();
    }
  }

  if (!hasWallet) {
    return (
      <a href="https://metamask.io/download/" target="_blank" rel="noreferrer">
        <Button variant="secondary" size="sm">
          <Wallet className="size-4" strokeWidth={1.75} /> Cüzdan yükle
        </Button>
      </a>
    );
  }

  if (!isConnected) {
    return (
      <Button size="sm" disabled={isPending} onClick={() => connect({ connector: connectors[0] })}>
        <Wallet className="size-4" strokeWidth={1.75} />
        {isPending ? "Bağlanıyor…" : "Cüzdan bağla"}
      </Button>
    );
  }

  if (wrongChain) {
    return (
      <div className="flex items-center gap-2">
        <Button size="sm" variant="secondary" className="!border-warn/30 !bg-warn-soft !text-warn" disabled={switching} onClick={toMonad}>
          <TriangleAlert className="size-4" strokeWidth={1.75} />
          {switching ? "Geçiliyor…" : "Monad Testnet'e geç"}
        </Button>
        <Button size="sm" variant="ghost" onClick={addNetwork} title="Ağı cüzdana ekle">
          <PlusCircle className="size-4" strokeWidth={1.75} />
        </Button>
      </div>
    );
  }

  const short = `${address?.slice(0, 6)}…${address?.slice(-4)}`;
  const mon = bal ? Number(bal.formatted).toLocaleString("tr-TR", { maximumFractionDigits: 3 }) : "…";

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2.5 rounded-full border border-line-strong bg-white/[0.06] pl-3.5 pr-3 text-sm backdrop-blur-md transition-colors duration-150 hover:bg-white/[0.1]"
      >
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-good/50" />
          <span className="relative size-2 rounded-full bg-good" />
        </span>
        <span className="text-muted tabular-nums">{mon} MON</span>
        <span className="font-medium tabular-nums text-ink">{short}</span>
        <ChevronDown className={`size-4 text-faint transition-transform duration-300 ${open ? "rotate-180" : ""}`} strokeWidth={1.75} />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 origin-top-right animate-toast-in rounded-2xl border border-line-strong bg-raised/95 p-1.5 shadow-[var(--shadow-lift)] backdrop-blur-xl">
          <p className="px-3 pb-1 pt-2 text-xs text-faint">{monadTestnet.name}</p>
          <MenuItem
            icon={
              <span className="icon-swap">
                <Copy data-on={!copied} className="size-4" strokeWidth={1.75} />
                <Check data-on={copied} className="size-4 text-good" strokeWidth={2.25} />
              </span>
            }
            onClick={() => {
              navigator.clipboard.writeText(address!);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            }}
          >
            {copied ? "Kopyalandı" : "Adresi kopyala"}
          </MenuItem>
          <MenuLink icon={<ArrowUpRight className="size-4" strokeWidth={1.75} />} href={addrUrl(address!)}>
            Explorer&apos;da gör
          </MenuLink>
          <MenuLink icon={<Droplets className="size-4" strokeWidth={1.75} />} href={FAUCET_URL}>
            Test MON al (faucet)
          </MenuLink>
          <MenuItem icon={<PlusCircle className="size-4" strokeWidth={1.75} />} onClick={addNetwork}>
            Ağı cüzdana ekle
          </MenuItem>
          <div className="my-1 h-px bg-line" />
          <MenuItem icon={<LogOut className="size-4" strokeWidth={1.75} />} onClick={() => disconnect()}>
            Bağlantıyı kes
          </MenuItem>
        </div>
      )}
    </div>
  );
}

const itemCls =
  "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-ink-2 transition-colors duration-150 hover:bg-white/[0.07] hover:text-ink";

function MenuItem({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button className={itemCls} onClick={onClick}>
      <span className="text-faint">{icon}</span>
      {children}
    </button>
  );
}

function MenuLink({ icon, children, href }: { icon: React.ReactNode; children: React.ReactNode; href: string }) {
  return (
    <a className={itemCls} href={href} target="_blank" rel="noreferrer">
      <span className="text-faint">{icon}</span>
      {children}
    </a>
  );
}
