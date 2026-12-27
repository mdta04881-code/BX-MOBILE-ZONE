import type { CategoryId, CategoryRecord, ServiceRecord, PublicProviderRecord } from '../types/marketplace.ts';

export const IMAGE_ASSETS = {
  mobileRepair: '/src/assets/images/cat_mobile_repair_1798402872981.jpg',
  mobileSoftware: '/src/assets/images/cat_mobile_software_1798402874478.jpg',
  socialMedia: '/src/assets/images/cat_social_media_1798402874631.jpg',
  providerLab: '/src/assets/images/provider_lab_showcase_1798402873534.jpg',
  trustVault: '/src/assets/images/trust_security_vault_1798402875818.jpg',
} as const;

export const STRICT_CATEGORIES: CategoryRecord[] = [
  {
    id: 'mobile-repair',
    slug: 'mobile-repair',
    nameEn: 'Mobile Repair & Servicing',
    nameBn: 'মোবাইল রিপেয়ার ও সার্ভিসিং',
    descriptionEn:
      'Android & iPhone repair, display & battery replacement, charging ports, cameras, audio, motherboard diagnosis, and water damage inspection.',
    descriptionBn:
      'অ্যান্ড্রয়েড ও আইফোন মেরামত, ডিসপ্লে ও ব্যাটারি পরিবর্তন, চার্জিং পোর্ট, ক্যামেরা, স্পিকার, মাদারবোর্ড ডায়াগনসিস এবং ওয়াটার ড্যামেজ পরীক্ষা।',
    order: 1,
    imageUrl: IMAGE_ASSETS.mobileRepair,
    active: true,
  },
  {
    id: 'mobile-software',
    slug: 'mobile-software',
    nameEn: 'Mobile Software & Setup',
    nameBn: 'মোবাইল সফটওয়্যার ও সেটআপ',
    descriptionEn:
      'OS installation & updates, troubleshooting, app setup, data backup & transfer, optimization, and legitimate account recovery assistance.',
    descriptionBn:
      'সফটওয়্যার আপডেট, ট্রাবলশুটিং, অ্যাপ সেটআপ, ডেটা ব্যাকআপ ও ট্রান্সফার, অপটিমাইজেশন এবং বৈধ অ্যাকাউন্ট রিকভারি সহায়তা।',
    order: 2,
    imageUrl: IMAGE_ASSETS.mobileSoftware,
    active: true,
  },
  {
    id: 'social-media',
    slug: 'social-media',
    nameEn: 'Social Media Services',
    nameBn: 'সোশ্যাল মিডিয়া সার্ভিসেস',
    descriptionEn:
      'Facebook, Instagram, TikTok, and YouTube setup & management, content planning, organic growth strategy, official ads, and analytics reporting.',
    descriptionBn:
      'ফেসবুক, ইনস্টাগ্রাম, টিকটক ও ইউটিউব সেটআপ, কনটেন্ট প্ল্যানিং, অর্গানিক গ্রোথ স্ট্র্যাটেজি, বিজ্ঞাপন ও অ্যানালিটিক্স রিপোর্টিং।',
    order: 3,
    imageUrl: IMAGE_ASSETS.socialMedia,
    active: true,
  },
];

export const CATEGORY_SUBCATEGORIES: Record<CategoryId, string[]> = {
  'mobile-repair': [
    'Android Phone Repair',
    'iPhone Repair',
    'Display Replacement',
    'Battery Replacement',
    'Charging Port Repair',
    'Camera Repair',
    'Speaker & Microphone Repair',
    'Button & Sensor Repair',
    'Motherboard Diagnosis & Repair',
    'Water Damage Inspection',
    'Hardware Diagnostics',
    'Physical Repair Appointment',
  ],
  'mobile-software': [
    'Software Installation & Updates',
    'OS Troubleshooting',
    'App Installation & Configuration',
    'Data Backup & Transfer',
    'Phone Setup & Optimization',
    'Account Setup & Recovery',
    'Software Error Diagnosis',
    'Device Configuration',
  ],
  'social-media': [
    'Facebook Page Setup & Management',
    'Instagram Account Management',
    'TikTok Account Management',
    'YouTube Channel Setup & Management',
    'Content Planning',
    'Organic Growth Strategy',
    'Social Media Ads Management',
    'Analytics & Reporting',
    'Profile Optimization',
    'Content Scheduling',
  ],
};

