import React from 'react';
import { X, ShieldCheck, Scale, FileCheck2, AlertCircle, UserCheck, Cpu, Globe2, Mail } from 'lucide-react';
import { Language } from '../types';

export interface EditorialPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

export const EditorialPolicyModal: React.FC<EditorialPolicyModalProps> = ({
  isOpen,
  onClose,
  language
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-8 flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center text-white shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {language === 'bn' ? 'সম্পাদকীয় নীতিমালা ও নৈতিকতার সনদ' : 'Editorial Policy & Code of Ethics'}
              </h2>
              <p className="text-xs text-slate-500">
                {language === 'bn' ? 'গুগল নিউজ ও স্বাধীন সাংবাদিকতার মানদণ্ড' : 'Google News & Independent Journalism Compliance'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-slate-700 dark:text-slate-300 text-xs sm:text-sm leading-relaxed overflow-y-auto">
          {/* Charter & Independence */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/60 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
              <Scale className="w-4 h-4 text-indigo-600" />
              <span>{language === 'bn' ? '১. সম্পাদকীয় স্বাধীনতা' : '1. Editorial Independence'}</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? 'The GeoPacts একটি স্বাধীন ও নির্দলীয় আন্তর্জাতিক জার্নাল। বিজ্ঞাপনদাতা বা কোনো রাজনৈতিক সত্তা আমাদের সংবাদ প্রক্রিয়ায় প্রভাব বিস্তার করতে পারে না।'
                : 'The GeoPacts maintains complete editorial autonomy. Advertisers and sponsors have zero control, review privileges, or advance notification over editorial output.'}
            </p>
          </div>

          {/* Fact-Checking */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/60 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
              <span>{language === 'bn' ? '২. প্রাথমিক তথ্য যাচাই' : '2. Primary Fact-Checking'}</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? 'প্রতিটি সংবাদ সরকারি নথি, কূটনৈতিক চুক্তি এবং নির্ভরযোগ্য সূত্রের মাধ্যমে যাচাই করা হয়। বিতর্কিত তথ্যের ক্ষেত্রে একাধিক স্বাধীন সূত্রের নিশ্চয়তা বাধ্যতামূলক।'
                : 'Claims require multi-source corroboration against official state documents, statutory filings, and accredited on-the-ground wire dispatches.'}
            </p>
          </div>

          {/* Corrections */}
          <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2">
            <h3 className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2 text-sm">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>{language === 'bn' ? '৩. ভুল সংশোধন ও স্বচ্ছতা' : '3. Corrections & Transparency'}</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? 'অনিচ্ছাকৃত ভুল অবিলম্বে স্পষ্ট সংশোধনী নোটসহ আপডেট করা হয়। সংশোধনের অনুরোধ পাঠাতে পারেন: corrections@thegeopacts.com'
                : 'Factual errors are updated immediately with prominent correction notes and timestamps. Corrections submissions: corrections@thegeopacts.com'}
            </p>
          </div>

          {/* Real Masthead */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/60 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
              <UserCheck className="w-4 h-4 text-blue-600" />
              <span>{language === 'bn' ? '৪. সম্পাদকীয় নেতৃত্ব ও বাইলাইন' : '4. Masthead & Bylines'}</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? 'সকল প্রতিবেদনে লেখকের যাচাইকৃত নাম, পেশাগত পদবি ও সম্পাদকীয় পর্যালোচনা বাধ্যতামূলক। আমরা কোনো ছদ্মনাম বা অনির্ভরযোগ্য কন্ট্রিবিউটর কনটেন্ট প্রকাশ করি না।'
                : 'All reporting features verified bylines with institutional roles. We do not publish anonymous or unverified contributor articles.'}
            </p>
          </div>

          {/* AI Policy */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/60 space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
              <Cpu className="w-4 h-4 text-purple-600" />
              <span>{language === 'bn' ? '৫. মানবিক সম্পাদকীয় নিয়ন্ত্রণ' : '5. 100% Human Editorial Review'}</span>
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? 'স্বয়ংক্রিয় বা অপ্রমাণিত এআই কনটেন্ট প্রকাশ সম্পূর্ণ নিষিদ্ধ। প্রতিটি শব্দ পেশাদার সাংবাদিকদের হাতে যাচাইকৃত।'
                : 'Unreviewed AI-generated articles are prohibited. All dispatches are investigated, verified, and signed off by professional desk editors.'}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>The GeoPacts • Dhaka, Bangladesh</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white font-bold rounded-lg cursor-pointer transition-colors"
          >
            {language === 'bn' ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
