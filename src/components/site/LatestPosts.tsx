'use client';

import { createContext, useContext } from 'react';
import type { Post } from '@/data/posts';

const Latest = createContext<Post[]>([]);

/** Hands the newest articles to the parts of the home page that show them. */
export const LatestPosts = ({ posts, children }: { posts: Post[]; children: React.ReactNode }) => <Latest value={posts}>{children}</Latest>;
export const useLatestPosts = () => useContext(Latest);
