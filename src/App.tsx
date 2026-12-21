import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  LayoutGrid, 
  List, 
  AlignJustify, 
  Sparkles, 
  TrendingUp, 
  Flame, 
  Award, 
  Filter, 
  X, 
  BookmarkCheck,
  CheckCircle2
} from 'lucide-react';
import { TopBar } from './components/TopBar';
import { Header } from './components/Header';
import { Navbar } from './components/Navbar';
import { HeroShowcase } from './components/HeroShowcase';
import { PostCard } from './components/PostCard';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { INITIAL_POSTS, CATEGORIES } from './data/posts';
import { INITIAL_AD_SETTINGS } from './data/adConfig';
import { Post, Language, Theme, ViewMode, FilterTab, AdSettings, SiteSettings, AppUser, UserRole } from './types';
import { AdBanner } from './components/AdBanner';
import { 
  getCachedArticles, 
  getCachedArticleDetail, 
  getCachedAdSettings, 
  getCachedSiteSettings,
  DEFAULT_SITE_SETTINGS,
  saveAdSettings,
  invalidateCache,
  getSupabaseCurrentUser,
  getSupabaseClient,
  saveArticleToSupabase,
  createArticleInSupabase,
  fetchArticleByIdOrSlugFromSupabase,
  isSupabaseConfigured
} from './lib/supabase';
import {
  setSiteName,
  updateArticleHead,
  updateCategoryHead,
  updateAuthorHead,
  updateNotFoundHead,
  resetDefaultHead
} from './utils/headManager';
import { validateAdSnippet, isAllowedAdScriptUrl } from './lib/allowlist';
import { trackPageview } from './lib/visitorStats';

