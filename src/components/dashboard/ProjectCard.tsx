type ProjectCardProps = {
    name: string;
    status: string;
    tasks: number;
};

export default function ProjectCard({
                                        name,
                                        status,
                                        tasks,
                                    }: ProjectCardProps) {
    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">
                    {name}
                </h2>

                <span className="rounded-full bg-white/10 px-3 py-1 text-sm">
          {status}
        </span>
            </div>

            <p className="mt-6 text-gray-400">
                {tasks} active tasks
            </p>
        </div>
    );
}