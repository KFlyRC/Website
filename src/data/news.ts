import newsData from '../content/news.json';

export type NewsCategory = '赛事' | '测试' | '公告' | '科普' | '实验室' | '活动';

export type NewsPost = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  category: NewsCategory;
  author: string;
  readingTime: string;
  featured?: boolean;
  hue: number;
  body: string[];
  gallery?: string[];
};

// 数据源：src/content/news.json（由 /cms 可视化编辑器维护）
export const news = newsData as NewsPost[];

export const getNews = (slug: string) => news.find((n) => n.slug === slug);

export const newsCategories: NewsCategory[] = [
  '赛事',
  '测试',
  '公告',
  '科普',
  '实验室',
  '活动',
];

export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return d ? `${y}.${m}.${d}` : `${y}.${m}`;
};
