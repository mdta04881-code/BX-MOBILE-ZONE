import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SUPPORTED_COUNTRIES } from '../lib/currency.ts';
import { fetchMyProviderApplication, submitProviderApplication } from '../lib/firestoreApi.ts';
import type { CategoryId, ProviderApplicationRecord } from '../types/marketplace.ts';

export function BecomeProviderPage() {
  const { firebaseUser, isProvider, categories: liveCategories, navigate, showToast, language } = useApp();
  const [existingApp, setExistingApp] = useState<ProviderApplicationRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [country, setCountry] = useState('Bangladesh');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('+880 ');
  const [categories, setCategories] = useState<CategoryId[]>(['mobile-repair']);
  const [skillsText, setSkillsText] = useState('');
  const [experienceYears, setExperienceYears] = useState(2);
  const [bio, setBio] = useState('');
  const [verificationNote, setVerificationNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoading(true);
    fetchMyProviderApplication(firebaseUser.uid)
      .then(setExistingApp)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const toggleCategory = (catId: CategoryId) => {
    setCategories((prev) =>
      prev.includes(catId) ? prev.filter((c) => c !== catId) : [...prev, catId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      navigate({ page: 'login' });
      return;
    }
    setError(null);
    if (categories.length === 0) {
      setError('Select at least one of the three core service categories.');
      return;
    }
    if (businessName.trim().length < 2 || bio.trim().length < 10) {
      setError('Please enter a business name and a brief bio (at least 10 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await submitProviderApplication(firebaseUser.uid, {
        businessName,
        country,
        city,
        phone,
        categories,
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        experienceYears,
        bio,
        verificationNote,
      });
      const updated = await fetchMyProviderApplication(firebaseUser.uid);
      setExistingApp(updated);
      showToast('Provider application submitted for Super Admin review.');
    } catch {
      setError('Could not submit your application. Verify your sign-in status and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-3">
        <p className="text-sm text-cyan-300 font-medium">Independent Specialist Onboarding</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Become a Verified Service Provider
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          Sell verified products, tools, rentals, licenses, firmware, or services across our 13
          marketplace categories. Every provider application is reviewed by a Super Admin before
          listings go live.
        </p>
      </div>

      {isProvider ? (
        <div className="rounded-2xl border border-cyan-500/30 bg-[#0b1327] p-8 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold">
            <ShieldCheck className="w-5 h-5" />
            <span>Your provider account is active</span>
          </div>
          <p className="text-sm text-slate-300">
            Manage your service listings, incoming bookings, availability, and earnings from your
            Provider Dashboard.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'dashboard', section: 'provider' })}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium cursor-pointer"
          >
            Open Provider Dashboard
          </button>
        </div>
      ) : !firebaseUser ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b1327] p-8 space-y-4 text-center">
          <h2 className="font-display text-xl font-semibold text-white">
            Sign in to submit your application
          </h2>
          <p className="text-sm text-slate-400">
            Provider verification applications are securely tied to your verified account.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      ) : loading ? (
        <div className="h-64 rounded-2xl border border-slate-800 bg-[#0b1327] animate-pulse" />
      ) : existingApp && existingApp.status === 'pending' ? (
        <div className="rounded-2xl border border-amber-500/30 bg-[#0b1327] p-8 space-y-3">
          <h2 className="font-display text-xl font-semibold text-white">
            Verification Pending Review
          </h2>
          <p className="text-sm text-slate-300">
            Application for <strong>{existingApp.businessName}</strong> ({existingApp.country}) is
            currently awaiting Super Admin approval. You will be notified inside your dashboard once
            reviewed.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-800 bg-[#0b1327] p-6 sm:p-8 space-y-6"
        >
          {existingApp?.status === 'rejected' && (
            <div className="rounded-lg border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-200">
              Previous application was not approved:{' '}
              {existingApp.reviewNote || 'Please update your details and resubmit.'}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">Business / Specialist Name *</span>
              <input
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Horizon Mobile Lab"
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">Country *</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.name}>
                    {c.name} ({c.dialCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">City</span>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Dhaka, Dubai, Singapore..."
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">International Phone *</span>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-sm text-slate-700 dark:text-slate-300 font-medium">
              Marketplace Categories (select one or more) *
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {liveCategories.map((cat) => {
                const selected = categories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-lg border p-3 text-left text-xs font-medium cursor-pointer transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-500/15 text-blue-700 dark:text-cyan-300'
                        : 'border-slate-300 dark:border-slate-800 bg-white dark:bg-[#070d1d] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {language === 'bn' ? cat.nameBn || cat.nameEn : cat.nameEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">Skills (comma separated)</span>
              <input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="OLED Repair, iOS Backup, YouTube Setup"
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">Years of Experience</span>
              <input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-300 font-medium">Professional Bio *</span>
            <textarea
              required
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe your experience, equipment, or strategy workflow..."
              className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-300 font-medium">Verification Reference / Workshop Note</span>
            <input
              value={verificationNote}
              onChange={(e) => setVerificationNote(e.target.value)}
              placeholder="Portfolio URL, trade license reference, or shop location note"
              className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <p className="text-xs text-slate-400">
            By submitting, you confirm you will never offer unauthorized account bypasses, stolen-device unlocking, fake followers, bots, or policy-violating services.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {submitting ? 'Submitting...' : 'Submit Provider Application'}
          </button>
        </form>
      )}
    </div>
  );
}
