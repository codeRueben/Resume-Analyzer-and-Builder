interface InsightCardProps {
  title: string;
  items: string[];
  emptyMessage: string;
  ordered?: boolean;
}

export function InsightCard({ title, items, emptyMessage, ordered = false }: InsightCardProps) {
  const ListTag = ordered ? "ol" : "ul";

  return (
    <section className="glass-card p-6">
      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>

      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{emptyMessage}</p>
      ) : (
        <ListTag className="mt-4 space-y-3 text-sm text-slate-700 marker:text-cyan-500 dark:text-slate-200">
          {items.map((item, index) => (
            <li key={`${title}-${index}`} className={ordered ? "ml-5 list-decimal" : "ml-5 list-disc"}>
              {item}
            </li>
          ))}
        </ListTag>
      )}
    </section>
  );
}
