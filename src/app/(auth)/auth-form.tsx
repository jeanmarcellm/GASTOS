"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp } from "@/app/actions/auth";
import { btnPrimary } from "@/components/ui";

const tall = "input h-[52px] rounded-2xl px-4";
const submit = `${btnPrimary} mt-2 h-[54px] w-full text-[15px]`;

function AuthField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

const Title = ({ children }: { children: React.ReactNode }) => (
  <h1 className="mb-2 font-display text-[34px] leading-none font-extrabold tracking-[-0.02em]">{children}</h1>
);

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState(mode === "login" ? signIn : signUp, null);

  if (mode === "signup" && state?.ok) {
    return (
      <>
        <Title>Confirme seu e-mail</Title>
        <p className="text-[15px] text-muted">{state.message}</p>
        <Link href="/login" className={submit}>
          Ir para o login
        </Link>
      </>
    );
  }

  return (
    <>
      <Title>{mode === "login" ? "Entrar" : "Criar conta"}</Title>
      <form action={action} className="flex flex-col gap-[18px]">
        {mode === "signup" && (
          <AuthField label="Nome">
            <input name="full_name" required autoComplete="name" className={tall} />
          </AuthField>
        )}
        <AuthField label="E-mail">
          <input name="email" type="email" required autoComplete="email" placeholder="voce@email.com" className={tall} />
        </AuthField>
        <AuthField label="Senha">
          <input
            name="password"
            type="password"
            required
            minLength={mode === "signup" ? 8 : undefined}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className={tall}
          />
        </AuthField>
        {mode === "signup" && (
          <AuthField label="Confirme a senha">
            <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={tall} />
          </AuthField>
        )}

        {state?.error && (
          <p className="text-sm text-neg" role="alert">
            {state.error}
          </p>
        )}

        <button type="submit" className={submit} disabled={pending}>
          {pending ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"}
        </button>

        <p className="flex justify-center gap-1.5 text-sm text-muted">
          {mode === "login" ? (
            <>
              Ainda não tem conta?{" "}
              <Link href="/cadastro" className="link text-ink">
                Cadastre-se
              </Link>
            </>
          ) : (
            <>
              Já tem conta?{" "}
              <Link href="/login" className="link text-ink">
                Entrar
              </Link>
            </>
          )}
        </p>
      </form>
    </>
  );
}
