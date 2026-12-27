import React, { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import { FAQ_ITEMS, IMAGE_ASSETS } from '../lib/catalog.ts';
import { createSupportTicket } from '../lib/firestoreApi.ts';

export function InfoPage({
  page,
}: {
  page: 'about' | 'contact' | 'faq' | 'terms' | 'privacy-policy' | 'refund-policy' | 'shipping-policy';
}) {
  const { language, firebaseUser, profile, settings, showToast, navigate } = useApp();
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
      showToast(language === 'bn' ? 'সাপোর্ট বার্তা পাঠানো হয়েছে।' : 'Support inquiry submitted.');
    } catch {
      showToast(language === 'bn' ? 'বার্তা পাঠানো যায়নি।' : 'Could not submit inquiry. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (page === 'about') {
    const aboutCopy = language === 'bn' ? settings?.aboutBn : settings?.aboutEn;
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="space-y-3 max-w-2xl">
          <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-white">
            About BX MOBILE ZONE
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {aboutCopy ||
              'BX MOBILE ZONE is a direct global digital and mobile marketplace offering accessories, official device information checks, authorized software tool rentals, activations, repair equipment, schematics, firmware, devices, and lawful digital services.'}
          </p>
        </div>
        <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
          <img
            src={IMAGE_ASSETS.providerLab}
            alt="BX MOBILE ZONE engineering environment"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="liquid-glass rounded-xl p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Direct Fulfillment</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Every product, digital license, rental, and service is fulfilled directly by BX MOBILE ZONE for consistent quality and accountability.
            </p>
          </div>
          <div className="liquid-glass rounded-xl p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Global &amp; Bilingual</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              English and Bangla interfaces with BDT as the default base currency and honest currency formatting.
            </p>
          </div>
          <div className="liquid-glass rounded-xl p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Strict Compliance</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Stolen-device unlocking, IMEI alteration, unauthorized bypasses, and fake engagement are strictly prohibited.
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
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Contact Support</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Have a question about a product, service, or existing order? Send our team a message directly.
          </p>
          {(settings?.supportEmail || settings?.supportPhone) && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settings.supportEmail ? `Email: ${settings.supportEmail}` : ''}
              {settings.supportEmail && settings.supportPhone ? ' · ' : ''}
              {settings.supportPhone ? `Phone: ${settings.supportPhone}` : ''}
            </p>
          )}
        </div>
        <form onSubmit={handleContact} className="liquid-glass rounded-2xl p-6 sm:p-8 space-y-4">
          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-700 dark:text-slate-300 font-medium">Subject *</span>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Order inquiry, product question, or technical assistance"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-700 dark:text-slate-300 font-medium">Message *</span>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our team assist you?"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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

  if (page === 'faq') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Clear answers about orders, sandbox payments, policies, and support.
          </p>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
          {FAQ_ITEMS.map((item) => (
            <div key={item.qEn} className="py-5 space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {language === 'bn' ? item.qBn : item.qEn}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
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
        'BX MOBILE ZONE operates as a single-owner direct marketplace supplying mobile hardware accessories, authorized software tool rentals, official licenses, repair equipment, schematics, firmware resources, devices, and lawful digital services.',
        'Unauthorized account bypasses, stolen-device unlocking, IMEI alteration, security circumvention, fake followers, bots, or fraudulent requests are strictly prohibited.',
        'Online payments currently run in Sandbox Mode. No real monetary charges are processed until verified merchant gateways are connected.',
      ],
    },
    'privacy-policy': {
      title: 'Privacy Policy',
      body: [
        'Customer account details, email addresses, phone numbers, saved addresses, order history, and support tickets are isolated behind authenticated database rules accessible only to the account owner and authorized store operations.',
        'BX MOBILE ZONE never collects or stores raw credit/debit card numbers or CVVs.',
      ],
    },
    'refund-policy': {
      title: 'Refund & Cancellation Policy',
      body: [
        'Customers may cancel Pending orders directly from their Account Orders page before processing begins.',
        'For confirmed or delivered orders, submit a refund request or support ticket directly inside your Account portal for review.',
        'During Sandbox Mode, no real charges occur, so refund workflows operate as test records.',
      ],
    },
    'shipping-policy': {
      title: 'Shipping & Digital Delivery Policy',
      body: [
        'Digital products, tool activations, credits, firmware files, and remote services are delivered electronically to your order dashboard or specified contact details after confirmation.',
        'Physical products (accessories, repair boxes, equipment, smartphones, computers) ship according to the flat shipping fee configured at checkout and the estimated delivery window shown on the listing.',
      ],
    },
  }[page];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">{legalContent.title}</h1>
      <div className="liquid-glass rounded-2xl p-8 space-y-4">
        {legalContent.body.map((p, i) => (
          <p key={i} className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
}
