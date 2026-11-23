"use client";

import { useState } from "react";

type CreateProjectModalProps = {
    onClose: () => void;
    onCreateProject: (
        project: {
            name: string;
            status: string;
            tasks: number;
        }
    ) => Promise<void>;
};

export default function CreateProjectModal({
                                               onClose,
                                               onCreateProject,
                                           }: CreateProjectModalProps) {
    const [name, setName] = useState("");
    const [status, setStatus] = useState("Planning");
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        if (isSubmitting) return;

        setError(null);
        setIsSubmitting(true);

        try {
            await onCreateProject({
                name,
                status,
                tasks: 0,
            });
        } catch (submitError) {
            setError(
                submitError instanceof Error
                    ? submitError.message
                    : "Unable to create project."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-project-title"
                className="my-auto w-full max-w-md rounded-2xl border border-white/10 bg-[#111] p-6 text-white shadow-2xl"
            >
                <div className="flex items-center justify-between">
                    <h2
                        id="create-project-title"
                        className="text-xl font-semibold"
                    >
                        Create Project
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label="Close dialog"
                        className="rounded-lg px-2 py-1 text-gray-400 transition hover:bg-white/10 hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="mt-6 space-y-5"
                >
                    <div className="space-y-2">
                        <label
                            htmlFor="project-name"
                            className="text-sm text-gray-300"
                        >
                            Project name
                        </label>

                        <input
                            id="project-name"
                            type="text"
                            required
                            minLength={2}
                            maxLength={100}
                            placeholder="Enter project name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            disabled={isSubmitting}
                            className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 text-sm outline-none transition focus:border-white/30 disabled:opacity-50"
                        />
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="project-status"
                            className="text-sm text-gray-300"
                        >
                            Status
                        </label>

                        <select
                            id="project-status"
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            disabled={isSubmitting}
                            className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 text-sm outline-none transition focus:border-white/30 disabled:opacity-50"
                        >
                            <option>Planning</option>
                            <option>In Progress</option>
                            <option>Completed</option>
                        </select>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
                        >
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting || name.trim().length < 2}
                        className="w-full rounded-lg bg-white py-3 text-sm font-semibold text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isSubmitting ? "Creating..." : "Create Project"}
                    </button>
                </form>
            </div>
        </div>
    );
}