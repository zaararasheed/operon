"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SignupPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleSignup = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        const { error } = await supabase.auth.signUp({
            email,
            password,
        });

        if (error) {
            alert(error.message);
            return;
        }

        alert("Account created successfully");
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-black text-white">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8">
                <h1 className="mb-6 text-3xl font-bold">
                    Create your Operon account
                </h1>

                <form
                    onSubmit={handleSignup}
                    className="space-y-4"
                >
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) =>
                            setEmail(e.target.value)
                        }
                        className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 outline-none"
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 outline-none"
                    />

                    <button
                        type="submit"
                        className="w-full rounded-lg bg-white py-3 font-semibold text-black transition hover:opacity-90"
                    >
                        Create Account
                    </button>
                </form>
            </div>
        </main>
    );
}