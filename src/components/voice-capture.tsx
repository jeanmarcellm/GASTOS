"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { deleteTransaction } from "@/app/actions/transactions";
import { registerByVoice, type VoiceState } from "@/app/actions/voice";
import { VOICE_EXAMPLE } from "@/lib/voice";
import { Icon } from "./icon";

/* Tipos mínimos da Web Speech API (não estão no lib.dom do TypeScript). */
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

const getRecognition = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const ERRORS: Record<string, string> = {
  "not-allowed": "Permita o uso do microfone para este site nas configurações do navegador.",
  "service-not-allowed": "Permita o uso do microfone para este site nas configurações do navegador.",
  "no-speech": "Não ouvi nada. Toque no microfone e fale de novo.",
  network: "O reconhecimento de voz precisa de internet.",
};

/** Tela de registro rápido: toca no microfone, fala, e o lançamento é salvo. */
export function VoiceCapture({ autoStart }: { autoStart?: boolean }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<VoiceState | null>(null);
  const [undone, setUndone] = useState(false);
  const [saving, startSaving] = useTransition();
  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef("");

  const save = (spoken: string) => {
    if (!spoken.trim()) return;
    setUndone(false);
    startSaving(async () => setResult(await registerByVoice(spoken)));
  };

  const listen = () => {
    const Ctor = getRecognition();
    if (!Ctor || listening) return;
    const rec = new Ctor();
    rec.lang = "pt-BR";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    finalRef.current = "";
    setTranscript("");
    setResult(null);
    rec.onresult = (e) => {
      const text = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(" ");
      finalRef.current = text;
      setTranscript(text);
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted") setResult({ ok: false, error: ERRORS[e.error] ?? "Não consegui ouvir. Tente de novo." });
    };
    rec.onend = () => {
      setListening(false);
      save(finalRef.current);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  useEffect(() => {
    const ok = Boolean(getRecognition());
    // Detecta o suporte só no navegador, depois de hidratar (o servidor não sabe).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(ok);
    if (ok && autoStart) listen();
    return () => recRef.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const undo = () => {
    if (!result?.ok) return;
    startSaving(async () => {
      await deleteTransaction(result.id, result.group);
      setUndone(true);
    });
  };

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <button
        type="button"
        onClick={listening ? () => recRef.current?.stop() : listen}
        disabled={!supported || saving}
        aria-label={listening ? "Parar de ouvir" : "Falar"}
        className={`relative flex size-36 items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-40 ${
          listening ? "bg-coral text-tile-ink" : "bg-hero text-hero-ink"
        }`}
      >
        {listening && <span className="absolute inset-0 animate-ping rounded-full bg-coral opacity-40" />}
        <Icon name="microphone" size={56} weight={listening ? "fill" : "duotone"} className="relative" />
      </button>

      <div className="flex min-h-[64px] max-w-[440px] flex-col gap-1.5">
        {listening ? (
          <>
            <span className="text-sm font-semibold text-muted">Ouvindo... toque de novo para terminar</span>
            <span className="text-lg font-semibold">{transcript || "…"}</span>
          </>
        ) : saving ? (
          <span className="text-sm font-semibold text-muted">Salvando...</span>
        ) : supported === false ? (
          <span className="text-sm text-muted">
            Este navegador não reconhece fala. Digite abaixo ou use o microfone do teclado.
          </span>
        ) : (
          <>
            <span className="font-display text-xl font-bold">Toque e fale o gasto</span>
            <span className="text-sm text-muted">Ex.: “{VOICE_EXAMPLE}”, “recebi 850 de freela”, “300 no cartão nubank em 3x”</span>
          </>
        )}
      </div>

      {result && !listening && !saving && (
        <div
          role="status"
          className={`flex w-full max-w-[440px] flex-col items-center gap-3 rounded-sub p-4 text-tile-ink ${
            result.ok && !undone ? "bg-lime" : result.ok ? "bg-soft text-ink" : "bg-coral"
          }`}
        >
          {transcript && <span className="text-xs opacity-70">“{transcript}”</span>}
          <span className="font-semibold">{result.ok ? (undone ? "Lançamento desfeito." : result.message) : result.error}</span>
          {result.ok && !undone && (
            <button type="button" onClick={undo} className="text-[13px] font-bold underline underline-offset-[3px]">
              Desfazer
            </button>
          )}
        </div>
      )}

      <form
        className="flex w-full max-w-[440px] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTranscript(typed);
          save(typed);
          setTyped("");
        }}
      >
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Ou digite: 32 uber no débito"
          aria-label="Descreva o lançamento"
          className="input h-12 rounded-full px-5"
        />
        <button type="submit" disabled={!typed.trim() || saving} className="btn btn-primary h-12 flex-none">
          Registrar
        </button>
      </form>
    </div>
  );
}
