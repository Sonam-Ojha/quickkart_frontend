import api from '../../lib/api';

export interface ThemeSection {
  enabled: boolean;
  title: string | null;
  subtitle: string | null;
  bgColor: string;
  bgImage: string | null;
  /** Illustrated banner at the top of the section (title sits on its left). */
  bannerImage: string | null;
  /** "Shop by" cards — tapping one searches for `query` (or the label). */
  tiles: ThemeTile[];
  productIds: number[];
}

export interface ThemeTile { label: string; image: string; query: string | null }

/** Animated scenes built into the app. Preview pictures: public/theme-looks. */
export const LOOKS = {
  winter: 'Winter', christmas: 'Christmas', newyear: 'New Year', sankranti: 'Makar Sankranti', republic: 'India',
  holi: 'Holi', summer: 'Summer', monsoon: 'Monsoon', diwali: 'Diwali', eid: 'Eid', navratri: 'Navratri',
} as const;
export type Look = keyof typeof LOOKS;
export const lookImage = (look: Look) => `/theme-looks/${look}.webp`;

/** What moves over the header in each look, and its colours for the preview. */
export const LOOK_EFFECT: Record<Look, { name: string; colors: string[] }> = {
  winter:    { name: 'Snow', colors: ['#FFFFFF'] },
  christmas: { name: 'Snow', colors: ['#FFFFFF'] },
  newyear:   { name: 'Confetti', colors: ['#FFD54A', '#FF6B8B', '#7CD4FF', '#B79CFF'] },
  sankranti: { name: 'Marigold petals', colors: ['#FF9416', '#FFC928'] },
  republic:  { name: 'Tricolour petals', colors: ['#FF9933', '#FFFFFF', '#1FA012'] },
  holi:      { name: 'Gulal', colors: ['#FF2E8A', '#FFC21A', '#12C9A0', '#3D8BFF'] },
  summer:    { name: 'Water drops', colors: ['#E0F6FF'] },
  monsoon:   { name: 'Rain', colors: ['#CFE6EE'] },
  diwali:    { name: 'Sparkles and diyas', colors: ['#FFD36B', '#FFA63D'] },
  eid:       { name: 'Sparkles', colors: ['#FFE9A8', '#FFFFFF'] },
  navratri:  { name: 'Flower petals', colors: ['#FF9416', '#FFC928', '#E11D48'] },
};

/** Everything the customer app + website know how to change. */
export interface ThemeConfig {
  /** Animated scene for the app; null = only the pictures below. */
  look: Look | null;
  effectOn: boolean;
  effectLevel: 'low' | 'normal' | 'high';
  /** Snow, petals… gather on the search and cart bars. */
  effectSettles: boolean;
  categoryImages: { categoryId: number; image: string }[];
  headerColor: string;
  headerTextColor: 'light' | 'dark';
  headerImage: string | null;
  decorationImage: string | null;
  animationUrl: string | null;
  animationMode: 'header' | 'once';
  accentColor: string;
  greeting: string | null;
  searchPlaceholder: string | null;
  /** Light colour under the header (page top, category tiles). */
  pageTint: string | null;
  /** Faint pattern behind the top of the page. */
  pageImage: string | null;
  section: ThemeSection;
}

export type ThemeStatus = 'live' | 'scheduled' | 'ended' | 'off';

export interface AppTheme {
  id: number;
  name: string;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  storeIds: number[] | null;
  priority: number;
  config: ThemeConfig;
  status: ThemeStatus;
  created_at: string;
  updated_at: string;
}

export type ThemePayload = Partial<Pick<AppTheme, 'name' | 'isActive' | 'startsAt' | 'endsAt' | 'storeIds' | 'priority'>> & { config?: ThemeConfig };

export interface ThemeProduct { id: number; name: string; imageUrl: string | null; price: number; unit: string | null }
export interface StoreOption { id: number; name: string; city: string }

const base = '/api/admin/themes';

/** An older server drops what it does not know; don't let that pass as saved. */
const checkSaved = (theme: AppTheme, sent: ThemePayload) => {
  if (sent.config?.look && theme.config.look !== sent.config.look) throw new Error('The server is not updated yet, so the festival design was not saved');
  return theme;
};

