import type { CategoryRecord, SubcategoryRecord } from '../types/marketplace.ts';
import { IMAGE_ASSETS } from './catalog.ts';

export interface CatalogTreeCategory extends Omit<CategoryRecord, 'createdAt' | 'updatedAt'> {
  subcategories: Array<{
    id: string;
    nameEn: string;
    nameBn: string;
    descriptionEn?: string;
    descriptionBn?: string;
  }>;
  gradientClass: string;
}

/**
 * 13-Category Expandable Architecture (A–M) synthesized from publicly accessible
 * taxonomy evidence on sunnypointpresent.com and gsmalo.org, filtered strictly
 * for lawful, authorized mobile/digital products and services.
 *
 * No fabricated products, prices, stock counts, ratings, or official partnerships are seeded.
 */
export const CATALOG_TREE: CatalogTreeCategory[] = [
  {
    id: 'mobile-accessories',
    slug: 'mobile-accessories',
    nameEn: 'Mobile Accessories',
    nameBn: 'মোবাইল অ্যাক্সেসরিজ',
    descriptionEn: 'Protective cases, screen glass, chargers, cables, OTG adapters, power banks, earbuds, and headphones.',
    descriptionBn: 'কভার, গ্লাস প্রটেক্টর, চার্জার, ক্যাবল, ওটিজি অ্যাডাপ্টার, পাওয়ার ব্যাংক, ইয়ারবাড ও হেডফোন।',
    icon: 'Headphones',
    imageUrl: IMAGE_ASSETS.mobileRepair,
    order: 1,
    published: true,
    active: true,
    gradientClass: 'from-blue-600/20 via-cyan-500/15 to-indigo-600/20',
    subcategories: [
      { id: 'mobile-covers-cases', nameEn: 'Mobile Covers and Cases', nameBn: 'মোবাইল কভার ও কেস' },
      { id: 'screen-protectors-glass', nameEn: 'Screen Protectors and Glass', nameBn: 'স্ক্রিন প্রটেক্টর ও গ্লাস' },
      { id: 'chargers-adapters', nameEn: 'Chargers and Adapters', nameBn: 'চার্জার ও অ্যাডাপ্টার' },
      { id: 'data-charging-cables', nameEn: 'Data and Charging Cables', nameBn: 'ডেটা ও চার্জিং ক্যাবল' },
      { id: 'otg-connectivity', nameEn: 'OTG and Connectivity Accessories', nameBn: 'ওটিজি ও কানেক্টিভিটি' },
      { id: 'power-banks', nameEn: 'Power Banks', nameBn: 'পাওয়ার ব্যাংক' },
      { id: 'earbuds-tws', nameEn: 'Earbuds and TWS', nameBn: 'ইয়ারবাড ও TWS' },
      { id: 'headphones', nameEn: 'Headphones', nameBn: 'হেডফোন' },
      { id: 'other-accessories', nameEn: 'Other Mobile Accessories', nameBn: 'অন্যান্য অ্যাক্সেসরিজ' },
    ],
  },
  {
    id: 'imei-device-info',
    slug: 'imei-device-info',
    nameEn: 'IMEI & Device Information',
    nameBn: 'IMEI ও ডিভাইস তথ্য সেবা',
    descriptionEn: 'Legitimate IMEI status checks, warranty lookups, model specifications, carrier compatibility, and serial reports.',
    descriptionBn: 'বৈধ IMEI স্ট্যাটাস, ওয়ারেন্টি চেক, মডেল স্পেসিফিকেশন, ক্যারিয়ার সামঞ্জস্য ও সিরিয়াল রিপোর্ট।',
    icon: 'SearchCheck',
    imageUrl: IMAGE_ASSETS.trustVault,
    order: 2,
    published: true,
    active: true,
    gradientClass: 'from-cyan-500/20 via-sky-500/15 to-blue-600/20',
    subcategories: [
      { id: 'imei-warranty-checks', nameEn: 'IMEI Status and Warranty Checks', nameBn: 'IMEI ও ওয়ারেন্টি চেক' },
      { id: 'device-spec-checks', nameEn: 'Device Model and Specification Checks', nameBn: 'ডিভাইস মডেল ও স্পেক চেক' },
      { id: 'carrier-compatibility', nameEn: 'Carrier and Network Compatibility Checks', nameBn: 'ক্যারিয়ার ও নেটওয়ার্ক চেক' },
      { id: 'serial-number-info', nameEn: 'Serial Number Information', nameBn: 'সিরিয়াল নম্বর তথ্য' },
      { id: 'device-info-reports', nameEn: 'Device Information Reports', nameBn: 'ডিভাইস ইনফো রিপোর্ট' },
    ],
  },
  {
    id: 'mobile-software-support',
    slug: 'mobile-software-support',
    nameEn: 'Mobile Software & Support',
    nameBn: 'মোবাইল সফটওয়্যার ও সাপোর্ট',
    descriptionEn: 'Authorized Android and iOS software support, official updates, legitimate account recovery, and troubleshooting.',
    descriptionBn: 'অনুমোদিত অ্যান্ড্রয়েড ও আইওএস সাপোর্ট, অফিসিয়াল আপডেট, বৈধ অ্যাকাউন্ট রিকভারি ও ট্রাবলশুটিং।',
    icon: 'Smartphone',
    imageUrl: IMAGE_ASSETS.mobileSoftware,
    order: 3,
    published: true,
    active: true,
    gradientClass: 'from-indigo-500/20 via-blue-600/15 to-violet-600/20',
    subcategories: [
      { id: 'android-software-services', nameEn: 'Android Software Services', nameBn: 'অ্যান্ড্রয়েড সফটওয়্যার সেবা' },
      { id: 'iphone-ipad-support', nameEn: 'iPhone and iPad Support', nameBn: 'আইফোন ও আইপ্যাড সাপোর্ট' },
      { id: 'firmware-software-updates', nameEn: 'Firmware and Software Updates', nameBn: 'ফার্মওয়্যার ও সফটওয়্যার আপডেট' },
      { id: 'official-account-recovery', nameEn: 'Official Account Recovery Assistance', nameBn: 'অফিসিয়াল অ্যাকাউন্ট রিকভারি' },
      { id: 'authorized-troubleshooting', nameEn: 'Authorized Device Troubleshooting', nameBn: 'বৈধ ডিভাইস ট্রাবলশুটিং' },
      { id: 'network-compatibility-support', nameEn: 'Legitimate Network Compatibility Support', nameBn: 'বৈধ নেটওয়ার্ক সামঞ্জস্য সহায়তা' },
    ],
  },
  {
    id: 'tool-rental',
    slug: 'tool-rental',
    nameEn: 'Tool Rental Services',
    nameBn: 'টুল রেন্টাল সার্ভিসেস',
    descriptionEn: 'Hourly and daily authorized rentals for technician diagnostic and service suites including UnlockTool, DFT Pro, AMT, Chimera, and TFM.',
    descriptionBn: 'UnlockTool, DFT Pro, Android Multi Tool, Chimera ও TFM সহ টেকনিশিয়ান টুলের ঘণ্টা ও দৈনিক ভাড়া।',
    icon: 'Clock',
    imageUrl: IMAGE_ASSETS.providerLab,
    order: 4,
    published: true,
    active: true,
    gradientClass: 'from-violet-600/20 via-indigo-500/15 to-blue-600/20',
    subcategories: [
      { id: 'unlocktool-rental', nameEn: 'UnlockTool Rental', nameBn: 'UnlockTool রেন্টাল' },
      { id: 'android-multi-tool-rental', nameEn: 'Android Multi Tool Rental', nameBn: 'Android Multi Tool রেন্টাল' },
      { id: 'dft-pro-rental', nameEn: 'DFT Pro Rental', nameBn: 'DFT Pro রেন্টাল' },
      { id: 'chimera-tool-rental', nameEn: 'Chimera Tool Rental', nameBn: 'Chimera Tool রেন্টাল' },
      { id: 'tfm-tool-rental', nameEn: 'TFM Tool Rental', nameBn: 'TFM Tool রেন্টাল' },
      { id: 'other-tool-rental', nameEn: 'Other Verified Tool Rental', nameBn: 'অন্যান্য যাচাইকৃত টুল রেন্টাল' },
      { id: 'rental-duration-options', nameEn: 'Rental Duration Options', nameBn: 'ভাড়ার সময়কাল অপশন' },
    ],
  },
  {
    id: 'tool-activation',
    slug: 'tool-activation',
    nameEn: 'Tool Activation & Licenses',
    nameBn: 'টুল অ্যাক্টিভেশন ও লাইসেন্স',
    descriptionEn: 'Official software license activations, subscription renewals, and authorized digital license management for technicians.',
    descriptionBn: 'অফিসিয়াল সফটওয়্যার লাইসেন্স অ্যাক্টিভেশন, নবায়ন ও ডিজিটাল লাইসেন্স ম্যানেজমেন্ট।',
    icon: 'KeyRound',
    imageUrl: IMAGE_ASSETS.trustVault,
    order: 5,
    published: true,
    active: true,
    gradientClass: 'from-emerald-500/20 via-cyan-500/15 to-blue-600/20',
    subcategories: [
      { id: 'software-license-activation', nameEn: 'Software License Activation', nameBn: 'সফটওয়্যার লাইসেন্স অ্যাক্টিভেশন' },
      { id: 'renewal-subscription', nameEn: 'Renewal and Subscription', nameBn: 'রিনিউয়াল ও সাবস্ক্রিপশন' },
      { id: 'official-tool-activation', nameEn: 'Official Tool Activation', nameBn: 'অফিসিয়াল টুল অ্যাক্টিভেশন' },
      { id: 'digital-license-management', nameEn: 'Digital License Management', nameBn: 'ডিজিটাল লাইসেন্স ম্যানেজমেন্ট' },
    ],
  },
  {
    id: 'tool-credits',
    slug: 'tool-credits',
    nameEn: 'Tool Credits & Top-ups',
    nameBn: 'টুল ক্রেডিট ও টপ-আপ',
    descriptionEn: 'Authorized server credits, box/dongle credits, software credits, and technician account top-up packages.',
    descriptionBn: 'অনুমোদিত সার্ভার ক্রেডিট, বক্স ও ডংগল ক্রেডিট, সফটওয়্যার ক্রেডিট ও টপ-আপ প্যাকেজ।',
    icon: 'Coins',
    imageUrl: IMAGE_ASSETS.mobileSoftware,
    order: 6,
    published: true,
    active: true,
    gradientClass: 'from-amber-500/20 via-orange-500/15 to-blue-600/20',
    subcategories: [
      { id: 'server-credits', nameEn: 'Server Credits', nameBn: 'সার্ভার ক্রেডিট' },
      { id: 'box-dongle-credits', nameEn: 'Box and Dongle Credits', nameBn: 'বক্স ও ডংগল ক্রেডিট' },
      { id: 'software-credits', nameEn: 'Software Credits', nameBn: 'সফটওয়্যার ক্রেডিট' },
      { id: 'credit-packages', nameEn: 'Credit Packages', nameBn: 'ক্রেডিট প্যাকেজ' },
      { id: 'authorized-topups', nameEn: 'Authorized Account Top-ups', nameBn: 'বৈধ অ্যাকাউন্ট টপ-আপ' },
    ],
  },
  {
    id: 'flashing-repair-tools',
    slug: 'flashing-repair-tools',
    nameEn: 'Mobile Flashing & Repair Tools',
    nameBn: 'ফ্ল্যাশিং ও রিপেয়ার টুলস',
    descriptionEn: 'Authorized flashing and servicing utilities grouped by supported smartphone brand ecosystems.',
    descriptionBn: 'বিভিন্ন স্মার্টফোন ব্র্যান্ডের জন্য অনুমোদিত ফ্ল্যাশিং ও সার্ভিসিং সফটওয়্যার টুলস।',
    icon: 'Cpu',
    imageUrl: IMAGE_ASSETS.providerLab,
    order: 7,
    published: true,
    active: true,
    gradientClass: 'from-blue-600/20 via-indigo-500/15 to-cyan-500/20',
    subcategories: [
      { id: 'android-flashing-tools', nameEn: 'Android Flashing Tools', nameBn: 'অ্যান্ড্রয়েড ফ্ল্যাশিং টুল' },
      { id: 'samsung-tools', nameEn: 'Samsung Tools', nameBn: 'Samsung টুলস' },
      { id: 'xiaomi-tools', nameEn: 'Xiaomi Tools', nameBn: 'Xiaomi টুলস' },
      { id: 'vivo-oppo-tools', nameEn: 'Vivo and Oppo Tools', nameBn: 'Vivo ও Oppo টুলস' },
      { id: 'tecno-infinix-itel', nameEn: 'Tecno, Infinix and Itel Tools', nameBn: 'Tecno, Infinix ও Itel টুলস' },
      { id: 'other-brand-tools', nameEn: 'Other Supported Brands', nameBn: 'অন্যান্য ব্র্যান্ডের টুলস' },
    ],
  },
  {
    id: 'hardware-boxes-dongles',
    slug: 'hardware-boxes-dongles',
    nameEn: 'Hardware Tools, Boxes & Dongles',
    nameBn: 'হার্ডওয়্যার টুলস, বক্স ও ডংগল',
    descriptionEn: 'Professional repair boxes, programmers, authorized dongles, diagnostic hardware, and workbench equipment.',
    descriptionBn: 'প্রফেশনাল রিপেয়ার বক্স, প্রোগ্রামিং ডিভাইস, ডংগল, ডায়াগনস্টিক হার্ডওয়্যার ও ওয়ার্কবেঞ্চ সরঞ্জাম।',
    icon: 'Wrench',
    imageUrl: IMAGE_ASSETS.mobileRepair,
    order: 8,
    published: true,
    active: true,
    gradientClass: 'from-slate-500/20 via-blue-500/15 to-cyan-500/20',
    subcategories: [
      { id: 'mobile-repair-boxes', nameEn: 'Mobile Repair Boxes', nameBn: 'মোবাইল রিপেয়ার বক্স' },
      { id: 'programming-devices', nameEn: 'Programming Devices', nameBn: 'প্রোগ্রামিং ডিভাইস' },
      { id: 'authorized-dongles', nameEn: 'Authorized Dongles', nameBn: 'অফিসিয়াল ডংগল' },
      { id: 'diagnostic-hardware', nameEn: 'Diagnostic Hardware', nameBn: 'ডায়াগনস্টিক হার্ডওয়্যার' },
      { id: 'repair-equipment', nameEn: 'Repair Equipment', nameBn: 'রিপেয়ার ইকুইপমেন্ট' },
    ],
  },
  {
    id: 'schematic-resources',
    slug: 'schematic-resources',
    nameEn: 'Schematic & Repair Resources',
    nameBn: 'স্কিম্যাটিক ও রিপেয়ার রিসোর্স',
    descriptionEn: 'Board schematics, PCB layout subscriptions (e.g., Borneo, DZKJ, Estech, Pragmafix), and technical reference docs.',
    descriptionBn: 'স্কিম্যাটিক ডায়াগ্রাম, PCB লেআউট, মেরামত ডকুমেন্টেশন ও টেকনিক্যাল রেফারেন্স ফাইল।',
    icon: 'FileCode2',
    imageUrl: IMAGE_ASSETS.providerLab,
    order: 9,
    published: true,
    active: true,
    gradientClass: 'from-fuchsia-500/20 via-violet-500/15 to-blue-600/20',
    subcategories: [
      { id: 'schematic-diagrams', nameEn: 'Schematic Diagrams', nameBn: 'স্কিম্যাটিক ডায়াগ্রাম' },
      { id: 'pcb-layout-resources', nameEn: 'PCB Layout Resources', nameBn: 'PCB লেআউট রিসোর্স' },
      { id: 'repair-documentation', nameEn: 'Repair Documentation', nameBn: 'রিপেয়ার ডকুমেন্টেশন' },
      { id: 'authorized-firmware-resources', nameEn: 'Authorized Firmware Resources', nameBn: 'বৈধ ফার্মওয়্যার রিসোর্স' },
      { id: 'technical-reference-files', nameEn: 'Technical Reference Files', nameBn: 'টেকনিক্যাল রেফারেন্স ফাইল' },
    ],
  },
  {
    id: 'firmware-files',
    slug: 'firmware-files',
    nameEn: 'Firmware & File Services',
    nameBn: 'ফার্মওয়্যার ও ফাইল সার্ভিস',
    descriptionEn: 'Official firmware downloads, verified stock ROMs, recovery packages, and device software files.',
    descriptionBn: 'অফিসিয়াল ফার্মওয়্যার ডাউনলোড, ভেরিফায়েড স্টক রম, রিকভারি ফাইল ও সফটওয়্যার প্যাকেজ।',
    icon: 'HardDriveDownload',
    imageUrl: IMAGE_ASSETS.mobileSoftware,
    order: 10,
    published: true,
    active: true,
    gradientClass: 'from-sky-500/20 via-cyan-500/15 to-emerald-500/20',
    subcategories: [
      { id: 'official-firmware-downloads', nameEn: 'Official Firmware Downloads', nameBn: 'অফিসিয়াল ফার্মওয়্যার ডাউনলোড' },
      { id: 'stock-rom-recovery', nameEn: 'Stock ROM and Recovery Files', nameBn: 'স্টক রম ও রিকভারি ফাইল' },
      { id: 'device-software-packages', nameEn: 'Device Software Packages', nameBn: 'ডিভাইস সফটওয়্যার প্যাকেজ' },
      { id: 'verified-file-services', nameEn: 'Verified File Services', nameBn: 'ভেরিফায়েড ফাইল সার্ভিস' },
    ],
  },
  {
    id: 'smartphones-tablets',
    slug: 'smartphones-tablets',
    nameEn: 'Smartphones & Tablets',
    nameBn: 'স্মার্টফোন ও ট্যাবলেট',
    descriptionEn: 'New and inspected pre-owned Android smartphones, iPhones, feature phones, tablets, and iPads.',
    descriptionBn: 'নতুন ও ব্যবহৃত অ্যান্ড্রয়েড ফোন, আইফোন, ট্যাবলেট ও আইপ্যাড লিস্টিং।',
    icon: 'TabletSmartphone',
    imageUrl: IMAGE_ASSETS.mobileRepair,
    order: 11,
    published: true,
    active: true,
    gradientClass: 'from-blue-500/20 via-violet-500/15 to-sky-500/20',
    subcategories: [
      { id: 'new-smartphones', nameEn: 'New Smartphones', nameBn: 'নতুন স্মার্টফোন' },
      { id: 'used-smartphones', nameEn: 'Used Smartphones', nameBn: 'ব্যবহৃত স্মার্টফোন' },
      { id: 'android-devices', nameEn: 'Android Devices', nameBn: 'অ্যান্ড্রয়েড ডিভাইস' },
      { id: 'iphones', nameEn: 'iPhones', nameBn: 'আইফোন' },
      { id: 'tablets-ipads', nameEn: 'Tablets and iPads', nameBn: 'ট্যাবলেট ও আইপ্যাড' },
      { id: 'device-buy-sell', nameEn: 'Device Buy/Sell Listings', nameBn: 'ডিভাইস ক্রয়/বিক্রয়' },
    ],
  },
  {
    id: 'computers-digital',
    slug: 'computers-digital',
    nameEn: 'Computers & Digital Equipment',
    nameBn: 'কম্পিউটার ও ডিজিটাল সরঞ্জাম',
    descriptionEn: 'Service-desk laptops, PC accessories, USB hubs, diagnostic workstations, and networking gear.',
    descriptionBn: 'ল্যাপটপ, পিসি অ্যাক্সেসরিজ, USB হাব, সার্ভিস ডেস্ক ও নেটওয়ার্কিং সরঞ্জাম।',
    icon: 'Laptop',
    imageUrl: IMAGE_ASSETS.providerLab,
    order: 12,
    published: true,
    active: true,
    gradientClass: 'from-indigo-500/20 via-slate-500/15 to-blue-600/20',
    subcategories: [
      { id: 'service-laptops', nameEn: 'Laptops & Workstations', nameBn: 'ল্যাপটপ ও ওয়ার্কস্টেশন' },
      { id: 'pc-accessories', nameEn: 'PC & Bench Accessories', nameBn: 'পিসি ও বেঞ্চ অ্যাক্সেসরিজ' },
      { id: 'storage-networking', nameEn: 'Storage & Networking Gear', nameBn: 'স্টোরেজ ও নেটওয়ার্কিং' },
    ],
  },
  {
    id: 'authorized-digital-services',
    slug: 'authorized-digital-services',
    nameEn: 'Authorized Digital Services',
    nameBn: 'অনুমোদিত ডিজিটাল সার্ভিসেস',
    descriptionEn: 'Policy-compliant social media management, content strategy, analytics reporting, and digital business support.',
    descriptionBn: 'নীতিমালা-সম্মত সোশ্যাল মিডিয়া ম্যানেজমেন্ট, কনটেন্ট স্ট্র্যাটেজি ও অ্যানালিটিক্স রিপোর্টিং।',
    icon: 'Sparkles',
    imageUrl: IMAGE_ASSETS.socialMedia,
    order: 13,
    published: true,
    active: true,
    gradientClass: 'from-cyan-500/20 via-blue-600/15 to-violet-600/20',
    subcategories: [
      { id: 'social-media-management', nameEn: 'Social Media Management', nameBn: 'সোশ্যাল মিডিয়া ম্যানেজমেন্ট' },
      { id: 'content-planning-analytics', nameEn: 'Content Planning & Analytics', nameBn: 'কনটেন্ট প্ল্যানিং ও অ্যানালিটিক্স' },
      { id: 'authorized-digital-setup', nameEn: 'Authorized Digital Account Setup', nameBn: 'বৈধ ডিজিটাল অ্যাকাউন্ট সেটআপ' },
      { id: 'official-ad-campaigns', nameEn: 'Official Advertising Campaigns', nameBn: 'অফিসিয়াল বিজ্ঞাপন ক্যাম্পেইন' },
    ],
  },
];

