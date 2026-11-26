import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  FileCheck2, 
  AlertCircle, 
  Scale, 
  UserCheck, 
  Cpu, 
  Mail, 
  Copy, 
  Check, 
  BookOpen, 
  ArrowLeft,
  ArrowRight,
  Award,
  Globe2,
  Users2,
  Lock,
  MessageSquare,
  Sparkles,
  Compass,
  CheckCircle2
} from 'lucide-react';
import { Language } from '../types';
import { getClientSiteUrl } from '../utils/siteUrl';

interface EditorialPolicyPageProps {
  language: Language;
  onNavigateHome: () => void;
}

export const EditorialPolicyPage: React.FC<EditorialPolicyPageProps> = ({ 
  language, 
  onNavigateHome 
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = language === 'bn' 
      ? 'সম্পাদকীয় নীতিমালা ও সাংবাদিকতার সনদ — The GeoPacts'
      : 'Editorial Policy & Code of Ethics — The GeoPacts';

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${getClientSiteUrl()}/editorial-policy`;

    return () => {
      document.title = prevTitle;
    };
  }, [language]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${getClientSiteUrl()}/editorial-policy`);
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

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? (language === 'bn' ? 'কপি হয়েছে' : 'Copied') : (language === 'bn' ? 'লিংক কপি' : 'Share Policy')}</span>
            </button>
            <a
              href="mailto:editorial@thegeopacts.com"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-sm"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'সম্পাদকীয় ডেস্ক' : 'Editorial Desk'}</span>
            </a>
          </div>
        </div>

        {/* Hero Header (Engliana Style) */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-200 dark:border-indigo-800/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{language === 'bn' ? 'সাংবাদিকতার মান ও সত্যনিষ্ঠা' : 'Journalism Standards & Ethics Charter'}</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">
            {language === 'bn' ? (
              <>
                সম্পাদকীয় নীতিমালা ও{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  নৈতিকতার সনদ
                </span>
              </>
            ) : (
              <>
                Editorial Policy &{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Code of Ethics
                </span>
              </>
            )}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            {language === 'bn'
              ? 'দ্য জিওপ্যাক্টস (The GeoPacts)-এর সম্পাদকীয় স্বাধীনতা, নির্ভরযোগ্য তথ্য যাচাই, নির্ভুল সাংবাদিকতা এবং স্বচ্ছ ভুল সংশোধনের আনুষ্ঠানিক নির্দেশিকা।'
              : 'The comprehensive charter governing independence, multi-source verification, transparent authorship, and rapid factual rectifications at The GeoPacts.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-slate-500 font-mono">
            <span>{language === 'bn' ? 'কার্যকর: অক্টোবর ২০২৬' : 'Effective: October 2026'}</span>
            <span>•</span>
            <span>{language === 'bn' ? 'গুগল নিউজ ট্রাস্ট স্ট্যান্ডার্ড অনুসারী' : 'Google News Trust Compliant'}</span>
            <span>•</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">{language === 'bn' ? '১০০% স্বাধীন সাংবাদিকতা' : '100% Independent'}</span>
          </div>
        </div>

        {/* Publication Identification Card (Google News Trust Indicator) */}
        <div className="mb-14 p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-indigo-50/90 to-purple-50/90 dark:from-indigo-950/40 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-900/60 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-black text-xl shrink-0 shadow-md">
                G
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>The GeoPacts (দ্য জিওপ্যাক্টস)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-200 dark:bg-indigo-900/80 text-indigo-800 dark:text-indigo-200 font-mono font-semibold">
                    International Digital Journal
                  </span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {language === 'bn'
                    ? 'সদর দফতর: ঢাকা, বাংলাদেশ ও আন্তর্জাতিক করেসপন্ডেন্ট নেটওয়ার্ক • দ্বিভাষিক (বাংলা ও ইংরেজি)'
                    : 'Central Bureau: Dhaka, Bangladesh & Global Remote Desks • Bilingual Publication (EN / BN)'}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-500 font-mono">
                  <span>URL: <strong className="text-indigo-600 dark:text-indigo-400">{getClientSiteUrl()}</strong></span>
                  <span>•</span>
                  <span>Corrections: <strong className="text-indigo-600 dark:text-indigo-400">corrections@thegeopacts.com</strong></span>
                </div>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center gap-1.5 shadow-sm">
                <Award size={14} />
                <span>Verified Independent</span>
              </span>
            </div>
          </div>
        </div>

        {/* Signature Highlight Card (Engliana Style) */}
        <div className="mb-14 rounded-2xl bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-pink-950/30 border border-indigo-300 dark:border-indigo-800/50 shadow-lg hover:shadow-xl transition-shadow p-8 md:p-10">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2.5">
            <Scale className="text-pink-500 shrink-0" size={26} />
            <span>{language === 'bn' ? 'আমাদের সাংবাদিকতার সনদ ও মৌলিক অঙ্গীকার' : 'Our Journalistic Charter & Editorial Pledge'}</span>
          </h2>
          <div className="space-y-4 text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস একটি স্বাধীন, নির্দলীয় ও নির্ভীক আন্তর্জাতিক সংবাদ ও বিশ্লেষণ জার্নাল। আমাদের প্রধান অঙ্গীকার হলো বিশ্ব কূটনীতি, জ্বালানি নিরাপত্তা, কৌশলগত চুক্তি ও অর্থনৈতিক সমীকরণের সত্য ও নিরপেক্ষ অনুসন্ধান করা।'
                : "The GeoPacts is an autonomous, non-partisan international affairs journal. Our primary commitment is delivering uncompromised factual investigations into global diplomacy, energy corridors, treaties, and macroeconomic forces."}
            </p>
            <p>
              {language === 'bn'
                ? 'আমাদের সম্পাদকীয় সিদ্ধান্তগুলো কোনো রাষ্ট্র, সরকার, রাজনৈতিক দল, আর্থিক লবি বা করপোরেট স্পন্সরের দ্বারা প্রভাবিত হয় না। সংবাদ ও বিজ্ঞাপনের মধ্যে আমরা অলঙ্ঘনীয় প্রাতিষ্ঠানিক দেয়াল বজায় রাখি।'
                : "Our analytical coverage is shaped solely by editorial merit and public interest. We enforce an absolute structural barrier between reporting and commercial revenue, ensuring advertisers hold zero review privileges."}
            </p>
          </div>
        </div>

        {/* 2-Column Core Principles Grid (Engliana Mission/Vision Style) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-100/90 to-indigo-50/90 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mb-4">
              <Scale className="text-indigo-700 dark:text-indigo-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? '১০০% সম্পাদকীয় স্বায়ত্তশাসন' : '100% Editorial Autonomy'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'বিজ্ঞাপনদাতা বা রাষ্ট্রীয় শক্তির যেকোনো চাপমুক্ত স্বাধীন নিউজরুম পরিচালনা যা কেবল পাঠকের তথ্যের অধিকার রক্ষা করে।'
                : 'Free from partisan pressure or corporate influence. All published stories adhere solely to journalistic integrity and truth.'}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-100/90 to-purple-50/90 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mb-4">
              <FileCheck2 className="text-purple-700 dark:text-purple-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? 'কঠোর প্রাথমিক তথ্য যাচাই' : 'Multi-Source Fact Verification'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'কূটনৈতিক দলিল, সরকারি নথি ও আন্তর্জাতিক সংস্থার ডেটাবেজ থেকে প্রতিটি তথ্যের দ্বৈত যাচাই নিশ্চিত করা হয়।'
                : 'Direct inspection of statutory treaties, official cables, and on-the-record diplomatic filings with zero reliance on hearsay.'}
            </p>
          </div>
        </div>

        {/* 3-Column What We Stand For Grid (Engliana Style) */}
        <div className="mb-14">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 text-center">
            {language === 'bn' ? 'সম্পাদকীয় সততার ৩টি মৌলিক স্তম্ভ' : 'Three Pillars of Editorial Integrity'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-5 rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-50 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="text-indigo-700 dark:text-indigo-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'উৎস ও সত্যনিষ্ঠতা' : 'Primary Sourcing'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'প্রতিটি দাবির পেছনে যাচাইকৃত সরকারি বা আন্তর্জাতিক প্রাথমিক সোর্সের স্বচ্ছ উদ্ধৃতি।'
                  : 'Explicit verification and citation of statutory communiqués and empirical data.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mx-auto mb-3">
                <AlertCircle className="text-purple-700 dark:text-purple-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'স্বচ্ছ ভুল সংশোধন' : 'Honest Corrections'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'অনিচ্ছাকৃত ভুল চিহ্নিত হলে সময়চিহ্নসহ দ্রুত প্রকাশ্যে সংশোধনী নোট প্রকাশ।'
                  : 'Immediate, contextual rectifications labeled openly with timestamps.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-pink-100 to-pink-50 dark:from-pink-950/60 dark:to-pink-900/40 border border-pink-300 dark:border-pink-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-pink-200 dark:bg-pink-800/70 flex items-center justify-center mx-auto mb-3">
                <Cpu className="text-pink-700 dark:text-pink-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'মানবিক তদারকি' : '100% Human Review'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'স্বয়ংক্রিয় এআই দ্বারা অনিরীক্ষিত কনটেন্ট নিষিদ্ধ; প্রতিটি শব্দ পেশাদার সাংবাদিকের হাতে অনুমোদিত।'
                  : 'Zero unreviewed synthetic generation. Strict human desk oversight and author accountability.'}
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Policy Sections */}
        <div className="space-y-8 text-slate-700 dark:text-slate-300 text-sm leading-relaxed mb-14">
          {/* 1. Editorial Independence */}
          <section id="independence" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <Scale className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '১. সম্পাদকীয় স্বাধীনতা ও বাণিজ্যিক নিরপেক্ষতার সনদ' 
                  : '1. Editorial Independence & Commercial Non-Interference'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস (The GeoPacts) একটি স্বাধীন, নিরপেক্ষ ও নির্দলীয় আন্তর্জাতিক সংবাদ ও ভূরাজনৈতিক বিশ্লেষণ পোর্টাল। আমাদের সম্পাদকীয় সিদ্ধান্তগুলো কোনো রাষ্ট্র, সরকার, রাজনৈতিক দল, আর্থিক লবি বা করপোরেট স্পন্সরের দ্বারা প্রভাবিত হয় না।'
                : 'The GeoPacts is an editorially independent and non-partisan international affairs journal. Our reporting, news priorities, and analytical commentary are determined exclusively by editorial merit and public interest, free from government, political, or corporate interference.'}
            </p>
            <p>
              {language === 'bn'
                ? 'সংবাদ ও বিজ্ঞাপনের মধ্যে সুনির্দিষ্ট ও অলঙ্ঘনীয় বিভাজন বজায় রাখা হয়। বিজ্ঞাপনদাতা বা পৃষ্ঠপোষকেরা কোনো প্রতিবেদনের বিষয়বস্তু নির্ধারণ, পরিবর্তন বা পূর্ব-অনুমোদন দেওয়ার অধিকার রাখেন না।'
                : 'We enforce an absolute separation between editorial decision-making and commercial operations. Advertisers, underwriters, and commercial partners have zero advance knowledge of, influence over, or right of review on our reporting.'}
            </p>
          </section>

          {/* 2. Fact-Checking Standards */}
          <section id="fact-checking" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '২. তথ্য যাচাই ও অনুসন্ধান প্রক্রিয়া (Fact-Checking Standards)' 
                  : '2. Fact-Checking & Primary Sourcing Standards'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'আমাদের সাংবাদিকতা কঠোর তথ্য-যাচাই প্রক্রিয়ার ওপর প্রতিষ্ঠিত। যেকোনো সংবেদনশীল কূটনৈতিক দাবি বা ব্রেকিং সংবাদের ক্ষেত্রে কমপক্ষে দুটি স্বাধীন ও নির্ভরযোগ্য সূত্রের নিশ্চিতকরণ আবশ্যক।'
                : 'Accuracy is the foundational benchmark of The GeoPacts. We rely on verifiable primary sources: official state documents, treaties, diplomatic cables, statutory public records, macroeconomic databases, and accredited correspondent dispatches. Contested factual claims require multi-source verification.'}
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong>{language === 'bn' ? 'প্রাথমিক দলিল:' : 'Primary Documentation:'}</strong> {language === 'bn' ? 'আন্তর্জাতিক চুক্তি, আইন ও কূটনৈতিক নথিপত্রের সরাসরি যাচাই।' : 'Direct citation and verification of statutory treaties and official communiqués.'}
              </li>
              <li>
                <strong>{language === 'bn' ? 'উদ্ধৃতি ও সূত্র:' : 'Transparent Attribution:'}</strong> {language === 'bn' ? 'প্রতিটি পরিসংখ্যানের মূল উৎস পাঠকদের জন্য উন্মুক্ত রাখা হয়।' : 'Every metric, quote, and assertion is explicitly attributed to its originating institution.'}
              </li>
              <li>
                <strong>{language === 'bn' ? 'বেনামি সূত্র নীতি:' : 'Anonymous Sources:'}</strong> {language === 'bn' ? 'কেবলমাত্র জীবনের নিরাপত্তা বা আইনি ঝুঁকি থাকলে এবং প্রধান সম্পাদকের লিখিত অনুমোদনে বেনামি সূত্র গ্রহণ করা হয়।' : 'Granted only under genuine safety or whistleblower peril, subject to direct Editor-in-Chief review.'}
              </li>
            </ul>
          </section>

          {/* 3. Corrections Policy */}
          <section id="corrections" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4 border-l-4 border-l-amber-500">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '৩. সংশোধনী ও ভুল সংশোধন নীতি (Corrections & Retractions)' 
                  : '3. Corrections, Clarifications & Retractions Policy'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'আমরা আমাদের ভুল স্বীকারে বিন্দুমাত্র দ্বিধা করি না। কোনো প্রতিবেদনে অনিচ্ছাকৃত তথ্যগত ভুল চিহ্নিত হলে তা অবিলম্বে সংশোধন করা হয় এবং প্রতিবেদনের শীর্ষে বা পাদটীকায় স্পষ্ট "সংশোধনী নোট" (Correction Note) যুক্ত করা হয়।'
                : 'The GeoPacts is committed to swiftly and transparently correcting any factual error upon discovery. Corrections are labeled prominently with timestamp and context, explaining what was modified.'}
            </p>
            <div className="p-5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <p className="font-bold flex items-center gap-2 text-sm">
                <Mail size={16} />
                <span>{language === 'bn' ? 'ভুল সংশোধনের জন্য নিবেদিত ডেস্ক:' : 'Dedicated Corrections Desk:'}</span>
              </p>
              <p className="leading-relaxed">
                {language === 'bn'
                  ? 'পাঠক বা সংশ্লিষ্ট যে কেউ তথ্যের অসঙ্গতি জানাতে ইমেইল করতে পারেন: '
                  : 'Readers, sources, and subjects may submit factual corrections directly to: '}
                <a href="mailto:corrections@thegeopacts.com" className="font-mono font-bold underline text-amber-900 dark:text-amber-100">corrections@thegeopacts.com</a>
              </p>
            </div>
          </section>

          {/* 4. Bylines & Authorship Accountability */}
          <section id="bylines" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                <UserCheck className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '৪. লেখকদের পরিচিতি ও পেশাগত দায়বদ্ধতা (Bylines & Authorship)' 
                  : '4. Bylines, Authorship & Masthead Accountability'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস-এ প্রকাশিত প্রতিটি প্রতিবেদনের সাথে লেখকের স্পষ্ট নাম (বাইলাইন), দায়িত্বপ্রাপ্ত বিভাগ ও পেশাগত পরিচয় উল্লেখ থাকে। আমরা ছদ্মনামে কোনো রাজনৈতিক প্রোপাগান্ডা বা উদ্দেশ্যপ্রণোদিত বিশ্লেষণ প্রকাশ করি না।'
                : 'Every analytical dispatch, feature report, and investigative piece published on The GeoPacts carries a transparent byline with the author\'s verified name, institutional role, and professional credentials. We do not publish anonymous or unverified contributor articles.'}
            </p>
            <p>
              {language === 'bn'
                ? 'আমাদের সম্পাদকীয় বোর্ড প্রতিটি প্রতিবেদনের নিরপেক্ষতা ও তথ্যের সত্যতা ক্রস-চেক করার পরই তা প্রকাশের চূড়ান্ত অনুমোদন দেয়।'
                : 'Our editorial desk conducts peer review across each submission, cross-referencing citations before dispatching to global publication.'}
            </p>
          </section>

          {/* 5. AI Technology & 100% Human Editorial Governance */}
          <section id="ai-policy" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                <Cpu className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '৫. কৃত্রিম বুদ্ধিমত্তা (AI) ও মানব সম্পাদকীয় তদারকি নীতি' 
                  : '5. AI Technology & 100% Human Editorial Governance'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস ডিজিটাল রূপান্তরকে স্বাগত জানায়, তবে কৃত্রিম বুদ্ধিমত্তা (AI) কোনো অবস্থাতেই মানুষের মানবিক বিচারবুদ্ধি ও সাংবাদিকতার দায়বদ্ধতার বিকল্প নয়। আমাদের প্রতিটি প্রতিবেদন মানুষের দ্বারা রচিত, সংকলিত ও সম্পাদিত।'
                : 'The GeoPacts harnesses technological tools for data exploration, but strictly maintains 100% human editorial judgment and accountability. No article, headline, or investigative claim is generated without comprehensive human investigation and sign-off.'}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>{language === 'bn' ? 'স্বয়ংক্রিয় এআই দ্বারা ভিত্তিহীন বা অনিরীক্ষিত সংবাদ তৈরি কঠোরভাবে নিষিদ্ধ।' : 'Automated, unreviewed AI generation of news articles is strictly banned.'}</li>
              <li>{language === 'bn' ? 'অনুবাদ বা ডেটা বিশ্লেষণে কোনো সহায়ক প্রযুক্তি ব্যবহার করা হলেও তার পূর্ণ সত্যতা সাংবাদিক নিজে যাচাই করেন।' : 'Any translation or statistical computation assistance undergoes mandatory human desk verification.'}</li>
            </ul>
          </section>

          {/* 6. Ownership & Funding */}
          <section id="ownership" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400">
                <Globe2 className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '৬. মালিকানা, অর্থায়ন ও বিজ্ঞাপনের স্বচ্ছতা' 
                  : '6. Ownership, Transparency & Commercial Funding'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস একটি স্বাধীন প্রকাশনা উদ্যোগ। আমাদের রাজস্ব অর্জিত হয় নীতিসম্মত ডিজিটাল বিজ্ঞাপন (AdSense) এবং ভবিষ্যৎ পাঠকদের স্বতঃস্ফূর্ত সহযোগিতার মাধ্যমে। কোনো আর্থিক দাতা সম্পাদকীয় সিদ্ধান্তে অংশ নিতে পারেন না।'
                : 'The GeoPacts is an independently operated publication. Revenue is generated via ethical digital advertising networks (Google AdSense) and voluntary reader support. Funding entities have zero equity or operational governance over journalistic coverage.'}
            </p>
          </section>

          {/* 7. Diversity & Multipolar Representation */}
          <section id="diversity" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400">
                <Users2 className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '৭. বৈচিত্র্য, বহুত্ববাদ ও বহু-মেরু বিশ্ব প্রতিনিধিত্ব' 
                  : '7. Diversity, Pluralism & Global Representation Policy'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস সকল জাতি, ধর্ম, ভাষা ও ভৌগোলিক অঞ্চলের মানুষের ন্যায্য মত প্রকাশের অধিকারকে সম্মান জানায়। আন্তর্জাতিক দ্বন্দ্বে আমরা কোনো একপক্ষীয় প্রচারণার মাধ্যম হই না; বরং বহুমেরু দৃষ্টিভঙ্গি ও মানবিক দিক বস্তুনিষ্ঠভাবে তুলে ধরি।'
                : 'The GeoPacts upholds ideological balance, cultural diversity, and equal geographic representation. In geopolitical disputes and treaty analyses, our reporting rigorously reflects multipolar viewpoints and human impact rather than narrow unilateral interests.'}
            </p>
          </section>

          {/* 8. Conflicts of Interest & Ethics Code */}
          <section id="ethics" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <Lock className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '৮. স্বার্থের সংঘাত ও নৈতিক আচরণবিধি' 
                  : '8. Conflicts of Interest, Gifts & Ethical Conduct Code'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'আমাদের সাংবাদিক ও সম্পাদকবৃন্দ কোনো রাজনৈতিক দল, সরকারি সংস্থা বা কর্পোরেশনের কাছ থেকে উপহার, বিশেষ সুবিধা বা আর্থিক অনুদান গ্রহণ করতে পারেন না। কোনো প্রতিবেদনে সম্ভাব্য স্বার্থের সংঘাত থাকলে তা পাঠকদের কাছে স্পষ্টভাবে প্রকাশ করা বাধ্যতামূলক।'
                : 'Journalists and contributors at The GeoPacts are strictly prohibited from accepting gifts, hospitality, financial compensation, or preferential treatment from governments, political parties, or covered entities. Any unavoidable potential conflict of interest must be explicitly disclosed in the published dispatch.'}
            </p>
          </section>

          {/* 9. Actionable Reader Feedback & Grievance Redressal */}
          <section id="feedback" className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h2>
                {language === 'bn' 
                  ? '৯. পাঠকদের মতামত ও অভিযোগ নিষ্পত্তির ব্যবস্থা' 
                  : '9. Actionable Reader Feedback & Grievance Redressal'}
              </h2>
            </div>
            <p>
              {language === 'bn'
                ? 'আমরা পাঠকদের সক্রিয় প্রতিক্রিয়াকে স্বাগত জানাই। যেকোনো প্রতিবেদনের তথ্য, ভাষা বা উপস্থাপনা নিয়ে প্রশ্ন থাকলে আমাদের সম্পাদকীয় ডেস্কে অভিযোগ জানানো যায়। আমরা প্রতিটি অভিযোগ গুরুত্বের সাথে খতিয়ে দেখি এবং ৪৮ ঘণ্টার মধ্যে জবাব দিই।'
                : 'We maintain open channels for public scrutiny and feedback. Readers who believe a published piece violates our journalistic standards, contains factual discrepancies, or lacks fair context may lodge a formal query with our editorial board. All grievances receive formal review within 48 business hours.'}
            </p>
            <div className="p-5 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-slate-800/80 dark:to-indigo-950/30 border border-indigo-200 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {language === 'bn' ? 'সম্পাদকীয় অমবুডসম্যান ও অভিযোগ ডেস্ক:' : 'Editorial Inquiries & Ombudsman:'}
                </p>
                <p className="font-mono text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">
                  editorial@thegeopacts.com
                </p>
              </div>
              <a
                href="mailto:editorial@thegeopacts.com"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md shrink-0 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'অভিযোগ বা অনুসন্ধান পাঠান' : 'Submit Feedback'}</span>
              </a>
            </div>
          </section>
        </div>

        {/* Ready to Explore CTA (Engliana Signature Style) */}
        <div className="text-center pt-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            {language === 'bn' ? 'মূল পত্রিকায় চোখ রাখুন' : 'Ready to Explore Global Insights?'}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">
            {language === 'bn'
              ? 'প্রতিদিনের নিরপেক্ষ কূটনীতি ও ভূকৌশলগত বিশ্লেষণে দ্য জিওপ্যাক্টসের সাথে থাকুন।'
              : 'Join diplomatic professionals and researchers worldwide reading The GeoPacts.'}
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
