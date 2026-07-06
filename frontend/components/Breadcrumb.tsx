import Link from 'next/link';

interface Crumb {
  label: string;
  href?: string;
}

export default function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1 text-sm mb-5">
      {crumbs.map((crumb, i) => {
        const isLast = i === crumbs.length - 1;
        return (
          <span key={i} className="flex items-center gap-1 min-w-0">
            {i > 0 && <span className="text-gray-300 select-none shrink-0">/</span>}
            {!isLast && crumb.href ? (
              <Link href={crumb.href} className="text-gray-400 hover:text-teal-600 transition-colors truncate">
                {crumb.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-gray-700 font-medium truncate max-w-56' : 'text-gray-400 truncate'}>
                {crumb.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
