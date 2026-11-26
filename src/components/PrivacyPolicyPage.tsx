import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Eye, 
  Cookie, 
  Users, 
  Mail, 
  Copy, 
  Check, 
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Shield,
  FileText,
  KeyRound,
  CheckCircle2,
  Server
} from 'lucide-react';
import { Language } from '../types';
import { getClientSiteUrl, getClientSiteHost } from '../utils/siteUrl';

interface PrivacyPolicyPageProps {
  language: Language;
  onNavigateHome: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ 
  language, 
  onNavigateHome 
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = language === 'bn' 
      ? 'গোপনীয়তা নীতি ও তথ্য সুরক্ষা — The GeoPacts'
      : 'Privacy Policy & Data Protection — The GeoPacts Journal';

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${getClientSiteUrl()}/privacy-policy`;

    return () => {
      document.title = prevTitle;
    };
  }, [language]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${getClientSiteUrl()}/privacy-policy`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="min-h-screen pt-6 sm:pt-10 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Navigation & Action Bar */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-200 dark:border-slate-800">
          <button
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{language === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}</span>
          </button>

          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? (language === 'bn' ? 'কপি হয়েছে' : 'Copied') : (language === 'bn' ? 'লিংক কপি' : 'Share Policy')}</span>
          </button>
        </div>

        {/* Hero Header (Engliana Style) */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-200 dark:border-indigo-800/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
            <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{language === 'bn' ? 'তথ্য সুরক্ষা ও গোপনীয়তা সনদ' : 'Data Protection & Privacy Charter'}</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">
            {language === 'bn' ? (
              <>
                গোপনীয়তা নীতি ও{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  তথ্য সুরক্ষা
                </span>
              </>
            ) : (
              <>
                Privacy Policy &{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Data Protection
                </span>
              </>
            )}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            {language === 'bn'
              ? 'The GeoPacts তার পাঠকদের ব্যক্তিগত তথ্যের সর্বোচ্চ নিরাপত্তা, স্বচ্ছতা এবং বিশ্বস্ততা নিশ্চিত করতে আন্তর্জাতিক মানদণ্ড মেনে চলে।'
              : 'The GeoPacts is committed to safeguarding reader confidentiality, adhering to global data protection laws (GDPR, CCPA), and operating with complete transparency.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-slate-500 font-mono">
            <span>{language === 'bn' ? 'সর্বশেষ হালনাগাদ: অক্টোবর ২০২৬' : 'Last Updated: October 2026'}</span>
            <span>•</span>
            <span>{language === 'bn' ? `পরিধি: ${getClientSiteHost()}` : `Scope: ${getClientSiteHost()}`}</span>
            <span>•</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{language === 'bn' ? 'জিডিপিআর ও সিসিপিএ সম্মত' : 'GDPR & CCPA Compliant'}</span>
          </div>
        </div>

        {/* Signature Highlight Card (Engliana Style) */}
        <div className="mb-14 rounded-2xl bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-pink-950/30 border border-indigo-300 dark:border-indigo-800/50 shadow-lg hover:shadow-xl transition-shadow p-8 md:p-10">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2.5">
            <ShieldCheck className="text-pink-500 shrink-0" size={26} />
            <span>{language === 'bn' ? 'আমাদের গোপনীয়তা অঙ্গীকার ও নীতি দর্শন' : 'Our Privacy Pledge & Core Stance'}</span>
          </h2>
          <div className="space-y-4 text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
            <p>
              {language === 'bn'
                ? 'একটি স্বতন্ত্র আন্তর্জাতিক জার্নাল হিসেবে দ্য জিওপ্যাক্টস বিশ্বাস করে যে স্বাধীন সাংবাদিকতার পূর্বশর্ত হলো পাঠকের তথ্যের প্রতি অবিচল শ্রদ্ধা। আমরা কখনোই আপনার ব্যক্তিগত তথ্য কোনো তথ্য-দালাল (Data Broker) বা অননুমোদিত তৃতীয় পক্ষের কাছে বিক্রি করি না।'
                : "As an independent international publication, The GeoPacts believes that credible journalism begins with uncompromising respect for reader privacy. We never sell, lease, or monetize your individual reader profile to data brokers or third parties."}
            </p>
            <p>
              {language === 'bn'
                ? 'আমাদের প্ল্যাটফর্ম ডিজাইন করা হয়েছে ‘প্রাইভেসি-বাই-ডিজাইন’ (Privacy by Design) নীতিতে — অর্থাৎ ওয়েবসাইট ব্যবহারের জন্য আপনাকে কোনো অপ্রয়োজনীয় ব্যক্তিগত তথ্য দিতে হয় না এবং আপনার পছন্দসমূহ আপনার নিজস্ব ডিভাইসের লোকাল স্টোরেজে নিরাপদে সংরক্ষিত থাকে।'
                : "Our platform is architected around 'Privacy by Design' — ensuring you can freely explore geopolitical dispatches with minimal technical telemetry, while client-side settings reside strictly in your local device storage."}
            </p>
          </div>
        </div>

        {/* 2-Column Core Principles Grid (Engliana Mission/Vision Style) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-100/90 to-indigo-50/90 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mb-4">
              <Server className="text-indigo-700 dark:text-indigo-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? 'সীমিত তথ্য সংগ্রহ (Data Minimization)' : 'Data Minimization Principle'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'আমরা কেবল সাইটের স্থিতিশীলতা, সাইবার নিরাপত্তা এবং দ্রুততম লোডিং নিশ্চিত করার জন্য প্রয়োজনীয় সর্বনিম্ন কারিগরি লগ প্রক্রিয়াকরণ করি।'
                : 'We collect only essential operational logs necessary to maintain system security, thwart denial-of-service attempts, and ensure ultra-low latency worldwide.'}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-100/90 to-purple-50/90 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mb-4">
              <KeyRound className="text-purple-700 dark:text-purple-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? 'সম্পূর্ণ পাঠক নিয়ন্ত্রণ (Reader Control)' : 'Complete Reader Sovereignty'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'আপনার তথ্যের ওপর সম্পূর্ণ অধিকার আপনার। আপনি যেকোনো সময় ব্রাউজার কুকিজ নিয়ন্ত্রণ করতে এবং যোগাযোগ সম্পর্কিত তথ্য মুছে ফেলার অনুরোধ করতে পারেন।'
                : 'You remain in full command of your digital footprint. Manage cookie preferences anytime or submit one-click requests for complete personal record erasure.'}
            </p>
          </div>
        </div>

        {/* 3-Column Core Commitments Grid (What We Stand For Style) */}
        <div className="mb-14">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 text-center">
            {language === 'bn' ? 'আমাদের ৩টি মূল সুরক্ষা ভিত্তি' : 'Our Three Privacy Pillars'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-5 rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-50 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mx-auto mb-3">
                <Shield className="text-indigo-700 dark:text-indigo-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'তথ্য বিক্রয়মুক্ত প্ল্যাটফর্ম' : 'Zero Commercial Resale'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'কোনো তৃতীয় পক্ষের কাছে পাঠকের ব্যক্তিগত তথ্য বিপণন বা শেয়ার করা কঠোরভাবে নিষিদ্ধ।'
                  : 'We never sell or exchange personal reader analytics with external marketing brokers.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mx-auto mb-3">
                <Cookie className="text-purple-700 dark:text-purple-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'স্বচ্ছ কুকিজ নীতি' : 'Cookie Transparency'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'বিজ্ঞাপন নেটওয়ার্কের কুকিজ সংক্রান্ত সম্পূর্ণ স্পষ্টীকরণ এবং সহজে অপ্ট-আউটের সুবিধা।'
                  : 'Clear disclosure of advertising cookie usage with easy browser-level opt-out toggles.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-pink-100 to-pink-50 dark:from-pink-950/60 dark:to-pink-900/40 border border-pink-300 dark:border-pink-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-pink-200 dark:bg-pink-800/70 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="text-pink-700 dark:text-pink-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'আন্তর্জাতিক মানদণ্ড' : 'Global Standards'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'ইউরোপীয় ইউনিয়ন (GDPR) এবং ক্যালিফোর্নিয়া (CCPA) বিধিবিধানের পূর্ণ অনুবর্তী প্রকাশনা।'
                  : 'Compliant with GDPR, CCPA, and Google Publisher Program privacy mandates.'}
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Policy Sections */}
        <div className="space-y-8 text-slate-700 dark:text-slate-300 text-sm leading-relaxed mb-14">
          {/* 1. Information We Collect */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <Eye className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '১. আমরা যেসব তথ্য সংগ্রহ করি' : '1. Information We Collect'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস ব্যবহার করার সময় আমরা অত্যন্ত সীমিত ও প্রাসঙ্গিক প্রযুক্তিগত তথ্য প্রক্রিয়াকরণ করি:'
                : 'When you browse or interact with The GeoPacts, we process minimal necessary information, including:'}
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong>{language === 'bn' ? 'ডিভাইস ও ব্রাউজার প্রযুক্তিগত তথ্য:' : 'Device & Infrastructure Telemetry:'}</strong>{' '}
                {language === 'bn'
                  ? 'আইপি অ্যাড্রেস, ব্রাউজার ধরন, অপারেটিং সিস্টেম এবং পেজ লোড সংক্রান্ত ডেটা যা সাইটের সুরক্ষা ও নির্ভরযোগ্যতা নিশ্চিত করতে সংগৃহীত হয়।'
                  : 'IP addresses, browser family, operating system version, and server access timestamps collected automatically for infrastructure stability and security monitoring.'}
              </li>
              <li>
                <strong>{language === 'bn' ? 'ব্যবহারকারীর নির্বাচিত সেটিংস:' : 'User Device Preferences:'}</strong>{' '}
                {language === 'bn'
                  ? 'আপনার নির্বাচিত ভাষা (বাংলা/ইংরেজি), ডার্ক মোড এবং বুকমার্ক করা প্রতিবেদনসমূহ কেবল আপনার নিজস্ব ব্রাউজারের লোকাল স্টোরেজে নিরাপদে সংরক্ষিত থাকে।'
                  : 'Language selection (Bengali/English), theme mode, and bookmarked articles, which reside directly on your client device local storage.'}
              </li>
              <li>
                <strong>{language === 'bn' ? 'সরাসরি যোগাযোগ ও বার্তা:' : 'Direct Communications:'}</strong>{' '}
                {language === 'bn'
                  ? 'আমাদের কন্টাক্ট ফর্ম বা সম্পাদকীয় ইমেইলে প্রেরিত বার্তা ও যোগাযোগের তথ্য কেবল আপনার চিঠির উত্তর দেওয়ার উদ্দেশ্যেই সংরক্ষিত থাকে।'
                  : 'Name and email address provided optionally when submitting inquiries, newsroom feedback, corrections, or tip-offs.'}
              </li>
            </ul>
          </section>

          {/* 2. Cookies & Tracking Technologies */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                <Cookie className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '২. কুকিজ ও বিজ্ঞাপন ট্র্যাকিং নীতি' : '2. Cookies and Advertising Technologies'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'আমাদের ওয়েবসাইটে ব্রাউজিং পারফরম্যান্স এবং পাঠকদের পড়ার স্বাচ্ছন্দ্য বজায় রাখতে স্ট্যান্ডার্ড কুকিজ প্রযুক্তি ব্যবহৃত হয়।'
                : 'We utilize standard HTTP cookies and comparable web technologies to deliver stable sessions, track anonymized page views, and support site operations:'}
            </p>
            <p className="text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-200 dark:border-slate-700/60">
              {language === 'bn'
                ? 'আমাদের বিজ্ঞাপন অংশীদারগণ (যেমন Google AdSense ও সমকক্ষ নেটওয়ার্ক) প্রাসঙ্গিক বিজ্ঞাপন পরিবেশনের জন্য কুকিজ ব্যবহার করতে পারে। আপনি যেকোনো সময় আপনার ব্রাউজার সেটিংস থেকে কুকিজ ব্লক, কাস্টমাইজ বা সম্পূর্ণ মুছে ফেলতে পারেন।'
                : 'Third-party advertising networks (including Google AdSense) may utilize contextual cookies to serve non-intrusive advertisements. Readers can review or revoke cookie permissions at any time through their individual browser preferences.'}
            </p>
          </section>

          {/* 3. Data Protection & Security */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '৩. তথ্যের ব্যবহার ও প্ল্যাটফর্ম নিরাপত্তা' : '3. Data Security & Infrastructure Safeguards'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'The GeoPacts কখনোই পাঠকদের ব্যক্তিগত তথ্য বাণিজ্যিক উদ্দেশ্যে ব্যবহার করে না। সংগৃহীত ডেটা কঠোরভাবে নিচের ক্ষেত্রগুলোতে ব্যবহৃত হয়:'
                : 'The GeoPacts enforces modern TLS/HTTPS encryption across all data transactions. Collected information is strictly utilized to:'}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>{language === 'bn' ? 'আন্তর্জাতিক কনটেন্ট ডেলিভারি নেটওয়ার্কের (CDN) মাধ্যমে বিদ্যুতগতির পেজ স্পিড বজায় রাখা।' : 'Accelerate article delivery speeds across global edge nodes.'}</li>
              <li>{language === 'bn' ? 'ডিডস (DDoS) হামলা, ম্যালওয়্যার ও সাইবার হুমকি প্রতিরোধ করে প্ল্যাটফর্মের অখণ্ডতা রক্ষা।' : 'Neutralize automated bot scraping, denial-of-service barrages, and malicious intrusions.'}</li>
              <li>{language === 'bn' ? 'সম্পাদকীয় অনুসন্ধান ও ভুল সংশোধনের বার্তার যথাযথ সমাধান নিশ্চিত করা।' : 'Process feedback, editorial corrections, and authenticated correspondence.'}</li>
            </ul>
          </section>

          {/* 4. User Rights & Data Deletion */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <Users className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '৪. আপনার অধিকার ও ডেটা মুছে ফেলার অনুরোধ' : '4. Reader Rights & Data Deletion Requests'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'আন্তর্জাতিক ডেটা সুরক্ষা আইন (GDPR, CCPA) অনুসারে আপনার কাছে নিজের তথ্য দেখা, সংশোধন বা স্থায়ীভাবে মুছে ফেলার অনুরোধ করার পূর্ণ আইনি অধিকার রয়েছে।'
                : 'Under applicable privacy statutes (including EU GDPR and California CCPA), you hold the unfettered right to request access to, correction of, or permanent deletion of any personal data you have transmitted to us.'}
            </p>
            <div className="p-5 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-slate-800/80 dark:to-indigo-950/30 border border-indigo-200 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {language === 'bn' ? 'গোপনীয়তা ও ডেটা সুরক্ষা ডেস্ক:' : 'Privacy & Data Protection Desk:'}
                </p>
                <p className="font-mono text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">
                  privacy@thegeopacts.com
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {language === 'bn' ? 'আমরা প্রতিটি অনুরোধের আনুষ্ঠানিক জবাব সর্বোচ্চ ৪৮ ঘণ্টার মধ্যে দিই।' : 'All formal requests receive written confirmation within 48 business hours.'}
                </p>
              </div>
              <a
                href="mailto:privacy@thegeopacts.com"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md shrink-0 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'যোগাযোগ করুন' : 'Contact Privacy Desk'}</span>
              </a>
            </div>
          </section>
        </div>

        {/* Ready to Explore CTA (Engliana Signature Style) */}
        <div className="text-center pt-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            {language === 'bn' ? 'বিশ্বসংবাদ ও বিশ্লেষণে ফিরে যান' : 'Return to Global Dispatches'}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">
            {language === 'bn'
              ? 'দ্য জিওপ্যাক্টসের সাথে থাকুন আন্তর্জাতিক কূটনীতি ও কৌশলগত বিশ্লেষণে।'
              : 'Explore deep-dive geopolitical, economic, and technological reporting.'}
          </p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-sm hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 cursor-pointer"
          >
            <span>{language === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
