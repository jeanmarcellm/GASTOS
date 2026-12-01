import type { Metadata } from "next";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { erro } = await searchParams;
  return (
    <>
      {erro && (
        <p className="rounded-sub bg-soft px-4 py-3 text-sm text-neg" role="alert">
          Não foi possível confirmar seu e-mail. O link pode ter expirado.
        </p>
      )}
      <AuthForm mode="login" />
    </>
  );
}
