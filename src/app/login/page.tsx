"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const router = useRouter();

    const handleLogin = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            alert(error.message);
            return;
        }

        router.push("/dashboard");
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-black text-white">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8">
                <h1 className="mb-6 text-3xl font-bold">
                    Login to Operon
                </h1>

                <form
                    onSubmit={handleLogin}
                    className="space-y-4"
                >
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) =>
                            setEmail(e.target.value)
                        }
                        required
                        className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 outline-none"
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        required
                        className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 outline-none"
                    />

                    <button
                        type="submit"
                        className="w-full rounded-lg bg-white py-3 font-semibold text-black transition hover:opacity-90"
                    >
                        Login
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-white/60">
                    Don&apos;t have an account?{" "}
                    <Link
                        href="/signup"
                        className="font-semibold text-white underline underline-offset-4 transition hover:text-white/80"
                    >
                        Create an account
                    </Link>
                </p>
            </div>
        </main>
    );

}