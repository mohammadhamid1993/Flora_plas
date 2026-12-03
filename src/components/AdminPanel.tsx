import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  FileJson,
  FolderOpen,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Banner,
  Category,
  MenuBundle,
  Product,
  ProductBadge,
  RestaurantSettings,
  SearchConfig,
} from '../types/menu';
import {compressImageToWebP, formatIQD} from '../utils/format';
import {SmartImage} from './SmartImage';

interface Props {
  onExitAdmin: () => void;
  onMenuUpdated: () => void;
}

type AdminTab = 'dashboard' | 'products' | 'categories' | 'banners' | 'builder' | 'search' | 'settings';

export const AdminPanel: React.FC<Props> = ({onExitAdmin, onMenuUpdated}) => {
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsSetup: boolean;
    hasEnvOverride: boolean;
  }>({loading: true, needsSetup: false, hasEnvOverride: false});

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [bundle, setBundle] = useState<MenuBundle | null>(null);
  const [loadingBundle, setLoadingBundle] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [toast, setToast] = useState<string | null>(null);

  // Products filter & modal state
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState<number | 'all'>('all');
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  // Categories modal state
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);

  // Banners modal state
  const [editingBanner, setEditingBanner] = useState<Partial<Banner> | null>(null);

  // Customization option add state
  const [newOptGroupId, setNewOptGroupId] = useState<number | null>(null);
  const [newOptNameAr, setNewOptNameAr] = useState('');
  const [newOptNameEn, setNewOptNameEn] = useState('');
  const [newOptPrice, setNewOptPrice] = useState(0);
  const [newOptColor, setNewOptColor] = useState('#096841');

  // Settings & Search form state
  const [settingsForm, setSettingsForm] = useState<RestaurantSettings | null>(null);
  const [searchForm, setSearchForm] = useState<SearchConfig | null>(null);
  const [newTrendAr, setNewTrendAr] = useState('');
  const [newTrendEn, setNewTrendEn] = useState('');

  // Change password state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMessage, setPwMessage] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token || ''}`,
    }),
    [token]
  );

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth-status');
      const data = await res.json();
      setAuthStatus({
        loading: false,
        needsSetup: Boolean(data.needsSetup),
        hasEnvOverride: Boolean(data.hasEnvOverride),
      });
    } catch {
      setAuthStatus({loading: false, needsSetup: false, hasEnvOverride: false});
    }
  }, []);

  const fetchAdminBundle = useCallback(async () => {
    if (!token) return;
    setLoadingBundle(true);
    try {
      const res = await fetch('/api/admin/bundle', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data: MenuBundle = await res.json();
      setBundle(data);
      setSettingsForm(data.settings);
      setSearchForm(data.searchConfig);
    } finally {
      setLoadingBundle(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    if (token) {
      fetchAdminBundle();
    }
  }, [token, fetchAdminBundle]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 6) {
      setAuthError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('كلمتا المرور غير متطابقتين');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username: username.trim() || 'admin', password}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'تعذر إنشاء حساب الإدارة');
        return;
      }
      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
      setAuthStatus((prev) => ({...prev, needsSetup: false}));
    } catch {
      setAuthError('خطأ في الاتصال بالخادم');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username: username.trim() || 'admin', password}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'كلمة المرور غير صحيحة');
        return;
      }
      setToken(data.token);
      setPassword('');
    } catch {
      setAuthError('خطأ في الاتصال بالخادم');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    try {
      const compressedDataUrl = await compressImageToWebP(file, 1080, 0.84);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({dataUrl: compressedDataUrl, filename: file.name}),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'فشل رفع الصورة');
        return null;
      }
      return data.url as string;
    } catch {
      showToast('تعذر معالجة الصورة');
      return null;
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const isEdit = Boolean(editingProduct.id);
    const url = isEdit ? `/api/admin/products/${editingProduct.id}` : '/api/admin/products';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(editingProduct),
    });
    if (res.ok) {
      setEditingProduct(null);
      await fetchAdminBundle();
      onMenuUpdated();
      showToast(isEdit ? 'تم تحديث المنتج بنجاح' : 'تمت إضافة المنتج بنجاح');
    } else {
      const err = await res.json();
      showToast(err.error || 'تعذر حفظ المنتج');
    }
  };

  const toggleProductVisibility = async (p: Product) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({...p, is_visible: p.is_visible ? 0 : 1}),
    });
    if (res.ok) {
      await fetchAdminBundle();
      onMenuUpdated();
      showToast(p.is_visible ? 'تم إخفاء المنتج عن الزبائن' : 'تم إظهار المنتج للزبائن');
    }
  };

  const deleteProduct = async (id: number) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      await fetchAdminBundle();
      onMenuUpdated();
      showToast('تم حذف المنتج');
    }
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    const isEdit = Boolean(editingCategory.id);
    const url = isEdit ? `/api/admin/categories/${editingCategory.id}` : '/api/admin/categories';
    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: authHeaders(),
      body: JSON.stringify(editingCategory),
    });
    if (res.ok) {
      setEditingCategory(null);
      await fetchAdminBundle();
      onMenuUpdated();
      showToast(isEdit ? 'تم تعديل التصنيف' : 'تمت إضافة التصنيف');
    } else {
      const err = await res.json();
      showToast(err.error || 'تعذر حفظ التصنيف');
    }
  };

  const moveCategory = async (index: number, direction: -1 | 1) => {
    if (!bundle) return;
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= bundle.categories.length) return;
    const copy = [...bundle.categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    const orderedIds = copy.map((c) => c.id);
    await fetch('/api/admin/categories/reorder', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({orderedIds}),
    });
    await fetchAdminBundle();
    onMenuUpdated();
  };

  const toggleCategoryVisibility = async (c: Category) => {
    await fetch(`/api/admin/categories/${c.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({...c, is_visible: c.is_visible ? 0 : 1}),
    });
    await fetchAdminBundle();
    onMenuUpdated();
    showToast(c.is_visible ? 'تم إخفاء التصنيف' : 'تم إظهار التصنيف');
  };

  const deleteCategory = async (id: number) => {
    await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    await fetchAdminBundle();
    onMenuUpdated();
    showToast('تم حذف التصنيف');
  };

  const saveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner) return;
    const isEdit = Boolean(editingBanner.id);
    const url = isEdit ? `/api/admin/banners/${editingBanner.id}` : '/api/admin/banners';
    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: authHeaders(),
      body: JSON.stringify(editingBanner),
    });
    if (res.ok) {
      setEditingBanner(null);
      await fetchAdminBundle();
      onMenuUpdated();
      showToast(isEdit ? 'تم تحديث العرض' : 'تم إنشاء العرض');
    }
  };

  const deleteBanner = async (id: number) => {
    await fetch(`/api/admin/banners/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    await fetchAdminBundle();
    onMenuUpdated();
    showToast('تم حذف العرض');
  };

  const addCustomizationOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOptGroupId || !newOptNameAr.trim()) return;
    const res = await fetch('/api/admin/customization/options', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        group_id: newOptGroupId,
        name_ar: newOptNameAr.trim(),
        name_en: newOptNameEn.trim() || newOptNameAr.trim(),
        extra_price_iqd: newOptPrice,
        color_hex: newOptColor,
      }),
    });
    if (res.ok) {
      setNewOptGroupId(null);
      setNewOptNameAr('');
      setNewOptNameEn('');
      setNewOptPrice(0);
      await fetchAdminBundle();
      onMenuUpdated();
      showToast('تمت إضافة الخيار بنجاح');
    }
  };

  const deleteCustomizationOption = async (id: number) => {
    await fetch(`/api/admin/customization/options/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    await fetchAdminBundle();
    onMenuUpdated();
    showToast('تم حذف الخيار');
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      await fetchAdminBundle();
      onMenuUpdated();
      showToast('تم حفظ إعدادات المحل وتحديث المنيو فوراً');
    }
  };

  const saveSearchConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchForm) return;
    const res = await fetch('/api/admin/search-config', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(searchForm),
    });
    if (res.ok) {
      await fetchAdminBundle();
      onMenuUpdated();
      showToast('تم حفظ إعدادات البحث المتقدم وتحديثها فوراً');
    } else {
      showToast('تعذر حفظ إعدادات البحث');
    }
  };

  const exportProjectJson = () => {
    if (!bundle) return;
    const blob = new Blob([`${JSON.stringify(bundle, null, 2)}\n`], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `menuData-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير ملف بيانات المشروع (JSON)');
  };

  const importProjectJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/admin/import-bundle', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(parsed),
      });
      if (res.ok) {
        await fetchAdminBundle();
        onMenuUpdated();
        showToast('تم استيراد بيانات ملف المشروع بنجاح');
      } else {
        const err = await res.json();
        showToast(err.error || 'ملف JSON غير صالح');
      }
    } catch {
      showToast('تعذر قراءة ملف JSON');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage('');
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({currentPassword: currentPw, newPassword: newPw}),
    });
    const data = await res.json();
    if (res.ok) {
      setCurrentPw('');
      setNewPw('');
      setPwMessage('تم تغيير كلمة المرور بنجاح');
    } else {
      setPwMessage(data.error || 'تعذر تغيير كلمة المرور');
    }
  };

  const filteredProducts = useMemo(() => {
    if (!bundle) return [];
    const q = prodSearch.trim().toLowerCase();
    return bundle.products.filter((p) => {
      if (prodCatFilter !== 'all' && p.category_id !== prodCatFilter) return false;
      if (!q) return true;
      return (
        p.name_ar.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        p.description_ar.toLowerCase().includes(q)
      );
    });
  }, [bundle, prodSearch, prodCatFilter]);

  // Auth Gate
  if (authStatus.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8]">
        <div className="w-10 h-10 rounded-full border-4 border-[#096841]/20 border-t-[#096841] animate-spin" />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#F8FAF8] flex flex-col items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-md rounded-[32px] bg-white p-7 sm:p-8 shadow-xl border border-emerald-950/10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#096841] text-white flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-[#0D1813]">
                  {authStatus.needsSetup ? 'إعداد حساب الإدارة لأول مرة' : 'بوابة إدارة المنيو'}
                </h1>
                <p className="text-xs text-slate-500">
                  {authStatus.needsSetup
                    ? 'اختر كلمة مرور قوية لحماية لوحة التحكم'
                    : 'سجل الدخول لإدارة المنتجات والتصنيفات'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              aria-label="العودة للمنيو"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={authStatus.needsSetup ? handleBootstrap : handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">اسم المستخدم</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-3 text-sm outline-none focus:border-[#096841]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">كلمة المرور</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-3 text-sm outline-none focus:border-[#096841]"
              />
            </div>

            {authStatus.needsSetup && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  تأكيد كلمة المرور
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-3 text-sm outline-none focus:border-[#096841]"
                />
              </div>
            )}

            {authError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-3.5 py-2.5 rounded-xl">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full min-h-[48px] rounded-2xl bg-[#096841] hover:bg-[#075233] text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
            >
              {authSubmitting
                ? 'جاري التحقق...'
                : authStatus.needsSetup
                ? 'حفظ كلمة المرور والدخول'
                : 'تسجيل الدخول'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: Array<{id: AdminTab; label: string; icon: React.ReactNode}> = [
    {id: 'dashboard', label: 'الرئيسية', icon: <LayoutDashboard className="w-4 h-4" />},
    {id: 'products', label: 'المنتجات', icon: <Package className="w-4 h-4" />},
    {id: 'categories', label: 'التصنيفات', icon: <FolderOpen className="w-4 h-4" />},
    {id: 'banners', label: 'العروض', icon: <Megaphone className="w-4 h-4" />},
    {id: 'builder', label: 'اصنع مشروبك', icon: <SlidersHorizontal className="w-4 h-4" />},
    {id: 'search', label: 'البحث', icon: <Search className="w-4 h-4" />},
    {id: 'settings', label: 'الإعدادات', icon: <Settings className="w-4 h-4" />},
  ];

  return (
    <div className="min-h-screen bg-[#F3F6F4] pb-24 lg:pb-10" dir="rtl">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#0D1813] text-white px-5 py-2.5 text-xs font-bold shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-emerald-950/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[44px] px-3 rounded-xl bg-[#EFF3F0] hover:bg-emerald-950/10 text-xs font-bold text-[#0D1813] flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>واجهة الزبائن</span>
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-[#0D1813] truncate">
              لوحة إدارة {bundle?.settings.name_ar || 'فلورا بلس'}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setToken(null)}
            className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">تسجيل الخروج</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <nav className="sticky top-22 bg-white rounded-3xl p-3 border border-emerald-950/8 space-y-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`w-full min-h-[44px] rounded-2xl px-4 py-2.5 text-sm font-bold flex items-center gap-3 transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[#096841] text-white'
                    : 'text-slate-700 hover:bg-[#EFF3F0]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Admin Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {loadingBundle || !bundle ? (
            <div className="bg-white rounded-3xl p-10 text-center text-sm text-slate-500">
              جاري تحميل بيانات المنيو...
            </div>
          ) : (
            <>
              {/* TAB 1: DASHBOARD */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 border border-emerald-950/8">
                      <span className="text-xs font-semibold text-slate-500">إجمالي المنتجات</span>
                      <p className="mt-1 text-3xl font-extrabold text-[#096841] tabular-nums">
                        {bundle.products.length}
                      </p>
                      <span className="text-[11px] text-slate-500">
                        {bundle.products.filter((p) => p.is_visible).length} ظاهر للزبائن
                      </span>
                    </div>
                    <div className="bg-white rounded-3xl p-5 border border-emerald-950/8">
                      <span className="text-xs font-semibold text-slate-500">التصنيفات</span>
                      <p className="mt-1 text-3xl font-extrabold text-[#0D1813] tabular-nums">
                        {bundle.categories.length}
                      </p>
                      <span className="text-[11px] text-slate-500">
                        {bundle.categories.filter((c) => c.is_visible).length} تصنيف مفعل
                      </span>
                    </div>
                    <div className="bg-white rounded-3xl p-5 border border-emerald-950/8">
                      <span className="text-xs font-semibold text-slate-500">العروض والبنرات</span>
                      <p className="mt-1 text-3xl font-extrabold text-amber-600 tabular-nums">
                        {bundle.banners.length}
                      </p>
                      <span className="text-[11px] text-slate-500">
                        {bundle.banners.filter((b) => b.is_visible).length} عرض نشط
                      </span>
                    </div>
                    <div className="bg-white rounded-3xl p-5 border border-emerald-950/8">
                      <span className="text-xs font-semibold text-slate-500">إصدار المنيو</span>
                      <p className="mt-1 text-3xl font-extrabold text-[#0D1813] tabular-nums">
                        #{bundle.version}
                      </p>
                      <span className="text-[11px] text-emerald-700 font-semibold">
                        مزامنة فورية مفعلة
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl p-6 border border-emerald-950/8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#0D1813]">
                        إدارة سريعة للمنيو
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        أي تعديل تحفظه هنا يظهر مباشرة في واجهة الزبائن دون الحاجة لإعادة نشر.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('products');
                          setEditingProduct({
                            category_id: bundle.categories[0]?.id || 1,
                            name_ar: '',
                            name_en: '',
                            description_ar: '',
                            description_en: '',
                            price_iqd: 5000,
                            image_url: bundle.categories[0]?.image_url || '',
                            badge: null,
                            serving_size: '350 مل',
                            calories: 180,
                            is_visible: 1,
                            ingredients_ar: [],
                            ingredients_en: [],
                          });
                        }}
                        className="min-h-[44px] rounded-2xl bg-[#096841] text-white px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إضافة منتج جديد</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('search')}
                        className="min-h-[44px] rounded-2xl bg-[#EFF3F0] text-[#0D1813] px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <Search className="w-4 h-4 text-[#096841]" />
                        <span>إعدادات البحث</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="min-h-[44px] rounded-2xl bg-[#EFF3F0] text-[#0D1813] px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        إعدادات المحل
                      </button>
                    </div>
                  </div>

                  {/* Local Project Storage Card */}
                  <div className="bg-white rounded-3xl p-6 border border-emerald-950/8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#EFF3F0] text-[#096841] flex items-center justify-center shrink-0">
                        <FileJson className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-[#0D1813]">
                          تخزين محلي داخل ملفات المشروع (بدون قاعدة بيانات خارجية)
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                          يتم حفظ كافة البيانات في <span className="font-mono">src/data/menuData.json</span> والصور في <span className="font-mono">src/assets/images/</span>.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={exportProjectJson}
                        className="min-h-[42px] rounded-2xl bg-[#EFF3F0] hover:bg-emerald-950/10 text-[#0D1813] px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>تصدير نسخة JSON</span>
                      </button>
                      <label className="min-h-[42px] rounded-2xl bg-[#0D1813] hover:bg-black text-white px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>استيراد JSON</span>
                        <input
                          type="file"
                          accept="application/json,.json"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) importProjectJson(f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRODUCTS */}
              {activeTab === 'products' && (
                <div className="space-y-4">
                  <div className="bg-white rounded-3xl p-4 border border-emerald-950/8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                      <input
                        type="text"
                        value={prodSearch}
                        onChange={(e) => setProdSearch(e.target.value)}
                        placeholder="ابحث باسم المنتج..."
                        className="w-full rounded-2xl bg-[#F8FAF8] border border-emerald-950/10 ps-10 pe-4 py-2.5 text-sm outline-none focus:border-[#096841]"
                      />
                    </div>

                    <select
                      value={prodCatFilter}
                      onChange={(e) =>
                        setProdCatFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                      }
                      className="rounded-2xl bg-[#F8FAF8] border border-emerald-950/10 px-3 py-2.5 text-sm outline-none min-h-[44px]"
                    >
                      <option value="all">جميع التصنيفات ({bundle.products.length})</option>
                      {bundle.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name_ar}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          category_id:
                            prodCatFilter !== 'all'
                              ? prodCatFilter
                              : bundle.categories[0]?.id || 1,
                          name_ar: '',
                          name_en: '',
                          description_ar: '',
                          description_en: '',
                          price_iqd: 5000,
                          image_url: bundle.categories[0]?.image_url || '',
                          badge: null,
                          serving_size: '350 مل',
                          calories: 180,
                          is_visible: 1,
                          ingredients_ar: [],
                          ingredients_en: [],
                        })
                      }
                      className="min-h-[44px] rounded-2xl bg-[#096841] text-white px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة منتج</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredProducts.map((p) => {
                      const cat = bundle.categories.find((c) => c.id === p.category_id);
                      return (
                        <div
                          key={p.id}
                          className={`bg-white rounded-3xl p-3.5 border border-emerald-950/8 flex items-center gap-3.5 ${
                            !p.is_visible ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-[#EFF3F0]">
                            <SmartImage
                              src={p.thumbnail_url || p.image_url}
                              alt={p.name_ar}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <span className="text-[11px] text-slate-500">
                              {cat?.name_ar || ''}
                            </span>
                            <h3 className="text-sm font-bold text-[#0D1813] truncate">
                              {p.name_ar}
                            </h3>
                            <p className="text-xs font-extrabold text-[#096841] tabular-nums mt-0.5">
                              {formatIQD(p.price_iqd, 'ar')}
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleProductVisibility(p)}
                              aria-label="إظهار/إخفاء"
                              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F8FAF8] hover:bg-[#EFF3F0] flex items-center justify-center cursor-pointer"
                            >
                              {p.is_visible ? (
                                <Eye className="w-4 h-4 text-[#096841]" />
                              ) : (
                                <EyeOff className="w-4 h-4 text-slate-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              aria-label="تعديل"
                              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F8FAF8] hover:bg-[#EFF3F0] flex items-center justify-center cursor-pointer"
                            >
                              <Pencil className="w-4 h-4 text-slate-700" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(p.id)}
                              aria-label="حذف"
                              className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4 text-rose-600" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: CATEGORIES */}
              {activeTab === 'categories' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-white rounded-3xl p-4 border border-emerald-950/8">
                    <h2 className="text-base font-extrabold text-[#0D1813]">
                      إدارة التصنيفات ({bundle.categories.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCategory({
                          name_ar: '',
                          name_en: '',
                          description_ar: '',
                          description_en: '',
                          image_url: '/src/assets/images/flora_fresh_juices_1796247895823.jpg',
                          accent_color: '#096841',
                          is_visible: 1,
                        })
                      }
                      className="min-h-[44px] rounded-2xl bg-[#096841] text-white px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>تصنيف جديد</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {bundle.categories.map((cat, idx) => (
                      <div
                        key={cat.id}
                        className={`bg-white rounded-3xl p-3.5 border border-emerald-950/8 flex items-center gap-3.5 ${
                          !cat.is_visible ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-[#EFF3F0]">
                          <SmartImage
                            src={cat.image_url}
                            alt={cat.name_ar}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-bold text-[#0D1813] truncate">
                            {cat.name_ar}
                          </h3>
                          <p className="text-xs text-slate-500 truncate">{cat.name_en}</p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveCategory(idx, -1)}
                            disabled={idx === 0}
                            aria-label="نقل للأعلى"
                            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F8FAF8] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveCategory(idx, 1)}
                            disabled={idx === bundle.categories.length - 1}
                            aria-label="نقل للأسفل"
                            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F8FAF8] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCategoryVisibility(cat)}
                            aria-label="إظهار/إخفاء"
                            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F8FAF8] flex items-center justify-center cursor-pointer"
                          >
                            {cat.is_visible ? (
                              <Eye className="w-4 h-4 text-[#096841]" />
                            ) : (
                              <EyeOff className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategory(cat)}
                            aria-label="تعديل"
                            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F8FAF8] flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCategory(cat.id)}
                            aria-label="حذف"
                            className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 text-rose-600" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: BANNERS */}
              {activeTab === 'banners' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-white rounded-3xl p-4 border border-emerald-950/8">
                    <div>
                      <h2 className="text-base font-extrabold text-[#0D1813]">
                        البنرات الإعلانية البصرية
                      </h2>
                      <p className="text-xs text-slate-500">
                        للعرض الترويجي وربط الزبون بالتصنيفات أو المنتجات المميزة
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingBanner({
                          title_ar: '',
                          title_en: '',
                          subtitle_ar: '',
                          subtitle_en: '',
                          image_url: '/src/assets/images/flora_fresh_juices_1796247895823.jpg',
                          accent_color: '#096841',
                          target_type: 'category',
                          target_id: bundle.categories[0]?.id || null,
                          start_date: null,
                          end_date: null,
                          is_visible: 1,
                        })
                      }
                      className="min-h-[44px] rounded-2xl bg-[#096841] text-white px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>بنر جديد</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bundle.banners.map((b) => (
                      <div
                        key={b.id}
                        className="bg-white rounded-3xl overflow-hidden border border-emerald-950/8"
                      >
                        <div className="h-36 w-full">
                          <SmartImage
                            src={b.image_url}
                            alt={b.title_ar}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-4 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#0D1813] truncate">
                              {b.title_ar}
                            </h3>
                            <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                              {b.subtitle_ar}
                            </p>
                            <span className="text-[11px] font-semibold text-[#096841] mt-1 inline-block">
                              {b.is_visible ? 'ظاهر حالياً' : 'مخفي'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingBanner(b)}
                              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F8FAF8] flex items-center justify-center cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBanner(b.id)}
                              className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4 text-rose-600" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: DRINK BUILDER MANAGER */}
              {activeTab === 'builder' && (
                <div className="space-y-4">
                  <div className="bg-white rounded-3xl p-5 border border-emerald-950/8 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-extrabold text-[#0D1813]">
                        ميزة اصنع مشروبك بنفسك
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        تفعيل أو تعطيل الميزة وإدارة النكهات والإضافات والأسعار التقديرية
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!settingsForm) return;
                        const next = {
                          ...settingsForm,
                          builder_enabled: settingsForm.builder_enabled ? 0 : 1,
                        };
                        setSettingsForm(next);
                        await fetch('/api/admin/settings', {
                          method: 'PUT',
                          headers: authHeaders(),
                          body: JSON.stringify(next),
                        });
                        await fetchAdminBundle();
                        onMenuUpdated();
                        showToast(next.builder_enabled ? 'تم تفعيل اصنع مشروبك' : 'تم تعطيل اصنع مشروبك');
                      }}
                      className={`min-h-[44px] rounded-2xl px-4 py-2 text-xs font-bold cursor-pointer ${
                        bundle.settings.builder_enabled
                          ? 'bg-[#096841] text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {bundle.settings.builder_enabled ? 'مفعّلة للزبائن' : 'معطّلة حالياً'}
                    </button>
                  </div>

                  {bundle.customizationGroups.map((grp) => (
                    <div
                      key={grp.id}
                      className="bg-white rounded-3xl p-5 border border-emerald-950/8 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-[#0D1813]">
                          {grp.name_ar} ({grp.name_en})
                        </h3>
                        <button
                          type="button"
                          onClick={() => setNewOptGroupId(grp.id)}
                          className="min-h-[40px] rounded-xl bg-[#EFF3F0] hover:bg-[#096841] hover:text-white px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة خيار</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {grp.options.map((opt) => (
                          <div
                            key={opt.id}
                            className="flex items-center gap-2 rounded-2xl bg-[#F8FAF8] border border-emerald-950/10 px-3 py-2 text-xs"
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{backgroundColor: opt.color_hex}}
                            />
                            <span className="font-bold text-[#0D1813]">{opt.name_ar}</span>
                            {opt.extra_price_iqd > 0 && (
                              <span className="text-[#096841] font-semibold tabular-nums">
                                +{formatIQD(opt.extra_price_iqd, 'ar')}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteCustomizationOption(opt.id)}
                              aria-label="حذف"
                              className="text-rose-500 hover:text-rose-700 ms-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 6: ADVANCED SEARCH SETTINGS */}
              {activeTab === 'search' && searchForm && (
                <form
                  onSubmit={saveSearchConfig}
                  className="bg-white rounded-3xl p-5 sm:p-7 border border-emerald-950/8 space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#0D1813]">
                        إدارة خاصية البحث المتقدم
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        تحكم في نطاق البحث، الفلاتر المتقدمة، والكلمات المقترحة التي تظهر للزبائن
                      </p>
                    </div>

                    <label className="flex items-center gap-2.5 rounded-2xl bg-[#F8FAF8] px-4 py-2.5 cursor-pointer border border-emerald-950/8">
                      <span className="text-xs font-bold text-[#0D1813]">
                        {searchForm.enabled ? 'البحث مفعّل' : 'البحث معطّل'}
                      </span>
                      <input
                        type="checkbox"
                        checked={searchForm.enabled}
                        onChange={(e) =>
                          setSearchForm({...searchForm, enabled: e.target.checked})
                        }
                        className="w-5 h-5 accent-[#096841]"
                      />
                    </label>
                  </div>

                  {/* Search Placeholders & Preview Limit */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        نص التلميح داخل مربع البحث (عربي)
                      </label>
                      <input
                        type="text"
                        value={searchForm.placeholder_ar}
                        onChange={(e) =>
                          setSearchForm({...searchForm, placeholder_ar: e.target.value})
                        }
                        className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        نص التلميح داخل مربع البحث (إنجليزي)
                      </label>
                      <input
                        type="text"
                        value={searchForm.placeholder_en}
                        onChange={(e) =>
                          setSearchForm({...searchForm, placeholder_en: e.target.value})
                        }
                        className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        عدد النتائج الفورية في القائمة المنسدلة
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={20}
                        value={searchForm.max_results_preview}
                        onChange={(e) =>
                          setSearchForm({
                            ...searchForm,
                            max_results_preview: Number(e.target.value) || 6,
                          })
                        }
                        className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Search Scope & Filter Toggles */}
                  <div className="pt-4 border-t border-emerald-950/8">
                    <h3 className="text-sm font-extrabold text-[#0D1813] mb-3">
                      نطاق البحث والفلاتر المتاحة للزبون
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        {
                          key: 'suggestions_enabled' as const,
                          label: 'إظهار الاقتراحات الفورية أثناء الكتابة',
                        },
                        {
                          key: 'search_by_ingredients' as const,
                          label: 'البحث داخل المكونات الطبيعية',
                        },
                        {
                          key: 'search_by_description' as const,
                          label: 'البحث داخل وصف المنتج',
                        },
                        {
                          key: 'search_by_keywords' as const,
                          label: 'البحث عبر الوسوم والكلمات المفتاحية',
                        },
                        {
                          key: 'price_filter_enabled' as const,
                          label: 'تفعيل فلتر نطاق السعر',
                        },
                        {
                          key: 'calories_filter_enabled' as const,
                          label: 'تفعيل فلتر السعرات الحرارية',
                        },
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center justify-between rounded-2xl bg-[#F8FAF8] px-4 py-3 cursor-pointer"
                        >
                          <span className="text-xs font-bold text-[#0D1813]">{item.label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(searchForm[item.key])}
                            onChange={(e) =>
                              setSearchForm({
                                ...searchForm,
                                [item.key]: e.target.checked,
                              })
                            }
                            className="w-5 h-5 accent-[#096841]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Trending Search Keywords Manager */}
                  <div className="pt-4 border-t border-emerald-950/8 grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-3">
                      <h3 className="text-sm font-extrabold text-[#0D1813]">
                        كلمات البحث الرائجة (بالعربية)
                      </h3>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newTrendAr}
                          onChange={(e) => setNewTrendAr(e.target.value)}
                          placeholder="أضف كلمة مثل: مانجو، فستق..."
                          className="flex-1 rounded-xl border border-emerald-950/15 bg-[#F8FAF8] px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newTrendAr.trim();
                            if (!val) return;
                            if (!searchForm.trending_ar.includes(val)) {
                              setSearchForm({
                                ...searchForm,
                                trending_ar: [...searchForm.trending_ar, val],
                              });
                            }
                            setNewTrendAr('');
                          }}
                          className="min-h-[38px] rounded-xl bg-[#096841] text-white px-3.5 text-xs font-bold cursor-pointer"
                        >
                          إضافة
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {searchForm.trending_ar.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF3F0] px-3 py-1.5 text-xs font-bold text-[#0D1813]"
                          >
                            <span>{kw}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setSearchForm({
                                  ...searchForm,
                                  trending_ar: searchForm.trending_ar.filter((k) => k !== kw),
                                })
                              }
                              className="text-rose-600 hover:text-rose-800 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-extrabold text-[#0D1813]">
                        كلمات البحث الرائجة (بالإنجليزية)
                      </h3>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newTrendEn}
                          onChange={(e) => setNewTrendEn(e.target.value)}
                          placeholder="Add keyword e.g. Pistachio..."
                          className="flex-1 rounded-xl border border-emerald-950/15 bg-[#F8FAF8] px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newTrendEn.trim();
                            if (!val) return;
                            if (!searchForm.trending_en.includes(val)) {
                              setSearchForm({
                                ...searchForm,
                                trending_en: [...searchForm.trending_en, val],
                              });
                            }
                            setNewTrendEn('');
                          }}
                          className="min-h-[38px] rounded-xl bg-[#096841] text-white px-3.5 text-xs font-bold cursor-pointer"
                        >
                          إضافة
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {searchForm.trending_en.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF3F0] px-3 py-1.5 text-xs font-bold text-[#0D1813]"
                          >
                            <span>{kw}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setSearchForm({
                                  ...searchForm,
                                  trending_en: searchForm.trending_en.filter((k) => k !== kw),
                                })
                              }
                              className="text-rose-600 hover:text-rose-800 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="min-h-[48px] rounded-2xl bg-[#096841] hover:bg-[#075233] text-white font-bold text-sm px-6 py-3 shadow-md cursor-pointer"
                  >
                    حفظ إعدادات البحث المتقدم
                  </button>
                </form>
              )}

              {/* TAB 7: SETTINGS & ACCOUNT */}
              {activeTab === 'settings' && settingsForm && (
                <div className="space-y-6">
                  <form
                    onSubmit={saveSettings}
                    className="bg-white rounded-3xl p-5 sm:p-7 border border-emerald-950/8 space-y-5"
                  >
                    <h2 className="text-lg font-extrabold text-[#0D1813]">
                      إعدادات المطعم والهوية البصرية
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          اسم المحل (بالعربية)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.name_ar}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, name_ar: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          اسم المحل (بالإنجليزية)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.name_en}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, name_en: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          العبارة التسويقية (عربي)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.tagline_ar}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, tagline_ar: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          العبارة التسويقية (إنجليزي)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.tagline_en}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, tagline_en: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          وصف المحل
                        </label>
                        <textarea
                          rows={2}
                          value={settingsForm.description_ar}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, description_ar: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          رقم التواصل الأساسي
                        </label>
                        <input
                          type="text"
                          value={settingsForm.phone_primary}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, phone_primary: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          ساعات العمل
                        </label>
                        <input
                          type="text"
                          value={settingsForm.hours_ar}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, hours_ar: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          العنوان
                        </label>
                        <input
                          type="text"
                          value={settingsForm.address_ar}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, address_ar: e.target.value})
                          }
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          اللون الرئيسي للهوية
                        </label>
                        <input
                          type="color"
                          value={settingsForm.primary_color}
                          onChange={(e) =>
                            setSettingsForm({...settingsForm, primary_color: e.target.value})
                          }
                          className="h-11 w-full rounded-xl border border-emerald-950/15 cursor-pointer"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          تحديث صورة الغلاف الرئيسية (Hero)
                        </label>
                        <label className="min-h-[44px] rounded-2xl bg-[#EFF3F0] hover:bg-emerald-950/10 px-4 py-2.5 text-xs font-bold text-[#0D1813] flex items-center justify-center gap-2 cursor-pointer">
                          <Upload className="w-4 h-4" />
                          <span>رفع صورة الغلاف</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await uploadImageFile(file);
                              if (url) {
                                setSettingsForm({...settingsForm, hero_image_url: url});
                                showToast('تم رفع صورة الغلاف — اضغط حفظ الإعدادات');
                              }
                            }}
                          />
                        </label>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          شعار المحل المخصص (اختياري)
                        </label>
                        <div className="flex gap-2">
                          <label className="flex-1 min-h-[44px] rounded-2xl bg-[#EFF3F0] hover:bg-emerald-950/10 px-4 py-2.5 text-xs font-bold text-[#0D1813] flex items-center justify-center gap-2 cursor-pointer">
                            <Upload className="w-4 h-4" />
                            <span>رفع شعار</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const url = await uploadImageFile(file);
                                if (url) {
                                  setSettingsForm({...settingsForm, logo_url: url});
                                  showToast('تم رفع الشعار — اضغط حفظ الإعدادات');
                                }
                              }}
                            />
                          </label>
                          {settingsForm.logo_url !== '/icon.svg' && (
                            <button
                              type="button"
                              onClick={() => setSettingsForm({...settingsForm, logo_url: '/icon.svg'})}
                              className="min-h-[44px] rounded-2xl bg-slate-100 hover:bg-slate-200 px-3 text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              الافتراضي
                            </button>
                          )}
                        </div>
                      </div>
                      {/* Order & Delivery Settings */}
                      <div className="sm:col-span-2 pt-3 border-t border-emerald-950/8">
                        <h3 className="text-sm font-extrabold text-[#0D1813] mb-3">
                          إعدادات الطلبات والتوصيل والواتساب
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              أجرة التوصيل (دينار عراقي)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={250}
                              value={settingsForm.delivery_fee_iqd ?? 2000}
                              onChange={(e) =>
                                setSettingsForm({
                                  ...settingsForm,
                                  delivery_fee_iqd: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              رقم أو رابط واتساب لاستلام الطلبات
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              placeholder="https://wa.me/9647726151606 أو 07726151606"
                              value={settingsForm.whatsapp_url}
                              onChange={(e) =>
                                setSettingsForm({...settingsForm, whatsapp_url: e.target.value})
                              }
                              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Section & Order Mode Visibility Toggles */}
                    <div className="pt-4 border-t border-emerald-950/8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        {key: 'order_delivery_enabled' as const, label: 'تفعيل طلبات التوصيل'},
                        {key: 'order_dinein_enabled' as const, label: 'تفعيل حجز الصالة (الطاولات)'},
                        {key: 'order_pickup_enabled' as const, label: 'تفعيل حجز الاستلام من المحل'},
                        {key: 'banners_enabled' as const, label: 'إظهار بنرات العروض'},
                        {key: 'special_arc_enabled' as const, label: 'إظهار قسم مختاراتنا لك'},
                        {key: 'builder_enabled' as const, label: 'تفعيل اصنع مشروبك'},
                        {key: 'wheel_enabled' as const, label: 'تفعيل عجلة اكتشف مشروبك'},
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center justify-between rounded-2xl bg-[#F8FAF8] px-4 py-3 cursor-pointer"
                        >
                          <span className="text-xs font-bold text-[#0D1813]">{item.label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(settingsForm[item.key] ?? 1)}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                [item.key]: e.target.checked ? 1 : 0,
                              })
                            }
                            className="w-5 h-5 accent-[#096841]"
                          />
                        </label>
                      ))}
                    </div>

                    <button
                      type="submit"
                      className="min-h-[48px] rounded-2xl bg-[#096841] hover:bg-[#075233] text-white font-bold text-sm px-6 py-3 shadow-md cursor-pointer"
                    >
                      حفظ إعدادات المحل
                    </button>
                  </form>

                  {/* Account Password Update */}
                  {!authStatus.hasEnvOverride && (
                    <form
                      onSubmit={handleChangePassword}
                      className="bg-white rounded-3xl p-5 sm:p-7 border border-emerald-950/8 space-y-4"
                    >
                      <h2 className="text-base font-extrabold text-[#0D1813]">
                        تغيير كلمة مرور الإدارة
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <input
                          type="password"
                          placeholder="كلمة المرور الحالية"
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          required
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                        <input
                          type="password"
                          placeholder="كلمة المرور الجديدة (6 أحرف+)"
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          required
                          minLength={6}
                          className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
                        />
                      </div>
                      {pwMessage && <p className="text-xs font-bold text-[#096841]">{pwMessage}</p>}
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-2xl bg-[#0D1813] text-white font-bold text-xs px-5 py-2.5 cursor-pointer"
                      >
                        تحديث كلمة المرور
                      </button>
                    </form>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar for Admin */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-emerald-950/10 pb-safe">
        <div className="grid grid-cols-7 items-center h-16">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-col items-center justify-center gap-1 h-full text-[10px] font-bold cursor-pointer ${
                activeTab === t.id ? 'text-[#096841]' : 'text-slate-500'
              }`}
            >
              {t.icon}
              <span className="truncate max-w-[46px]">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Product Add/Edit Modal */}
      {editingProduct && bundle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 sm:p-6"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={saveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-[28px] sm:rounded-[32px] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0D1813]">
                {editingProduct.id ? 'تعديل المنتج' : 'إضافة منتج جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[40px] min-w-[40px] rounded-full bg-[#EFF3F0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الاسم بالعربية</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name_ar || ''}
                  onChange={(e) => setEditingProduct({...editingProduct, name_ar: e.target.value})}
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  الاسم بالإنجليزية
                </label>
                <input
                  type="text"
                  value={editingProduct.name_en || ''}
                  onChange={(e) => setEditingProduct({...editingProduct, name_en: e.target.value})}
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">التصنيف</label>
                <select
                  value={editingProduct.category_id || bundle.categories[0]?.id}
                  onChange={(e) =>
                    setEditingProduct({...editingProduct, category_id: Number(e.target.value)})
                  }
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                >
                  {bundle.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_ar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  السعر (دينار عراقي)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={250}
                  value={editingProduct.price_iqd ?? 5000}
                  onChange={(e) =>
                    setEditingProduct({...editingProduct, price_iqd: Number(e.target.value)})
                  }
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الشارة</label>
                <select
                  value={editingProduct.badge || ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      badge: (e.target.value || null) as ProductBadge,
                    })
                  }
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                >
                  <option value="">بدون شارة</option>
                  <option value="popular">الأكثر طلباً</option>
                  <option value="new">جديد</option>
                  <option value="featured">مميز</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الحجم</label>
                  <input
                    type="text"
                    value={editingProduct.serving_size || ''}
                    onChange={(e) =>
                      setEditingProduct({...editingProduct, serving_size: e.target.value})
                    }
                    className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">السعرات</label>
                  <input
                    type="number"
                    value={editingProduct.calories ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        calories: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">الوصف بالعربية</label>
                <textarea
                  rows={2}
                  value={editingProduct.description_ar || ''}
                  onChange={(e) =>
                    setEditingProduct({...editingProduct, description_ar: e.target.value})
                  }
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  المكونات (مفصولة بفاصلة)
                </label>
                <input
                  type="text"
                  value={(editingProduct.ingredients_ar || []).join('، ')}
                  onChange={(e) => {
                    const list = e.target.value
                      .split(/[،,]/)
                      .map((s) => s.trim())
                      .filter(Boolean);
                    setEditingProduct({
                      ...editingProduct,
                      ingredients_ar: list,
                      ingredients_en: list,
                    });
                  }}
                  placeholder="مانجو، نعناع، عسل"
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  وسوم وكلمات البحث الإضافية (مفصولة بفاصلة)
                </label>
                <input
                  type="text"
                  value={(editingProduct.keywords_ar || []).join('، ')}
                  onChange={(e) => {
                    const list = e.target.value
                      .split(/[،,]/)
                      .map((s) => s.trim())
                      .filter(Boolean);
                    setEditingProduct({
                      ...editingProduct,
                      keywords_ar: list,
                      keywords_en: list,
                    });
                  }}
                  placeholder="منعش، دايت، نباتي، طاقة"
                  className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#EFF3F0] shrink-0">
                  <SmartImage
                    src={editingProduct.image_url || ''}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <label className="flex-1 min-h-[44px] rounded-2xl bg-[#EFF3F0] hover:bg-emerald-950/10 px-4 py-2.5 text-xs font-bold text-[#0D1813] flex items-center justify-center gap-2 cursor-pointer">
                  <ImageIcon className="w-4 h-4" />
                  <span>رفع صورة حقيقية للمنتج (تُضغط تلقائياً WebP)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await uploadImageFile(file);
                      if (url) {
                        setEditingProduct({
                          ...editingProduct,
                          image_url: url,
                          thumbnail_url: url,
                        });
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[#096841] text-white font-bold text-sm shadow-md cursor-pointer"
            >
              حفظ المنتج
            </button>
          </form>
        </div>
      )}

      {/* Category Add/Edit Modal */}
      {editingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 sm:p-6"
          onClick={() => setEditingCategory(null)}
        >
          <form
            onSubmit={saveCategory}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-[28px] sm:rounded-[32px] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0D1813]">
                {editingCategory.id ? 'تعديل التصنيف' : 'تصنيف جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="min-h-[40px] min-w-[40px] rounded-full bg-[#EFF3F0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="اسم التصنيف بالعربية"
              value={editingCategory.name_ar || ''}
              onChange={(e) => setEditingCategory({...editingCategory, name_ar: e.target.value})}
              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="اسم التصنيف بالإنجليزية"
              value={editingCategory.name_en || ''}
              onChange={(e) => setEditingCategory({...editingCategory, name_en: e.target.value})}
              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              placeholder="وصف التصنيف"
              value={editingCategory.description_ar || ''}
              onChange={(e) =>
                setEditingCategory({...editingCategory, description_ar: e.target.value})
              }
              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
            />

            <div className="flex items-center gap-3">
              <input
                type="color"
                value={editingCategory.accent_color || '#096841'}
                onChange={(e) =>
                  setEditingCategory({...editingCategory, accent_color: e.target.value})
                }
                className="h-11 w-14 rounded-xl border border-emerald-950/15 cursor-pointer"
              />
              <label className="flex-1 min-h-[44px] rounded-2xl bg-[#EFF3F0] px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>تغيير صورة التصنيف</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const url = await uploadImageFile(file);
                    if (url) {
                      setEditingCategory({...editingCategory, image_url: url, cover_url: url});
                    }
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[#096841] text-white font-bold text-sm cursor-pointer"
            >
              حفظ التصنيف
            </button>
          </form>
        </div>
      )}

      {/* Banner Add/Edit Modal */}
      {editingBanner && bundle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 sm:p-6"
          onClick={() => setEditingBanner(null)}
        >
          <form
            onSubmit={saveBanner}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-[28px] sm:rounded-[32px] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0D1813]">
                {editingBanner.id ? 'تعديل البنر' : 'إنشاء بنر إعلاني'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="min-h-[40px] min-w-[40px] rounded-full bg-[#EFF3F0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="عنوان العرض"
              value={editingBanner.title_ar || ''}
              onChange={(e) => setEditingBanner({...editingBanner, title_ar: e.target.value})}
              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="وصف مختصر"
              value={editingBanner.subtitle_ar || ''}
              onChange={(e) => setEditingBanner({...editingBanner, subtitle_ar: e.target.value})}
              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
            />

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">بداية العرض</label>
                <input
                  type="date"
                  value={editingBanner.start_date || ''}
                  onChange={(e) =>
                    setEditingBanner({...editingBanner, start_date: e.target.value || null})
                  }
                  className="w-full rounded-xl border border-emerald-950/15 bg-[#F8FAF8] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">نهاية العرض</label>
                <input
                  type="date"
                  value={editingBanner.end_date || ''}
                  onChange={(e) =>
                    setEditingBanner({...editingBanner, end_date: e.target.value || null})
                  }
                  className="w-full rounded-xl border border-emerald-950/15 bg-[#F8FAF8] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                ربط بتصنيف عند الضغط
              </label>
              <select
                value={editingBanner.target_id || ''}
                onChange={(e) =>
                  setEditingBanner({
                    ...editingBanner,
                    target_type: e.target.value ? 'category' : 'none',
                    target_id: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-3.5 py-2.5 text-sm"
              >
                <option value="">بدون ربط</option>
                {bundle.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar}
                  </option>
                ))}
              </select>
            </div>

            <label className="min-h-[44px] rounded-2xl bg-[#EFF3F0] px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>رفع صورة البنر</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = await uploadImageFile(file);
                  if (url) setEditingBanner({...editingBanner, image_url: url});
                }}
              />
            </label>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[#096841] text-white font-bold text-sm cursor-pointer"
            >
              حفظ البنر
            </button>
          </form>
        </div>
      )}

      {/* Add Customization Option Modal */}
      {newOptGroupId !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 sm:p-6"
          onClick={() => setNewOptGroupId(null)}
        >
          <form
            onSubmit={addCustomizationOption}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-[28px] sm:rounded-[32px] bg-white p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-[#0D1813]">إضافة خيار جديد</h3>
            <input
              type="text"
              required
              placeholder="الاسم بالعربية"
              value={newOptNameAr}
              onChange={(e) => setNewOptNameAr(e.target.value)}
              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="الاسم بالإنجليزية"
              value={newOptNameEn}
              onChange={(e) => setNewOptNameEn(e.target.value)}
              className="w-full rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
            />
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={0}
                step={250}
                placeholder="السعر الإضافي"
                value={newOptPrice}
                onChange={(e) => setNewOptPrice(Number(e.target.value))}
                className="flex-1 rounded-2xl border border-emerald-950/15 bg-[#F8FAF8] px-4 py-2.5 text-sm"
              />
              <input
                type="color"
                value={newOptColor}
                onChange={(e) => setNewOptColor(e.target.value)}
                className="h-11 w-14 rounded-xl border border-emerald-950/15 cursor-pointer"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[#096841] text-white font-bold text-sm cursor-pointer"
            >
              إضافة الخيار
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