// High-performance code-splitting: Lazy load modals & standalone pages
const ArticleReaderModal = React.lazy(() => import('./components/ArticleReaderModal').then(m => ({ default: m.ArticleReaderModal })));
const CreatePostModal = React.lazy(() => import('./components/CreatePostModal').then(m => ({ default: m.CreatePostModal })));
const NewsroomAdminModal = React.lazy(() => import('./components/NewsroomAdminModal').then(m => ({ default: m.NewsroomAdminModal })));
const AboutModal = React.lazy(() => import('./components/AboutModal').then(m => ({ default: m.AboutModal })));
const AboutPage = React.lazy(() => import('./components/AboutPage').then(m => ({ default: m.AboutPage })));
const EditorialPolicyPage = React.lazy(() => import('./components/EditorialPolicyPage').then(m => ({ default: m.EditorialPolicyPage })));
const ContactPage = React.lazy(() => import('./components/ContactPage').then(m => ({ default: m.ContactPage })));
const PrivacyPolicyPage = React.lazy(() => import('./components/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const TermsConditionsPage = React.lazy(() => import('./components/TermsConditionsPage').then(m => ({ default: m.TermsConditionsPage })));
const StealthSecurityGateway = React.lazy(() => import('./components/StealthSecurityGateway').then(m => ({ default: m.StealthSecurityGateway })));
const NotFoundPage = React.lazy(() => import('./components/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const AuthorPage = React.lazy(() => import('./components/AuthorPage').then(m => ({ default: m.AuthorPage })));

// Below-the-fold homepage sections lazy-loaded to optimize Critical Rendering Path (FCP/LCP)
const TechSpotlightSection = React.lazy(() => import('./components/TechSpotlightSection').then(m => ({ default: m.TechSpotlightSection })));
const VisualStoriesSection = React.lazy(() => import('./components/VisualStoriesSection').then(m => ({ default: m.VisualStoriesSection })));
const LatestGridSection = React.lazy(() => import('./components/LatestGridSection').then(m => ({ default: m.LatestGridSection })));
const ReviewsVideoSection = React.lazy(() => import('./components/ReviewsVideoSection').then(m => ({ default: m.ReviewsVideoSection })));
const SmartphonesListSection = React.lazy(() => import('./components/SmartphonesListSection').then(m => ({ default: m.SmartphonesListSection })));
const GadgetsShowcaseSection = React.lazy(() => import('./components/GadgetsShowcaseSection').then(m => ({ default: m.GadgetsShowcaseSection })));
import {
  isSecretGateAuthorized,
  detectHackerProbe,
  scrubUrlSecret,
  logSecurityEvent
} from './lib/stealthSecurity';

export default function App() {
  // 0. RBAC User and Session state (Strictly requires active Supabase Auth session)
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [currentToken, setCurrentToken] = useState<string>('');

  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [activePage, setActivePage] = useState<'home' | 'about' | 'contact' | 'editorial-policy' | 'privacy-policy' | 'terms-conditions' | 'not-found' | 'author'>('home');
  const [authorRouteParam, setAuthorRouteParam] = useState<string>('');
  const [isLoadingArticleRoute, setIsLoadingArticleRoute] = useState<boolean>(false);

  // 1. Language state (defaults to English with toggle to Bengali)
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('thegeopacts_lang');
    return (saved === 'en' || saved === 'bn') ? saved : 'en';
  });

  // 2. Theme state (Light / Dark)
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('thegeopacts_theme');
    return (saved === 'dark' || saved === 'light') ? saved : 'light';
  });

  // 3. Posts state with localStorage persistence
  const [posts, setPosts] = useState<Post[]>(() => {
    const saved = localStorage.getItem('thegeopacts_posts');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_POSTS;
  });

  // 4. Saved/Bookmarked post IDs
  const [savedPostIds, setSavedPostIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('thegeopacts_bookmarks');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return ['post-1'];
  });

  // 5. Liked post IDs
  const [likedPostIds, setLikedPostIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('thegeopacts_likes');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  // 6. Ad Configuration & Management state
  const [adSettings, setAdSettings] = useState<AdSettings>(() => {
    const saved = localStorage.getItem('thegeopacts_ad_settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_AD_SETTINGS;
  });

  // 7. Site Settings (brand name & logo) state
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => {
    const saved = localStorage.getItem('thegeopacts_site_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_SITE_SETTINGS, ...parsed, author: parsed.author ?? DEFAULT_SITE_SETTINGS.author };
      } catch (e) {
        console.error(e);
      }
    }
    return DEFAULT_SITE_SETTINGS;
  });

  // 8. Navigation, filtering and view modes
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | undefined>(undefined);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // 9. Modals & Reader state
  const [activeArticle, setActiveArticle] = useState<Post | null>(null);
  const [isPublisherOpen, setIsPublisherOpen] = useState(false);
  const [isStealthGatewayOpen, setIsStealthGatewayOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cookie & Ad Consent State
  const [adConsent, setAdConsent] = useState<'accepted' | 'declined' | null>(() => {
    if (typeof window === 'undefined') return 'accepted';
    return localStorage.getItem('thegeopacts_ad_consent') as 'accepted' | 'declined' | null;
  });

  // Open Admin Portal (verifies active Supabase session; if unauthenticated, prompts login gateway)
  const handleOpenAdminPortal = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && session?.access_token) {
          const sbUser = await getSupabaseCurrentUser();
          if (sbUser) {
            setCurrentUser(sbUser);
            setCurrentToken(session.access_token);
            setIsPublisherOpen(true);
            return;
          }
        }
      } catch (err) {
        console.warn('Error checking session on portal open:', err);
      }
    }
    // No active Supabase session or not an active newsroom user: clear state and prompt login gateway
    setCurrentUser(null);
    setCurrentToken('');
    setIsPublisherOpen(false);
    setIsStealthGatewayOpen(true);
  };

  // Sync to local storage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('thegeopacts_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('thegeopacts_user');
      localStorage.removeItem('thegeopacts_token');
    }
  }, [currentUser]);

  // 30-Minute Idle Session Auto-Logout for Administrative Users
  useEffect(() => {
    if (!currentUser) return;
    let idleTimer: any;
    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        const supabase = getSupabaseClient();
        if (supabase) supabase.auth.signOut();
        setCurrentUser(null);
        setCurrentToken('');
        setIsPublisherOpen(false);
        setToastMessage(language === 'bn' ? 'নিষ্ক্রিয়তার কারণে অ্যাডমিন সেশন স্থগিত করা হয়েছে।' : 'Admin session timed out after 30 minutes of inactivity.');
      }, 30 * 60 * 1000);
    };

    const activityEvents = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'];
    activityEvents.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      clearTimeout(idleTimer);
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, [currentUser, language]);

  // Inject Adsterra Global Scripts (Popunder & Social Bar) dynamically
  // Gated by: Consent check, domain allow-list validation, and admin/stealth page isolation
  useEffect(() => {
    // Exclude ads on admin/stealth pages or during administrative workflows
    if (isPublisherOpen || isStealthGatewayOpen) return;
    if (adConsent === 'declined') return;

    const popunder = adSettings.adsterra?.popunderCode?.trim();
    const socialBar = adSettings.adsterra?.socialBarCode?.trim();

    if (!popunder && !socialBar) return;

    const injectedElements: HTMLElement[] = [];

    const injectSnippet = (code: string, prefix: string) => {
      if (!code) return;
      const validation = validateAdSnippet(code);
      if (!validation.valid) {
        console.warn(`[AdSecurity] Rejected untrusted ad snippet for ${prefix}:`, validation.reason);
        return;
      }

      try {
        const dummy = document.createElement('div');
        dummy.innerHTML = code;
        const scripts = dummy.querySelectorAll('script');

        scripts.forEach((oldScript, idx) => {
          const src = oldScript.getAttribute('src');
          if (src && !isAllowedAdScriptUrl(src)) {
            console.warn(`[AdSecurity] Blocked unauthorized ad script origin: ${src}`);
            return;
          }

          const script = document.createElement('script');
          Array.from(oldScript.attributes).forEach(attr => {
            script.setAttribute(attr.name, attr.value);
          });
          if (oldScript.innerHTML) {
            script.innerHTML = oldScript.innerHTML;
          }
          script.id = `${prefix}-${idx}`;
          document.body.appendChild(script);
          injectedElements.push(script);
        });
      } catch (err) {
        console.warn(`[Adsterra] Failed to inject ${prefix}:`, err);
      }
    };

    if (popunder) injectSnippet(popunder, 'adsterra-popunder');
    if (socialBar) injectSnippet(socialBar, 'adsterra-socialbar');

    return () => {
      injectedElements.forEach(el => {
        try { el.remove(); } catch (e) {}
      });
    };
  }, [adSettings.adsterra?.popunderCode, adSettings.adsterra?.socialBarCode, isPublisherOpen, isStealthGatewayOpen, adConsent]);

  // Check for authenticated Supabase admin user on mount & listen to auth state changes
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user && session?.access_token) {
          getSupabaseCurrentUser().then((sbUser) => {
            if (sbUser) {
              setCurrentUser(sbUser);
              setCurrentToken(session.access_token);
            }
          });
        }
      });
    }

    if (!supabase) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && session?.access_token) {
        getSupabaseCurrentUser().then((sbUser) => {
          if (sbUser) {
            setCurrentUser(sbUser);
            setCurrentToken(session.access_token);
          } else {
            setCurrentUser(null);
            setCurrentToken('');
          }
        });
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setCurrentToken('');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Secure Stealth Admin & Newsroom portal entry
  useEffect(() => {
    const checkAdminQuery = () => {
      if (typeof window === 'undefined') return;

      // 1. Trap automated probes attempting predictable dictionary words (/admin, ?admin, /login, #admin, wp-admin, etc.)
      if (detectHackerProbe()) {
        scrubUrlSecret();
        // Return without opening anything - complete dead-end for scanners & bots!
        return;
      }

      // 2. ONLY validate cryptographically unguessable secret entrance key (?vault=... or #vault-...)
      if (isSecretGateAuthorized()) {
        scrubUrlSecret();
        logSecurityEvent('gate_accessed', 'Authorized stealth entrance accessed via secret token.');
        handleOpenAdminPortal();
      }
    };

    checkAdminQuery();
    window.addEventListener('popstate', checkAdminQuery);
    window.addEventListener('hashchange', checkAdminQuery);
    return () => {
      window.removeEventListener('popstate', checkAdminQuery);
      window.removeEventListener('hashchange', checkAdminQuery);
    };
  }, [currentUser]);



  useEffect(() => {
    localStorage.setItem('thegeopacts_token', currentToken);
  }, [currentToken]);

  useEffect(() => {
    localStorage.setItem('thegeopacts_lang', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('thegeopacts_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('thegeopacts_posts', JSON.stringify(posts));
  }, [posts]);

  useEffect(() => {
    localStorage.setItem('thegeopacts_bookmarks', JSON.stringify(savedPostIds));
  }, [savedPostIds]);

  useEffect(() => {
    localStorage.setItem('thegeopacts_likes', JSON.stringify(likedPostIds));
  }, [likedPostIds]);

  useEffect(() => {
    localStorage.setItem('thegeopacts_ad_settings', JSON.stringify(adSettings));
  }, [adSettings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleSave = useCallback((postId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedPostIds((prev) => {
      if (prev.includes(postId)) {
        showToast(language === 'bn' ? 'সংরক্ষণ তালিকা থেকে অপসারণ করা হয়েছে' : 'Removed from bookmarks');
        return prev.filter((id) => id !== postId);
      } else {
        showToast(language === 'bn' ? 'সংরক্ষিত তালিকায় যোগ করা হয়েছে' : 'Saved to bookmarks');
        return [...prev, postId];
      }
    });
  }, [language]);

  const handleLikePost = useCallback((postId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setLikedPostIds((prev) => {
      const alreadyLiked = prev.includes(postId);
      if (alreadyLiked) {
        setPosts((currentPosts) =>
          currentPosts.map((p) => (p.id === postId ? { ...p, likes: Math.max(0, p.likes - 1) } : p))
        );
        return prev.filter((id) => id !== postId);
      } else {
        setPosts((currentPosts) =>
          currentPosts.map((p) => (p.id === postId ? { ...p, likes: p.likes + 1 } : p))
        );
        showToast(language === 'bn' ? 'পছন্দ করা হয়েছে!' : 'Story Liked!');
        return [...prev, postId];
      }
    });
  }, [language]);

  const handleUpdateAdSettings = (newSettings: AdSettings) => {
    setAdSettings(newSettings);
    localStorage.setItem('thegeopacts_ad_settings', JSON.stringify(newSettings));
  };

  const handleUpdateSiteSettings = (newSettings: SiteSettings) => {
    setSiteSettings(newSettings);
    setSiteName(newSettings.brandName);
    localStorage.setItem('thegeopacts_site_settings', JSON.stringify(newSettings));
  };

  // Hydrate fresh data with Cache-First SWR strategy (avoids unnecessary database requests)
  useEffect(() => {
    let isMounted = true;
    getCachedArticles({ limit: 20 })
      .then((fresh) => {
        if (isMounted && fresh && fresh.length > 0) {
          setPosts(fresh);
        }
      })
      .catch(console.error);

    getCachedAdSettings()
      .then((freshAds) => {
        if (isMounted && freshAds) {
          setAdSettings(freshAds);
        }
      })
      .catch(console.error);

    getCachedSiteSettings()
      .then((freshSite) => {
        if (isMounted && freshSite) {
          setSiteSettings(freshSite);
          setSiteName(freshSite.brandName);
        }
      })
      .catch(console.error);

    return () => {
      isMounted = false;
    };
  }, []);

  const handlePublishPost = (newPost: Post) => {
    invalidateCache('articles');
    setPosts((prev) => [newPost, ...prev]);

    if (isSupabaseConfigured()) {
      createArticleInSupabase(newPost).catch((err) => {
        console.warn('Could not save post to Supabase:', err);
      });
    }

    showToast(language === 'bn' ? 'নতুন পোস্ট সফলভাবে প্রকাশিত হয়েছে!' : 'New post published successfully!');
  };

  const handleOpenArticle = useCallback(async (post: Post) => {
    // Visitor stats (owner-approved 2026-12-14, supersedes the old
    // zero-writes rule): one deduped beacon per article per session.
    if (post.slug) trackPageview(post.slug);
    // Increment view count locally in client state
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, views: p.views + 1 } : p))
    );
    const updatedPost = { ...post, views: post.views + 1 };
    setActiveArticle(updatedPost);
    updateArticleHead(updatedPost);

    const targetUrl = `/article/${post.slug || post.id}`;
    if (window.location.pathname !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }

    // If article body is minimal (from list projection query), load full article detail
    if (!post.content || post.content === post.excerpt) {
      const full = await getCachedArticleDetail(post.slug || post.id);
      if (full) {
        setActiveArticle((prev) => (prev && prev.id === post.id ? { ...full, views: prev.views } : prev));
        setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...full, views: p.views } : p)));
        updateArticleHead({ ...full, views: post.views + 1 });
      }
    }
  }, []);

  // Google News compliant page navigation and clean URL state routing
  const handleNavigatePage = useCallback((
    page: 'home' | 'about' | 'contact' | 'editorial-policy' | 'privacy-policy' | 'terms-conditions' | 'not-found' | 'author',
    extraParam?: string
  ) => {
    setActivePage(page);
    setActiveArticle(null);
    if (page === 'home') {
      setSelectedCategory('all');
      setSelectedTag(undefined);
      setFilterTab('all');
      setSearchQuery('');
      resetDefaultHead();
      if (window.location.pathname !== '/') {
        window.history.pushState(null, '', '/');
      }
    } else if (page === 'author' && extraParam) {
      setAuthorRouteParam(extraParam);
      const authorSlug = extraParam.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      window.history.pushState(null, '', `/author/${authorSlug}`);
      updateAuthorHead(extraParam);
    } else if (page === 'not-found') {
      window.history.pushState(null, '', '/404');
      updateNotFoundHead();
    } else {
      window.history.pushState(null, '', `/${page}`);
      resetDefaultHead();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Homepage visitor beacon (once per session, deduped in trackPageview)
  useEffect(() => {
    if (typeof window !== 'undefined' && (window.location.pathname === '/' || window.location.pathname === '')) {
      trackPageview(null);
    }
  }, []);

  // Deep-link synchronizer for direct URLs (/about, /category/:slug, /author/:name, /editorial-policy, /contact, /privacy-policy, /terms-conditions, /article/:slug)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let isMounted = true;

    const syncRouteFromUrl = async () => {
      const rawPath = window.location.pathname;
      const path = rawPath.toLowerCase().replace(/\/$/, '') || '/';

      if (path === '/' || path === '') {
        if (!isMounted) return;
        setActivePage('home');
        setActiveArticle(null);
        resetDefaultHead();
      } else if (path === '/about') {
        if (!isMounted) return;
        setActivePage('about');
        setActiveArticle(null);
        resetDefaultHead();
      } else if (path === '/editorial-policy') {
        if (!isMounted) return;
        setActivePage('editorial-policy');
        setActiveArticle(null);
        resetDefaultHead();
      } else if (path === '/contact') {
        if (!isMounted) return;
        setActivePage('contact');
        setActiveArticle(null);
        resetDefaultHead();
      } else if (path === '/privacy-policy') {
        if (!isMounted) return;
        setActivePage('privacy-policy');
        setActiveArticle(null);
        resetDefaultHead();
      } else if (path === '/terms-conditions' || path === '/terms') {
        if (!isMounted) return;
        setActivePage('terms-conditions');
        setActiveArticle(null);
        resetDefaultHead();
      } else if (path.startsWith('/category/')) {
        const catSlug = path.replace('/category/', '');
        const foundCat = CATEGORIES.find((c) => c.slug === catSlug);
        if (!isMounted) return;
        if (foundCat) {
          setSelectedCategory(catSlug);
          setActivePage('home');
          setActiveArticle(null);
          updateCategoryHead(foundCat.name, foundCat.slug, foundCat.description);
        } else {
          setActivePage('not-found');
          updateNotFoundHead();
        }
      } else if (path.startsWith('/author/')) {
        const authorSlug = path.replace('/author/', '');
        const decodedAuthor = decodeURIComponent(authorSlug).replace(/-/g, ' ');
        if (!isMounted) return;
        setAuthorRouteParam(decodedAuthor);
        setActivePage('author');
        setActiveArticle(null);
        updateAuthorHead(decodedAuthor);
      } else if (path.startsWith('/article/')) {
        const slug = path.replace('/article/', '');
        setIsLoadingArticleRoute(true);

        // Check local posts first
        let matched = posts.find(
          (p) => (p.slug && p.slug.toLowerCase() === slug.toLowerCase()) || p.id.toLowerCase() === slug.toLowerCase()
        );

        // If not in local posts, attempt to fetch from Supabase
        if (!matched && isSupabaseConfigured()) {
          try {
            const fetchedResult = await fetchArticleByIdOrSlugFromSupabase(slug);
            if (fetchedResult.success && fetchedResult.data) {
              const fetchedPost = fetchedResult.data;
              matched = fetchedPost;
              if (isMounted) {
                setPosts((prev) => [fetchedPost, ...prev.filter((p) => p.id !== fetchedPost.id)]);
              }
            }
          } catch (err) {
            console.error('Error fetching direct article route from Supabase:', err);
          }
        }

        // If the matched post came from the list projection (no body),
        // load the full article detail — same as handleOpenArticle does.
        // Without this, direct /article/<slug> links render excerpt-only.
        if (matched && (!matched.content || matched.content === matched.excerpt) && isSupabaseConfigured()) {
          try {
            const fetchedResult = await fetchArticleByIdOrSlugFromSupabase(slug);
            if (fetchedResult.success && fetchedResult.data) {
              const fetchedPost = fetchedResult.data;
              matched = fetchedPost;
              if (isMounted) {
                setPosts((prev) => [fetchedPost, ...prev.filter((p) => p.id !== fetchedPost.id)]);
              }
            }
          } catch (err) {
            console.error('Error fetching full article detail for route:', err);
          }
        }

        if (!isMounted) return;
        setIsLoadingArticleRoute(false);

        // Safeguard: only show if published
        if (matched && (!matched.status || matched.status === 'published')) {
          if (matched.slug) trackPageview(matched.slug);
          setActiveArticle(matched);
          setActivePage('home');
          updateArticleHead(matched);
        } else {
          setActiveArticle(null);
          setActivePage('not-found');
          updateNotFoundHead();
        }
      } else if (path === '/not-found' || path === '/404') {
        if (!isMounted) return;
        setActivePage('not-found');
        setActiveArticle(null);
        updateNotFoundHead();
      } else {
        // Unknown route -> 404
        if (!isMounted) return;
        setActivePage('not-found');
        setActiveArticle(null);
        updateNotFoundHead();
      }
    };

    syncRouteFromUrl();
    window.addEventListener('popstate', syncRouteFromUrl);
    return () => {
      isMounted = false;
      window.removeEventListener('popstate', syncRouteFromUrl);
    };
  }, [posts]);

  const handleSelectBreakingNews = (headline: string) => {
    const matched = posts.find(
      (p) =>
        p.title.toLowerCase().includes(headline.slice(0, 15).toLowerCase()) ||
        p.titleBn.includes(headline.slice(0, 10))
    );
    if (matched) {
      handleOpenArticle(matched);
    }
  };

  // Only publicly show published posts (safeguards drafts from unauthorized exposure)
  const publishedPosts = useMemo(
    () => posts.filter((p) => !p.status || p.status === 'published'),
    [posts]
  );

  // Memoized filter logic to prevent unnecessary re-computations on render
  const filteredPosts = useMemo(() => {
    let result = [...publishedPosts];

    if (selectedCategory === 'saved') {
      result = result.filter((p) => savedPostIds.includes(p.id));
    } else if (selectedCategory !== 'all') {
      result = result.filter((p) => {
        if (p.categorySlug === selectedCategory) return true;
        if (selectedCategory === 'world' && (p.categorySlug === 'world' || p.categorySlug === 'lifestyle')) return true;
        if (selectedCategory === 'geopolitics' && (p.categorySlug === 'tech' || p.categorySlug === 'geopolitics')) return true;
        if (selectedCategory === 'geoeconomy' && (p.categorySlug === 'business' || p.categorySlug === 'geoeconomy')) return true;
        if (selectedCategory === 'diplomacy' && (p.categorySlug === 'diplomacy' || p.categorySlug === 'entertainment')) return true;
        if (selectedCategory === 'conflict' && (p.categorySlug === 'conflict' || p.categorySlug === 'sports')) return true;
        return false;
      });
    }

    if (selectedTag) {
      result = result.filter((p) => p.tags.includes(selectedTag));
    }

    if (filterTab === 'trending') {
      result = result.filter((p) => p.isTrending || p.views > 9000);
    } else if (filterTab === 'popular') {
      result = [...result].sort((a, b) => b.views - a.views);
    } else if (filterTab === 'editors_pick') {
      result = result.filter((p) => p.isEditorsPick || p.isFeatured);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.titleBn.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.excerptBn.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return result;
  }, [publishedPosts, selectedCategory, savedPostIds, selectedTag, filterTab, searchQuery]);

  // Pre-memoize home feed section arrays from published posts
  const techSpotlightPosts = useMemo(
    () => publishedPosts.filter((p) => p.categorySlug === 'geopolitics' || p.categorySlug === 'tech' || p.tags.includes('Tech')),
    [publishedPosts]
  );
  const visualStoriesPosts = useMemo(
    () => publishedPosts.filter((p) => p.id.startsWith('post-story-') || p.tags.includes('Autonomous') || p.tags.includes('Hardware')),
    [publishedPosts]
  );
  const latestGridPosts = useMemo(
    () => publishedPosts.filter((p) => !p.id.startsWith('post-story-') && p.id !== 'post-1'),
    [publishedPosts]
  );
  const reviewsVideoPosts = useMemo(
    () => publishedPosts.filter((p) => p.tags.includes('Review') || p.tags.includes('Display') || p.tags.includes('Wearables') || p.id.startsWith('post-phone-')),
    [publishedPosts]
  );
  const smartphonePosts = useMemo(
    () => publishedPosts.filter((p) => p.id.startsWith('post-phone-') || p.tags.includes('Samsung') || p.tags.includes('Flagship') || p.tags.includes('Deals')),
    [publishedPosts]
  );
  const gadgetPosts = useMemo(
    () => publishedPosts.filter((p) => p.id.startsWith('post-gadget-') || p.tags.includes('Gadgets') || p.tags.includes('SmartHome') || p.tags.includes('Audio')),
    [publishedPosts]
  );

  // Active Category Meta info
  const activeCategoryObj = useMemo(
    () => CATEGORIES.find((c) => c.slug === selectedCategory),
    [selectedCategory]
  );

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-[#f8f9fa] text-slate-800'}`}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white dark:bg-white dark:text-slate-950 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-bold border border-slate-700 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Top Bar */}
      <TopBar
        language={language}
        setLanguage={setLanguage}
        theme={theme}
        toggleTheme={toggleTheme}
        onSelectBreakingNews={handleSelectBreakingNews}
      />

      {/* 2. Main Header (Pure Public Masthead & Ad Slot) */}
      <Header
        language={language}
        adSettings={adSettings}
        siteName={siteSettings.brandName}
        logoUrl={siteSettings.logoUrl}
        onResetToHome={() => {
          setActivePage('home');
          setSelectedCategory('all');
          setSelectedTag(undefined);
          setFilterTab('all');
          setSearchQuery('');
        }}
      />

      {/* 3. Sticky Navigation & Mega Menu */}
      <Navbar
        language={language}
        selectedCategory={selectedCategory}
        onSelectCategory={(slug) => {
          setActivePage('home');
          setSelectedCategory(slug);
          setSelectedTag(undefined);
        }}
        posts={publishedPosts}
        bookmarksCount={savedPostIds.length}
        onOpenArticle={handleOpenArticle}
        searchQuery={searchQuery}
        setSearchQuery={(query) => {
          if (query.trim()) setActivePage('home');
          setSearchQuery(query);
        }}
        onSelectSaved={() => {
          setActivePage('home');
          setSelectedCategory('saved');
          setSelectedTag(undefined);
        }}
        activePage={activePage}
        onSelectPage={handleNavigatePage}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {isLoadingArticleRoute ? (
          <div className="py-24 flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {language === 'bn' ? 'আর্টিকেল লোড হচ্ছে...' : 'Loading article dispatches...'}
            </p>
          </div>
        ) : activePage === 'not-found' ? (
          <NotFoundPage
            language={language}
            onNavigateHome={() => handleNavigatePage('home')}
            onSelectCategory={(slug) => {
              setSelectedCategory(slug);
              handleNavigatePage('home');
            }}
            recentPosts={publishedPosts}
            onOpenArticle={handleOpenArticle}
          />
        ) : activePage === 'author' ? (
          <AuthorPage
            authorName={authorRouteParam || 'Editorial Board'}
            language={language}
            posts={publishedPosts}
            onOpenArticle={handleOpenArticle}
            onNavigateHome={() => handleNavigatePage('home')}
            savedPostIds={savedPostIds}
            onToggleSave={handleToggleSave}
            onLike={handleLikePost}
            likedPostIds={likedPostIds}
          />
        ) : activePage === 'about' ? (
          <AboutPage
            language={language}
            onNavigateHome={() => handleNavigatePage('home')}
            onNavigatePage={handleNavigatePage}
          />
        ) : activePage === 'editorial-policy' ? (
          <EditorialPolicyPage
            language={language}
            onNavigateHome={() => handleNavigatePage('home')}
          />
        ) : activePage === 'contact' ? (
          <ContactPage
            language={language}
          />
        ) : activePage === 'privacy-policy' ? (
          <PrivacyPolicyPage
            language={language}
            onNavigateHome={() => handleNavigatePage('home')}
          />
        ) : activePage === 'terms-conditions' ? (
          <TermsConditionsPage
            language={language}
            onNavigateHome={() => handleNavigatePage('home')}
          />
        ) : (
          <>
            {/* Top Content Leaderboard 900x90 Ad Slot */}
            <AdBanner
              slotType="top_leaderboard"
              settings={adSettings}
              language={language}
            />

        {/* Active Filters / Category Banner if filtering */}
        {(selectedCategory !== 'all' || selectedTag || searchQuery.trim()) && (
          <div className="mb-6 p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {selectedCategory === 'saved'
                    ? language === 'bn' ? 'সংরক্ষিত প্রতিবেদনসমূহ' : 'Saved Bookmarks'
                    : selectedTag
                    ? `#${selectedTag}`
                    : searchQuery.trim()
                    ? `${language === 'bn' ? 'অনুসন্ধানের ফলাফল:' : 'Search Results for:'} "${searchQuery}"`
                    : activeCategoryObj
                    ? language === 'bn' ? activeCategoryObj.nameBn : activeCategoryObj.name
                    : 'Filtered Articles'}
                </h2>
                <span className="text-xs font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full">
                  {filteredPosts.length}
                </span>
              </div>
              {activeCategoryObj && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {activeCategoryObj.description}
                </p>
              )}
            </div>

            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedTag(undefined);
                setSearchQuery('');
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 dark:bg-red-950/40 px-3 py-1.5 rounded-lg transition-colors shrink-0 self-start sm:self-center"
            >
              <X className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'ফিল্টার মুছুন' : 'Clear Filter'}</span>
            </button>
          </div>
        )}

        {/* 4. Top Hero Featured Showcase (Shown on Home view when no filter is active) */}
        {selectedCategory === 'all' && !selectedTag && !searchQuery.trim() && (
          <HeroShowcase
            posts={publishedPosts.filter((p) => p.isFeatured || p.isTrending)}
            language={language}
            onOpenArticle={handleOpenArticle}
            savedPostIds={savedPostIds}
            onToggleSave={handleToggleSave}
          />
        )}

        {/* 5. Main Grid + Sidebar Layout */}
        {(() => {
          const isHomeFeed = selectedCategory === 'all' && !selectedTag && !searchQuery.trim() && filterTab === 'all' && publishedPosts.length > 0;

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Main Content Column */}
              <div className="lg:col-span-8">
                {isHomeFeed ? (
                  /* 1. Complete Redesigned Home Feed (Matching Screenshot Exactly) */
                  <div className="space-y-2">
                    {/* Section 1: প্রযুক্তি (Tech Spotlight: 1 Large + 4 Stacked) */}
                    <TechSpotlightSection
                      posts={techSpotlightPosts}
                      language={language}
                      onOpenArticle={handleOpenArticle}
                      onViewAll={() => setSelectedCategory('tech')}
                    />

                    {/* Section 2: টেক স্টোরিজ (Tech Stories: 3 Tall Portrait Cards) */}
                    <VisualStoriesSection
                      posts={visualStoriesPosts}
                      language={language}
                      onOpenArticle={handleOpenArticle}
                      onViewAll={() => setSelectedCategory('tech')}
                    />

                    {/* Section 3: সাম্প্রতিক সংবাদ (Latest Posts: 2-Column Grid + Load More) */}
                    <LatestGridSection
                      posts={latestGridPosts}
                      language={language}
                      onOpenArticle={handleOpenArticle}
                      onViewAll={() => setFilterTab('all')}
                    />

                    {/* Native In-Feed Responsive Ad Banner (Preserved Ad Placement) */}
                    <div className="my-8">
                      <AdBanner
                        slotType="in_feed"
                        settings={adSettings}
                        language={language}
                      />
                    </div>

                    {/* Section 4: রিভিউ ও ভিডিও স্পটলাইট (Reviews & Multimedia: Dark Theme Box) */}
                    <ReviewsVideoSection
                      posts={reviewsVideoPosts}
                      language={language}
                      onOpenArticle={handleOpenArticle}
                      onViewAll={() => setSelectedCategory('tech')}
                    />

                    {/* Section 5: স্মার্টফোন ও উদ্ভাবন (Smartphones: 4 Horizontal List Cards) */}
                    <SmartphonesListSection
                      posts={smartphonePosts}
                      language={language}
                      onOpenArticle={handleOpenArticle}
                      onViewAll={() => setSelectedCategory('tech')}
                    />

                    {/* Strategic Intelligence Briefing Banner */}
                    <div className="my-8 p-5 bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white rounded-2xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 border border-blue-500/20">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded text-blue-200">
                          THE GEOPACTS GLOBAL INTELLIGENCE REPORT
                        </span>
                        <h4 className="text-sm sm:text-base font-bold mt-1.5 leading-snug">
                          {language === 'bn' ? 'আন্তর্জাতিক ভূরাজনীতি, প্রযুক্তি নিরাপত্তা ও কৌশলগত নীতি প্রতিবেদন ২০২৬' : 'Global Geopolitics & AI Security Annual Strategic Review 2026'}
                        </h4>
                        <p className="text-xs text-blue-100/80 mt-1">
                          {language === 'bn' ? 'বিশ্বের শীর্ষ নীতি বিশেষজ্ঞ ও অর্থনীতিবিদদের যৌথ বিশ্লেষণ।' : 'Comprehensive peer-reviewed strategic dispatches for global policy leaders.'}
                        </p>
                      </div>
                      <button 
                        onClick={() => setIsAboutOpen(true)}
                        className="px-4 py-2.5 bg-white text-blue-900 hover:bg-blue-50 text-xs font-bold rounded-lg shadow transition-colors shrink-0"
                      >
                        {language === 'bn' ? 'প্রতিবেদন দেখুন' : 'Explore Briefing'}
                      </button>
                    </div>

                    {/* Section 6: গ্যাজেটস ও দৈনন্দিন প্রযুক্তি (Gadgets: 1 Wide Banner + 4 Cards Grid) */}
                    <GadgetsShowcaseSection
                      posts={gadgetPosts}
                      language={language}
                      onOpenArticle={handleOpenArticle}
                      onViewAll={() => setSelectedCategory('tech')}
                    />
                  </div>
                ) : (
                  /* 2. Filtered Stream / Custom Tabs Stream */
                  <div className="space-y-6">
                    {/* Feed Control Bar: Tabs & View Switcher */}
                    <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                      {/* Tab Pills */}
                      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
                        <button
                          onClick={() => setFilterTab('all')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            filterTab === 'all'
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {language === 'bn' ? 'সব খবর' : 'All Stories'}
                        </button>
                        <button
                          onClick={() => setFilterTab('trending')}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            filterTab === 'trending'
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>{language === 'bn' ? 'ট্রেন্ডিং' : 'Trending'}</span>
                        </button>
                        <button
                          onClick={() => setFilterTab('popular')}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            filterTab === 'popular'
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>{language === 'bn' ? 'জনপ্রিয়' : 'Popular'}</span>
                        </button>
                        <button
                          onClick={() => setFilterTab('editors_pick')}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            filterTab === 'editors_pick'
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>{language === 'bn' ? 'সম্পাদকের পছন্দ' : "Editor's Pick"}</span>
                        </button>
                      </div>

                      {/* View Mode Controls */}
                      <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-slate-500 dark:text-slate-400">
                        <button
                          onClick={() => setViewMode('grid')}
                          className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'hover:text-slate-800 dark:hover:text-white'}`}
                          title="Grid View"
                          aria-label="Grid View"
                        >
                          <LayoutGrid className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setViewMode('list')}
                          className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'hover:text-slate-800 dark:hover:text-white'}`}
                          title="List View"
                          aria-label="List View"
                        >
                          <List className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setViewMode('compact')}
                          className={`p-1.5 rounded ${viewMode === 'compact' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'hover:text-slate-800 dark:hover:text-white'}`}
                          title="Compact View"
                          aria-label="Compact View"
                        >
                          <AlignJustify className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Articles Stream */}
                    {filteredPosts.length === 0 ? (
                      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-12 text-center">
                        <BookmarkCheck className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                        <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
                          {language === 'bn' ? 'কোন প্রতিবেদন খুঁজে পাওয়া যায়নি' : 'No articles found in this selection'}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                          {language === 'bn'
                            ? 'অনুগ্রহ করে অন্য কোন বিভাগ নির্বাচন করুন বা ভিন্ন কি-ওয়ার্ড দিয়ে অনুসন্ধান করুন।'
                            : 'Please select a different category or try searching with different keywords.'}
                        </p>
                      </div>
                    ) : (
                      <div
                        className={
                          viewMode === 'grid'
                            ? 'grid grid-cols-1 sm:grid-cols-2 gap-5'
                            : 'space-y-4'
                        }
                      >
                        {filteredPosts.map((post, index) => (
                          <React.Fragment key={post.id}>
                            <PostCard
                              post={post}
                              language={language}
                              viewMode={viewMode}
                              onOpenArticle={handleOpenArticle}
                              isSaved={savedPostIds.includes(post.id)}
                              onToggleSave={handleToggleSave}
                              onLike={handleLikePost}
                              liked={likedPostIds.includes(post.id)}
                            />

                            {/* Native In-Feed Responsive Ad Banner */}
                            {index === 1 && (
                              <div className={viewMode === 'grid' ? 'col-span-1 sm:col-span-2' : ''}>
                                <AdBanner
                                  slotType="in_feed"
                                  settings={adSettings}
                                  language={language}
                                />
                              </div>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Sidebar Column */}
              <div className="lg:col-span-4">
                <Sidebar
                  posts={publishedPosts}
                  language={language}
                  onOpenArticle={handleOpenArticle}
                  onSelectCategory={(slug) => {
                    setSelectedCategory(slug);
                    setSelectedTag(undefined);
                  }}
                  onSelectTag={(tag) => setSelectedTag(tag)}
                  selectedTag={selectedTag}
                  adSettings={adSettings}
                />
              </div>
            </div>
          );
        })()}
          </>
        )}
      </main>

      {/* Lazy Loaded Modals - only fetched when opened */}
      <React.Suspense fallback={null}>
        {/* 6. Full Article Reader Modal */}
        {activeArticle && (
          <ArticleReaderModal
            post={activeArticle}
            onClose={() => {
              setActiveArticle(null);
              if (activePage === 'home') {
                if (window.location.pathname !== '/') {
                  window.history.pushState(null, '', '/');
                }
              } else {
                window.history.pushState(null, '', `/${activePage}`);
              }
            }}
            language={language}
            onLikePost={handleLikePost}
            isLiked={likedPostIds.includes(activeArticle.id)}
            isSaved={savedPostIds.includes(activeArticle.id)}
            onToggleSave={handleToggleSave}
            allPosts={publishedPosts}
            onSelectRelated={handleOpenArticle}
            adSettings={adSettings}
            authorProfile={siteSettings.author}
          />
        )}

        {/* 7. Newsroom CMS & Centralized Monetization / Ads Control System */}
        {isPublisherOpen && currentUser && (
          <NewsroomAdminModal
            isOpen={isPublisherOpen}
            onClose={() => setIsPublisherOpen(false)}
            language={language}
            currentUser={currentUser}
            currentToken={currentToken}
            onUserAuthenticated={(user) => {
              setCurrentUser(user);
              const sb = getSupabaseClient();
              if (sb) {
                sb.auth.getSession().then(({ data: { session } }) => {
                  if (session?.access_token) setCurrentToken(session.access_token);
                });
              }
            }}
            adSettings={adSettings}
            onUpdateAdSettings={handleUpdateAdSettings}
            siteSettings={siteSettings}
            onUpdateSiteSettings={handleUpdateSiteSettings}
            onArticleCreated={(newPost) => {
              setPosts((prev) => [newPost, ...prev]);
              showToast(`Article published: "${newPost.title.slice(0, 30)}..."`);
            }}
            onArticleUpdated={(updated) => {
              setPosts((prev) => prev.map((p) => p.id === updated.id ? { ...p, ...updated } : p));
              showToast(`Article updated: "${updated.title.slice(0, 30)}..."`);
            }}
            onArticleDeleted={(deletedId) => {
              setPosts((prev) => prev.filter((p) => p.id !== deletedId));
              showToast('Article removed from publication');
            }}
          />
        )}

        {/* 8. About The GeoPacts & Editorial Transparency Modal */}
        {isAboutOpen && (
          <AboutModal
            isOpen={isAboutOpen}
            onClose={() => setIsAboutOpen(false)}
            language={language}
          />
        )}
      </React.Suspense>

      {/* 9. Stealth Security & Anti-Hacker Gateway Modal */}
      <StealthSecurityGateway
        isOpen={isStealthGatewayOpen}
        language={language}
        onClose={() => setIsStealthGatewayOpen(false)}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          const sb = getSupabaseClient();
          if (sb) {
            sb.auth.getSession().then(({ data: { session } }) => {
              if (session?.access_token) setCurrentToken(session.access_token);
            });
          }
          setIsStealthGatewayOpen(false);
          setIsPublisherOpen(true);
        }}
      />

      {/* Magazine Footer */}
      <Footer
        language={language}
        onStealthTrigger={handleOpenAdminPortal}
        onSelectCategory={(slug) => {
          setActivePage('home');
          setSelectedCategory(slug);
          setSelectedTag(undefined);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        recentPosts={publishedPosts}
        onOpenArticle={handleOpenArticle}
        onOpenAbout={() => handleNavigatePage('about')}
        onSelectPage={handleNavigatePage}
      />

      {/* Cookie & Advertising Privacy Consent Banner */}
      {adConsent === null && (
        <div className="fixed bottom-3 left-3 right-3 sm:left-6 sm:right-auto sm:max-w-md z-50 p-4 bg-slate-900/95 dark:bg-slate-900/95 text-white rounded-2xl shadow-2xl border border-slate-700/80 backdrop-blur-md text-xs space-y-2 animate-fadeIn">
          <div className="font-bold flex items-center justify-between">
            <span>{language === 'bn' ? 'গোপনীয়তা ও কুকিজ পছন্দ' : 'Privacy & Ad Preferences'}</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {language === 'bn'
              ? 'আমরা সেরা জার্নালিজম অভিজ্ঞতা এবং প্রাসঙ্গিক স্পনসর কনটেন্ট প্রদর্শনের জন্য প্রয়োজনীয় প্রযুক্তি ব্যবহার করি।'
              : 'The GeoPacts uses essential storage and privacy-respecting sponsor technologies to deliver news briefings.'}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('thegeopacts_ad_consent', 'accepted');
                setAdConsent('accepted');
              }}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg cursor-pointer transition-colors"
            >
              {language === 'bn' ? 'সম্মতি দিচ্ছি' : 'Accept All'}
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('thegeopacts_ad_consent', 'declined');
                setAdConsent('declined');
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg cursor-pointer transition-colors"
            >
              {language === 'bn' ? 'প্রত্যাখ্যান করুন' : 'Necessary Only'}
            </button>
          </div>
        </div>
      )}

      {/* Sticky Anchor / Overlay Ad */}
      <AdBanner
        slotType="sticky_anchor"
        settings={adSettings}
        language={language}
      />
    </div>
  );
}




