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
  const { firebaseUser, profile, isAdmin, currency, navigate, showToast } = useApp();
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
      const found = await fetchOrderByNumberForUser(code, firebaseUser.uid, isAdmin);
      if (!found) {
        setOrder(null);
        setNotFound(true);
        return;
      }
      setOrder(found);
      const [h, m] = await Promise.all([
        fetchOrderHistory(found.id),
        fetchOrderMessages(found.id),
      ]);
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
      const senderRole = isAdmin
        ? 'admin'
        : order.providerId === firebaseUser.uid
          ? 'provider'
          : 'customer';
      await sendOrderMessage(
        order.id,
        firebaseUser.uid,
        profile?.displayName || firebaseUser.displayName || 'User',
        senderRole,
        msgText,
      );
      setMsgText('');
      const refreshed = await fetchOrderMessages(order.id);
      setMessages(refreshed);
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
        <h1 className="font-display text-3xl font-bold text-white">Track Order</h1>
        <p className="text-sm text-slate-400">
          Enter your unique order number (for example, <span className="font-mono text-slate-300">BXM-...</span>) to view real-time status and messages.
        </p>
      </div>

      {!firebaseUser ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b1327] p-8 text-center space-y-4">
          <p className="text-sm text-slate-300">
            For customer privacy, order tracking is restricted to the order owner, assigned provider, or Super Admin.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="px-6 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer"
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
                className="w-full rounded-lg border border-slate-800 bg-[#0b1327] pl-10 pr-4 py-3 font-mono text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            <div className="rounded-xl border border-slate-800 bg-[#0b1327] p-6 text-sm text-slate-300">
              No authorized order matched that number. Double-check the order ID or open your dashboard to view all orders.
            </div>
          )}

          {order && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                <div className="rounded-2xl border border-slate-800 bg-[#0b1327] p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <p className="font-mono text-xs text-cyan-300">{order.orderNumber}</p>
                      <h2 className="font-display text-xl font-bold text-white mt-1">{order.serviceTitle}</h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {order.packageName} · Provider: {order.providerName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400 capitalize">Status</p>
                      <p className="font-semibold text-cyan-300 capitalize">{order.status.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <p className="text-slate-500">Booking Date</p>
                      <p className="text-slate-200 font-mono mt-0.5">{order.bookingDate}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total (Sandbox)</p>
                      <p className="text-slate-200 font-mono mt-0.5 tabular-nums">
                        {formatMoney(order.priceBdt, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Payment Status</p>
                      <p className="text-amber-300 mt-0.5">{order.paymentStatus.replace('_', ' ')}</p>
                    </div>
                  </div>
                  {order.deviceInfo && (
                    <p className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                      Device / Channel: <span className="text-slate-200">{order.deviceInfo}</span>
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0b1327] p-6 space-y-4">
                  <h3 className="font-display text-lg font-semibold text-white">Status History</h3>
                  {history.length === 0 ? (
                    <p className="text-sm text-slate-400">No status history recorded yet.</p>
                  ) : (
                    <ol className="space-y-3 border-l border-slate-700 pl-4">
                      {history.map((h) => (
                        <li key={h.id} className="space-y-0.5">
                          <p className="text-sm font-medium text-white capitalize">
                            {h.status.replace('_', ' ')}
                          </p>
                          <p className="text-xs text-slate-400">{h.note}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>

              {/* Order Messages */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0b1327] p-6 flex flex-col gap-4 min-h-[380px]">
                <h3 className="font-display text-lg font-semibold text-white">Order Conversation</h3>
                <div className="flex-1 space-y-3 max-h-80 overflow-y-auto pr-1">
                  {messages.length === 0 ? (
                    <p className="text-xs text-slate-500">No messages yet. Start a conversation with the provider.</p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-lg p-3 text-xs space-y-1 ${
                          m.senderId === firebaseUser.uid
                            ? 'bg-blue-950/60 border border-blue-500/30 ml-6'
                            : 'bg-[#070d1d] border border-slate-800 mr-6'
                        }`}
                      >
                        <p className="font-semibold text-slate-200">
                          {m.senderName} <span className="text-slate-500 font-normal">· {m.senderRole}</span>
                        </p>
                        <p className="text-slate-300 leading-relaxed">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-slate-800">
                  <input
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-lg border border-slate-800 bg-[#070d1d] px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
