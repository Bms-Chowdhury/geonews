import React, { useEffect, useState } from 'react';
import { FileQuestion, Home, Search, ArrowRight, Compass, Sparkles } from 'lucide-react';
import { Language, Post } from '../types';
import { CATEGORIES } from '../data/posts';
import { updateNotFoundHead, resetDefaultHead } from '../utils/headManager';

interface NotFoundPageProps {
  language: Language;
  onNavigateHome: () => void;
  onSelectCategory?: (slug: string) => void;
  onSearch?: (query: string) => void;
  recentPosts?: Post[];
  onOpenArticle?: (post: Post) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  language,
  onNavigateHome,
  onSelectCategory,
  onSearch,
  recentPosts = [],
  onOpenArticle
}) => {
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    updateNotFoundHead();
    return () => {
      resetDefaultHead();
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim() && onSearch) {
      onSearch(searchInput.trim());
      onNavigateHome();
    }
  };

  const publishedRecent = recentPosts.filter(p => p.status === 'published' || !p.status).slice(0, 3);

  return (
    <div className="min-h-[60vh] py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto flex flex-col items-center text-center">
      {/* 404 Visual Icon */}
      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-red-100 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 flex items-center justify-center text-red-600 mb-6 shadow-inner animate-pulse">
        <FileQuestion className="w-10 h-10 sm:w-12 sm:h-12" />
      </div>

      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-bold font-mono uppercase tracking-wider mb-3">
        <span>HTTP 404 • Not Found</span>
      </div>

      <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight mb-3">
        {language === 'bn' ? 'পৃষ্ঠাটি খুঁজে পাওয়া যায়নি' : 'Page Not Found'}
      </h1>

      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mb-8 leading-relaxed">
        {language === 'bn'
          ? 'আপনি যে প্রতিবেদন বা লিংকটি খুঁজছেন তা মুছে ফেলা হয়েছে, স্থানান্তরিত হয়েছে অথবা ইউআরএলটি ভুল। অনুগ্রহ করে নিচে অনুসন্ধান করুন বা হোমপেজে ফিরে যান।'
          : 'The article, dispatch, or link you are trying to reach does not exist, has been archived, or the URL address was mistyped.'}
      </p>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="w-full max-w-md relative mb-8">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={language === 'bn' ? 'নিউজ বা কিওয়ার্ড অনুসন্ধান করুন...' : 'Search articles, topics or keywords...'}
          className="w-full pl-11 pr-24 py-3 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm shadow-sm focus:outline-hidden focus:ring-2 focus:ring-red-500"
        />
        <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
        >
          {language === 'bn' ? 'খুঁজুন' : 'Search'}
        </button>
      </form>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
        <button
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-bold shadow-md hover:bg-slate-800 dark:hover:bg-slate-100 transition-all cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>{language === 'bn' ? 'হোমপেজে ফিরে যান' : 'Return to Homepage'}</span>
        </button>
      </div>

      {/* Category Navigation Links */}
      <div className="w-full pt-8 border-t border-gray-200 dark:border-slate-800 mb-10">
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          <Compass className="w-4 h-4" />
          <span>{language === 'bn' ? 'প্রধান বিভাগসমূহ অন্বেষণ করুন' : 'Explore News Desks'}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                if (onSelectCategory) {
                  onSelectCategory(cat.slug);
                } else {
                  onNavigateHome();
                }
              }}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {language === 'bn' ? cat.nameBn : cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Suggested Articles */}
      {publishedRecent.length > 0 && onOpenArticle && (
        <div className="w-full text-left">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {language === 'bn' ? 'শীর্ষ প্রতিবেদনসমূহ' : 'Trending Wire Reports'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {publishedRecent.map((p) => (
              <div
                key={p.id}
                onClick={() => onOpenArticle(p)}
                className="group p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-xs hover:border-red-500 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">
                    {language === 'bn' ? p.categoryBn : p.category}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-1 group-hover:text-red-600 transition-colors line-clamp-2">
                    {language === 'bn' ? p.titleBn : p.title}
                  </h4>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-3 pt-2 border-t border-gray-100 dark:border-slate-800">
                  <span>{language === 'bn' ? p.dateBn : p.date}</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform text-red-600" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
