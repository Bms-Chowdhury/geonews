import { Category, Post, Comment } from '../types';

export const CATEGORIES: Category[] = [
  {
    id: 'world',
    name: 'World',
    nameBn: 'বিশ্ব',
    slug: 'world',
    color: 'bg-blue-600',
    description: 'Global developments, international summits, and major worldwide events.'
  },
  {
    id: 'geopolitics',
    name: 'Geopolitics',
    nameBn: 'ভূ-রাজনীতি',
    slug: 'geopolitics',
    color: 'bg-red-600',
    description: 'Strategic power dynamics, regional alliances, and sovereign territorial shifts.'
  },
  {
    id: 'geoeconomy',
    name: 'GeoEconomy',
    nameBn: 'ভূ-অর্থনীতি',
    slug: 'geoeconomy',
    color: 'bg-emerald-600',
    description: 'Global macroeconomics, trade sanctions, energy transit corridors, and financial systems.'
  },
  {
    id: 'diplomacy',
    name: 'Diplomacy',
    nameBn: 'কূটনীতি',
    slug: 'diplomacy',
    color: 'bg-indigo-600',
    description: 'Bilateral treaties, diplomatic missions, peace negotiations, and international accords.'
  },
  {
    id: 'conflict',
    name: 'Conflict',
    nameBn: 'সংঘাত',
    slug: 'conflict',
    color: 'bg-amber-600',
    description: 'Security challenges, defense developments, border disputes, and conflict zones.'
  }
];

export const INITIAL_POSTS: Post[] = [];

export const BREAKING_NEWS = [
  {
    id: 'b1',
    text: 'Quantum Computing breakthrough achieved with room-temperature topological polaritons in consumer hardware.',
    textBn: 'কক্ষ তাপমাত্রায় কোয়ান্টাম প্রসেসরে বৈপ্লবিক সাফল্য, আধুনিক কম্পিউটিংয়ে নতুন দিগন্ত উন্মোচিত।'
  },
  {
    id: 'b2',
    text: 'Renewable Power Grids reach historic 60% clean energy milestone across developing economies.',
    textBn: 'উন্নয়নশীল দেশগুলোতে নবায়নযোগ্য জ্বালানি উৎপাদন রেকর্ড ৬০ শতাংশে উন্নীত।'
  },
  {
    id: 'b3',
    text: 'Global High Seas Conservation Treaty officially ratified by over 80 nations today.',
    textBn: 'আন্তর্জাতিক সমুদ্র চুক্তি আনুষ্ঠানিকভাবে ৮০টিরও বেশি দেশে কার্যকর।'
  },
  {
    id: 'b4',
    text: 'Autonomous electric regional aircraft completes record 220km commercial route on time.',
    textBn: 'চালকমুক্ত পরিবেশবান্ধব যাত্রীবাহী বিমানের প্রথম বাণিজ্যিক সফল উড্ডয়ন সম্পন্ন।'
  }
];

export const INITIAL_COMMENTS: Comment[] = [
  {
    id: 'c1',
    postId: 'post-1',
    author: 'Mohammad Farhan',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    text: 'The quantum coherence achievement at room temperature is genuinely a game-changer for cloud machine learning clusters! Fantastic write-up.',
    date: '2 hours ago',
    likes: 18
  },
  {
    id: 'c2',
    postId: 'post-1',
    author: 'Nusrat Jahan',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    text: 'অসাধারণ তথ্যবহুল প্রতিবেদন! বিশেষ করে বিদ্যুৎ সাশ্রয়ের বিষয়টি বর্তমান বৈশ্বিক জ্বালানি সংকটের সময়ে অত্যন্ত সময়োপযোগী।',
    date: '4 hours ago',
    likes: 12
  },
  {
    id: 'c3',
    postId: 'post-2',
    author: 'Kazi Shakil',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80',
    text: 'Distributed solar storage microgrids have transformed countless rural businesses in our region. Wonderful to see this covered.',
    date: '5 hours ago',
    likes: 9
  }
];
