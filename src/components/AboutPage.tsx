import React, { useEffect } from 'react';
import { 
  Heart, 
  Target, 
  Eye, 
  Globe, 
  ArrowRight, 
  ShieldCheck, 
  FileText, 
  MapPin, 
  ExternalLink,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Scale,
  Compass
} from 'lucide-react';
import { Language } from '../types';
import { getClientSiteUrl } from '../utils/siteUrl';

interface AboutPageProps {
  language: Language;
  onNavigateHome: () => void;
  onNavigatePage?: (page: 'home' | 'about' | 'contact' | 'editorial-policy') => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ 
  language, 
  onNavigateHome,
  onNavigatePage 
}) => {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = language === 'bn'
      ? 'আমাদের সম্পর্কে — The GeoPacts'
      : 'About The GeoPacts — Global Geopolitics & Economic Journal';

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${getClientSiteUrl()}/about`;

    return () => {
      document.title = prevTitle;
    };
  }, [language]);

  return (
    <div className="min-h-screen pt-6 sm:pt-10 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header Hero */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-200 dark:border-indigo-800/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold tracking-wide uppercase mb-4 shadow-sm">
            <Globe size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>{language === 'bn' ? 'স্বতন্ত্র আন্তর্জাতিক সংবাদ ও জার্নাল' : 'Independent International Journal'}</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">
            {language === 'bn' ? (
              <>
                আমাদের সম্পর্কে{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  The GeoPacts
                </span>
              </>
            ) : (
              <>
                About{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  The GeoPacts
                </span>
              </>
            )}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            {language === 'bn'
              ? 'আন্তর্জাতিক কূটনীতি, সামষ্টিক অর্থনীতি, ভূরাজনৈতিক সমীকরণ এবং আধুনিক প্রযুক্তির নিরপেক্ষ, বস্তুনিষ্ঠ ও তথ্যভিত্তিক বৈশ্বিক বিশ্লেষণ।'
              : 'Fearless journalism, rigorous geopolitical analysis, and transparent global insights. Dissecting the diplomatic treaties and economic shifts shaping our world.'}
          </p>

          {onNavigatePage && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() => onNavigatePage('editorial-policy')}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
              >
                <ShieldCheck size={14} className="text-indigo-600 dark:text-indigo-400" />
                <span>{language === 'bn' ? 'সম্পাদকীয় নীতিমালা ও নৈতিকতার সনদ দেখুন' : 'Read Our Editorial Charter & Code of Ethics'}</span>
                <ExternalLink size={12} />
              </button>
            </div>
          )}
        </div>

        {/* Our Story Card (Engliana Signature Style) */}
        <div className="mb-14 rounded-2xl bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-pink-950/30 border border-indigo-300 dark:border-indigo-800/50 shadow-lg hover:shadow-xl transition-shadow p-8 md:p-10">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2.5">
            <Heart className="text-pink-500 shrink-0" size={24} />
            <span>{language === 'bn' ? 'আমাদের গল্প ও যাত্রা' : 'Our Story'}</span>
          </h2>
          <div className="space-y-4 text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
            <p>
              {language === 'bn'
                ? 'দ্য জিওপ্যাক্টস (The GeoPacts)-এর সূচনা একটি জরুরি পর্যবেক্ষণ থেকে: প্রতিদিন কোটি কোটি মানুষ ব্রেকিং নিউজ পড়েন, কিন্তু আন্তর্জাতিক চুক্তি, জ্বালানি করিডোর এবং ভূরাজনৈতিক সমীকরণের প্রকৃত নেপথ্য প্রেক্ষাপট বুঝতে পারেন না।'
                : "The GeoPacts was founded on a fundamental insight: while millions read daily breaking headlines, very few outlets contextualize the bilateral accords, maritime trade routes, and critical semiconductor supply chains shifting beneath international politics."}
            </p>
            <p>
              {language === 'bn'
                ? 'আমরা উপলব্ধি করেছি আধুনিক ডিজিটাল সাংবাদিকতা অতিরিক্ত সস্তা ক্লিকবেইট শিরোনামের ওপর জোর দেয়। এজন্যই আমরা গড়ে তুলেছি The GeoPacts — একটি স্বাধীন আন্তর্জাতিক নিউজরুম যেখানে সত্য, গভীর প্রেক্ষাপট ও তথ্যভিত্তিক বিশ্লেষণ প্রাধান্য পায়।'
                : "Contemporary digital media frequently prioritizes sensational soundbites over rigorous context. The GeoPacts operates as an independent intelligence room where global citizens evaluate foreign policy decisions with critical clarity."}
            </p>
            <p>
              {language === 'bn'
                ? 'আমাদের প্রতিটি প্রতিবেদন যাচাইকৃত প্রাথমিক কূটনৈতিক দলিল, দ্বিপাক্ষিক চুক্তি, অর্থনৈতিক ডেটা এবং আন্তর্জাতিক বিশেষজ্ঞদের প্রত্যক্ষ অনুসন্ধানের ভিত্তিতে রচিত হয়।'
                : 'Our analytical dispatches are rooted in verified diplomatic sources, treaty documents, and macroeconomic indicators. Rigorously researched, clearly articulated, and accessible to all.'}
            </p>
          </div>
        </div>

        {/* Mission & Vision Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          {/* Mission Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-100/90 to-indigo-50/90 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mb-4">
              <Target className="text-indigo-700 dark:text-indigo-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? 'আমাদের লক্ষ্য (Our Mission)' : 'Our Mission'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'বিশ্বজুড়ে পাঠক, গবেষক ও চিন্তাবিদদের তথ্যভিত্তিক ও নিরপেক্ষ আন্তর্জাতিক কূটনীতি বিশ্লেষণ পৌঁছে দেওয়া যা সবার জন্য উন্মুক্ত, নির্ভরযোগ্য ও স্বাধীন।'
                : 'To provide thinkers, researchers, and global citizens with objective, fact-verified geopolitical and macroeconomic analysis that remains free and accessible to everyone.'}
            </p>
          </div>

          {/* Vision Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-100/90 to-purple-50/90 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/60 shadow-md hover:shadow-lg transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mb-4">
              <Eye className="text-purple-700 dark:text-purple-300" size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {language === 'bn' ? 'আমাদের ভিশন (Our Vision)' : 'Our Vision'}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'bn'
                ? 'এমন এক সচেতন বিশ্ব যেখানে রাজনৈতিক প্রোপাগান্ডা বা ভুয়া তথ্য সত্যকে ঢাকতে পারবে না। যেখানে প্রতিটি মানুষ আন্তর্জাতিক নীতি ও চুক্তির ফলাফল পরিষ্কারভাবে উপলব্ধি করতে পারবে।'
                : 'A world where disinformation and political propaganda do not obscure global truth. Where every reader can evaluate foreign policy decisions with critical clarity.'}
            </p>
          </div>
        </div>

        {/* What We Stand For (Engliana 3-Column Core Values Grid) */}
        <div className="mb-14">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 text-center">
            {language === 'bn' ? 'আমাদের মূল মূল্যবোধ' : 'What We Stand For'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-5 rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-50 dark:from-indigo-950/60 dark:to-indigo-900/40 border border-indigo-300 dark:border-indigo-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-indigo-200 dark:bg-indigo-800/70 flex items-center justify-center mx-auto mb-3">
                <ShieldCheck size={20} className="text-indigo-700 dark:text-indigo-300" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'তথ্য ও সত্যনিষ্ঠতা' : 'Rigorous Integrity'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'প্রতিটি সংবাদ যাচাইকৃত প্রাথমিক সূত্র, দ্বিপাক্ষিক চুক্তি ও আনুষ্ঠানিক পরিসংখ্যানের ভিত্তিতে রচিত।'
                  : 'Every dispatch is corroborated against primary diplomatic cables, bilateral pacts, and accredited records.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-950/60 dark:to-purple-900/40 border border-purple-300 dark:border-purple-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-purple-200 dark:bg-purple-800/70 flex items-center justify-center mx-auto mb-3">
                <Scale size={20} className="text-purple-700 dark:text-purple-300" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'সম্পাদকীয় স্বাধীনতা' : 'Editorial Autonomy'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'কোনো রাজনৈতিক দল, রাষ্ট্র বা বাণিজ্যিক স্পন্সরের নিয়ন্ত্রণমুক্ত সম্পূর্ণ স্বাধীন সাংবাদিকতা।'
                  : 'Zero corporate or state interference. Analytical priorities are shaped solely by editorial independence.'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-br from-pink-100 to-pink-50 dark:from-pink-950/60 dark:to-pink-900/40 border border-pink-300 dark:border-pink-800/50 shadow-sm hover:shadow-md transition-all text-center">
              <div className="w-10 h-10 rounded-lg bg-pink-200 dark:bg-pink-800/70 flex items-center justify-center mx-auto mb-3">
                <Compass size={20} className="text-pink-700 dark:text-pink-300" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                {language === 'bn' ? 'গভীর ও প্রাসঙ্গিক প্রেক্ষাপট' : 'Contextual Depth'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {language === 'bn'
                  ? 'অস্থায়ী চমকের বদলে আন্তর্জাতিক ঘটনাপ্রবাহের দীর্ঘমেয়াদি কৌশলগত ফলাফল বিশ্লেষণ।'
                  : 'Moving beyond fleeting noise to reveal the systemic macroeconomic and diplomatic currents.'}
              </p>
            </div>
          </div>
        </div>

        {/* Bureau & Operations Transparency */}
        <div className="mb-14 p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/60 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <MapPin className="text-red-600" size={20} />
            <span>{language === 'bn' ? 'নিউজরুম ব্যুরো ও প্রাতিষ্ঠানিক তথ্য' : 'Newsroom Bureau & Institutional Disclosures'}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400">
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">
                {language === 'bn' ? 'প্রধান কার্যালয় ও কেন্দ্রীয় ডেস্ক:' : 'Headquarters & Central Bureau:'}
              </p>
              <p>The GeoPacts Editorial Board</p>
              <p>Dhaka, Bangladesh • Global Remote Correspondents</p>
            </div>
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">
                {language === 'bn' ? 'যোগাযোগ ও সম্পাদকীয় নীতিমালা:' : 'Contact & Policy Queries:'}
              </p>
              <p>Editorial Inquiries: <span className="font-mono text-indigo-600 dark:text-indigo-400">editorial@thegeopacts.com</span></p>
              <p>Corrections Desk: <span className="font-mono text-indigo-600 dark:text-indigo-400">corrections@thegeopacts.com</span></p>
            </div>
          </div>
        </div>

        {/* Ready to Explore CTA (Engliana Signature Style) */}
        <div className="text-center pt-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            {language === 'bn' ? 'সর্বশেষ প্রতিবেদনে চোখ রাখুন' : 'Ready to Explore?'}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">
            {language === 'bn'
              ? 'প্রতিদিনের বৈশ্বিক কূটনীতি ও কৌশলগত বিশ্লেষণে দ্য জিওপ্যাক্টসের সাথে থাকুন।'
              : 'Join thousands of diplomats and global thinkers reading The GeoPacts every day.'}
          </p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-sm hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 cursor-pointer"
          >
            <span>{language === 'bn' ? 'সর্বশেষ প্রতিবেদন পড়ুন' : 'Explore Latest Dispatches'}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
