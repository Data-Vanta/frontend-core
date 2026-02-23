// app/(auth)/login/page.tsx

"use client";
import { useState } from "react";
import styles from "../auth.module.css";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import Image from "next/image";
// --- إضافات جديدة ---
import { postJSON } from "@/lib/api-client";
import type { AuthToken } from "@/lib/types";
// --- نهاية الإضافات ---

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string>();
  const [err, setErr] = useState<string>();
  const [remember, setRemember] = useState(true);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(undefined);
    setMsg(undefined);
    setLoading(true);

    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "");
    const password = String(f.get("password") || "");

    if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
      setLoading(false);
      setErr("Please enter a valid email.");
      return;
    }
    if (!password || password.length < 8) {
      setLoading(false);
      setErr("Password must be at least 8 characters.");
      return;
    }

    // --- تعديل كامل لهذا الجزء ---
    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/signin`;
      const result = await postJSON<AuthToken>(apiUrl, { email, password });

      if (result.ok) {
        // IMPORTANT: Clear any existing session data before storing new token
        // This prevents data leakage from previous account
        localStorage.clear();
        sessionStorage.clear();
        document.cookie = "token=; path=/; max-age=0; SameSite=Strict";

        // Now store new token
        localStorage.setItem("authToken", result.data.token);
        // Set cookie for middleware
        document.cookie = `token=${result.data.token}; path=/; max-age=86400; SameSite=Strict`;
        setMsg("Signed in successfully! Redirecting...");
        window.location.href = '/dashboard';
      } else {
        setErr(result.error);
      }
    } catch (error) {
      console.error("Login error:", error);
      setErr("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
    // --- نهاية التعديل ---
  }

  return (
    <div className={styles.card}>
      <div className={styles.logoRow}>
        <Image
          src="/logo.svg"
          alt="Vanta"
          width={500}
          height={170}
          className={styles.logoMark}
        />
      </div>

      <h2 className={styles.title}>Welcome back</h2>
      <p className={styles.sub}>Enter your credentials</p>

      <form onSubmit={onSubmit} className={styles.row} noValidate>
        <Input label="Email" name="email" type="email" required />
        <PasswordInput
          label="Password"
          name="password"
          required
          minLength={8}
          mode="light"
          inputClassName={styles.lightInput}
          buttonClassName={styles.showBtn}
        />

        <div className={styles.actions}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.currentTarget.checked)}
              style={{ width: 16, height: 16, accentColor: "#BCFF3C" }}
            />
            Remember me
          </label>
          <a href="/forgot-password" className={styles.link} style={{ fontSize: 13 }}>
            Forgot password?
          </a>
        </div>

        {err && <div style={{ color: "#d81b60" }}>{err}</div>}
        {msg && <div style={{ color: "#0a7d00" }}>{msg}</div>}

        <Button type="submit" full disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>

        <p className={styles.formFooter}>
          Don’t have an account?{" "}
          <a href="/signup" className={styles.link}>
            Create one
          </a>
        </p>
      </form>
    </div>
  );
}
