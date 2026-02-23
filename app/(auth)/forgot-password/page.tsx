"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "../auth.module.css";
import { Input } from "@/components/ui/Input";
import { postJSON } from "@/lib/api-client";
import AuthScaffold from "../AuthScaffold";

export default function ForgotPasswordPage() {
    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState<string>();
    const [err, setErr] = useState<string>();

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setErr(undefined);
        setMsg(undefined);
        setLoading(true);

        const f = new FormData(e.currentTarget);
        const email = String(f.get("email") || "");

        if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
            setLoading(false);
            setErr("Please enter a valid email.");
            return;
        }

        try {
            // Backend expects { email: "..." } at /auth/forget-password
            const apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/forget-password`;
            const result = await postJSON(apiUrl, { email });

            if (result.ok) {
                setMsg("If an account exists, a reset link has been sent.");
            } else {
                setErr(result.error);
            }
        } catch (error) {
            console.error("Forgot password error:", error);
            setErr("An error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthScaffold
            heroTitle="Recover Access"
            heroText="Don't worry, we'll help you get back to your data."
        >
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

                <h2 className={styles.title}>Forgot Password?</h2>
                <p className={styles.sub}>Enter your email to receive a reset link.</p>

                <form onSubmit={onSubmit} className={styles.row} noValidate>
                    <Input label="Email" name="email" type="email" required />

                    {err && <div style={{ color: "#d81b60" }}>{err}</div>}
                    {msg && <div style={{ color: "#0a7d00" }}>{msg}</div>}

                    <button
                        type="submit"
                        className={styles.btnFull}
                        disabled={loading}
                        style={{ marginTop: 20 }}
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>

                    <p className={styles.formFooter}>
                        Remember your password?{" "}
                        <Link href="/login" className={styles.link}>
                            Sign in
                        </Link>
                    </p>
                </form>
            </div>
        </AuthScaffold>
    );
}
