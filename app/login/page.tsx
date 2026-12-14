import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center p-6">
      <Logo className="mx-auto mb-2 h-auto w-64" priority />
      <h1 className="mb-6 text-center text-xl font-bold text-pri">Sistema Restaurante</h1>
      <LoginForm />
    </main>
  );
}
