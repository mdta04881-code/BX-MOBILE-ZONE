import React from 'react';
import { BadgeCheck, MapPin, Star } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { getCategoryDisplayName } from '../lib/catalogTree.ts';
import type { PublicProviderRecord } from '../types/marketplace.ts';

export function ProviderCard({ provider }: { provider: PublicProviderRecord }) {
  const { language, categories, navigate } = useApp();

  return (
    <article
      onClick={() => navigate({ page: 'provider-profile', providerId: provider.id })}
      className="liquid-glass rounded-xl p-5 flex flex-col gap-3 cursor-pointer hover:border-blue-500/50 transition-all hover:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white truncate">
              {provider.businessName}
            </h3>
            {provider.verified && (
              <BadgeCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0" />
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
            {provider.headline || provider.bio}
          </p>
        </div>
        {provider.ratingCount && provider.ratingCount > 0 ? (
          <div className="flex items-center gap-1 text-xs font-semibold text-amber-500 shrink-0 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            <span>{(provider.ratingAvg ?? 0).toFixed(1)}</span>
          </div>
        ) : null}
      </div>

      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
        {provider.bio}
      </p>

      <div className="mt-auto pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1 truncate">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          {[provider.city, provider.country].filter(Boolean).join(', ')}
        </span>
        <span className="truncate font-medium text-blue-600 dark:text-cyan-400">
          {provider.categories[0] ? getCategoryDisplayName(categories, provider.categories[0], language) : ''}
        </span>
      </div>
    </article>
  );
}
