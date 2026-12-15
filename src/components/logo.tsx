/** Marca: uma bússola suave — o "compasso" do próprio ritmo. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="12" fill="#2F5640" />
      <circle cx="20" cy="20" r="11" fill="none" stroke="#C8D8C0" strokeWidth="1.6" opacity=".7" />
      <path d="M20 8.5 23.2 20 20 31.5 16.8 20Z" fill="#FAF8F3" />
      <path d="M20 8.5 23.2 20h-6.4Z" fill="#8AA67E" />
      <circle cx="20" cy="20" r="1.8" fill="#2F5640" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-xl tracking-tight text-forest-800">Meu Compasso</span>
    </span>
  );
}
