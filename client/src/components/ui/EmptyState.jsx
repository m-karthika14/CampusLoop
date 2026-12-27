export function EmptyState({ children }) {
  return (
    <p role="status" className="rounded border border-dashed border-forest/30 px-4 py-8 text-center">
      {children}
    </p>
  );
}
