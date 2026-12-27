import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck, Star } from 'lucide-react';
import { ProviderCard } from '../components/ProviderCard.tsx';
import { ServiceCard } from '../components/ServiceCard.tsx';
import { useApp } from '../context/AppContext.tsx';
import { getCategoryMeta, STRICT_CATEGORIES } from '../lib/catalog.ts';
import { fetchProviderById } from '../lib/firestoreApi.ts';
import { t } from '../lib/i18n.ts';
import type { CategoryId, PublicProviderRecord } from '../types/marketplace.ts';

export function ProvidersPage() {
  const { language, providers, catalogLoading } = useApp();
  const [catFilter, setCatFilter] = useState<CategoryId | 'all'>('all');

  const filtered = providers.filter((p) =>
    catFilter === 'all' ? true : p.categories.includes(catFilter),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          {t(language, 'featuredProvidersTitle')}
        </h1>
        <p className="text-sm sm:text-base text-slate-300">
          {t(language, 'featuredProvidersSubtitle')}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-4">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${
            catFilter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-[#0b1327] border border-slate-800 text-slate-300'
          }`}
        >
          {t(language, 'filterAll')}
        </button>
        {STRICT_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCatFilter(c.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${
              catFilter === c.id
                ? 'bg-blue-600 text-white'
                : 'bg-[#0b1327] border border-slate-800 text-slate-300'
            }`}
          >
            {language === 'bn' ? c.nameBn : c.nameEn}
          </button>
        ))}
      </div>

      {catalogLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 rounded-xl border border-slate-800 bg-[#0b1327] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0b1327] p-10 text-center text-sm text-slate-400">
          No verified providers listed in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => (
            <ProviderCard key={p.id} provider={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ProviderProfilePage({ providerId }: { providerId: string }) {
  const { language, providers, services, navigate } = useApp();
  const [provider, setProvider] = useState<PublicProviderRecord | null>(
    () => providers.find((p) => p.id === providerId) ?? null,
  );
  const [loading, setLoading] = useState(!provider);

  useEffect(() => {
    let active = true;
    fetchProviderById(providerId)
      .then((res) => {
        if (active) setProvider(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [providerId]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="h-64 rounded-2xl border border-slate-800 bg-[#0b1327] animate-pulse" />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Provider not found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'providers' })}
          className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer"
        >
          Back to directory
        </button>
      </div>
    );
  }

  const providerServices = services.filter((s) => s.providerId === provider.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'providers' })}
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to providers
      </button>

      <div className="rounded-2xl border border-slate-800 bg-[#0b1327] p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-3xl font-bold text-white">{provider.businessName}</h1>
              {provider.verified && <ShieldCheck className="w-5 h-5 text-cyan-400" />}
            </div>
            <p className="text-sm text-slate-400">
              {provider.city ? `${provider.city}, ` : ''}
              {provider.country}
              {provider.isDemo ? ` · ${t(language, 'demoLabel')}` : ''}
            </p>
          </div>
          <div className="text-right text-sm text-slate-300 tabular-nums space-y-1">
            <p className="inline-flex items-center gap-1 font-medium text-white">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              {(provider.ratingAvg ?? 0).toFixed(1)} ({provider.ratingCount ?? 0} reviews)
            </p>
            <p className="text-xs text-slate-400">
              {provider.completedJobs ?? 0} completed jobs · Response: {provider.responseTime || 'Under 1 hr'}
            </p>
          </div>
        </div>

        {provider.bio && <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">{provider.bio}</p>}

        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-sky-300 pt-2 border-t border-slate-800">
          <span>
            Categories:{' '}
            {provider.categories
              .map((c) => {
                const m = getCategoryMeta(c);
                return language === 'bn' ? m.nameBn : m.nameEn;
              })
              .join(' · ')}
          </span>
          {provider.skills && provider.skills.length > 0 && (
            <span className="text-slate-400">Skills: {provider.skills.join(', ')}</span>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="font-display text-2xl font-bold text-white">
          Services by {provider.businessName}
        </h2>
        {providerServices.length === 0 ? (
          <p className="text-sm text-slate-400">No published services from this provider yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {providerServices.map((svc) => (
              <ServiceCard key={svc.id} service={svc} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
