"use client";

import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";
import { useT } from "@/components/LocaleProvider";
import { MIN_CUSTOMER_PASSWORD_LENGTH, type AuthMode } from "@/lib/auth/constants";
import { signIn, signUp, type AuthState } from "@/lib/store/account";

const inputClass =
  "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent";
const labelClass = "block text-sm font-medium text-gray-900 mb-2";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-black text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-800 transition-colors disabled:bg-gray-300 disabled:text-gray-600"
    >
      {pending ? t("Memproses…") : label}
    </button>
  );
}

export default function AuthForm({
  mode,
  next,
  notice,
  switchHref,
}: {
  mode: AuthMode;
  next: string;
  notice?: string;
  switchHref: string;
}) {
  const t = useT();
  const isSignUp = mode === "sign-up";
  const [state, action] = useFormState<AuthState, FormData>(isSignUp ? signUp : signIn, {});

  return (
    <>
      <h2 id="auth-title" className="text-3xl font-medium text-gray-900 mb-2">
        {t(isSignUp ? "Daftar" : "Masuk")}
      </h2>
      <p className="text-sm text-gray-600 mb-6">
        {t(
          isSignUp
            ? "Buat akun untuk memakai keranjang, wishlist, dan checkout."
            : "Masuk untuk memakai keranjang, wishlist, dan checkout.",
        )}
      </p>
      {notice && (
        <p role="status" className="mb-6 rounded-lg border border-gray-900 p-4 text-sm text-gray-900">
          {notice}
        </p>
      )}
      <form action={action} className="space-y-4">
        {isSignUp && (
          <div>
            <label htmlFor="auth-name" className={labelClass}>
              {t("Nama lengkap")}
            </label>
            <input
              id="auth-name"
              name="name"
              defaultValue={state.name}
              autoComplete="name"
              maxLength={100}
              required
              className={inputClass}
            />
          </div>
        )}
        <div>
          <label htmlFor="auth-email" className={labelClass}>
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            defaultValue={state.email}
            autoComplete="email"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="auth-password" className={labelClass}>
            Password
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? MIN_CUSTOMER_PASSWORD_LENGTH : undefined}
            aria-describedby={isSignUp ? "auth-password-hint" : undefined}
            required
            className={inputClass}
          />
          {isSignUp && (
            <p id="auth-password-hint" className="mt-1 text-xs text-gray-600">
              {t("Minimal {n} karakter.", { n: MIN_CUSTOMER_PASSWORD_LENGTH })}
            </p>
          )}
        </div>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {t(state.error)}
          </p>
        )}
        <SubmitButton label={t(isSignUp ? "Daftar" : "Masuk")} />
        <input type="hidden" name="next" value={next} />
      </form>
      <p className="mt-6 text-sm text-gray-600">
        {t(isSignUp ? "Sudah punya akun?" : "Belum punya akun?")}{" "}
        <Link href={switchHref} replace scroll={false} className="font-medium text-black underline">
          {t(isSignUp ? "Masuk" : "Daftar")}
        </Link>
      </p>
    </>
  );
}
