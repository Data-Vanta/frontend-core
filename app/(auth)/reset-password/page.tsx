"use client";
import { useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import styles from "../auth.module.css";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { postJSON } from "@/lib/api-client";
import AuthScaffold from "../AuthScaffold";

function ResetPasswordForm() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams.get("token");

    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState<string>();
    const [err, setErr] = useState<string>();

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setErr(undefined);
        setMsg(undefined);
        setLoading(true);

        if (!token) {
            setErr("Invalid or missing token.");
            setLoading(false);
            return;
        }

        const f = new FormData(e.currentTarget);
        const password = String(f.get("password") || "");
        const confirm = String(f.get("confirm") || "");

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

        try {
            const apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/change-password?token=${token}`;
            const result = await postJSON(apiUrl, { password });

            if (result.ok) {
                setMsg("Password changed successfully! Redirecting to login...");
                setTimeout(() => {
                    router.push("/login");
                }, 2000);
            } else {
                console.log(result.error);
                setErr(result.error || "Failed to reset password.");
            }
        } catch (error) {
            console.error("Reset password error:", error);
            setErr("An error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    if (!token) {
        return (
            <div className={styles.card}>
                <div className={styles.logoRow}>
                    <Image src="/logo.svg" alt="Vanta" width={500} height={170} className={styles.logoMark} />
                </div>
                <h2 className={styles.title} style={{ color: '#d81b60' }}>Invalid Link</h2>
                <p className={styles.sub}>This password reset link is invalid or has expired.</p>
                <Link href="/forgot-password" className={styles.link}>Request a new one</Link>
            </div>
        )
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

            <h2 className={styles.title}>Reset Password</h2>
            <p className={styles.sub}>Enter your new password.</p>

            <form onSubmit={onSubmit} className={styles.row} noValidate>
                <PasswordInput
                    label="New Password"
                    name="password"
                    required
                    minLength={8}
                    mode="light"
                    inputClassName={styles.lightInput}
                    buttonClassName={styles.showBtn}
                />
                <PasswordInput
                    label="Confirm Password"
                    name="confirm"
                    required
                    minLength={8}
                    mode="light"
                    inputClassName={styles.lightInput}
                    buttonClassName={styles.showBtn}
                />

                {err && <div style={{ color: "#d81b60" }}>{err}</div>}
                {msg && <div style={{ color: "#0a7d00" }}>{msg}</div>}

                <button
                    type="submit"
                    className={styles.btnFull}
                    disabled={loading}
                    style={{ marginTop: 20 }}
                >
                    {loading ? "Updating..." : "Update Password"}
                </button>

                <p className={styles.formFooter}>
                    <Link href="/login" className={styles.link}>
                        Back to Sign in
                    </Link>
                </p>
            </form>
        </div>
    );
}

export default function ResetPasswordPage() {
    return (
        <AuthScaffold
            heroTitle="Secure Access"
            heroText="Set a new password to secure your account."
        >
            <Suspense fallback={<div>Loading...</div>}>
                <ResetPasswordForm />
            </Suspense>
        </AuthScaffold>
    );
}
