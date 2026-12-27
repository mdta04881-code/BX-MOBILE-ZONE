import React from 'react';
import { Clock, Star } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatMoney } from '../lib/currency.ts';
import { findCategoryInTree, getCategoryDisplayName } from '../lib/catalogTree.ts';
import { t } from '../lib/i18n.ts';
import { CategoryIcon } from './CategoryIcon.tsx';
import type { ServiceRecord } from '../types/marketplace.ts';

export function ServiceCard({ service }: { service: ServiceRecord }) {
  const { language, currency, categories, settings, navigate } = useApp();
  const title = language === 'bn' && service.titleBn ? service.titleBn : service.titleEn;
  const catName = getCategoryDisplayName(categories, service.categoryId, language);
  const treeCat = findCategoryInTree(service.categoryId);

  const modeLabel =
    service.serviceMode === 'in-person'
      ? t(language, 'modeInPerson')
      : service.serviceMode === 'remote'
        ? t(language, 'modeRemote')
        : t(language, 'modeHybrid');

  return (
    <article
      onClick={() => navigate({ page: 'service-detail', slug: service.slug || service.id })}
      className="group liquid-glass rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all hover:border-blue-500/50 hover:-translate-y-0.5"
    >
      <div className="relative h-44 overflow-hidden bg-slate-100 dark:bg-slate-900">
        {service.imageUrl ? (
          <img
            src={service.imageUrl}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${treeCat?.gradientClass ?? 'from-blue-600/20 to-violet-600/20'}`}>
            <CategoryIcon name={treeCat?.icon} className="w-10 h-10 text-blue-600/80 dark:text-cyan-400/80" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-white">
          <span className="truncate">{catName}</span>
          <span>{modeLabel}</span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="space-y-1">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
            {title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            BX MOBILE ZONE · {service.subcategory}
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-end justify-between gap-2">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{t(language, 'startingAt')}</div>
            <div className="font-display font-bold text-lg text-slate-900 dark:text-white tabular-nums">
              {formatMoney(service.basePriceBdt, currency, settings)}
            </div>
          </div>
          <div className="text-right text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
            {service.ratingCount && service.ratingCount > 0 ? (
              <div className="flex items-center justify-end gap-1 text-amber-500 font-semibold tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{(service.ratingAvg ?? 0).toFixed(1)}</span>
              </div>
            ) : null}
            <div className="flex items-center gap-1 justify-end tabular-nums">
              <Clock className="w-3 h-3" />
              <span>{service.durationLabel || `${service.deliveryDays} ${t(language, 'deliveryDays')}`}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
