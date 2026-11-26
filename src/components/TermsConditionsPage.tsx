import React, { useState, useEffect } from 'react';
import { 
  FileCheck2, 
  Scale, 
  AlertTriangle, 
  ShieldAlert, 
  Mail, 
  Copy, 
  Check, 
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
  ShieldCheck,
  Globe2,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { Language } from '../types';
import { getClientSiteUrl, getClientSiteHost } from '../utils/siteUrl';

interface TermsConditionsPageProps {
  language: Language;
  onNavigateHome: () => void;
}

export const TermsConditionsPage: React.FC<TermsConditionsPageProps> = ({ 
  language, 
  onNavigateHome 
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = language === 'bn' 
      ? 'ব্যবহারের শর্তাবলী ও আইনি সনদ — The GeoPacts'
      : 'Terms & Conditions — The GeoPacts Journal';

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${getClientSiteUrl()}/terms-conditions`;

    return () => {
      document.title = prevTitle;
    };
  }, [language]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${getClientSiteUrl()}/terms-conditions`);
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
            <span>{copiedLink ? (language === 'bn' ? 'কপি হয়েছে' : 'Copied') : (language === 'bn' ? 'লিংক কপি' : 'Share Terms')}</span>
          </button>
        </div>

        {/* Hero Header (Engliana Style) */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-200 dark:border-indigo-800/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
            <Scale className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{language === 'bn' ? 'ব্যবহারের আইনি নীতিমালা' : 'Terms of Service & Usage Charter'}</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">
            {language === 'bn' ? (
              <>
                ব্যবহারের শর্তাবলী ও{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  আইনি সনদ
                </span>
              </>
            ) : (
              <>
                Terms of Service &{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Legal Charter
                </span>
              </>
            )}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            {language === 'bn'
              ? 'The GeoPacts ডিজিটাল জার্নাল ব্যবহার, গবেষণা উদ্ধৃতি এবং মেধা সম্পদ সুরক্ষার ক্ষেত্রে প্রযোজ্য সুস্পষ্ট আইনি নীতিমালা।'
              : `These Terms govern your access to The GeoPacts digital platform (${getClientSiteHost()}), defining intellectual property rights, citation guidelines, and permitted usage.`}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-slate-500 font-mono">
            <span>{language === 'bn' ? 'কার্যকর তারিখ: অক্টোবর ২০২৬' : 'Effective Date: October 2026'}</span>
            <span>•</span>
            <span>{language === 'bn' ? 'প্রকাশক: দ্য জিওপ্যাক্টস বোর্ড' : 'Publisher: The GeoPacts Editorial Board'}</span>
            <span>•</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{language === 'bn' ? 'আন্তর্জাতিক মেধা সম্পদ সুরক্ষাপ্রাপ্ত' : 'Copyright Protected'}</span>
          </div>
        </div>

        {/* Signature Highlight Card (Engliana Style) */}
        <div className="mb-14 rounded-2xl bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-pink-950/30 border border-indigo-300 dark:border-indigo-800/50 shadow-lg hover:shadow-xl transition-shadow p-8 md:p-10">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2.5">
            <FileCheck2 className="text-pink-500 shrink-0" size={26} />
            <span>{language === 'bn' ? 'আমাদের নীতি কাঠামো ও ব্যবহারিক প্রতিশ্রুতি' : 'Our Governance Charter & Operational Scope'}</span>
          </h2>
          <div className="space-y-4 text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
            <p>
              {language === 'bn'
                ? 'The GeoPacts একটি উন্মুক্ত বুদ্ধিবৃত্তিক প্ল্যাটফর্ম যেখানে বিশ্বজুড়ে আন্তর্জাতিক সম্পর্ক, পররাষ্ট্রনীতি ও অর্থনৈতিক গবেষণার বিশ্লেষণ পরিবেশন করা হয়। আমাদের প্ল্যাটফর্মে প্রবেশের মাধ্যমে আপনি এই শর্তাবলী সম্পূর্ণভাবে মেনে নিতে সম্মত হচ্ছেন।'
                : "The GeoPacts provides an open intellectual arena dedicated to foreign policy scrutiny, bilateral accord verification, and macroeconomic research. By accessing the site, you confirm that you have read, understood, and agreed to adhere to these usage conditions."}
            </p>
            <p>
              {language === 'bn'
                ? 'আমরা জ্ঞান ও তথ্যের স্বাধীন আদান-প্রদানকে উৎসাহিত করি। শিক্ষামূলক ও গবেষণার ক্ষেত্রে আমাদের প্রতিবেদনের অংশবিশেষ যথাযথ রেফারেন্স ও লাইভ হাইপারলিংক সহ উদ্ধৃত করা যাবে, তবে লিখিত পূর্বানুমতি ব্যতিরেকে সম্পূর্ণ লেখা পাইকারিভাবে কপি বা বাণিজ্যিকীকরণ নিষিদ্ধ।'
                : "We vigorously support open academic discourse. Scholarly, non-commercial citation of our dispatches is welcomed when accompanied by canonical attribution and direct hyperlinks, while unauthorized bulk scraping or uncredited commercial reproduction remains strictly barred."}
            </p>
          </div>
        </div>

        {/* 2-Column Core Principles Grid (Engliana Mission/Vision Style) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-100/90 to-indigo-50/90 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mb-4">
              <BookOpen className="text-indigo-700 dark:text-indigo-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? 'ন্যায্য ব্যবহার নীতি (Fair Use Policy)' : 'Fair Use & Academic Citation'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'গবেষক, শিক্ষার্থী ও আন্তর্জাতিক সাংবাদিকদের জন্য সংক্ষিপ্ত অংশ যথাযথ সৌজন্য ও সোর্স লিঙ্ক সহ উদ্ধৃত করার পূর্ণ স্বাধীনতা রয়েছে।'
                : 'Scholars, policy analysts, and journalists may cite excerpts with explicit source attribution and canonical hyperlinks back to the original briefing.'}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-100/90 to-purple-50/90 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mb-4">
              <ShieldAlert className="text-purple-700 dark:text-purple-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? 'সাইবার ও প্ল্যাটফর্ম সুরক্ষা' : 'Platform & Cyber Integrity'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'প্ল্যাটফর্মে অননুমোদিত বট চালানো, সার্ভারে অতিরিক্ত চাপ সৃষ্টি কিংবা তথ্য চুরির যেকোনো প্রয়াস আইনগতভাবে প্রতিরোধ করা হবে।'
                : 'Automated content harvesting, denial-of-service attempts, endpoint fuzzing, and malicious intrusion attempts are strictly prohibited.'}
            </p>
          </div>
        </div>

        {/* 3-Column Core Ground Rules Grid (What We Stand For Style) */}
        <div className="mb-14">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 text-center">
            {language === 'bn' ? 'আমাদের ৩টি মৌলিক ব্যবহারিক বিধি' : 'Three Core Reader Standards'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-5 rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-50 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="text-indigo-700 dark:text-indigo-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'স্বীকৃতি ও সৌজন্য' : 'Direct Attribution'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'উদ্ধৃত তথ্যের মূল সোর্স হিসেবে The GeoPacts-কে উল্লেখ করা আবশ্যক।'
                  : 'Maintain intact canonical links and explicit institutional credits on all shared quotes.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mx-auto mb-3">
                <Lock className="text-purple-700 dark:text-purple-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'স্ক্র্যাপিং নিষিদ্ধ' : 'No Bulk Scraping'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'অননুমোদিত বাণিজ্যিক উদ্দেশ্যে কনটেন্ট কপি বা স্বয়ংক্রিয় ক্লোন করা নিষিদ্ধ।'
                  : 'Unlicensed automated mirrors, content synthesizers, and article scrapers are banned.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-pink-100 to-pink-50 dark:from-pink-950/60 dark:to-pink-900/40 border border-pink-300 dark:border-pink-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-pink-200 dark:bg-pink-800/70 flex items-center justify-center mx-auto mb-3">
                <Globe2 className="text-pink-700 dark:text-pink-300" size={20} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'নৈতিক সম্পৃক্ততা' : 'Ethical Engagement'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'মন্তব্য বা মতামতে ঘৃণা, উস্কানি কিংবা আইনবহির্ভূত বক্তব্য প্রদান নিষিদ্ধ।'
                  : 'Reader dialogue must respect civic discourse, free of defamation or harassment.'}
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Terms Sections */}
        <div className="space-y-8 text-slate-700 dark:text-slate-300 text-sm leading-relaxed mb-14">
          {/* 1. Acceptance of Terms */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '১. শর্তাবলীর স্বীকৃতি ও সম্মতি' : '1. Acceptance of Agreement'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'The GeoPacts ওয়েবসাইটে প্রবেশ, ব্রাউজিং বা গবেষণা কনটেন্ট ব্যবহারের মাধ্যমে আপনি এই সকল শর্তাবলী সম্পূর্ণভাবে মেনে নিতে সম্মত হচ্ছেন। আপনি যদি এসব শর্তে সম্মত না হন, তবে অনুগ্রহ করে আমাদের প্ল্যাটফর্মের সেবা ব্যবহার থেকে বিরত থাকুন।'
                : 'By browsing, reading, bookmarking, or sharing analytical briefings from The GeoPacts, you affirm that you have reviewed, understood, and agreed to be legally governed by these terms.'}
            </p>
          </section>

          {/* 2. Intellectual Property */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                <BookOpen className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '২. মেধা সম্পদ ও স্বত্বাধিকার সুরক্ষা' : '2. Intellectual Property & Copyright'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস-এর সমস্ত বিশ্লেষণ, গবেষণা নিবন্ধ, মূল গ্রাফিক্স এবং লোগো আন্তর্জাতিক স্বত্বাধিকার আইনের অধীনে সুরক্ষিত। শিক্ষামূলক প্রয়োজনে যথাযথ সৌজন্য স্বীকার ও সক্রিয় লিঙ্ক প্রদান সাপেক্ষে অংশবিশেষ উদ্ধৃত করা যাবে, তবে অনুমতি ছাড়া বাণিজ্যিক পুনর্বিক্রি বা সম্পূর্ণ অনুলিপি নিষিদ্ধ।'
                : `All editorial journalism, maps, research briefings, and typography published on ${getClientSiteHost()} represent the protected intellectual assets of The GeoPacts. Fair-use quotation is permitted when attributed with live canonical links.`}
            </p>
          </section>

          {/* 3. Prohibited Conduct */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '৩. নিষিদ্ধ কার্যকলাপ ও ব্যবহার বিধিমালার সীমাবদ্ধতা' : '3. Prohibited Conduct & Restrictions'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'প্ল্যাটফর্মের স্বাভাবিক কার্যক্রমে ব্যাঘাত সৃষ্টি করতে পারে এমন কোনো কর্মকাণ্ডে অংশ নেওয়া কঠোরভাবে নিষিদ্ধ:'
                : 'Users engaging with The GeoPacts strictly agree to refrain from the following activities:'}
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>{language === 'bn' ? 'স্বয়ংক্রিয় বট বা স্ক্রিপ্ট চালিয়ে সাইটের সার্ভারে অতিরিক্ত চাপ তৈরি করা।' : 'Deploying automated crawlers or scraping engines that impair platform availability.'}</li>
              <li>{language === 'bn' ? 'অননুমোদিত অ্যাডমিন প্যানেল বা সংরক্ষিত ডেটায় প্রবেশের অপচেষ্টা।' : 'Attempting unauthorized penetration or probing of secure editorial APIs.'}</li>
              <li>{language === 'bn' ? 'মন্তব্য বা ফিডব্যাকে মানহানিকর, উস্কানিমূলক বা বেআইনি বিষয়বস্তু প্রেরণ।' : 'Transmitting defamatory, harassing, or legally infringing content through feedback portals.'}</li>
            </ul>
          </section>

          {/* 4. Disclaimer & Limitations */}
          <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3 text-slate-900 dark:text-white font-bold text-lg">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h2>{language === 'bn' ? '৪. দায়মুক্তি ও তথ্যগত সীমাবদ্ধতা' : '4. Disclaimer of Warranties & Liability'}</h2>
            </div>
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস সর্বোচ্চ বস্তুনিষ্ঠতা ও প্রাথমিক তথ্যের সত্যতা বজায় রাখতে নিবেদিত। তবে আন্তর্জাতিক কূটনীতি ও বাজারের দ্রুত পরিবর্তনশীলতার কারণে প্রকাশিত তথ্য সাধারণ জ্ঞান ও গবেষণার উদ্দেশ্যে প্রস্তুতকৃত। যেকোনো আর্থিক বা কৌশলগত সিদ্ধান্তের জন্য নিজস্ব নিরপেক্ষ যাচাই আবশ্যক।'
                : 'Articles and strategic briefings are compiled strictly for academic, informational, and civic analysis. While we maintain rigorous vetting standards, The GeoPacts assumes no legal liability for diplomatic, commercial, or investment choices made based on published analyses.'}
            </p>
            <div className="p-5 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-slate-800/80 dark:to-indigo-950/30 border border-indigo-200 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {language === 'bn' ? 'আইনি ও স্বত্বাধিকার প্রশ্নাবলী:' : 'Legal & Copyright Inquiries:'}
                </p>
                <p className="font-mono text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">
                  legal@thegeopacts.com
                </p>
              </div>
              <a
                href="mailto:legal@thegeopacts.com"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md shrink-0 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'আইনি ডেস্কে যোগাযোগ' : 'Contact Legal Desk'}</span>
              </a>
            </div>
          </section>
        </div>

        {/* Ready to Explore CTA (Engliana Signature Style) */}
        <div className="text-center pt-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            {language === 'bn' ? 'মূল পত্রিকায় ফিরে যান' : 'Return to Global Dispatches'}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">
            {language === 'bn'
              ? 'আন্তর্জাতিক রাজনীতি, প্রযুক্তি কূটনীতি এবং ভূকৌশলগত বিশ্লেষণে দ্য জিওপ্যাক্টসের সাথে থাকুন।'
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
