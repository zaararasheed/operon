"use client";

import { useEffect, useState } from "react";
import OrganizationSwitcher from "@/components/organization/OrganizationSwitcher";
import { useSharedOrganization } from "@/context/OrganizationContext";
import {
    getOrganizationProjects,
    type Project,
} from "@/lib/projects";
import { getOrganizationMembers } from "@/lib/members";

type AnalyticsState = {
    organizationId: string;
    projects: Project[] | null;
    memberCount: number | null;
    projectError: string | null;
    memberError: string | null;
};

type StatusMetric = {
    label: string;
    count: number;
    color: string;
};

function StatCard({
                      label,
                      value,
                      description,
                  }: {
    label: string;
    value: string | number;
    description: string;
}) {
    return (
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#101010] p-5 sm:p-6">
            <p className="text-sm font-medium text-gray-400">
                {label}
            </p>

            <p className="mt-4 text-3xl font-semibold tracking-tight text-white">
                {value}
            </p>

            <p className="mt-2 text-xs text-gray-500">
                {description}
            </p>
        </div>
    );
}

export default function AnalyticsPage() {
    const {
        organizations,
        activeOrganization,
        isLoading: isOrganizationLoading,
        selectOrganization,
    } = useSharedOrganization();

    const [analytics, setAnalytics] =
        useState<AnalyticsState | null>(null);

    const organizationId = activeOrganization?.id ?? null;

    const isAnalyticsLoading =
        organizationId !== null &&
        analytics?.organizationId !== organizationId;

    useEffect(() => {
        if (!organizationId) {
            return;
        }

        const currentOrganizationId = organizationId;
        let isMounted = true;

        async function loadAnalytics() {
            const [projectsResult, membersResult] =
                await Promise.all([
                    getOrganizationProjects(currentOrganizationId),
                    getOrganizationMembers(currentOrganizationId),
                ]);

            if (!isMounted) {
                return;
            }

            setAnalytics({
                organizationId: currentOrganizationId,
                projects: projectsResult.error
                    ? null
                    : projectsResult.data ?? [],
                memberCount: membersResult.error
                    ? null
                    : membersResult.data?.length ?? 0,
                projectError:
                    projectsResult.error?.message ?? null,
                memberError:
                    membersResult.error?.message ?? null,
            });
        }

        void loadAnalytics();

        return () => {
            isMounted = false;
        };
    }, [organizationId]);

    const currentAnalytics =
        analytics?.organizationId === organizationId
            ? analytics
            : null;

    const projects = currentAnalytics?.projects ?? null;
    const memberCount = currentAnalytics?.memberCount ?? null;

    const totalProjects = projects?.length ?? 0;

    const getStatusCount = (status: string): number => {
        if (!projects) {
            return 0;
        }

        return projects.filter(
            (project) =>
                project.status.trim().toLowerCase() ===
                status.toLowerCase()
        ).length;
    };

    const planningCount = getStatusCount("Planning");
    const inProgressCount = getStatusCount("In Progress");
    const completedCount = getStatusCount("Completed");

    const activeTasks =
        projects?.reduce(
            (total, project) => total + project.tasks,
            0
        ) ?? 0;

    const statusMetrics: StatusMetric[] = [
        {
            label: "Planning",
            count: planningCount,
            color: "bg-blue-400",
        },
        {
            label: "In Progress",
            count: inProgressCount,
            color: "bg-amber-400",
        },
        {
            label: "Completed",
            count: completedCount,
            color: "bg-emerald-400",
        },
    ];

    const projectMetricsAvailable =
        currentAnalytics?.projectError === null &&
        currentAnalytics !== null;

    const memberMetricsAvailable =
        currentAnalytics?.memberError === null &&
        currentAnalytics !== null;

    return (
        <main className="mx-auto w-full max-w-7xl space-y-8">
            <section className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm text-gray-500">
                        Workspace overview
                    </p>

                    <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
                        Analytics
                    </h1>

                    <p className="mt-2 text-sm text-gray-400">
                        An overview of your organization&apos;s projects and team.
                    </p>
                </div>

                <OrganizationSwitcher
                    organizations={organizations}
                    activeOrganization={activeOrganization}
                    onSelectOrganization={selectOrganization}
                    isLoading={isOrganizationLoading}
                />
            </section>

            {isOrganizationLoading ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-sm text-gray-400">
                    Loading organizations...
                </div>
            ) : !activeOrganization ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-8">
                    <h2 className="text-lg font-medium text-white">
                        No organization selected
                    </h2>

                    <p className="mt-2 text-sm text-gray-400">
                        Select or create an organization to view its analytics.
                    </p>
                </div>
            ) : isAnalyticsLoading ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-sm text-gray-400">
                    Loading organization analytics...
                </div>
            ) : (
                <>
                    <section>
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-white">
                                Key metrics
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Current figures for {activeOrganization.name}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <StatCard
                                label="Total Projects"
                                value={
                                    projectMetricsAvailable
                                        ? totalProjects
                                        : "—"
                                }
                                description="Projects in this organization"
                            />

                            <StatCard
                                label="In Progress"
                                value={
                                    projectMetricsAvailable
                                        ? inProgressCount
                                        : "—"
                                }
                                description="Projects currently underway"
                            />

                            <StatCard
                                label="Team Members"
                                value={
                                    memberMetricsAvailable
                                        ? memberCount ?? "—"
                                        : "—"
                                }
                                description="Members in this organization"
                            />

                            <StatCard
                                label="Active Tasks"
                                value={
                                    projectMetricsAvailable
                                        ? activeTasks
                                        : "—"
                                }
                                description="Tasks recorded across projects"
                            />
                        </div>
                    </section>

                    {currentAnalytics?.projectError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300"
                        >
                            Project analytics could not be loaded:{" "}
                            {currentAnalytics.projectError}
                        </div>
                    )}

                    {currentAnalytics?.memberError && (
                        <div
                            role="alert"
                            className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300"
                        >
                            Team member analytics could not be loaded:{" "}
                            {currentAnalytics.memberError}
                        </div>
                    )}

                    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border border-white/10 bg-[#101010] p-5 sm:p-6">
                            <h2 className="text-lg font-semibold text-white">
                                Project status
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Distribution by current project status
                            </p>

                            {projects === null ? (
                                <p className="mt-8 text-sm text-gray-500">
                                    Project status data is unavailable.
                                </p>
                            ) : totalProjects === 0 ? (
                                <p className="mt-8 text-sm text-gray-500">
                                    No projects available to analyze yet.
                                </p>
                            ) : (
                                <div className="mt-8 space-y-6">
                                    {statusMetrics.map((metric) => {
                                        const percentage =
                                            (metric.count / totalProjects) * 100;

                                        return (
                                            <div key={metric.label}>
                                                <div className="mb-2 flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`h-2.5 w-2.5 rounded-full ${metric.color}`}
                                                        />

                                                        <span className="text-sm text-gray-300">
                                                            {metric.label}
                                                        </span>
                                                    </div>

                                                    <span className="text-sm tabular-nums text-gray-400">
                                                        {metric.count}
                                                        <span className="ml-2 text-gray-600">
                                                            ({Math.round(percentage)}%)
                                                        </span>
                                                    </span>
                                                </div>

                                                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                                                    <div
                                                        className={`h-full rounded-full ${metric.color}`}
                                                        style={{
                                                            width: `${percentage}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border border-white/10 bg-[#101010] p-5 sm:p-6">
                            <h2 className="text-lg font-semibold text-white">
                                Project summary
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                A breakdown of the organization&apos;s project portfolio
                            </p>

                            {projects === null ? (
                                <p className="mt-8 text-sm text-gray-500">
                                    Project summary is unavailable.
                                </p>
                            ) : (
                                <div className="mt-6 divide-y divide-white/10">
                                    <div className="flex items-center justify-between py-4">
                                        <span className="text-sm text-gray-400">
                                            Total projects
                                        </span>

                                        <span className="font-semibold tabular-nums text-white">
                                            {totalProjects}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between py-4">
                                        <span className="text-sm text-gray-400">
                                            Planning
                                        </span>

                                        <span className="font-semibold tabular-nums text-white">
                                            {planningCount}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between py-4">
                                        <span className="text-sm text-gray-400">
                                            In progress
                                        </span>

                                        <span className="font-semibold tabular-nums text-white">
                                            {inProgressCount}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between py-4">
                                        <span className="text-sm text-gray-400">
                                            Completed
                                        </span>

                                        <span className="font-semibold tabular-nums text-white">
                                            {completedCount}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                </>
            )}
        </main>
    );
}