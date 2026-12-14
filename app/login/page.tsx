import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <Logo className="mx-auto mb-6 h-auto w-56" priority />
        <div className="card p-6">
          <h1 className="text-center text-xl font-bold">Bugalucho Restaurante</h1>
          <p className="mt-1 mb-5 text-center text-sm text-mut">Sistema de pedidos · escribe el PIN para entrar</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
