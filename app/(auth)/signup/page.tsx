// app/(auth)/signup/page.tsx

"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "../auth.module.css";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { postJSON } from "@/lib/api-client";
import type { User } from "@/lib/types";

export default function SignupPage() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string>();
  const [err, setErr] = useState<string>();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // --- بداية التعديل ---
    // حفظ مرجع للنموذج قبل استدعاء await
    const form = e.currentTarget;
    // --- نهاية التعديل ---

    setErr(undefined);
    setMsg(undefined);
    setLoading(true);

    const f = new FormData(form); // استخدام المتغير الجديد
    const firstName = String(f.get("firstName") || "");
    const lastName = String(f.get("lastName") || "");
    const email = String(f.get("email") || "");
    const password = String(f.get("password") || "");
    const confirm = String(f.get("confirm") || "");

    if (!firstName || !lastName) {
      setLoading(false);
      setErr("First name and last name are required.");
      return;
    }
    if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
      setLoading(false);
      setErr("Please enter a valid email.");
      return;
    }
    if (password.length < 8) {
      setLoading(false);
      setErr("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setLoading(false);
      setErr("Passwords do not match.");
      return;
    }

    const name = `${firstName} ${lastName}`;

    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/signup`;

      const result = await postJSON<User>(apiUrl, {
        name,
        email,
        password,
      });

      if (result.ok) {
        setMsg(
          "Account created successfully! Please check your email to verify your account."
        );
        // --- تعديل هنا: استخدام المتغير form ---
        form.reset();
        // --- نهاية التعديل ---
      } else {
        setErr(result.error);
      }
    } catch (error) {
      console.error("Signup error:", error);
      setErr("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.formContainer}>
      <div className={styles.logoRow}>
        <div className={styles.brand}>
          <Image
            src="/logo.svg"
            alt="Vanta"
            width={500}
            height={170}
            priority
          />
        </div>
        <Link href="/login" className={styles.link}>
          Sign in
        </Link>
      </div>

      <h2 className={styles.heading}>Create an account</h2>
      <p className={styles.sub}>Quick and secure</p>

      <form onSubmit={onSubmit} className={styles.form} noValidate>
        <div className={styles.rowSplit}>
          <Input
            label="First name"
            name="firstName"
            required
            className={styles.lightInput}
            autoComplete="given-name"
          />
          <Input
            label="Last name"
            name="lastName"
            required
            className={styles.lightInput}
            autoComplete="family-name"
          />
        </div>

        <Input
          label="Email"
          name="email"
          type="email"
          required
          className={styles.lightInput}
          autoComplete="email"
        />

        <PasswordInput
          label="Password"
          name="password"
          required
          minLength={8}
          mode="light"
          inputClassName={styles.lightInput}
          buttonClassName={styles.showBtn}
          autoComplete="new-password"
        />

        <PasswordInput
          label="Confirm password"
          name="confirm"
          required
          minLength={8}
          mode="light"
          inputClassName={styles.lightInput}
          buttonClassName={styles.showBtn}
          autoComplete="new-password"
        />

        {err && <div style={{ color: "#d81b60" }}>{err}</div>}
        {msg && <div style={{ color: "#0a7d00" }}>{msg}</div>}

        <button type="submit" className={styles.btnFull} disabled={loading}>
          {loading ? "Creating..." : "Create account"}
        </button>

        <p className={styles.formFooter}>
          Already have an account?{" "}
          <Link href="/login" className={styles.link}>
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
