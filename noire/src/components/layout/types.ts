export type NavData = {
  categories: { slug: string; name: string; image: string | null }[];
  collections: { slug: string; name: string; tagline: string; image: string | null }[];
};
export type AccountInfo = { name: string; isAdmin: boolean } | null;