export const themeApi = {
  list:   () => api.get<{ themes: AppTheme[] }>(base).then(r => r.data.themes),
  get:    (id: number) => api.get<{ theme: AppTheme }>(`${base}/${id}`).then(r => r.data.theme),
  create: (data: ThemePayload) => api.post<{ theme: AppTheme }>(base, data).then(async r => {
    try { return checkSaved(r.data.theme, data); }
    catch (e) { await themeApi.remove(r.data.theme.id).catch(() => {}); throw e; }
  }),
  update: (id: number, data: ThemePayload) => api.put<{ theme: AppTheme }>(`${base}/${id}`, data).then(r => checkSaved(r.data.theme, data)),
  toggle: (id: number) => api.patch<{ theme: AppTheme }>(`${base}/${id}/toggle`).then(r => r.data.theme),
  remove: (id: number) => api.delete(`${base}/${id}`).then(r => r.data),
  stores: () => api.get<{ stores: StoreOption[] }>(`${base}/stores`).then(r => r.data.stores),
  searchProducts: (q: string) => api.get<{ products: ThemeProduct[] }>(`${base}/products`, { params: { q } }).then(r => r.data.products),
  productsByIds: (ids: number[]) =>
    ids.length ? api.get<{ products: ThemeProduct[] }>(`${base}/products`, { params: { ids: ids.join(',') } }).then(r => r.data.products) : Promise.resolve([]),
  uploadAnimation: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ url: string }>(`${base}/animation`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data.url);
  },
};

export const DEFAULT_CONFIG: ThemeConfig = {
  look: null,
  effectOn: true,
  effectLevel: 'normal',
  effectSettles: true,
  categoryImages: [],
  headerColor: '#EA580C',
  headerTextColor: 'light',
  headerImage: null,
  decorationImage: null,
  animationUrl: null,
  animationMode: 'header',
  accentColor: '#EA580C',
  greeting: null,
  searchPlaceholder: null,
  pageTint: null,
  pageImage: null,
  section: { enabled: false, title: null, subtitle: null, bgColor: '#FFF7ED', bgImage: null, bannerImage: null, tiles: [], productIds: [] },
};

// Art packs live on the API server (quickkart_backend/public/theme-presets).
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://localhost:4000' : 'https://api.jhatpats.com');
const asset = (path: string) => `${API_BASE}/theme-presets/${path}`;
const tile = (label: string, icon: string, query: string): ThemeTile => ({ label, image: asset(`icons/${icon}.webp`), query });

/** [start, end) as MM-DD, the same every year, or exact dates per year for moon festivals. */
type When = [string, string] | Record<number, [string, string]>;

export interface ThemePreset {
  key: string;
  name: string;
  config: ThemeConfig;
  /** Festivals beat the season they fall in. */
  priority: number;
  when: When;
  /** Searched on apply to pre-fill the section's products (first matches of each). */
  productKeywords: string[];
}

/** The preset's next run that is not over yet, or no dates when it is not known. */
export const presetDates = ({ when }: ThemePreset, now = new Date()): { startsAt: string | null; endsAt: string | null } => {
  const y = now.getFullYear();
  for (const year of [y - 1, y, y + 1]) {
    const range = Array.isArray(when) ? when : when[year];
    if (!range) continue;
    const start = new Date(`${year}-${range[0]}T00:00`);
    const end = new Date(`${range[1] < range[0] ? year + 1 : year}-${range[1]}T00:00`);
    if (end > now) return { startsAt: start.toISOString(), endsAt: end.toISOString() };
  }
  return { startsAt: null, endsAt: null };
};

/** "New Year 2027": named after the year it ends in. */
export const presetName = (p: ThemePreset) => `${p.name} ${new Date(presetDates(p).endsAt ?? Date.now()).getFullYear()}`;

export const presetProducts = async (p: ThemePreset): Promise<ThemeProduct[]> => {
  const found = await Promise.all(p.productKeywords.map(k => themeApi.searchProducts(k).catch(() => [] as ThemeProduct[])));
  const unique = new Map(found.flatMap(hits => hits.slice(0, 2)).map(h => [h.id, h]));
  return [...unique.values()].slice(0, 12);
};

const preset = (
  key: string, name: string, look: Look,
  c: { header: string; accent: string; tint: string; greeting: string; search: string; title: string; subtitle: string; tiles?: ThemeTile[]; when: When; season?: boolean; webArt?: boolean },
  productKeywords: string[],
): ThemePreset => ({
  key, name, productKeywords, when: c.when, priority: c.season ? 0 : 10,
  config: {
    ...DEFAULT_CONFIG,
    look,
    headerColor: c.header,
    headerImage: c.webArt ? asset(`${key}/header.webp`) : null,
    decorationImage: c.webArt ? asset(`${key}/decoration.webp`) : null,
    animationUrl: c.webArt ? asset(`${key}/animation.json`) : null,
    accentColor: c.accent,
    greeting: c.greeting,
    searchPlaceholder: c.search,
    pageTint: c.tint,
    section: { ...DEFAULT_CONFIG.section, enabled: true, title: c.title, subtitle: c.subtitle, bgColor: c.tint, tiles: c.tiles ?? [] },
  },
});