export function getCategoryMeta(id: CategoryId): CategoryRecord {
  return STRICT_CATEGORIES.find((c) => c.id === id) ?? STRICT_CATEGORIES[0];
}

export const DEMO_PROVIDERS_SEED: Array<Omit<PublicProviderRecord, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'demo_prov_apex_lab',
    ownerId: 'demo_prov_apex_lab',
    businessName: 'Apex Mobile Lab',
    headline: 'Board-level diagnostics & OLED display specialists',
    bio: 'Certified micro-soldering technicians offering transparent hardware inspections and genuine-grade display and battery replacements across Dhaka and courier bookings.',
    country: 'Bangladesh',
    city: 'Dhaka',
    categories: ['mobile-repair'],
    skills: ['iPhone Repair', 'OLED Display', 'Motherboard Diagnosis', 'Battery Calibration'],
    verified: true,
    ratingAvg: 4.9,
    ratingCount: 42,
    completedJobs: 128,
    responseTime: 'Under 20 min',
    available: true,
    isDemo: true,
  },
  {
    id: 'demo_prov_sync_desk',
    ownerId: 'demo_prov_sync_desk',
    businessName: 'SyncDesk Mobile Care',
    headline: 'Authorized OS updates, secure backup & device setup',
    bio: 'Remote and in-person mobile software specialists helping individuals and teams migrate data cleanly, resolve OS crashes, and optimize battery and storage health.',
    country: 'Singapore',
    city: 'Singapore',
    categories: ['mobile-software'],
    skills: ['OS Troubleshooting', 'Data Backup', 'Device Setup', 'Account Recovery'],
    verified: true,
    ratingAvg: 4.8,
    ratingCount: 31,
    completedJobs: 94,
    responseTime: 'Under 30 min',
    available: true,
    isDemo: true,
  },
  {
    id: 'demo_prov_northstar_social',
    ownerId: 'demo_prov_northstar_social',
    businessName: 'Northstar Social Studio',
    headline: 'Organic social management & official ad reporting',
    bio: 'Strategy-first social media team managing Facebook, Instagram, TikTok, and YouTube channels with transparent editorial calendars and policy-compliant paid campaigns.',
    country: 'United Arab Emirates',
    city: 'Dubai',
    categories: ['social-media'],
    skills: ['Facebook Management', 'Instagram Strategy', 'YouTube Setup', 'Analytics Reporting'],
    verified: true,
    ratingAvg: 4.9,
    ratingCount: 27,
    completedJobs: 76,
    responseTime: 'Under 1 hour',
    available: true,
    isDemo: true,
  },
];

