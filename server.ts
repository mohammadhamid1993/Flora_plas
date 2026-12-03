import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {createServer as createViteServer} from 'vite';
import {
  constantTimeEqualStr,
  getAuthStatus,
  getEnvAdminPasscode,
  hashPassword,
  issueSessionToken,
  requireAdminAuth,
  verifyPassword,
} from './server/auth.ts';
import {
  getAdminBundle,
  getMenuVersion,
  getPublicMenuBundle,
  initDatabase,
  PROJECT_IMAGES_DIR,
  PROJECT_UPLOADS_DIR,
  readAdminUsers,
  readMenuStore,
  writeAdminUsers,
  writeMenuStore,
} from './server/db.ts';
import {STUDIO_IMAGES} from './server/seedData.ts';
import type {MenuBundle, ProductBadge} from './src/types/menu.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const LEGACY_UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

app.use(express.json({limit: '10mb'}));

function isSafeMediaUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeExternalLink(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeInt(val: unknown, fallback = 0, min = 0, max = 10_000_000): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeStringList(val: unknown, maxItems = 30, maxLen = 100): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => sanitizeText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

// Serve uploaded project images directly from src/assets/images/uploads
app.get('/src/assets/images/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(webp|png|jpg)$/.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(PROJECT_UPLOADS_DIR, filename);
  if (!resolved.startsWith(PROJECT_UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// Serve built-in project images reliably
app.get('/src/assets/images/:filename', (req, res, next) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(webp|png|jpg|jpeg|svg)$/.test(filename)) {
    next();
    return;
  }
  const resolved = path.resolve(PROJECT_IMAGES_DIR, filename);
  if (!resolved.startsWith(PROJECT_IMAGES_DIR + path.sep) || !fs.existsSync(resolved)) {
    next();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// Legacy /uploads fallback
app.get('/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(webp|png|jpg)$/.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(LEGACY_UPLOADS_DIR, filename);
  if (!resolved.startsWith(LEGACY_UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// Public API
app.get('/api/menu', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  res.json(getPublicMenuBundle());
});

app.get('/api/version', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({version: getMenuVersion()});
});

// Admin Authentication API
app.get('/api/admin/auth-status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(getAuthStatus());
});

app.post('/api/admin/bootstrap', (req, res) => {
  const status = getAuthStatus();
  if (!status.needsSetup) {
    res.status(403).json({error: 'Admin account is already configured'});
    return;
  }
  const username = sanitizeText(req.body?.username, 60) || 'admin';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({error: 'Password must be between 6 and 128 characters'});
    return;
  }

  const users = readAdminUsers();
  if (users.length > 0) {
    res.status(409).json({error: 'Admin already initialized'});
    return;
  }
  const now = new Date().toISOString();
  writeAdminUsers([
    {
      id: 1,
      username,
      password_hash: hashPassword(password),
      created_at: now,
      updated_at: now,
    },
  ]);
  const token = issueSessionToken(username);
  res.json({token, username});
});

app.post('/api/admin/login', (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const username = sanitizeText(req.body?.username, 60) || 'admin';
  if (!password) {
    res.status(400).json({error: 'Password is required'});
    return;
  }

  const envPass = getEnvAdminPasscode();
  if (envPass) {
    if (!constantTimeEqualStr(password, envPass)) {
      res.status(401).json({error: 'Invalid credentials'});
      return;
    }
    res.json({token: issueSessionToken(username), username});
    return;
  }

  const users = readAdminUsers();
  const user = users.find((u) => u.username === username) || users[0];

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({error: 'Invalid credentials'});
    return;
  }

  res.json({token: issueSessionToken(user.username), username: user.username});
});

app.post('/api/admin/change-password', requireAdminAuth, (req, res) => {
  if (getEnvAdminPasscode()) {
    res.status(400).json({error: 'Password is managed via ADMIN_PASSCODE environment secret'});
    return;
  }
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length < 6 || newPassword.length > 128) {
    res.status(400).json({error: 'New password must be between 6 and 128 characters'});
    return;
  }

  const adminUsername = (req as express.Request & {adminUser?: string}).adminUser || 'admin';
  const users = readAdminUsers();
  const userIdx = users.findIndex((u) => u.username === adminUsername);

  if (userIdx === -1 || !verifyPassword(currentPassword, users[userIdx].password_hash)) {
    res.status(401).json({error: 'Current password is incorrect'});
    return;
  }

  users[userIdx] = {
    ...users[userIdx],
    password_hash: hashPassword(newPassword),
    updated_at: new Date().toISOString(),
  };
  writeAdminUsers(users);
  res.json({ok: true});
});

// Protected Admin Data API
app.get('/api/admin/bundle', requireAdminAuth, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(getAdminBundle());
});

// Import complete project menuData.json backup
app.post('/api/admin/import-bundle', requireAdminAuth, (req, res) => {
  const incoming = req.body as Partial<MenuBundle>;
  if (!incoming || !incoming.settings || !Array.isArray(incoming.categories) || !Array.isArray(incoming.products)) {
    res.status(400).json({error: 'ملف JSON غير صالح — يجب أن يحتوي على settings و categories و products'});
    return;
  }
  const current = readMenuStore();
  const next: MenuBundle = {
    settings: {...current.settings, ...incoming.settings, id: 1},
    searchConfig: {...current.searchConfig, ...(incoming.searchConfig || {})},
    categories: incoming.categories,
    products: incoming.products,
    customizationGroups: Array.isArray(incoming.customizationGroups)
      ? incoming.customizationGroups
      : current.customizationGroups,
    banners: Array.isArray(incoming.banners) ? incoming.banners : current.banners,
    version: current.version,
  };
  const version = writeMenuStore(next, true);
  res.json({ok: true, version});
});

// Save uploaded image directly into src/assets/images/uploads inside the project
app.post('/api/admin/upload', requireAdminAuth, (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = dataUrl.match(/^data:image\/(webp|png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({error: 'Invalid image payload. Expected WebP, PNG, or JPEG.'});
    return;
  }

  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 4 * 1024 * 1024) {
    res.status(400).json({error: 'Image size must be under 4 MB'});
    return;
  }

  const ext = detectImageExtension(buf);
  if (!ext) {
    res.status(400).json({error: 'File content is not a valid WebP, PNG, or JPEG image'});
    return;
  }

  if (!fs.existsSync(PROJECT_UPLOADS_DIR)) {
    fs.mkdirSync(PROJECT_UPLOADS_DIR, {recursive: true});
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  const target = path.resolve(PROJECT_UPLOADS_DIR, filename);
  if (!target.startsWith(PROJECT_UPLOADS_DIR + path.sep)) {
    res.status(400).json({error: 'Invalid path'});
    return;
  }
  fs.writeFileSync(target, buf);
  const url = `/src/assets/images/uploads/${filename}`;
  res.json({url, thumbnailUrl: url});
});

// Search Config CRUD
app.put('/api/admin/search-config', requireAdminAuth, (req, res) => {
  const store = readMenuStore();
  const body = req.body || {};
  store.searchConfig = {
    enabled: body.enabled !== false,
    placeholder_ar: sanitizeText(body.placeholder_ar, 180) || store.searchConfig.placeholder_ar,
    placeholder_en: sanitizeText(body.placeholder_en, 180) || store.searchConfig.placeholder_en,
    search_by_ingredients: body.search_by_ingredients !== false,
    search_by_description: body.search_by_description !== false,
    search_by_keywords: body.search_by_keywords !== false,
    suggestions_enabled: body.suggestions_enabled !== false,
    price_filter_enabled: body.price_filter_enabled !== false,
    calories_filter_enabled: body.calories_filter_enabled !== false,
    max_results_preview: sanitizeInt(body.max_results_preview, 6, 2, 20),
    trending_ar: Array.isArray(body.trending_ar)
      ? sanitizeStringList(body.trending_ar, 20, 60)
      : store.searchConfig.trending_ar,
    trending_en: Array.isArray(body.trending_en)
      ? sanitizeStringList(body.trending_en, 20, 60)
      : store.searchConfig.trending_en,
  };
  const version = writeMenuStore(store, true);
  res.json({ok: true, version, searchConfig: store.searchConfig});
});

// Categories CRUD
app.post('/api/admin/categories', requireAdminAuth, (req, res) => {
  const nameAr = sanitizeText(req.body?.name_ar, 120);
  const nameEn = sanitizeText(req.body?.name_en, 120) || nameAr;
  if (!nameAr) {
    res.status(400).json({error: 'Category Arabic name is required'});
    return;
  }
  const store = readMenuStore();
  const nextId = store.categories.reduce((m, c) => Math.max(m, c.id), 0) + 1;
  const maxOrder = store.categories.reduce((m, c) => Math.max(m, c.sort_order), 0);
  const slugBase =
    sanitizeText(req.body?.slug, 80) ||
    nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-') ||
    `cat-${Date.now()}`;
  const slug = `${slugBase}-${Math.floor(Math.random() * 1000)}`;
  const imageUrl = isSafeMediaUrl(req.body?.image_url)
    ? req.body.image_url.trim()
    : STUDIO_IMAGES.juices;
  const coverUrl = isSafeMediaUrl(req.body?.cover_url) ? req.body.cover_url.trim() : imageUrl;

  store.categories.push({
    id: nextId,
    slug,
    name_ar: nameAr,
    name_en: nameEn,
    description_ar: sanitizeText(req.body?.description_ar, 400),
    description_en: sanitizeText(req.body?.description_en, 400),
    image_url: imageUrl,
    cover_url: coverUrl,
    accent_color: sanitizeText(req.body?.accent_color, 20) || '#096841',
    sort_order: sanitizeInt(req.body?.sort_order, maxOrder + 1, 0, 9999),
    is_visible: req.body?.is_visible === 0 ? 0 : 1,
  });

  const version = writeMenuStore(store, true);
  res.json({id: nextId, version});
});

app.put('/api/admin/categories/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  const nameAr = sanitizeText(req.body?.name_ar, 120);
  if (!id || !nameAr) {
    res.status(400).json({error: 'Valid category ID and name are required'});
    return;
  }
  const store = readMenuStore();
  const idx = store.categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({error: 'Category not found'});
    return;
  }
  const existing = store.categories[idx];
  const imageUrl = isSafeMediaUrl(req.body?.image_url) ? req.body.image_url.trim() : existing.image_url;
  const coverUrl = isSafeMediaUrl(req.body?.cover_url) ? req.body.cover_url.trim() : imageUrl;

  store.categories[idx] = {
    ...existing,
    name_ar: nameAr,
    name_en: sanitizeText(req.body?.name_en, 120) || nameAr,
    description_ar: sanitizeText(req.body?.description_ar, 400),
    description_en: sanitizeText(req.body?.description_en, 400),
    image_url: imageUrl,
    cover_url: coverUrl,
    accent_color: sanitizeText(req.body?.accent_color, 20) || '#096841',
    sort_order: sanitizeInt(req.body?.sort_order, existing.sort_order, 0, 9999),
    is_visible: req.body?.is_visible === 0 ? 0 : 1,
  };

  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

app.patch('/api/admin/categories/reorder', requireAdminAuth, (req, res) => {
  const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
  const store = readMenuStore();
  orderedIds.forEach((rawId: unknown, idx: number) => {
    const id = sanitizeInt(rawId, 0, 1);
    const cat = store.categories.find((c) => c.id === id);
    if (cat) cat.sort_order = idx + 1;
  });
  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

app.delete('/api/admin/categories/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  if (!id) {
    res.status(400).json({error: 'Invalid category ID'});
    return;
  }
  const store = readMenuStore();
  store.categories = store.categories.filter((c) => c.id !== id);
  store.products = store.products.filter((p) => p.category_id !== id);
  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

// Products CRUD
app.post('/api/admin/products', requireAdminAuth, (req, res) => {
  const categoryId = sanitizeInt(req.body?.category_id, 0, 1);
  const nameAr = sanitizeText(req.body?.name_ar, 160);
  if (!categoryId || !nameAr) {
    res.status(400).json({error: 'Category and Arabic product name are required'});
    return;
  }
  const store = readMenuStore();
  const cat = store.categories.find((c) => c.id === categoryId);
  if (!cat) {
    res.status(400).json({error: 'Target category does not exist'});
    return;
  }

  const nextId = store.products.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  const maxOrder = store.products
    .filter((p) => p.category_id === categoryId)
    .reduce((m, p) => Math.max(m, p.sort_order), 0);

  const imageUrl = isSafeMediaUrl(req.body?.image_url) ? req.body.image_url.trim() : cat.image_url;
  const thumbUrl = isSafeMediaUrl(req.body?.thumbnail_url) ? req.body.thumbnail_url.trim() : imageUrl;
  const badgeRaw = req.body?.badge;
  const badge: ProductBadge =
    badgeRaw === 'popular' || badgeRaw === 'new' || badgeRaw === 'featured' ? badgeRaw : null;

  const ingredientsAr = sanitizeStringList(req.body?.ingredients_ar, 30, 120);
  const ingredientsEnRaw = sanitizeStringList(req.body?.ingredients_en, 30, 120);
  const ingredientsEn = ingredientsAr.map((ar, idx) => ingredientsEnRaw[idx] || ar);

  const keywordsAr = sanitizeStringList(req.body?.keywords_ar, 25, 80);
  const keywordsEnRaw = sanitizeStringList(req.body?.keywords_en, 25, 80);
  const keywordsEn = keywordsAr.map((ar, idx) => keywordsEnRaw[idx] || ar);

  store.products.push({
    id: nextId,
    category_id: categoryId,
    name_ar: nameAr,
    name_en: sanitizeText(req.body?.name_en, 160) || nameAr,
    description_ar: sanitizeText(req.body?.description_ar, 600),
    description_en: sanitizeText(req.body?.description_en, 600),
    price_iqd: sanitizeInt(req.body?.price_iqd, 5000, 0, 1_000_000),
    image_url: imageUrl,
    thumbnail_url: thumbUrl,
    badge,
    serving_size: sanitizeText(req.body?.serving_size, 60),
    calories:
      req.body?.calories !== null && req.body?.calories !== '' && req.body?.calories !== undefined
        ? sanitizeInt(req.body.calories, 0, 0, 5000)
        : null,
    sort_order: sanitizeInt(req.body?.sort_order, maxOrder + 1, 0, 99999),
    is_visible: req.body?.is_visible === 0 ? 0 : 1,
    ingredients_ar: ingredientsAr,
    ingredients_en: ingredientsEn,
    keywords_ar: keywordsAr,
    keywords_en: keywordsEn,
    options: [],
  });

  const version = writeMenuStore(store, true);
  res.json({id: nextId, version});
});

app.put('/api/admin/products/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  const categoryId = sanitizeInt(req.body?.category_id, 0, 1);
  const nameAr = sanitizeText(req.body?.name_ar, 160);
  if (!id || !categoryId || !nameAr) {
    res.status(400).json({error: 'Valid product ID, category, and name are required'});
    return;
  }
  const store = readMenuStore();
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({error: 'Product not found'});
    return;
  }

  const existing = store.products[idx];
  const imageUrl = isSafeMediaUrl(req.body?.image_url) ? req.body.image_url.trim() : existing.image_url;
  const thumbUrl = isSafeMediaUrl(req.body?.thumbnail_url) ? req.body.thumbnail_url.trim() : imageUrl;
  const badgeRaw = req.body?.badge;
  const badge: ProductBadge =
    badgeRaw === 'popular' || badgeRaw === 'new' || badgeRaw === 'featured' ? badgeRaw : null;

  const ingredientsAr = Array.isArray(req.body?.ingredients_ar)
    ? sanitizeStringList(req.body.ingredients_ar, 30, 120)
    : existing.ingredients_ar;
  const ingredientsEnRaw = Array.isArray(req.body?.ingredients_en)
    ? sanitizeStringList(req.body.ingredients_en, 30, 120)
    : existing.ingredients_en;
  const ingredientsEn = ingredientsAr.map((ar, i) => ingredientsEnRaw[i] || ar);

  const keywordsAr = Array.isArray(req.body?.keywords_ar)
    ? sanitizeStringList(req.body.keywords_ar, 25, 80)
    : existing.keywords_ar || [];
  const keywordsEnRaw = Array.isArray(req.body?.keywords_en)
    ? sanitizeStringList(req.body.keywords_en, 25, 80)
    : existing.keywords_en || [];
  const keywordsEn = keywordsAr.map((ar, i) => keywordsEnRaw[i] || ar);

  store.products[idx] = {
    ...existing,
    category_id: categoryId,
    name_ar: nameAr,
    name_en: sanitizeText(req.body?.name_en, 160) || nameAr,
    description_ar: sanitizeText(req.body?.description_ar, 600),
    description_en: sanitizeText(req.body?.description_en, 600),
    price_iqd: sanitizeInt(req.body?.price_iqd, 5000, 0, 1_000_000),
    image_url: imageUrl,
    thumbnail_url: thumbUrl,
    badge,
    serving_size: sanitizeText(req.body?.serving_size, 60),
    calories:
      req.body?.calories !== null && req.body?.calories !== '' && req.body?.calories !== undefined
        ? sanitizeInt(req.body.calories, 0, 0, 5000)
        : null,
    sort_order: sanitizeInt(req.body?.sort_order, existing.sort_order, 0, 99999),
    is_visible: req.body?.is_visible === 0 ? 0 : 1,
    ingredients_ar: ingredientsAr,
    ingredients_en: ingredientsEn,
    keywords_ar: keywordsAr,
    keywords_en: keywordsEn,
  };

  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

app.delete('/api/admin/products/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  if (!id) {
    res.status(400).json({error: 'Invalid product ID'});
    return;
  }
  const store = readMenuStore();
  store.products = store.products.filter((p) => p.id !== id);
  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

// Banners CRUD
app.post('/api/admin/banners', requireAdminAuth, (req, res) => {
  const titleAr = sanitizeText(req.body?.title_ar, 160);
  if (!titleAr) {
    res.status(400).json({error: 'Banner Arabic title is required'});
    return;
  }
  const store = readMenuStore();
  const nextId = store.banners.reduce((m, b) => Math.max(m, b.id), 0) + 1;
  const imageUrl = isSafeMediaUrl(req.body?.image_url)
    ? req.body.image_url.trim()
    : STUDIO_IMAGES.juices;
  const targetType =
    req.body?.target_type === 'category' || req.body?.target_type === 'product'
      ? req.body.target_type
      : 'none';
  const targetId = targetType === 'none' ? null : sanitizeInt(req.body?.target_id, 0, 1) || null;

  store.banners.push({
    id: nextId,
    title_ar: titleAr,
    title_en: sanitizeText(req.body?.title_en, 160) || titleAr,
    subtitle_ar: sanitizeText(req.body?.subtitle_ar, 300),
    subtitle_en: sanitizeText(req.body?.subtitle_en, 300),
    image_url: imageUrl,
    accent_color: sanitizeText(req.body?.accent_color, 20) || '#096841',
    target_type: targetType,
    target_id: targetId,
    start_date: sanitizeText(req.body?.start_date, 20) || null,
    end_date: sanitizeText(req.body?.end_date, 20) || null,
    is_visible: req.body?.is_visible === 0 ? 0 : 1,
    sort_order: sanitizeInt(req.body?.sort_order, store.banners.length + 1, 0, 999),
  });

  const version = writeMenuStore(store, true);
  res.json({id: nextId, version});
});

app.put('/api/admin/banners/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  const titleAr = sanitizeText(req.body?.title_ar, 160);
  if (!id || !titleAr) {
    res.status(400).json({error: 'Valid banner ID and title required'});
    return;
  }
  const store = readMenuStore();
  const idx = store.banners.findIndex((b) => b.id === id);
  if (idx === -1) {
    res.status(404).json({error: 'Banner not found'});
    return;
  }
  const existing = store.banners[idx];
  const imageUrl = isSafeMediaUrl(req.body?.image_url) ? req.body.image_url.trim() : existing.image_url;
  const targetType =
    req.body?.target_type === 'category' || req.body?.target_type === 'product'
      ? req.body.target_type
      : 'none';
  const targetId = targetType === 'none' ? null : sanitizeInt(req.body?.target_id, 0, 1) || null;

  store.banners[idx] = {
    ...existing,
    title_ar: titleAr,
    title_en: sanitizeText(req.body?.title_en, 160) || titleAr,
    subtitle_ar: sanitizeText(req.body?.subtitle_ar, 300),
    subtitle_en: sanitizeText(req.body?.subtitle_en, 300),
    image_url: imageUrl,
    accent_color: sanitizeText(req.body?.accent_color, 20) || '#096841',
    target_type: targetType,
    target_id: targetId,
    start_date: sanitizeText(req.body?.start_date, 20) || null,
    end_date: sanitizeText(req.body?.end_date, 20) || null,
    is_visible: req.body?.is_visible === 0 ? 0 : 1,
    sort_order: sanitizeInt(req.body?.sort_order, existing.sort_order, 0, 999),
  };

  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

app.delete('/api/admin/banners/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  if (!id) {
    res.status(400).json({error: 'Invalid banner ID'});
    return;
  }
  const store = readMenuStore();
  store.banners = store.banners.filter((b) => b.id !== id);
  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

// Customization Groups & Options (Craft Your Drink)
app.post('/api/admin/customization/options', requireAdminAuth, (req, res) => {
  const groupId = sanitizeInt(req.body?.group_id, 0, 1);
  const nameAr = sanitizeText(req.body?.name_ar, 120);
  if (!groupId || !nameAr) {
    res.status(400).json({error: 'Group ID and Arabic option name are required'});
    return;
  }
  const store = readMenuStore();
  const group = store.customizationGroups.find((g) => g.id === groupId);
  if (!group) {
    res.status(404).json({error: 'Customization group not found'});
    return;
  }

  let maxId = 0;
  for (const g of store.customizationGroups) {
    for (const o of g.options) {
      if (o.id > maxId) maxId = o.id;
    }
  }
  const nextId = maxId + 1;
  const maxOrder = group.options.reduce((m, o) => Math.max(m, o.sort_order), 0);

  group.options.push({
    id: nextId,
    group_id: groupId,
    name_ar: nameAr,
    name_en: sanitizeText(req.body?.name_en, 120) || nameAr,
    extra_price_iqd: sanitizeInt(req.body?.extra_price_iqd, 0, 0, 100_000),
    color_hex: sanitizeText(req.body?.color_hex, 20) || '#096841',
    sort_order: maxOrder + 1,
    is_visible: req.body?.is_visible === 0 ? 0 : 1,
  });

  const version = writeMenuStore(store, true);
  res.json({id: nextId, version});
});

app.put('/api/admin/customization/options/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  const nameAr = sanitizeText(req.body?.name_ar, 120);
  if (!id || !nameAr) {
    res.status(400).json({error: 'Valid option ID and name are required'});
    return;
  }
  const store = readMenuStore();
  let updated = false;
  for (const g of store.customizationGroups) {
    const opt = g.options.find((o) => o.id === id);
    if (opt) {
      opt.name_ar = nameAr;
      opt.name_en = sanitizeText(req.body?.name_en, 120) || nameAr;
      opt.extra_price_iqd = sanitizeInt(req.body?.extra_price_iqd, 0, 0, 100_000);
      opt.color_hex = sanitizeText(req.body?.color_hex, 20) || '#096841';
      opt.is_visible = req.body?.is_visible === 0 ? 0 : 1;
      updated = true;
      break;
    }
  }
  if (!updated) {
    res.status(404).json({error: 'Option not found'});
    return;
  }
  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

app.delete('/api/admin/customization/options/:id', requireAdminAuth, (req, res) => {
  const id = sanitizeInt(req.params.id, 0, 1);
  if (!id) {
    res.status(400).json({error: 'Invalid option ID'});
    return;
  }
  const store = readMenuStore();
  for (const g of store.customizationGroups) {
    g.options = g.options.filter((o) => o.id !== id);
  }
  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

// Restaurant Settings
app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
  const store = readMenuStore();
  const current = store.settings;
  const nameAr = sanitizeText(req.body?.name_ar, 120) || current.name_ar;
  const nameEn = sanitizeText(req.body?.name_en, 120) || current.name_en;

  const logoUrl = isSafeMediaUrl(req.body?.logo_url) ? req.body.logo_url.trim() : current.logo_url;
  const heroImageUrl = isSafeMediaUrl(req.body?.hero_image_url)
    ? req.body.hero_image_url.trim()
    : current.hero_image_url;
  const coverImageUrl = isSafeMediaUrl(req.body?.cover_image_url)
    ? req.body.cover_image_url.trim()
    : current.cover_image_url;

  const instagram = isSafeExternalLink(req.body?.instagram_url)
    ? sanitizeText(req.body?.instagram_url, 250)
    : '';
  const tiktok = isSafeExternalLink(req.body?.tiktok_url)
    ? sanitizeText(req.body?.tiktok_url, 250)
    : '';
  const rawWhatsapp = sanitizeText(req.body?.whatsapp_url, 250);
  let whatsapp = '';
  if (rawWhatsapp) {
    if (isSafeExternalLink(rawWhatsapp)) {
      whatsapp = rawWhatsapp;
    } else {
      const digits = rawWhatsapp.replace(/[^\d]/g, '');
      if (digits.length >= 7 && digits.length <= 16) {
        const normalizedDigits = digits.startsWith('0') ? `964${digits.slice(1)}` : digits;
        whatsapp = `https://wa.me/${normalizedDigits}`;
      }
    }
  }
  const maps = isSafeExternalLink(req.body?.maps_url)
    ? sanitizeText(req.body?.maps_url, 250)
    : '';

  store.settings = {
    ...current,
    name_ar: nameAr,
    name_en: nameEn,
    tagline_ar: sanitizeText(req.body?.tagline_ar, 200),
    tagline_en: sanitizeText(req.body?.tagline_en, 200),
    description_ar: sanitizeText(req.body?.description_ar, 600),
    description_en: sanitizeText(req.body?.description_en, 600),
    logo_url: logoUrl,
    hero_image_url: heroImageUrl,
    cover_image_url: coverImageUrl,
    phone_primary: sanitizeText(req.body?.phone_primary, 40),
    phone_secondary: sanitizeText(req.body?.phone_secondary, 40),
    address_ar: sanitizeText(req.body?.address_ar, 240),
    address_en: sanitizeText(req.body?.address_en, 240),
    hours_ar: sanitizeText(req.body?.hours_ar, 160),
    hours_en: sanitizeText(req.body?.hours_en, 160),
    instagram_url: instagram,
    tiktok_url: tiktok,
    whatsapp_url: whatsapp,
    maps_url: maps,
    primary_color: sanitizeText(req.body?.primary_color, 20) || '#096841',
    accent_color: sanitizeText(req.body?.accent_color, 20) || '#D97706',
    hero_cta_ar: sanitizeText(req.body?.hero_cta_ar, 60) || 'استكشف المنيو',
    hero_cta_en: sanitizeText(req.body?.hero_cta_en, 60) || 'Explore Menu',
    builder_enabled: req.body?.builder_enabled ? 1 : 0,
    wheel_enabled: req.body?.wheel_enabled ? 1 : 0,
    banners_enabled: req.body?.banners_enabled ? 1 : 0,
    special_arc_enabled: req.body?.special_arc_enabled ? 1 : 0,
    delivery_fee_iqd: sanitizeInt(req.body?.delivery_fee_iqd, current.delivery_fee_iqd ?? 2000, 0, 500_000),
    order_delivery_enabled: req.body?.order_delivery_enabled === 0 || req.body?.order_delivery_enabled === false ? 0 : 1,
    order_dinein_enabled: req.body?.order_dinein_enabled === 0 || req.body?.order_dinein_enabled === false ? 0 : 1,
    order_pickup_enabled: req.body?.order_pickup_enabled === 0 || req.body?.order_pickup_enabled === false ? 0 : 1,
  };

  const version = writeMenuStore(store, true);
  res.json({ok: true, version});
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Flora Bliss Digital Menu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
