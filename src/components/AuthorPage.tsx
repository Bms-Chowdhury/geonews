import React, { useEffect, useMemo } from 'react';
import { UserCheck, ArrowLeft, BookOpen, Eye, Award, Globe2, Share2, Check } from 'lucide-react';
import { Language, Post } from '../types';
import { PostCard } from './PostCard';
import { slugify } from '../utils/seoHelpers';
import { updateAuthorHead, resetDefaultHead } from '../utils/headManager';

interface AuthorPageProps {
  authorSlugOrName?: string;
  authorName?: string;
  posts: Post[];
  language: Language;
  onNavigateHome: () => void;
  onOpenArticle: (post: Post) => void;
  onToggleSave?: (postId: string, e: React.MouseEvent) => void;
  savedPostIds?: string[];
  onLike?: (postId: string, e: React.MouseEvent) => void;
  likedPostIds?: string[];
}

export const AuthorPage: React.FC<AuthorPageProps> = ({
  authorSlugOrName,
  authorName,
  posts,
  language,
  onNavigateHome,
  onOpenArticle,
  onToggleSave = () => {},
  savedPostIds = [],
  onLike = () => {},
  likedPostIds = []
}) => {
  const [copiedLink, setCopiedLink] = React.useState(false);

  // Match author by name or slug
  const targetAuthor = authorName || authorSlugOrName || 'Editorial Board';
  const normalizedTarget = decodeURIComponent(targetAuthor).toLowerCase().trim();

  const authorArticles = useMemo(() => {
    return posts.filter((p) => {
      if (p.status && p.status !== 'published') return false;
      const authorName = (p.author?.name || '').toLowerCase().trim();
      const authorNameBn = (p.author?.nameBn || '').toLowerCase().trim();
      const authorSlug = slugify(p.author?.name || '');
      return (
        authorName === normalizedTarget ||
        authorNameBn === normalizedTarget ||
        authorSlug === normalizedTarget ||
        slugify(authorName) === slugify(normalizedTarget)
      );
    });
  }, [posts, normalizedTarget]);

  // Representative author profile
  const authorProfile = useMemo(() => {
    if (authorArticles.length > 0) {
      return authorArticles[0].author;
    }
    // Fallback if no posts
    return {
      name: decodeURIComponent(authorSlugOrName),
      nameBn: decodeURIComponent(authorSlugOrName),
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      role: 'Journalist & Contributor'
    };
  }, [authorArticles, authorSlugOrName]);

  const authorDisplayName = language === 'bn' ? (authorProfile.nameBn || authorProfile.name) : authorProfile.name;

  const totalViews = useMemo(() => {
    return authorArticles.reduce((sum, p) => sum + (p.views || 0), 0);
  }, [authorArticles]);

  useEffect(() => {
    updateAuthorHead(authorDisplayName);
    return () => {
      resetDefaultHead();
    };
  }, [authorDisplayName]);

  const handleCopyAuthorUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Navigation Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-slate-800">
        <button
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'bn' ? 'হোমপেজে ফিরে যান' : 'Back to News Wire'}</span>
        </button>

        <button
          onClick={handleCopyAuthorUrl}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copiedLink ? (language === 'bn' ? 'লিংক কপি হয়েছে!' : 'Link Copied!') : (language === 'bn' ? 'প্রোফাইল শেয়ার' : 'Share Profile')}</span>
        </button>
      </div>

      {/* Author Hero Profile Header */}
      <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl border border-indigo-900/40 shadow-xl relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-56 h-56 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          <img
            src={authorProfile.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
            alt={authorDisplayName}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-indigo-400/40 shadow-xl shrink-0"
          />

          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold uppercase tracking-wider">
              <UserCheck className="w-3 h-3 text-indigo-400" />
              <span>{language === 'bn' ? 'অনুমোদিত সাংবাদিক ও লেখক' : 'Verified Staff Byline'}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {authorDisplayName}
            </h1>

            <p className="text-sm font-semibold text-indigo-300">
              {authorProfile.role || (language === 'bn' ? 'কন্ট্রিবিউটিং রাইটার ও বিশ্লেষক' : 'Contributing Writer & Analyst')} • The GeoPacts
            </p>

            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed pt-1">
              {language === 'bn'
                ? `${authorDisplayName} দ্য জিওপ্যাক্টস-এর একজন নিবন্ধিত লেখক। বিশ্ব রাজনীতি, কূটনীতি, আঞ্চলিক নিরাপত্তা এবং ভূ-অর্থনীতি সম্পর্কিত বিশদ প্রতিবেদন ও বিশ্লেষণ প্রকাশ করেন।`
                : `${authorDisplayName} is a credentialed contributing analyst at The GeoPacts, specializing in geopolitical foresight, macroeconomic strategy, cross-border diplomacy, and international affairs.`}
            </p>

            {/* Stats row */}
            <div className="flex items-center justify-center sm:justify-start gap-6 pt-3 text-xs">
              <div className="flex items-center gap-1.5 text-slate-300">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span><strong>{authorArticles.length}</strong> {language === 'bn' ? 'প্রকাশিত প্রতিবেদন' : 'Articles Published'}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <Eye className="w-4 h-4 text-emerald-400" />
                <span><strong>{totalViews.toLocaleString()}</strong> {language === 'bn' ? 'মোট পাঠক' : 'Total Readers'}</span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-slate-300">
                <Award className="w-4 h-4 text-indigo-400" />
                <span>The GeoPacts Wire</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Published Articles Section */}
      <div className="space-y-5">
        <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              {language === 'bn' ? `${authorDisplayName}-এর প্রকাশিত প্রতিবেদনসমূহ` : `Articles By ${authorDisplayName}`}
            </h2>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
              {authorArticles.length}
            </span>
          </div>
        </div>

        {authorArticles.length === 0 ? (
          <div className="p-12 text-center bg-slate-50 dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 text-slate-500 space-y-3">
            <BookOpen className="w-8 h-8 mx-auto text-slate-400" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {language === 'bn' ? 'এই লেখকের কোনো প্রকাশিত প্রতিবেদন পাওয়া যায়নি।' : 'No published stories found under this author.'}
            </p>
            <button
              onClick={onNavigateHome}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              {language === 'bn' ? 'মূল পাতায় যান' : 'Browse Main News Wire'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {authorArticles.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                language={language}
                onOpenArticle={onOpenArticle}
                isSaved={savedPostIds.includes(post.id)}
                onToggleSave={onToggleSave}
                onLike={onLike}
                liked={likedPostIds.includes(post.id)}
                viewMode="grid"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
