"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { OrganizationProvider } from "@/context/OrganizationContext";

const navigation = [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Members", href: "/dashboard/members" },
    { label: "Analytics", href: "/dashboard/analytics" },
    { label: "Billing", href: "/dashboard/billing" },
];

export default function DashboardLayout({
                                            children,
                                        }: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const pathname = usePathname();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/login");
    };

    const isActive = (href: string) => {
        if (href === "/dashboard") {
            return pathname === href;
        }

        return pathname.startsWith(href);
    };

    return (
        <OrganizationProvider>
            <div className="flex min-h-screen bg-black text-white">

                {/* Desktop sidebar */}
                <aside className="hidden w-60 shrink-0 border-r border-white/10 bg-[#090909] p-6 md:flex md:flex-col">
                    <Link
                        href="/dashboard"
                        className="mb-12 text-2xl font-bold tracking-tight"
                    >
                        Operon
                    </Link>

                    <nav className="flex flex-col gap-2">
                        {navigation.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={
                                    isActive(item.href) ? "page" : undefined
                                }
                                className={`rounded-lg px-4 py-3 text-sm transition ${
                                    isActive(item.href)
                                        ? "bg-white/10 font-medium text-white"
                                        : "text-gray-400 hover:bg-white/5 hover:text-white"
                                }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="mt-auto border-t border-white/10 pt-5">
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full rounded-lg px-4 py-3 text-left text-sm text-gray-400 transition hover:bg-white/5 hover:text-white"
                        >
                            Logout
                        </button>
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">

                    {/* Header */}
                    <header className="flex min-h-16 items-center justify-between border-b border-white/10 px-4 py-4 sm:px-6 lg:px-10">
                        <Link
                            href="/dashboard"
                            className="text-xl font-bold tracking-tight md:hidden"
                        >
                            Operon
                        </Link>

                        <h1 className="hidden text-lg font-semibold md:block">
                            Operon Platform
                        </h1>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-gray-200"
                        >
                            Logout
                        </button>
                    </header>

                    {/* Mobile navigation */}
                    <nav className="flex gap-2 overflow-x-auto border-b border-white/10 bg-[#090909] px-4 py-3 md:hidden">
                        {navigation.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={
                                    isActive(item.href) ? "page" : undefined
                                }
                                className={`shrink-0 rounded-lg px-4 py-2 text-sm transition ${
                                    isActive(item.href)
                                        ? "bg-white font-medium text-black"
                                        : "text-gray-400 hover:bg-white/10 hover:text-white"
                                }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Page content */}
                    <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10">
                        {children}
                    </main>
                </div>
            </div>
        </OrganizationProvider>
    );
}