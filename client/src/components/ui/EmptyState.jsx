export function EmptyState({ children, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-forest/30 bg-white/50 px-6 py-10 text-center">
      <p role="status" className="text-ink-soft">
        {children}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
