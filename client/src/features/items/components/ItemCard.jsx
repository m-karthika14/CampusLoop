import { Link } from 'react-router-dom';

export function ItemCard({ item, isOwn }) {
  return (
    <Link
      to={`/items/${item.id}`}
      className="block rounded border border-forest/20 bg-white p-4 hover:border-forest/50"
    >
      {item.imageUrl ? (
        <img src={item.imageUrl} alt="" className="mb-3 h-36 w-full rounded object-cover" />
      ) : (
        <div className="mb-3 flex h-36 w-full items-center justify-center rounded bg-sage text-forest/60" aria-hidden="true">
          No photo
        </div>
      )}
      <h3 className="font-semibold text-forest">{item.title}</h3>
      <p className="mt-1 text-sm">
        {item.category} · {item.condition}
      </p>
      <p className="mt-1 text-sm text-forest/70">
        {isOwn ? 'Your listing' : `Lent by ${item.owner.name}`}
        {item.status === 'inactive' && ' · Inactive'}
      </p>
    </Link>
  );
}
