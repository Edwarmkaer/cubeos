"use client";

import { useSignInWithGithub } from "@convex-dev/auth/methods/github/react";
import { useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useOauth } from "@convex-dev/auth/methods/oauth/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { IconBrandGithub, IconBrandGoogle } from "@tabler/icons-react";
import { useConvexAuth, useMutation } from "convex/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { NoBackend, hasBackend } from "@/components/convex-client-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { api } from "@convex/_generated/api";

const ERRORS: Record<string, string> = {
  INVALID_CREDENTIALS: "Usuario o contraseña incorrectos.",
  USER_NOT_FOUND: "Usuario o contraseña incorrectos.",
  RATE_LIMITED: "Demasiados intentos. Espera un momento.",
  PASSWORD_TOO_SHORT: "La contraseña es demasiado corta (mínimo 8 caracteres).",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga.",
  PASSWORD_TOO_COMMON: "Esa contraseña es demasiado común.",
  PASSWORD_HAS_SURROUNDING_WHITESPACE: "La contraseña no puede empezar ni terminar con espacios.",
  USERNAME_TAKEN: "Ese usuario ya existe.",
  USERNAME_TOO_SHORT: "El usuario es demasiado corto.",
  USERNAME_TOO_LONG: "El usuario es demasiado largo.",
  USERNAME_HAS_SURROUNDING_WHITESPACE: "El usuario no puede empezar ni terminar con espacios.",
  USERNAME_HAS_INVALID_CHARACTERS: "Usa solo letras, números, guion o guion bajo en el usuario.",
  ACCESS_DENIED: "Cancelaste el inicio de sesión.",
  EXPIRED: "El inicio de sesión caducó. Vuelve a intentarlo.",
  INVALID_FLOW: "No se pudo completar el inicio de sesión. Vuelve a intentarlo.",
};
const message = (code: string) => ERRORS[code] ?? "No se pudo iniciar sesión. Vuelve a intentarlo.";

/** Solo rutas internas como destino de vuelta (evita redirecciones abiertas). */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/proyectos";
}

export function SignInView() {
  return hasBackend ? <SignIn /> : <NoBackend />;
}

function SignIn() {
  const { isAuthenticated } = useConvexAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { flowError } = useOauth();
  const github = useSignInWithGithub(api.auth);
  const google = useSignInWithGoogle(api.auth);
  const signIn = useSignInWithUsernamePassword(api.auth);
  const signUp = useSignUpWithUsernamePassword(api.auth);
  const setName = useMutation(api.users.setName);

  const [mode, setMode] = useState<"in" | "up">("in");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = signIn.pending || signUp.pending;

  useEffect(() => {
    if (isAuthenticated) router.replace(next);
  }, [isAuthenticated, router, next]);

  const oauth = async (start: typeof github.signIn) => {
    setError(null);
    const result = await start({ redirectTo: `${window.location.origin}/entrar?next=${encodeURIComponent(next)}` });
    if (result.status === "error") setError(message(result.userError.error));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const name = username.trim();
    const result = mode === "in" ? await signIn.signIn({ username: name, password }) : await signUp.signUp({ username: name, password });
    if (result.status === "error") return setError(message(result.userError.error));
    if (mode === "up") await setName({ name });
  };

  const shownError = error ?? (flowError ? message(flowError.error) : null);

  return (
    <div className="grid flex-1 place-items-center overflow-y-auto">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-medium">Entra a CubeOS</h1>
        <p className="mt-1 text-sm text-muted-foreground">Para crear tus proyectos y guardarlos en tu cuenta.</p>

        <div className="mt-8 grid gap-2">
          <Button variant="secondary" size="lg" className="h-11 justify-center" onClick={() => void oauth(github.signIn)}>
            <IconBrandGithub className="size-5" stroke={1.75} />
            Continuar con GitHub
          </Button>
          <Button variant="secondary" size="lg" className="h-11 justify-center" onClick={() => void oauth(google.signIn)}>
            <IconBrandGoogle className="size-5" stroke={1.75} />
            Continuar con Google
          </Button>
        </div>

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-foreground/10" />o con usuario<span className="h-px flex-1 bg-foreground/10" />
        </div>

        <form onSubmit={submit} className="grid gap-3">
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted-foreground">Usuario</span>
            <Input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} className="h-10" />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted-foreground">Contraseña</span>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              required
              className="h-10"
            />
          </label>
          {shownError && <p className="text-sm text-destructive">{shownError}</p>}
          <Button type="submit" size="lg" className="mt-1 h-10" disabled={pending}>
            {mode === "in" ? "Entrar" : "Crear cuenta"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          {mode === "in" ? "¿No tienes cuenta?" : "¿Ya tienes cuenta?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "in" ? "up" : "in");
              setError(null);
            }}
            className={cn("text-foreground underline-offset-4 hover:underline")}
          >
            {mode === "in" ? "Crear una" : "Entrar"}
          </button>
        </p>
      </div>
    </div>
  );
}