export const DEMO_SERVICES_SEED: Array<Omit<ServiceRecord, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'demo_svc_display_fix',
    providerId: 'demo_prov_apex_lab',
    providerName: 'Apex Mobile Lab',
    categoryId: 'mobile-repair',
    subcategory: 'Display Replacement',
    titleEn: 'OLED Display & Touch Calibration Service',
    titleBn: 'OLED ডিসপ্লে পরিবর্তন ও টাচ ক্যালিব্রেশন',
    descriptionEn:
      'Complete screen assembly replacement for flagship Android and iPhone devices, including True Tone transfer where supported, frame seal inspection, and full post-repair touch testing.',
    descriptionBn:
      'অ্যান্ড্রয়েড ও আইফোনের জন্য সম্পূর্ণ ডিসপ্লে পরিবর্তন, ফ্রেম সিল পরীক্ষা এবং মেরামত পরবর্তী টাচ টেস্ট সহ।',
    basePriceBdt: 4800,
    deliveryDays: 1,
    serviceMode: 'in-person',
    country: 'Bangladesh',
    imageUrl: IMAGE_ASSETS.mobileRepair,
    ratingAvg: 4.9,
    ratingCount: 24,
    status: 'approved',
    isDemo: true,
    packages: [
      { name: 'Standard', priceBdt: 4800, deliveryDays: 1, summary: 'High-grade display replacement + 30-day warranty' },
      { name: 'Pro', priceBdt: 7900, deliveryDays: 1, summary: 'Premium OLED assembly + waterproof seal + sensor test' },
      { name: 'Express', priceBdt: 9500, deliveryDays: 1, summary: 'Priority same-day bench + full device diagnostics' },
    ],
  },
  {
    id: 'demo_svc_battery_port',
    providerId: 'demo_prov_apex_lab',
    providerName: 'Apex Mobile Lab',
    categoryId: 'mobile-repair',
    subcategory: 'Battery Replacement',
    titleEn: 'Battery Health & Charging Port Service',
    titleBn: 'ব্যাটারি পরিবর্তন ও চার্জিং পোর্ট মেরামত',
    descriptionEn:
      'Replace degraded smartphone batteries and clean or repair loose USB-C/Lightning charging ports with voltage draw verification.',
    descriptionBn:
      'দুর্বল ব্যাটারি পরিবর্তন ও চার্জিং পোর্ট মেরামত এবং ভোল্টেজ ও চার্জিং স্পিড পরীক্ষা।',
    basePriceBdt: 1900,
    deliveryDays: 1,
    serviceMode: 'in-person',
    country: 'Bangladesh',
    imageUrl: IMAGE_ASSETS.trustVault,
    ratingAvg: 4.8,
    ratingCount: 18,
    status: 'approved',
    isDemo: true,
    packages: [
      { name: 'Port Service', priceBdt: 1900, deliveryDays: 1, summary: 'Precision cleaning and port continuity test' },
      { name: 'Battery Swap', priceBdt: 3200, deliveryDays: 1, summary: 'New high-cycle cell + thermal adhesive' },
      { name: 'Combo Care', priceBdt: 4600, deliveryDays: 1, summary: 'Battery + port service + full diagnostics' },
    ],
  },
  {
    id: 'demo_svc_data_transfer',
    providerId: 'demo_prov_sync_desk',
    providerName: 'SyncDesk Mobile Care',
    categoryId: 'mobile-software',
    subcategory: 'Data Backup & Transfer',
    titleEn: 'Cross-Platform Data Backup & Phone Setup',
    titleBn: 'নিরাপদ ডেটা ব্যাকআপ ও নতুন ফোন সেটআপ',
    descriptionEn:
      'Encrypted migration of contacts, photos, WhatsApp chats, and essential apps between Android and iOS devices, plus storage optimization and security checklist.',
    descriptionBn:
      'অ্যান্ড্রয়েড ও আইওএস ডিভাইসের মধ্যে কন্টাক্ট, ছবি, অ্যাপ ও চ্যাট নিরাপদে ট্রান্সফার এবং স্টোরেজ অপটিমাইজেশন।',
    basePriceBdt: 1500,
    deliveryDays: 1,
    serviceMode: 'hybrid',
    country: 'Singapore',
    imageUrl: IMAGE_ASSETS.mobileSoftware,
    ratingAvg: 4.9,
    ratingCount: 19,
    status: 'approved',
    isDemo: true,
    packages: [
      { name: 'Essential', priceBdt: 1500, deliveryDays: 1, summary: 'Contacts, photos & core apps setup' },
      { name: 'Complete', priceBdt: 2800, deliveryDays: 1, summary: 'Full cloud backup, encryption & chat transfer' },
      { name: 'Team Setup', priceBdt: 6500, deliveryDays: 2, summary: 'Up to 3 devices configured with security defaults' },
    ],
  },
  {
    id: 'demo_svc_os_tuneup',
    providerId: 'demo_prov_sync_desk',
    providerName: 'SyncDesk Mobile Care',
    categoryId: 'mobile-software',
    subcategory: 'OS Troubleshooting',
    titleEn: 'OS Update, Crash Fix & Performance Tuning',
    titleBn: 'সফটওয়্যার আপডেট ও পারফরম্যান্স অপটিমাইজেশন',
    descriptionEn:
      'Resolve app crashes, battery drain, stuck system updates, and sluggish responsiveness through official OS diagnostics and clean configuration. No unauthorized bypasses.',
    descriptionBn:
      'অ্যাপ ক্র্যাশ, অতিরিক্ত ব্যাটারি খরচ ও স্লো পারফরম্যান্স সমাধান — শুধুমাত্র বৈধ সিস্টেম ডায়াগনসিস ও কনফিগারেশন।',
    basePriceBdt: 1200,
    deliveryDays: 1,
    serviceMode: 'remote',
    country: 'Singapore',
    imageUrl: IMAGE_ASSETS.mobileSoftware,
    ratingAvg: 4.7,
    ratingCount: 12,
    status: 'approved',
    isDemo: true,
    packages: [
      { name: 'Quick Fix', priceBdt: 1200, deliveryDays: 1, summary: 'Remote diagnostic session & cache tune-up' },
      { name: 'Full Update', priceBdt: 2200, deliveryDays: 1, summary: 'Official OS update + app conflict resolution' },
      { name: 'Priority Care', priceBdt: 3600, deliveryDays: 2, summary: 'OS recovery + 14-day follow-up support' },
    ],
  },
  {
    id: 'demo_svc_fb_ig_growth',
    providerId: 'demo_prov_northstar_social',
    providerName: 'Northstar Social Studio',
    categoryId: 'social-media',
    subcategory: 'Facebook Page Setup & Management',
    titleEn: 'Facebook & Instagram Business Growth Plan',
    titleBn: 'ফেসবুক ও ইনস্টাগ্রাম বিজনেস ম্যানেজমেন্ট',
    descriptionEn:
      'Professional page optimization, monthly content calendar, caption copywriting, organic reach strategy, and transparent insights reporting. Zero fake followers or bots.',
    descriptionBn:
      'পেইজ অপটিমাইজেশন, কনটেন্ট ক্যালেন্ডার, অর্গানিক রিচ স্ট্র্যাটেজি ও মাসিক রিপোর্টিং। কোনো ফেক ফলোয়ার বা বট নয়।',
    basePriceBdt: 8500,
    deliveryDays: 7,
    serviceMode: 'remote',
    country: 'United Arab Emirates',
    imageUrl: IMAGE_ASSETS.socialMedia,
    ratingAvg: 4.9,
    ratingCount: 16,
    status: 'approved',
    isDemo: true,
    packages: [
      { name: 'Starter Audit', priceBdt: 4500, deliveryDays: 3, summary: 'Profile optimization + 14-day content roadmap' },
      { name: 'Monthly Growth', priceBdt: 8500, deliveryDays: 7, summary: '12 scheduled posts + organic community strategy' },
      { name: 'Full Channel + Ads', priceBdt: 16000, deliveryDays: 14, summary: 'Content calendar + official Meta ad setup & report' },
    ],
  },
  {
    id: 'demo_svc_youtube_channel',
    providerId: 'demo_prov_northstar_social',
    providerName: 'Northstar Social Studio',
    categoryId: 'social-media',
    subcategory: 'YouTube Channel Setup & Management',
    titleEn: 'YouTube & TikTok Channel Strategy & Analytics',
    titleBn: 'ইউটিউব ও টিকটক চ্যানেল সেটআপ ও অ্যানালিটিক্স',
    descriptionEn:
      'End-to-end channel structuring, metadata SEO, upload scheduling framework, retention analytics review, and policy-safe monetization readiness guidance.',
    descriptionBn:
      'চ্যানেল সেটআপ, এসইও মেটাডেটা, শিডিউলিং ফ্রেমওয়ার্ক এবং রিটেনশন অ্যানালিটিক্স রিপোর্টিং।',
    basePriceBdt: 6200,
    deliveryDays: 5,
    serviceMode: 'remote',
    country: 'United Arab Emirates',
    imageUrl: IMAGE_ASSETS.socialMedia,
    ratingAvg: 4.8,
    ratingCount: 11,
    status: 'approved',
    isDemo: true,
    packages: [
      { name: 'Channel Setup', priceBdt: 6200, deliveryDays: 5, summary: 'Profile structure, playlists & SEO baseline' },
      { name: 'Growth Sprint', priceBdt: 11500, deliveryDays: 10, summary: '30-day video planning + retention audit' },
      { name: 'Creator Pro', priceBdt: 19500, deliveryDays: 14, summary: 'YouTube + TikTok strategy + analytics dashboard' },
    ],
  },
];

