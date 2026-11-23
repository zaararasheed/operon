type StatCardProps = {
    title: string;
    value: string;
};

export default function StatCard({
                                     title,
                                     value,
                                 }: StatCardProps) {
    return (
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#101010] p-5 transition-colors hover:bg-[#141414] sm:p-6">
            <p className="text-sm font-medium text-gray-400">
                {title}
            </p>

            <p className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {value}
            </p>
        </div>
    );
}