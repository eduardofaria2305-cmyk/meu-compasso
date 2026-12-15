"use client";
/** Compartilha o cartão da semana (imagem só com hábitos, sem valores de saúde). */
import { useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import { btnClass } from "./ui";

export function ShareWeek() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [v] = useState(() => Date.now());
  const src = `/api/semana/cartao?v=${v}`;

  async function getFile() {
    const res = await fetch(src, { credentials: "same-origin" });
    if (!res.ok) throw new Error("falha");
    const blob = await res.blob();
    return new File([blob], "minha-semana-meu-compasso.png", { type: "image/png" });
  }

  async function share() {
    setBusy(true);
    setMsg(null);
    try {
      const file = await getFile();
      const data = { files: [file], title: "Minha semana no Meu Compasso", text: "Minha semana de autocuidado no Meu Compasso." };
      if (navigator.canShare?.(data)) {
        await navigator.share(data);
      } else {
        download(file);
        setMsg("Seu aparelho não permite compartilhar direto daqui: a imagem foi baixada para você enviar.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg("Não foi possível gerar a imagem agora. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Prévia do cartão da sua semana" width={540} height={675} className="w-full max-w-[240px] self-center rounded-2xl border border-line shadow-[var(--shadow-card)]" />
      <div className="min-w-0 flex-1">
        <p className="text-ink-2">Mostre para a família como foi sua semana de cuidado. O cartão traz <strong>apenas hábitos</strong> — dias com registro, sequência e conquistas. <strong>Nenhum valor de saúde</strong> (pressão, glicemia, peso) aparece nele.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={share} disabled={busy} className={btnClass("primary")}>
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Share2 className="size-5" aria-hidden />} Compartilhar minha semana
          </button>
          <button type="button" onClick={async () => { try { download(await getFile()); } catch { setMsg("Não foi possível baixar agora."); } }} className={btnClass("outline")}>
            <Download className="size-5" aria-hidden /> Baixar imagem
          </button>
        </div>
        {msg && <p role="status" className="mt-3 text-[0.95rem] text-ink-2">{msg}</p>}
      </div>
    </div>
  );
}
