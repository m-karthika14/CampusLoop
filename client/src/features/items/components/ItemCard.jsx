import { Link } from 'react-router-dom';

import { trackPointer } from '../../../components/motion/primitives.jsx';
import { toneFor } from '../../../components/ui/Avatar.jsx';

export function ItemCard({ item, isOwn, showOwner = true }) {
  const tone = toneFor(item.category);

  return (
    <Link
      to={`/items/${item.id}`}
      onPointerMove={trackPointer}
      className="group spotlight block overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      {item.imageUrl ? (
        <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-40 w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
      ) : (
        <div
          className="flex h-40 w-full items-center justify-center font-display text-4xl font-semibold opacity-90"
          style={{ backgroundColor: tone.bg, color: tone.fg }}
          aria-hidden="true"
        >
          {item.category.charAt(0)}
        </div>
      )}
      <div className="p-4">
        <h3 className="font-display text-lg font-semibold leading-snug text-forest">{item.title}</h3>
        <p className="mt-1 text-sm text-ink-soft">
          {item.category} · {item.condition}
        </p>
        {(showOwner || item.status === 'inactive') && (
          <p className="mt-1 text-sm text-ink-soft">
            {showOwner && (isOwn ? 'Your listing' : `Lent by ${item.owner.name}`)}
            {item.status === 'inactive' && `${showOwner ? ' · ' : ''}Inactive`}
          </p>
        )}
      </div>
    </Link>
  );
}
