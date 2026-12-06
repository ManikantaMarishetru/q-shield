export function Footer() {
  return (
    <footer className="bg-[#050608]">
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col justify-between gap-3 border-x border-[#1F2229] px-5 py-5 sm:flex-row sm:items-center sm:px-8">
          <p className="font-mono text-[11px] leading-relaxed text-zinc-500">
            Q-Shield is an independent read-only analytics tool. Never share
            seed phrases or private keys with any website.
          </p>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600">
            ARCHITECTURAL SECURITY TERMINAL // WATCH-ONLY
          </span>
        </div>
      </div>
    </footer>
  );
}
