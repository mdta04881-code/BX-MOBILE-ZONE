import React, { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import { FAQ_ITEMS, IMAGE_ASSETS } from '../lib/catalog.ts';
import { createSupportTicket } from '../lib/firestoreApi.ts';

export function InfoPage({
  page,
}: {
  page: 'about' | 'contact' | 'help' | 'faq' | 'terms' | 'privacy' | 'refund';
}) {
  const { language, firebaseUser, profile, showToast, navigate } = useApp();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      navigate({ page: 'login' });
      return;
    }
    setSending(true);
    try {
      await createSupportTicket({
        ownerId: firebaseUser.uid,
        ownerName: profile?.displayName || firebaseUser.displayName || 'Customer',
        type: 'contact',
        subject,
        message,
      });
      setSubject('');
      setMessage('');
      showToast('Support inquiry submitted.');
    } catch {
      showToast('Could not submit inquiry. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (page === 'about') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="space-y-3 max-w-2xl">
          <h1 className="font-display text-4xl font-bold text-white">About BX MOBILE ZONE</h1>
          <p className="text-base text-slate-300 leading-relaxed">
            BX MOBILE ZONE is an international multi-vendor service marketplace strictly dedicated to
            three areas: Mobile Repair &amp; Servicing, Mobile Software &amp; Setup, and
            policy-compliant Social Media Services.
          </p>
        </div>
        <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-800">
          <img
            src={IMAGE_ASSETS.providerLab}
            alt="BX MOBILE ZONE engineering environment"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-800 bg-[#0b1327] p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">Global &amp; Bilingual</h2>
            <p className="text-sm text-slate-400">
              Built for customers and verified providers across borders with English and Bangla
              interfaces and multi-currency pricing defaulting to BDT.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b1327] p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">Strict Scope</h2>
            <p className="text-sm text-slate-400">
              By staying focused on hardware repair, legitimate software care, and organic social
              growth, moderation stays fast and standards stay clear.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b1327] p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">Zero Illegal Services</h2>
            <p className="text-sm text-slate-400">
              Unauthorized account bypasses, stolen-device unlocking, fake followers, and bots are
              strictly prohibited across all listings.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'contact') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-white">Contact Support</h1>
          <p className="text-sm text-slate-400">
            Submit an inquiry directly to the BX MOBILE ZONE Super Admin support queue.
          </p>
        </div>
        <form onSubmit={handleContact} className="rounded-2xl border border-slate-800 bg-[#0b1327] p-6 sm:p-8 space-y-4">
          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-300 font-medium">Subject *</span>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Booking question, provider verification, or feedback"
              className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-300 font-medium">Message *</span>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our team assist you?"
              className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <button
            type="submit"
            disabled={sending}
            className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
          >
            {firebaseUser ? (sending ? 'Sending...' : 'Send Message') : 'Sign In to Submit'}
          </button>
        </form>
      </div>
    );
  }

  if (page === 'faq' || page === 'help') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-white">
            {page === 'help' ? 'Help Center' : 'Frequently Asked Questions'}
          </h1>
          <p className="text-sm text-slate-400">
            Clear answers about bookings, sandbox checkout, allowed services, and provider onboarding.
          </p>
        </div>
        <div className="divide-y divide-slate-800 border-t border-b border-slate-800">
          {FAQ_ITEMS.map((item) => (
            <div key={item.qEn} className="py-5 space-y-2">
              <h2 className="font-display text-lg font-semibold text-white">
                {language === 'bn' ? item.qBn : item.qEn}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {language === 'bn' ? item.aBn : item.aEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const legalContent = {
    terms: {
      title: 'Terms and Conditions',
      body: [
        'BX MOBILE ZONE operates exclusively within three main service categories: Mobile Repair & Servicing, Mobile Software & Setup, and Social Media Services.',
        'Unauthorized account bypasses, stolen-device unlocking, security circumvention, fake followers, fake likes, bots, or spam services are strictly prohibited and result in immediate removal.',
        'Independent service providers are responsible for delivering accurate diagnostics, transparent package pricing, and honoring agreed delivery timelines.',
        'Payment integrations currently operate in Sandbox Mode. No live charges are collected until official merchant gateways are configured and enabled.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      body: [
        'Personal details such as email addresses, international phone numbers, saved addresses, and device notes are isolated behind role-based security rules accessible only to the account owner and authorized Super Admins.',
        'Public provider profiles intentionally exclude private contact email addresses, phone numbers, and street addresses.',
        'BX MOBILE ZONE never stores raw debit or credit card numbers.',
      ],
    },
    refund: {
      title: 'Refund & Cancellation Policy',
      body: [
        'Customers may cancel orders while in Pending status directly from their Customer Dashboard.',
        'Once a provider confirms or starts work, any cancellation or quality concern can be escalated through an order dispute ticket for Super Admin review.',
        'During Sandbox Mode, no real monetary charges occur, so refund workflows are simulated for operational verification.',
      ],
    },
  }[page];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <h1 className="font-display text-3xl font-bold text-white">{legalContent.title}</h1>
      <div className="rounded-2xl border border-slate-800 bg-[#0b1327] p-8 space-y-4">
        {legalContent.body.map((p, i) => (
          <p key={i} className="text-sm text-slate-300 leading-relaxed">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
}