export const TESTIMONIALS = [
  {
    name: 'Tariqul Islam',
    role: 'Retail Store Owner',
    location: 'Dhaka, Bangladesh',
    quote:
      'My flagship display was replaced within 4 hours with clear pre-repair diagnostics. Tracking every update from the order page gave me complete confidence.',
    metric: 'Display replacement completed in 4 hours',
  },
  {
    name: 'Nadia Rahman',
    role: 'Operations Coordinator',
    location: 'Singapore',
    quote:
      'SyncDesk migrated three company phones with zero lost chats or photos. Every step stayed transparent and strictly policy-compliant.',
    metric: '3 devices migrated with zero data loss',
  },
  {
    name: 'Karim Al-Mansoor',
    role: 'Founder, Gulf Gear',
    location: 'Dubai, UAE',
    quote:
      'Having authentic social media management without fake follower pitches was refreshing. Our organic inquiry rate improved steadily over two months.',
    metric: '+68% organic page inquiries in 60 days',
  },
] as const;

export const FAQ_ITEMS = [
  {
    qEn: 'Which service categories are allowed on BX MOBILE ZONE?',
    qBn: 'BX MOBILE ZONE-এ কোন তিনটি ক্যাটাগরির সার্ভিস পাওয়া যায়?',
    aEn: 'Only three main categories are permitted: Mobile Repair & Servicing, Mobile Software & Setup, and Social Media Services. Unrelated categories are not accepted.',
    aBn: 'শুধুমাত্র তিনটি মূল ক্যাটাগরি অনুমোদিত: মোবাইল রিপেয়ার ও সার্ভিসিং, মোবাইল সফটওয়্যার ও সেটআপ এবং সোশ্যাল মিডিয়া সার্ভিসেস।',
  },
  {
    qEn: 'Do you allow account bypass, device unlocking, or fake followers?',
    qBn: 'অ্যাকাউন্ট বাইপাস, ডিভাইস আনলক বা ফেক ফলোয়ার সার্ভিস কি অনুমোদিত?',
    aEn: 'Never. We strictly prohibit stolen-device unlocking, unauthorized security bypasses, fake followers, bots, or any policy-violating services.',
    aBn: 'না। চুরি হওয়া ডিভাইস আনলক, আনঅথরাইজড বাইপাস, ফেক ফলোয়ার, বট বা নীতিমালা-বিরোধী যেকোনো সেবা সম্পূর্ণ নিষিদ্ধ।',
  },
  {
    qEn: 'Are online payments live right now?',
    qBn: 'অনলাইন পেমেন্ট কি এখন লাইভ মোডে আছে?',
    aEn: 'Not yet. Checkout runs in clearly labeled Sandbox Mode for bKash, Nagad, cards, and Stripe testing. No real charges are made until merchant accounts are connected.',
    aBn: 'এখনো নয়। bKash, Nagad, কার্ড ও Stripe পরীক্ষার জন্য চেকআউট বর্তমানে স্যান্ডবক্স / টেস্ট মোডে চলে। কোনো আসল চার্জ কাটা হয় না।',
  },
  {
    qEn: 'How do I become a verified service provider?',
    qBn: 'কিভাবে ভেরিফায়েড সার্ভিস প্রোভাইডার হবেন?',
    aEn: 'Sign in, open Become a Provider, choose from the three allowed categories, and submit your verification details. A Super Admin reviews and approves every provider before listings go live.',
    aBn: 'সাইন ইন করে প্রোভাইডার ফর্ম পূরণ করুন এবং তিনটি ক্যাটাগরির মধ্যে আপনার দক্ষতা নির্বাচন করুন। সুপার অ্যাডমিন যাচাই করে অনুমোদন দেবেন।',
  },
] as const;
