import React, { useEffect, useState } from 'react';
import { Search, Send } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatMoney } from '../lib/currency.ts';
import {
  fetchOrderByNumberForUser,
  fetchOrderHistory,
  fetchOrderMessages,
  sendOrderMessage,
} from '../lib/firestoreApi.ts';
import type { OrderHistoryRecord, OrderMessageRecord, OrderRecord } from '../types/marketplace.ts';

export function TrackOrderPage({ initialOrderNumber = '' }: { initialOrderNumber?: string }) {
  const { firebaseUser, profile, isSuperAdmin, currency, settings, navigate, showToast } = useApp();
  const [queryNum, setQueryNum] = useState(initialOrderNumber);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [history, setHistory] = useState<OrderHistoryRecord[]>([]);
  const [messages, setMessages] = useState<OrderMessageRecord[]>([]);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);

  const runLookup = async (code: string) => {
    if (!firebaseUser || !code.trim()) return;
    setSearching(true);
    setNotFound(false);
    try {
      const found = await fetchOrderByNumberForUser(code, firebaseUser.uid, isSuperAdmin);
      if (!found) {
        setOrder(null);
        setNotFound(true);
        return;
      }
      setOrder(found);
      const [h, m] = await Promise.all([fetchOrderHistory(found.id), fetchOrderMessages(found.id)]);
      setHistory(h);
      setMessages(m);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (firebaseUser && initialOrderNumber) {
      runLookup(initialOrderNumber);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser, initialOrderNumber]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !order || !msgText.trim()) return;
    setSending(true);
    try {
      await sendOrderMessage(
        order.id,
        firebaseUser.uid,
        profile?.displayName || firebaseUser.displayName || 'Customer',
        isSuperAdmin ? 'super_admin' : 'customer',
        msgText,
      );
      setMsgText('');
      setMessages(await fetchOrderMessages(order.id));
      showToast('Message sent.');
    } catch {
      showToast('Could not send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Track Order</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Enter your order number (for example, <span className="font-mono text-slate-800 dark:text-slate-200">BXM-...</span>) to view live status and updates.
        </p>
      </div>

      {!firebaseUser ? (
        <div className="liquid-glass rounded-2xl p-8 text-center space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            For privacy, order tracking is restricted to the signed-in customer who placed the order.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium cursor-pointer"
          >
            Sign In to Track Order
          </button>
        </div>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runLookup(queryNum);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={queryNum}
                onChange={(e) => setQueryNum(e.target.value)}
                placeholder="BXM-261227-XXXXXX"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-3 font-mono text-sm text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              {searching ? 'Checking...' : 'Track Order'}
            </button>
          </form>

          {notFound && (
            <div className="liquid-glass rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
              No matching order found under your account. Check the order number or open your Orders page.
            </div>
          )}

          {order && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                <div className="liquid-glass rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div>
                      <p className="font-mono text-xs text-blue-600 dark:text-cyan-300">{order.orderNumber}</p>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
                        {order.serviceTitle}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{order.packageName}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Status</p>
                      <p className="font-semibold text-blue-600 dark:text-cyan-300 capitalize">
                        {order.status.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <p className="text-slate-500">Order Date</p>
                      <p className="text-slate-800 dark:text-slate-200 font-mono mt-0.5">{order.bookingDate}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total (Sandbox)</p>
                      <p className="text-slate-800 dark:text-slate-200 font-mono mt-0.5 tabular-nums">
                        {formatMoney(order.priceBdt, currency, settings)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Payment</p>
                      <p className="text-amber-600 dark:text-amber-300 mt-0.5 capitalize">
                        {order.paymentStatus.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                  {order.adminCustomerNote && (
                    <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3 text-xs text-slate-700 dark:text-slate-200">
                      <strong>Store update:</strong> {order.adminCustomerNote}
                    </div>
                  )}
                </div>

                <div className="liquid-glass rounded-2xl p-6 space-y-4">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Status Timeline
                  </h3>
                  {history.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">No history recorded yet.</p>
                  ) : (
                    <ol className="space-y-3 border-l border-slate-300 dark:border-slate-700 pl-4">
                      {history.map((h) => (
                        <li key={h.id} className="space-y-0.5">
                          <p className="text-sm font-medium text-slate-900 dark:text-white capitalize">
                            {h.status.replace(/_/g, ' ')}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{h.note}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 liquid-glass rounded-2xl p-6 flex flex-col gap-4 min-h-[380px]">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Order Conversation
                </h3>
                <div className="flex-1 space-y-3 max-h-80 overflow-y-auto pr-1">
                  {messages.length === 0 ? (
                    <p className="text-xs text-slate-500">No messages yet. Ask a question about your order.</p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-lg p-3 text-xs space-y-1 ${
                          m.senderId === firebaseUser.uid
                            ? 'bg-blue-500/15 border border-blue-500/30 ml-6'
                            : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mr-6'
                        }`}
                      >
                        <p className="font-semibold text-slate-900 dark:text-slate-200">{m.senderName}</p>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <input
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={sending || !msgText.trim()}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