export const FLAT_DEFAULT_SUBCATEGORIES: Omit<SubcategoryRecord, 'createdAt' | 'updatedAt'>[] =
  CATALOG_TREE.flatMap((cat) =>
    cat.subcategories.map((sub, idx) => ({
      id: sub.id,
      categoryId: cat.id,
      nameEn: sub.nameEn,
      nameBn: sub.nameBn,
      descriptionEn: sub.descriptionEn ?? '',
      descriptionBn: sub.descriptionBn ?? '',
      order: idx + 1,
      published: true,
    })),
  );

export function findCategoryInTree(idOrSlug: string): CatalogTreeCategory | undefined {
  return CATALOG_TREE.find((c) => c.id === idOrSlug || c.slug === idOrSlug);
}

export function getCategoryDisplayName(
  categories: CategoryRecord[],
  categoryId: string,
  lang: 'en' | 'bn',
): string {
  const fromLive = categories.find((c) => c.id === categoryId || c.slug === categoryId);
  if (fromLive) return lang === 'bn' ? fromLive.nameBn || fromLive.nameEn : fromLive.nameEn;
  const fromTree = findCategoryInTree(categoryId);
  if (fromTree) return lang === 'bn' ? fromTree.nameBn : fromTree.nameEn;
  return categoryId;
}