/** One tap fills everything — scene, colours, words, dates, "Shop by" tiles and products. */
export const PRESETS: ThemePreset[] = [
  preset('winter', 'Winter', 'winter', {
    header: '#0B2347', accent: '#1D5FA8', tint: '#E4F0FB', when: ['12-01', '02-16'], season: true,
    greeting: 'Winter is here', search: 'Search for coffee, soup, honey…',
    title: 'Winter Store', subtitle: 'Tea, coffee, soups & dry fruits to keep you warm',
  }, ['coffee', 'tea', 'soup', 'honey', 'almond', 'ghee', 'jaggery', 'cashew']),
  preset('summer', 'Summer', 'summer', {
    header: '#0A7FC2', accent: '#0A78AE', tint: '#E3F5FC', when: ['04-01', '06-20'], season: true,
    greeting: 'Beat the heat', search: 'Search for juice, ice cream, curd…',
    title: 'Summer Store', subtitle: 'Cold drinks, juices, curd & fresh fruits',
  }, ['juice', 'cold drink', 'lassi', 'curd', 'glucose', 'lemon', 'ice cream', 'water']),
  preset('monsoon', 'Monsoon', 'monsoon', {
    header: '#16262F', accent: '#0F766E', tint: '#E6F1F0', when: ['06-20', '09-20'], season: true,
    greeting: 'Rainy day cravings?', search: 'Search for tea, pakora mix, noodles…',
    title: 'Monsoon Store', subtitle: 'Chai, pakoras & hot snacks at your door',
  }, ['tea', 'besan', 'noodles', 'namkeen', 'coffee', 'soup', 'biscuit', 'chips']),
  preset('newyear', 'New Year', 'newyear', {
    header: '#0E0B2B', accent: '#5B2FB0', tint: '#EFEAFB', when: ['12-28', '01-04'], webArt: true,
    greeting: 'Happy New Year', search: 'Search for party snacks, drinks…',
    title: 'New Year Party Store', subtitle: 'Snacks, mixers, cakes & party needs',
    tiles: [tile('Party Snacks', 'snacks', 'chips'), tile('Drinks & Mixers', 'drinks', 'cold drink'), tile('Cakes', 'cake', 'cake'), tile('Balloons & Decor', 'balloons', 'balloons'),
      tile('Party Lights', 'lights', 'lights'), tile('Chocolates', 'sweets', 'chocolate'), tile('Sparklers', 'sparkles', 'candles'), tile('Gifts', 'gift', 'gift')],
  }, ['chips', 'cold drink', 'cake', 'chocolate', 'juice', 'nachos']),
  preset('sankranti', 'Makar Sankranti', 'sankranti', {
    header: '#1565B8', accent: '#D9480F', tint: '#FFF1E2', when: ['01-11', '01-16'],
    greeting: 'Happy Makar Sankranti', search: 'Search for til, gud, chikki…',
    title: 'Sankranti Store', subtitle: 'Til, gud, chikki & khichdi needs',
  }, ['til', 'jaggery', 'chikki', 'peanut', 'rice', 'moong', 'ghee', 'sweet']),
  preset('republic', 'Republic Day', 'republic', {
    header: '#0F3E78', accent: '#C2500A', tint: '#FFF2E3', when: ['01-23', '01-28'],
    greeting: 'Happy Republic Day', search: 'Search for flags, sweets…',
    title: 'Celebrate India', subtitle: 'Sweets, snacks & more',
    tiles: [tile('Flags', 'flag', 'flag'), tile('Sweets', 'sweets', 'sweets'), tile('Snacks', 'snacks', 'namkeen'), tile('Drinks', 'drinks', 'juice')],
  }, ['sweet', 'namkeen', 'juice', 'chocolate', 'biscuit']),
  preset('holi', 'Holi', 'holi', {
    header: '#6D1B8F', accent: '#C2187A', tint: '#FDEAF4', when: { 2027: ['03-15', '03-24'], 2028: ['03-04', '03-13'] }, webArt: true,
    greeting: 'Happy Holi', search: 'Search for gulal, pichkari, gujiya…',
    title: 'Holi Store', subtitle: 'Colours, pichkaris & thandai',
    tiles: [tile('Gulal & Colours', 'colors', 'gulal'), tile('Pichkari', 'pichkari', 'pichkari'), tile('Gujiya & Sweets', 'sweets', 'gujiya'), tile('Thandai & Drinks', 'drinks', 'thandai'),
      tile('Party Snacks', 'snacks', 'namkeen'), tile('Balloons', 'balloons', 'balloons'), tile('Fresh Fruits', 'fruits', 'fruits'), tile('Gifts', 'gift', 'gift')],
  }, ['namkeen', 'chips', 'cold drink', 'juice', 'sweet', 'biscuit']),
  preset('eid', 'Eid', 'eid', {
    header: '#04231F', accent: '#0B6B57', tint: '#E8F5F0', when: { 2027: ['03-06', '03-13'], 2028: ['02-23', '03-01'] }, webArt: true,
    greeting: 'Eid Mubarak', search: 'Search for sewaiyan, dates, dry fruits…',
    title: 'Eid Store', subtitle: 'Sewaiyan, dates, dry fruits & sweets',
    tiles: [tile('Sewaiyan', 'sewaiyan', 'sewaiyan'), tile('Dates', 'dates', 'dates'), tile('Dry Fruits', 'fruits', 'dry fruits'), tile('Sweets', 'sweets', 'sweets'),
      tile('Lanterns & Decor', 'lantern', 'decoration'), tile('Sharbat', 'drinks', 'sharbat'), tile('Gifts', 'gift', 'gift'), tile('Chaand Raat', 'moon', 'mehendi')],
  }, ['dates', 'almond', 'cashew', 'raisin', 'milk', 'sugar']),
  preset('independence', 'Independence Day', 'republic', {
    header: '#0F3E78', accent: '#C2500A', tint: '#FFF2E3', when: ['08-12', '08-17'], webArt: true,
    greeting: 'Jai Hind', search: 'Search for flags, sweets…',
    title: 'Celebrate India', subtitle: 'Happy Independence Day',
    tiles: [tile('Flags', 'flag', 'flag'), tile('Sweets', 'sweets', 'sweets'), tile('Snacks', 'snacks', 'namkeen'), tile('Drinks', 'drinks', 'juice'),
      tile('Balloons', 'balloons', 'balloons'), tile('Gifts', 'gift', 'gift'), tile('Fruits', 'fruits', 'fruits'), tile('Rangoli', 'rangoli', 'rangoli')],
  }, ['sweet', 'namkeen', 'juice', 'chocolate', 'biscuit']),
  preset('navratri', 'Navratri', 'navratri', {
    header: '#5E0A1E', accent: '#B91C3B', tint: '#FDEDEA', when: { 2027: ['09-28', '10-10'], 2028: ['09-17', '09-29'] }, webArt: true,
    greeting: 'Shubh Navratri', search: 'Search for vrat items, fruits…',
    title: 'Navratri Store', subtitle: 'Vrat essentials, pooja needs & dandiya',
    tiles: [tile('Pooja Needs', 'pooja', 'pooja'), tile('Dandiya', 'dandiya', 'dandiya'), tile('Flowers', 'marigold', 'flowers'), tile('Vrat Snacks', 'snacks', 'makhana'),
      tile('Fruits', 'fruits', 'fruits'), tile('Diyas', 'diya', 'diya'), tile('Sweets', 'sweets', 'sweets'), tile('Rangoli', 'rangoli', 'rangoli')],
  }, ['makhana', 'fruits', 'sugar', 'ghee', 'milk', 'peanut']),
  preset('diwali', 'Diwali', 'diwali', {
    header: '#1B0B3B', accent: '#B4451A', tint: '#FFF3E0', when: { 2027: ['10-18', '11-02'], 2028: ['10-06', '10-21'] }, webArt: true,
    greeting: 'Happy Diwali', search: 'Search for diyas, sweets, gifts…',
    title: 'Diwali Store', subtitle: 'Diyas, sweets, decor & gifts',
    tiles: [tile('Diyas & Candles', 'diya', 'diya'), tile('Lights & Decor', 'lights', 'lights'), tile('Rangoli', 'rangoli', 'rangoli'), tile('Sweets', 'sweets', 'sweets'),
      tile('Gifting', 'gift', 'gift'), tile('Pooja Needs', 'pooja', 'pooja'), tile('Flowers & Toran', 'marigold', 'flowers'), tile('Dry Fruits', 'dates', 'dry fruits')],
  }, ['almond', 'cashew', 'raisin', 'silk', 'dairy milk', 'cookies', 'ghee', 'chocolate']),
  preset('christmas', 'Christmas', 'christmas', {
    header: '#0C2A1E', accent: '#C81E1E', tint: '#E9F5EE', when: ['12-18', '12-27'], webArt: true,
    greeting: 'Merry Christmas', search: 'Search for cakes, decorations…',
    title: 'Christmas Store', subtitle: 'Plum cakes, cookies, decor & gifts',
    tiles: [tile('Cakes', 'cake', 'cake'), tile('Tree & Decor', 'tree', 'christmas'), tile('Ornaments', 'ornament', 'decoration'), tile('Gifts', 'gift', 'gift'),
      tile('Cookies', 'sweets', 'cookies'), tile('Fairy Lights', 'lights', 'lights'), tile('Party Drinks', 'drinks', 'juice'), tile('Snacks', 'snacks', 'chips')],
  }, ['cake', 'cookies', 'chocolate', 'biscuit', 'juice']),
];
