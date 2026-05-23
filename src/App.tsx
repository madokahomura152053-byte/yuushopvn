import React, { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Users, 
  FileText, 
  Plus, 
  Pencil,
  ExternalLink,
  Menu, 
  X, 
  ChevronRight, 
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Globe, 
  Layers,
  Package, 
  ShieldCheck,
  LogOut,
  Search,
  Bell,
  MessageSquare,
  Send,
  Settings,
  Trash2,
  Save,
  Database,
  Warehouse,
  Download,
  FileDown,
  Upload,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Loader2,
  ImagePlus,
  FileJson,
  FileCode,
  CheckCircle2,
  AlertCircle,
  Info,
  Eye,
  EyeOff,
  CheckCircle,
  Check,
  Zap,
  Clock,
  ClipboardList,
  LayoutGrid,
  Edit2,
  ShoppingBag,
  ArrowLeft,
  Minus,
  ArrowRight,
  Image,
  Facebook,
  Video,
  Tag,
  Filter,
  FileSpreadsheet,
  Copy,
  Maximize,
  Link2,
  Coins,
  Calculator,
  Shield,
  FileCheck,
  BookOpen,
  TrendingUp,
  HelpCircle,
  Palette,
  Paintbrush
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import * as XLSX from 'xlsx';
import Papa from "papaparse";
import ReactMarkdown from "react-markdown";
import { motion, AnimatePresence } from 'motion/react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { RichTextEditor } from './components/RichTextEditor';

const stripHtml = (html: string) => {
  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

const safeJsonParse = (str: string, fallback: any = []) => {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch (e) {
    // If it's truncated, we try to at least return what we can or the fallback
    // Only log if it's NOT a truncation at the 64KB limit (65535)
    if (str.length < 65530) {
      console.error("JSON Parse Error:", e);
    } else {
      console.warn("JSON Truncated at 64KB limit. Please edit this item to fix it.");
    }
    
    // Attempt to fix common truncation patterns
    try {
      let fixed = str.trim();
      
      // If it ends with a comma, remove it
      if (fixed.endsWith(',')) fixed = fixed.slice(0, -1);
      
      // If it's a string that's unterminated, we try to close it
      if (e instanceof Error && e.message.includes('Unterminated string')) {
        fixed += '"';
      }
      
      // Try adding closing braces/brackets in various combinations
      const attempts = [
        fixed + '}',
        fixed + ']',
        fixed + '"}',
        fixed + '"]',
        fixed + '"}]',
        fixed + '}]',
      ];
      
      for (const attempt of attempts) {
        try {
          return JSON.parse(attempt);
        } catch {}
      }
    } catch (fixErr) {
      // ignore repair errors
    }
    
    return fallback;
  }
};

// --- Types ---
interface User {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'editor' | 'user';
  created_at: string;
  name?: string;
  phone?: string;
  address?: string;
}

interface FooterLink {
  label: string;
  url: string;
}

interface FooterColumn1 {
  title: string;
  logo_url: string;
  description: string;
  address: string;
  phone: string;
  email: string;
  working_hours: string;
  badge_image_url: string;
  badge_link_url: string;
}

interface FooterColumn2 {
  title: string;
  links: FooterLink[];
}

interface FooterColumn3 {
  title: string;
  facebook_page_url: string;
}

interface FooterConfig {
  column1: FooterColumn1;
  column2: FooterColumn2;
  column3: FooterColumn3;
  copyright: string;
  payment_image_url: string;
}

interface Order {
  id: number;
  order_date: string;
  warehouse: string;
  order_code: string;
  tracking_code: string;
  knn_date: string;
  kvn_date: string;
  received_date: string;
  product_id: number | null;
  product_name?: string;
  customer_id: number | null;
  customer_name?: string;
  order_link: string;
  quantity: number;
  unit_price_foreign: number;
  exchange_rate: number;
  purchase_price_vnd: number;
  actual_weight_cost: number;
  selling_price: number;
  customer_weight_cost: number;
  profit: number;
  payment_status: string;
  created_at: string;
}

interface ProductVideo {
  id: number;
  product_id: number | null;
  product_name?: string;
  video_url: string;
  video_code: string;
  file_size: string;
  resolution: string;
  created_at: string;
}

interface PostCategory {
  id: number;
  parent_id?: number | null;
  parent_name?: string;
  name: string;
  alias?: string;
  description?: string;
  created_at: string;
}

interface Post {
  id: number;
  title: string;
  alias?: string;
  content: string;
  thumbnail?: string;
  author: string;
  category_id?: number | null;
  category_name?: string;
  category_alias?: string;
  created_at: string;
}

interface StaticPage {
  id: number;
  title: string;
  alias: string;
  content: string;
  thumbnail?: string | null;
  author: string;
  status: 'publish' | 'draft';
  created_at: string;
}

interface CustomerGroup {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  group_id: number | null;
  group_name?: string;
  created_at: string;
}

interface Product {
  id: number;
  product_code?: string;
  name: string;
  alias?: string;
  description: string;
  price: number;
  cost_price: number;
  market_price: number;
  images: string; // JSON string of array
  category_id: number | null;
  category_name?: string;
  category_alias?: string;
  brand_id: number | null;
  brand_name?: string;
  brand_code?: string;
  brand_alias?: string;
  warehouse_id: number | null;
  warehouse_name?: string;
  stock_quantity: number;
  sizes?: string;
  is_active: number;
  is_vat: number;
  created_at: string;
  updated_at?: string;
}

interface Brand {
  id: number;
  name: string;
  brand_code?: string;
  alias?: string;
  description: string;
  logo_url: string;
  created_at: string;
}

interface ProductCategory {
  id: number;
  name: string;
  alias?: string;
  description: string;
  created_at: string;
}

interface Warehouse {
  id: number;
  name: string;
  address: string;
  created_at: string;
}

interface InventoryLog {
  id: number;
  product_id: number;
  type: 'in' | 'out';
  quantity: number;
  note: string;
  created_at: string;
}

// --- API Helpers ---
const API_URL = ''; // Relative to origin

const safeResJson = async (res: Response) => {
  const contentType = res.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return res.json();
  }
  const text = await res.text();
  console.warn(`[API] Expected JSON but got ${contentType} (${res.status}):`, text.substring(0, 500));
  throw new Error(`Server returned non-JSON response (${res.status}): ${text.substring(0, 200)}...`);
};

const apiFetch = async (url: string, options: RequestInit = {}) => {
  const saved = localStorage.getItem('yuushop_user');
  const user = saved ? JSON.parse(saved) : null;
  const role = user ? user.role : 'user';

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
    'x-user-role': role,
  };

  return fetch(url, { ...options, headers });
};

const quillModules = {
  toolbar: {
    container: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'color': [] }, { 'background': [] }],
      ['link', 'image', 'video'],
      ['clean']
    ],
    handlers: {
      image: function() {
        const input = document.createElement('input');
        input.setAttribute('type', 'file');
        input.setAttribute('accept', 'image/*');
        input.click();
        input.onchange = async () => {
          const file = input.files ? input.files[0] : null;
          if (file) {
            const formData = new FormData();
            formData.append('files', file);
            try {
              const res = await apiFetch('/api/media/upload', {
                method: 'POST',
                body: formData
              });
              const data = await safeResJson(res);
              if (res.ok && Array.isArray(data) && data[0]?.url) {
                const quill = (this as any).quill;
                const range = quill.getSelection();
                quill.insertEmbed(range.index, 'image', data[0].url);
              }
            } catch (err) {
              console.error('Quill image upload failed:', err);
            }
          }
        };
      }
    }
  }
};

// --- Components ---

const ChangePasswordModal = ({ isOpen, onClose, userId }: { isOpen: boolean, onClose: () => void, userId: number }) => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu mới không khớp');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, oldPassword, newPassword })
      });
      const data = await safeResJson(res);
      if (res.ok) {
        setSuccess('Đổi mật khẩu thành công!');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(onClose, 2000);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Lỗi kết nối server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative z-10"
          >
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Đổi mật khẩu</h2>
            
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-sm font-medium border border-red-100">{error}</div>}
            {success && <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl mb-4 text-sm font-medium border border-emerald-100">{success}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Mật khẩu cũ</label>
                <input 
                  required
                  type="password" 
                  className="w-full px-4 py-2 rounded-xl border-slate-200 focus:ring-2 focus:ring-indigo-500"
                  value={oldPassword}
                  onChange={e => setOldPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Mật khẩu mới</label>
                <input 
                  required
                  type="password" 
                  className="w-full px-4 py-2 rounded-xl border-slate-200 focus:ring-2 focus:ring-indigo-500"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
                <input 
                  required
                  type="password" 
                  className="w-full px-4 py-2 rounded-xl border-slate-200 focus:ring-2 focus:ring-indigo-500"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50"
                >
                  {loading ? 'Đang xử lý...' : 'Cập nhật'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const NavbarMenuItem = ({ item, idx }: { item: any; idx: number }) => {
  const [isHovered, setIsHovered] = useState(false);
  const hasDropdown = !!(item.columns && item.columns.length > 0);
  
  if (hasDropdown) {
    return (
      <div 
        key={idx}
        className="relative py-4"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <span className="text-gray-650 group-hover:text-indigo-600 font-medium transition-colors flex items-center gap-0.5 cursor-pointer select-none">
          {item.label}
          <ChevronDown size={14} className={`transition-transform duration-200 text-gray-400 ${isHovered ? 'rotate-180 text-indigo-500' : ''}`} />
        </span>
        
        <AnimatePresence>
          {isHovered && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute top-full left-1/2 -translate-x-1/2 bg-white border border-slate-100/90 shadow-2xl rounded-2xl p-5 grid text-left z-50 divide-x divide-slate-100 gap-4"
              style={{ 
                gridTemplateColumns: `repeat(${item.columns.length}, minmax(0, 1fr))`,
                minWidth: `${Math.min(item.columns.length * 200, 850)}px`
              }}
            >
              {item.columns.map((col: any, colIdx: number) => (
                <div key={colIdx} className={colIdx > 0 ? 'pl-4' : ''}>
                  <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-3 pb-1 border-b border-indigo-50/50 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                    {col.title || `Cột ${colIdx + 1}`}
                  </h4>
                  <div className="space-y-1.5">
                    {col.items && col.items.map((sub: any, subIdx: number) => (
                      <Link 
                        key={subIdx} 
                        to={sub.path || '#'}
                        className="block text-xs text-slate-500 hover:text-indigo-600 hover:bg-slate-50 px-2 py-1 rounded-md transition-all font-light whitespace-normal overflow-hidden line-clamp-2"
                        title={sub.label}
                      >
                        {sub.label}
                      </Link>
                    ))}
                    {(!col.items || col.items.length === 0) && (
                      <span className="text-[10px] text-slate-405 font-light block italic px-2">Chưa có liên kết</span>
                    )}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
  
  return (
    <Link key={idx} to={item.path || '#'} className="text-gray-600 hover:text-indigo-600 font-medium transition-colors py-4">
      {item.label}
    </Link>
  );
};

const Navbar = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => {
  const { cartCount } = useCart();
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [showProductsDropdown, setShowProductsDropdown] = useState(false);
  const [activeTheme, setActiveTheme] = useState<any>(null);

  useEffect(() => {
    const isPreview = localStorage.getItem('yuushop_preview_mode') === 'true';
    const savedPreview = localStorage.getItem('yuushop_preview_theme_draft');
    if (isPreview && savedPreview) {
      try {
        setActiveTheme(JSON.parse(savedPreview));
        return;
      } catch (e) {
        console.error("Error loading preview theme in Navbar:", e);
      }
    }
    fetch('/api/themes/active')
      .then(res => {
        if (res.ok) return res.json();
      })
      .then(data => {
        if (data) setActiveTheme(data);
      })
      .catch(err => console.error("Navbar theme load error:", err));
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catsRes, brandsRes] = await Promise.all([
          apiFetch('/api/product-categories'),
          apiFetch('/api/brands')
        ]);
        if (catsRes.ok) setCategories(await catsRes.json());
        if (brandsRes.ok) setBrands(await brandsRes.json());
      } catch (err) {
        console.error("Navbar fetch error:", err);
      }
    };
    fetchData();
  }, []);
  
  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center overflow-hidden border border-gray-100 shadow-sm">
              <img 
                src={activeTheme?.logo_url || "https://yuushopvn.com/images/products/1775457522708-logo.webp"} 
                alt="Yuu Shop Logo" 
                className="w-full h-full object-contain" 
                referrerPolicy="no-referrer" 
              />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
              Yuu Shop
            </span>
          </Link>
          <div className="hidden md:flex items-center space-x-8">
            {(() => {
              let currentMenu: any[] = [];
              if (activeTheme && activeTheme.menu_items_json) {
                try {
                  currentMenu = JSON.parse(activeTheme.menu_items_json);
                } catch (e) {
                  // silent
                }
              }
              if (!currentMenu || currentMenu.length === 0) {
                currentMenu = [
                  { label: "Trang chủ", path: "/" },
                  { label: "Sản phẩm", path: "/products" },
                  { label: "Order", path: "/orders" },
                  { label: "Tin tức", path: "/news" },
                  { label: "Tài chính", path: "/finance" },
                  { label: "Chính sách", path: "/policies" },
                  { label: "Giới thiệu", path: "/landing" }
                ];
              }

              return currentMenu.map((item: any, idx: number) => {
                const labelLower = (item.label || "").toLowerCase();
                const pathLower = (item.path || "").toLowerCase();

                if (labelLower === "trang chủ" || pathLower === "/" || pathLower === "") {
                  return (
                    <Link 
                      key={idx} 
                      to="/" 
                      className="text-gray-600 hover:text-indigo-600 font-medium transition-colors whitespace-nowrap"
                    >
                      {item.label}
                    </Link>
                  );
                }

                if (labelLower === "sản phẩm" || pathLower === "/products") {
                  return (
                    <div 
                      key={idx}
                      className="relative group py-4"
                      onMouseEnter={() => setShowProductsDropdown(true)}
                      onMouseLeave={() => setShowProductsDropdown(false)}
                    >
                      <Link 
                        to="/products" 
                        className="text-gray-600 hover:text-indigo-600 font-medium transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        {item.label}
                        <ChevronRight size={14} className="rotate-90 text-gray-400 group-hover:text-indigo-600 group-hover:rotate-180 transition-transform" />
                      </Link>
                      
                      <AnimatePresence>
                        {showProductsDropdown && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute top-full left-0 w-64 bg-white border border-slate-100 shadow-xl rounded-2xl p-4 grid grid-cols-1 gap-4 z-50 text-left"
                          >
                            <div>
                              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-2">Danh mục</h4>
                              <div className="space-y-1">
                                {categories.slice(0, 5).map(cat => (
                                  <Link 
                                    key={cat.id} 
                                    to={`/products/category/${cat.alias}`}
                                    className="block px-2 py-1.5 text-sm text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                  >
                                    {cat.name}
                                  </Link>
                                ))}
                                <Link to="/products" className="block px-2 py-1.5 text-xs font-bold text-indigo-600 hover:underline">Xem tất cả danh mục</Link>
                              </div>
                            </div>
                            <div className="border-t border-slate-50 pt-3">
                              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-2">Thương hiệu</h4>
                              <div className="space-y-1">
                                {brands.slice(0, 5).map(brand => (
                                  <Link 
                                    key={brand.id} 
                                    to={`/products/brand/${brand.alias}`}
                                    className="block px-2 py-1.5 text-sm text-slate-600 hover:text-indigo-600 hover:bg-slate-50 rounded-lg transition-all"
                                  >
                                    {brand.name}
                                  </Link>
                                ))}
                                <Link to="/products" className="block px-2 py-1.5 text-xs font-bold text-indigo-600 hover:underline">Xem tất cả thương hiệu</Link>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return <NavbarMenuItem key={idx} item={item} idx={idx} />;
              });
            })()}
            
            <Link to="/cart" className="relative p-2 text-gray-600 hover:text-indigo-600 transition-colors">
              <ShoppingCart size={24} />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-rose-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-4">
                <Link to={user.role === 'admin' ? '/admin' : '/member'} className="text-indigo-600 font-bold">
                  {user.role === 'admin' ? 'Quản trị' : 'Thành viên'}
                </Link>
                <button onClick={onLogout} className="text-red-500 hover:text-red-700 font-medium transition-colors">
                  Đăng xuất
                </button>
              </div>
            ) : (
              <Link to="/login" className="bg-indigo-600 text-white px-5 py-2 rounded-full font-medium hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200">
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

const LoginPage = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await safeResJson(res);
      if (res.ok) {
        onLogin(data);
        if (data.role === 'admin') navigate('/admin');
        else navigate('/member');
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Lỗi kết nối server');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-indigo-200">
            <Globe size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Chào mừng trở lại</h1>
          <p className="text-slate-500">Đăng nhập để quản lý đơn hàng của bạn</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm font-medium border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
            <input 
              required
              type="email" 
              className="w-full px-4 py-3 rounded-xl border-slate-200 focus:ring-2 focus:ring-indigo-500 transition-all"
              placeholder="Email của bạn"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Mật khẩu</label>
            <input 
              required
              type="password" 
              className="w-full px-4 py-3 rounded-xl border-slate-200 focus:ring-2 focus:ring-indigo-500 transition-all"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          <button 
            type="submit"
            className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            Đăng nhập
          </button>
        </form>
        
        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500">
            Chưa có tài khoản? <button className="text-indigo-600 font-bold hover:underline">Đăng ký ngay</button>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message }: { 
  isOpen: boolean, 
  onClose: () => void, 
  onConfirm: () => void, 
  title: string, 
  message: string 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative bg-white w-full max-w-sm rounded-3xl shadow-2xl p-8 text-center"
      >
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">{title}</h2>
        <p className="text-slate-500 mb-8">{message}</p>
        <div className="flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
          >
            Hủy bỏ
          </button>
          <button 
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200"
          >
            Xác nhận xóa
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const CategoryModal = ({ 
  isOpen, 
  onClose, 
  onSave, 
  category, 
  setCategory, 
  isEditing 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSave: (e: React.FormEvent) => void, 
  category: { name: string, alias: string, description: string }, 
  setCategory: (cat: { name: string, alias: string, description: string }) => void, 
  isEditing: boolean 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-900">
            {isEditing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-all">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={onSave} className="p-8 space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Tên danh mục</label>
            <input 
              required
              type="text" 
              placeholder="Ví dụ: Giày dép, Áo quần..."
              className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
              value={category.name}
              onChange={e => setCategory({...category, name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Alias (Đường dẫn SEO)</label>
            <input 
              type="text" 
              placeholder="Ví dụ: giay-dep-nam (Để trống để tự động tạo)"
              className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
              value={category.alias}
              onChange={e => setCategory({...category, alias: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Mô tả</label>
            <textarea 
              placeholder="Mô tả ngắn gọn về danh mục này..."
              className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium min-h-[120px] transition-all"
              value={category.description}
              onChange={e => setCategory({...category, description: e.target.value})}
            />
          </div>
          <div className="flex gap-4 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-4 text-slate-500 font-bold hover:bg-slate-100 rounded-2xl transition-all"
            >
              Hủy
            </button>
            <button 
              type="submit"
              className="flex-[2] px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all"
            >
              {isEditing ? 'Cập nhật' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const BrandModal = ({ 
  isOpen, 
  onClose, 
  onSave, 
  brand, 
  setBrand, 
  isEditing 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSave: (e: React.FormEvent) => void, 
  brand: { name: string, brand_code: string, alias: string, description: string, logo_url: string }, 
  setBrand: (b: { name: string, brand_code: string, alias: string, description: string, logo_url: string }) => void, 
  isEditing: boolean 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-900">
            {isEditing ? 'Chỉnh sửa thương hiệu' : 'Thêm thương hiệu mới'}
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-all">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={onSave} className="p-8 space-y-5">
          <div className="grid grid-cols-2 gap-5">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Tên thương hiệu</label>
              <input 
                required
                type="text" 
                placeholder="Ví dụ: Nike, Adidas..."
                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
                value={brand.name}
                onChange={e => setBrand({...brand, name: e.target.value})}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Mã thương hiệu</label>
              <input 
                type="text" 
                placeholder="Ví dụ: NIKE"
                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
                value={brand.brand_code}
                onChange={e => setBrand({...brand, brand_code: e.target.value})}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Alias (URL)</label>
              <input 
                type="text" 
                placeholder="Ví dụ: nike-shoes"
                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
                value={brand.alias}
                onChange={e => setBrand({...brand, alias: e.target.value})}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Logo URL</label>
              <input 
                type="text" 
                placeholder="https://..."
                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
                value={brand.logo_url}
                onChange={e => setBrand({...brand, logo_url: e.target.value})}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Mô tả</label>
              <textarea 
                placeholder="Mô tả về thương hiệu..."
                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-medium min-h-[100px] transition-all"
                value={brand.description}
                onChange={e => setBrand({...brand, description: e.target.value})}
              />
            </div>
          </div>
          <div className="flex gap-4 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-4 text-slate-500 font-bold hover:bg-slate-100 rounded-2xl transition-all"
            >
              Hủy
            </button>
            <button 
              type="submit"
              className="flex-[2] px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all"
            >
              {isEditing ? 'Cập nhật' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const MemberPage = ({ user, onLogout }: { user: User, onLogout: () => void }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  useEffect(() => {
    apiFetch('/api/orders')
      .then(res => res.json())
      .then(data => {
        // Filter orders for this user in a real app
        setOrders(data.filter((o: any) => o.customer_name === user.username));
      });
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} onLogout={onLogout} />
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-3xl font-bold">
                {user.username[0].toUpperCase()}
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Xin chào, {user.username}!</h1>
                <p className="text-slate-500">Chào mừng bạn đến với khu vực thành viên Yuu Shop.</p>
              </div>
            </div>
            <button 
              onClick={() => setIsChangePasswordOpen(true)}
              className="bg-white text-slate-700 border border-slate-200 px-6 py-3 rounded-2xl font-bold hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              <ShieldCheck size={20} className="text-indigo-600" /> Đổi mật khẩu
            </button>
          </div>
        </div>

        <ChangePasswordModal 
          isOpen={isChangePasswordOpen} 
          onClose={() => setIsChangePasswordOpen(false)} 
          userId={user.id} 
        />

        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2">
            <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Package className="text-indigo-600" /> Đơn hàng của tôi
            </h2>
            <div className="space-y-4">
              {orders.length > 0 ? orders.map(order => (
                <div key={order.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{order.product_name}</p>
                    <p className="text-xs text-slate-500">Mã đơn: #ORD-{order.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-indigo-600">{order.selling_price?.toLocaleString()} VND</p>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 
                      order.payment_status === 'cancelled' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {order.payment_status === 'paid' ? 'Đã TT' : order.payment_status === 'cancelled' ? 'Đã hủy' : 'Chờ TT'}
                    </span>
                  </div>
                </div>
              )) : (
                <div className="bg-white p-12 rounded-2xl border border-dashed border-slate-300 text-center">
                  <p className="text-slate-400">Bạn chưa có đơn hàng nào.</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="space-y-8">
            <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200">
              <h3 className="text-xl font-bold mb-4">Hỗ trợ 24/7</h3>
              <p className="text-indigo-100 text-sm mb-6">Bạn cần giúp đỡ về đơn hàng? Liên hệ ngay với đội ngũ hỗ trợ của chúng tôi.</p>
              <button className="w-full bg-white text-indigo-600 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-all">
                Chat ngay
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const LandingPage = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<number | null>(null);
  const { addToCart } = useCart();
  const [activeTheme, setActiveTheme] = useState<any>(null);

  useEffect(() => {
    const isPreview = localStorage.getItem('yuushop_preview_mode') === 'true';
    const savedPreview = localStorage.getItem('yuushop_preview_theme_draft');
    if (isPreview && savedPreview) {
      try {
        setActiveTheme(JSON.parse(savedPreview));
        return;
      } catch (e) {
        console.error("Error loading preview theme on Landing:", e);
      }
    }
    fetch('/api/themes/active')
      .then(res => {
        if (res.ok) return res.json();
      })
      .then(data => {
        if (data) setActiveTheme(data);
      })
      .catch(err => console.error("Error loading theme on Landing:", err));
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        let productUrl = '/api/products';
        const params = new URLSearchParams();
        if (selectedCategory) params.append('category_id', selectedCategory.toString());
        if (selectedBrand) params.append('brand_id', selectedBrand.toString());
        if (params.toString()) productUrl += `?${params.toString()}`;

        const [postsRes, productsRes, catsRes, brandsRes] = await Promise.all([
          apiFetch('/api/posts'),
          apiFetch(productUrl),
          apiFetch('/api/product-categories'),
          apiFetch('/api/brands')
        ]);
        
        if (postsRes.ok) setPosts(await postsRes.json());
        if (productsRes.ok) {
          const productsData = await productsRes.json();
          setProducts(productsData.slice(0, 8));
        }
        if (catsRes.ok) setCategories(await catsRes.json());
        if (brandsRes.ok) setBrands(await brandsRes.json());
      } catch (err: any) {
        console.error('Failed to fetch landing page data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedCategory, selectedBrand]);

  const selectedCategoryObj = categories.find(c => c.id === selectedCategory);
  const selectedBrandObj = brands.find(b => b.id === selectedBrand);

  const getAllLink = () => {
    if (selectedCategory && selectedCategoryObj?.alias) {
      return `/products/category/${selectedCategoryObj.alias}`;
    }
    if (selectedBrand && selectedBrandObj?.alias) {
      return `/products/brand/${selectedBrandObj.alias}`;
    }
    return "/products";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {activeTheme?.announcement && (
        <div 
          className="bg-indigo-600 text-white text-xs font-bold py-2.5 px-4 text-center sm:px-6 lg:px-8 relative z-50 transition-all flex items-center justify-center gap-2 overflow-hidden shadow-sm animate-fade-in"
          style={{ backgroundColor: activeTheme.primary_color }}
        >
          <Sparkles size={14} className="animate-pulse shrink-0 text-white" />
          <span className="truncate">{activeTheme.announcement}</span>
        </div>
      )}
      <Navbar user={user} onLogout={onLogout} />
      
      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="lg:grid lg:grid-cols-2 lg:gap-12 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight mb-6">
                {activeTheme?.banner_title ? (
                  <span>{activeTheme.banner_title}</span>
                ) : (
                  <>
                    Order hàng nước ngoài <br />
                    <span className="text-indigo-600">Dễ dàng & Nhanh chóng</span>
                  </>
                )}
              </h1>
              <p className="text-lg text-slate-600 mb-8 max-w-lg">
                {activeTheme?.banner_subtitle || "Yuu Shop giúp bạn mua sắm từ các website quốc tế (Mỹ, Nhật, Hàn, Trung) với chi phí tối ưu và thời gian vận chuyển nhanh nhất."}
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to={activeTheme?.banner_button_link || "/products"} className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 flex items-center gap-2" style={{ backgroundColor: activeTheme?.primary_color }}>
                  {activeTheme?.banner_button_text || "Bắt đầu ngay"} <ChevronRight size={20} />
                </Link>
                <button className="bg-white text-slate-700 border border-slate-200 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-slate-50 transition-all">
                  Tìm hiểu thêm
                </button>
              </div>
            </motion.div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="mt-12 lg:mt-0"
            >
              <img 
                src={activeTheme?.banner_image_url || "https://picsum.photos/seed/shopping/800/600"} 
                alt="Shopping" 
                className="rounded-3xl shadow-2xl border-8 border-white"
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </div>
        </div>
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-96 h-96 bg-indigo-50 rounded-full blur-3xl opacity-50"></div>
      </section>

      {/* Features */}
      <section id="services" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Tại sao chọn Yuu Shop?</h2>
            <div className="w-20 h-1 bg-indigo-600 mx-auto rounded-full"></div>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Package className="text-indigo-600" />, title: "Vận chuyển an toàn", desc: "Hàng hóa được đóng gói cẩn thận và bảo hiểm 100% giá trị." },
              { icon: <Globe className="text-indigo-600" />, title: "Mua hàng toàn cầu", desc: "Hỗ trợ thanh toán trên Amazon, eBay, Taobao và hàng ngàn web khác." },
              { icon: <ShieldCheck className="text-indigo-600" />, title: "Uy tín hàng đầu", desc: "Hơn 5 năm kinh nghiệm trong lĩnh vực logistics quốc tế." }
            ].map((f, i) => (
              <div key={i} className="bg-white p-8 rounded-3xl shadow-sm hover:shadow-md transition-all border border-slate-100">
                <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6">
                  {f.icon}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{f.title}</h3>
                <p className="text-slate-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* New Products Section */}
      <section id="products" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Sản phẩm mới</h2>
              <p className="text-slate-500">Khám phá những sản phẩm hot nhất vừa cập bến</p>
            </div>
            
            <div className="flex flex-wrap gap-3">
              {/* Category Filter */}
              <div className="relative group">
                <select 
                  value={selectedCategory || ''} 
                  onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : null)}
                  className="appearance-none bg-slate-50 border border-slate-200 text-slate-700 px-4 py-2.5 pr-10 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
                >
                  <option value="">Tất cả danh mục</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <LayoutGrid size={16} />
                </div>
              </div>

              {/* Brand Filter */}
              <div className="relative group">
                <select 
                  value={selectedBrand || ''} 
                  onChange={(e) => setSelectedBrand(e.target.value ? Number(e.target.value) : null)}
                  className="appearance-none bg-slate-50 border border-slate-200 text-slate-700 px-4 py-2.5 pr-10 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
                >
                  <option value="">Tất cả thương hiệu</option>
                  {brands.map(brand => (
                    <option key={brand.id} value={brand.id}>{brand.name}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <Tag size={16} />
                </div>
              </div>

              <Link to={getAllLink()} className="bg-indigo-50 text-indigo-600 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-100 transition-all flex items-center gap-2">
                Xem tất cả <ChevronRight size={16} />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="animate-pulse bg-slate-100 h-80 rounded-3xl"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {products.map((product) => {
                let firstImage = 'https://picsum.photos/seed/product/400/400';
                try {
                  const imgs = safeJsonParse(product.images);
                  if (imgs.length > 0) firstImage = imgs[0];
                } catch (e) {}

                return (
                  <div 
                    key={product.id} 
                    className="group bg-white rounded-3xl border border-slate-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
                  >
                    <Link to={`/product/${product.alias || product.id}`} className="aspect-square overflow-hidden relative block">
                      <img 
                        src={firstImage} 
                        alt={product.name} 
                        className="w-full h-full object-cover group-hover:scale-110 transition-all duration-500"
                        referrerPolicy="no-referrer"
                      />
                      {product.market_price > product.price && (
                        <div className="absolute top-4 left-4 bg-rose-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-wider">
                          Giảm giá
                        </div>
                      )}
                    </Link>
                    <div className="p-5 flex-1 flex flex-col">
                      <Link to={`/product/${product.alias || product.id}`}>
                        {product.brand_name && (
                          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-1 block">
                            {product.brand_name}
                          </span>
                        )}
                        <h3 className="font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors text-sm md:text-base leading-tight">{product.name}</h3>
                      </Link>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-indigo-600 font-bold text-sm md:text-base">
                          {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)}
                        </span>
                        {product.market_price > 0 && (
                          <span className="text-slate-400 text-xs line-through">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.market_price)}
                          </span>
                        )}
                      </div>
                      <div className="mt-auto flex gap-2">
                        <Link 
                          to={`/product/${product.alias || product.id}`}
                          className="flex-1 py-2 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100 transition-all text-center"
                        >
                          Chi tiết
                        </Link>
                        <button 
                          onClick={() => addToCart(product)}
                          className="px-3 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                        >
                          <ShoppingCart size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Posts Section */}
      <section id="posts" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Bài viết mới nhất</h2>
              <p className="text-slate-500">Cập nhật tin tức và hướng dẫn mua sắm</p>
            </div>
            <button className="text-indigo-600 font-semibold flex items-center gap-1 hover:underline">
              Xem tất cả <ChevronRight size={16} />
            </button>
          </div>
          
          {loading ? (
            <div className="grid md:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse bg-slate-100 h-80 rounded-3xl"></div>
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-8">
              {posts.map((post) => (
                <article key={post.id} className="group cursor-pointer">
                  <Link to={`/posts/${post.alias || post.id}`}>
                    <div className="overflow-hidden rounded-3xl mb-6 aspect-video">
                      <img 
                        src={`https://picsum.photos/seed/${post.id}/600/400`} 
                        alt={post.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Hướng dẫn</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-400">{new Date(post.created_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mb-3">
                      {post.title}
                    </h3>
                    <p className="text-slate-600 line-clamp-2">
                      {stripHtml(post.content)}
                    </p>
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

// --- Customizable Footer Components & Defaults ---

const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  column1: {
    title: "GIỚI THIỆU",
    logo_url: "https://yuushopvn.com/images/products/1775457522708-logo.webp",
    description: "Hộ Kinh Doanh Yuu Shop - Giấy chứng nhận đăng ký số : 41K8018050 đăng ký ngày 18/10/2016.",
    address: "62/1A Lữ Gia P15 Q11 TPHCM",
    phone: "0947271710",
    email: "tuyetvan1710@gmail.com",
    working_hours: "Thứ hai - Thứ bảy 8AM - 11:00 PM",
    badge_image_url: "https://images.squarespace-cdn.com/content/v1/5beedb8389c172bc977da969/1572945759715-QGNGYQ3K4B5A6A23NDV5/logo-da-thong-bao-bo-cong-thuong-mau-xanh.png",
    badge_link_url: "http://online.gov.vn/Home/WebDetails/77609"
  },
  column2: {
    title: "SƠ ĐỒ WEB",
    links: [
      { label: "Báo giá/ Tìm hàng/ Săn Sale", url: "/posts/bao-gia-tim-hang-san-sale" },
      { label: "Hướng dẫn thanh toán VNPAY", url: "/posts/huong-dan-thanh-toan-vnpay" },
      { label: "Trang chủ", url: "/" },
      { label: "Bảng giá cước", url: "/posts/bang-gia-cuoc" },
      { label: "Phương thức thanh toán", url: "/posts/phuong-thuc-thanh-toan" },
      { label: "Chính sách kiểm hàng và hoàn trả", url: "/posts/chinh-sach-kiem-hang-va-hoan-tra" },
      { label: "Chính sách về vận chuyển và giao nhận", url: "/posts/chinh-sach-ve-van-chuyen-va-giao-nhan" },
      { label: "Chính sách Bảo vệ Thông tin Cá nhân", url: "/posts/chinh-sach-bao-ve-thong-tin-ca-nhan" },
      { label: "Điều khoản dịch vụ", url: "/posts/dieu-khoan-dich-vu" },
      { label: "Chính sách bảo hành", url: "/posts/chinh-sach-bao-hanh" },
      { label: "Câu hỏi thường gặp", url: "/posts/cau-hoi-thuong-gap" },
      { label: "Hướng dẫn mua hàng", url: "/posts/huong-dan-mua-hang" },
      { label: "Liên hệ", url: "/posts/lien-he" },
      { label: "Về chúng tôi", url: "/posts/ve-chung-toi" }
    ]
  },
  column3: {
    title: "FACEBOOK FANPAGE",
    facebook_page_url: "https://www.facebook.com/yuushopvn"
  },
  copyright: "Copyright © yuushopvn.com.",
  payment_image_url: ""
};

const Footer = () => {
  const [config, setConfig] = useState<FooterConfig>(DEFAULT_FOOTER_CONFIG);

  useEffect(() => {
    fetch('/api/settings/footer_config')
      .then(res => {
        if (res.ok) return res.json();
        throw new Error();
      })
      .then(data => {
        if (data && data.value) {
          try {
            const parsed = JSON.parse(data.value);
            setConfig({
              ...DEFAULT_FOOTER_CONFIG,
              ...parsed,
              column1: { ...DEFAULT_FOOTER_CONFIG.column1, ...(parsed.column1 || {}) },
              column2: { ...DEFAULT_FOOTER_CONFIG.column2, ...(parsed.column2 || {}) },
              column3: { ...DEFAULT_FOOTER_CONFIG.column3, ...(parsed.column3 || {}) }
            });
          } catch (e) {
            console.error("Invalid footer configuration on DB", e);
          }
        }
      })
      .catch(() => {
        // Fallback to default safely
      });
  }, []);

  const encodedFBUrl = encodeURIComponent(config.column3?.facebook_page_url || "https://www.facebook.com/yuushopvn");
  const fbIframeSrc = `https://www.facebook.com/plugins/page.php?href=${encodedFBUrl}&tabs=timeline&width=340&height=220&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true&appId`;

  return (
    <footer className="bg-[#1e1f22] text-slate-300 pt-16 pb-12 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-16">
          {/* Column 1: GIỚI THIỆU */}
          <div className="space-y-6">
            <h3 className="text-white text-base font-black tracking-wider uppercase">
              {config.column1.title || "GIỚI THIỆU"}
            </h3>
            
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-md">
                <img 
                  src={config.column1.logo_url || "https://yuushopvn.com/images/products/1775457522708-logo.webp"} 
                  alt="Yuu Shop Logo" 
                  className="w-full h-full object-contain" 
                  referrerPolicy="no-referrer"
                />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-violet-400">
                Yuu Shop
              </span>
            </div>

            <p className="text-sm font-medium leading-relaxed text-slate-400">
              {config.column1.description}
            </p>

            <div className="space-y-3.5 pt-2 text-sm text-slate-400 font-semibold">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{config.column1.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-indigo-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span>{config.column1.phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-indigo-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="truncate">{config.column1.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-indigo-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{config.column1.working_hours}</span>
              </div>
            </div>

            {config.column1.badge_image_url && (
              <div className="pt-4">
                <a href={config.column1.badge_link_url || "#"} target="_blank" rel="noreferrer" className="inline-block transition-transform hover:scale-105 duration-200">
                  <img 
                    src={config.column1.badge_image_url} 
                    alt="Bộ Công Thương" 
                    className="h-14 w-auto object-contain"
                    referrerPolicy="no-referrer"
                  />
                </a>
              </div>
            )}
          </div>

          {/* Column 2: SƠ ĐỒ WEB */}
          <div className="space-y-6">
            <div className="border-b border-slate-700 pb-2">
              <h3 className="text-white text-base font-black tracking-wider uppercase">
                {config.column2.title || "SƠ ĐỒ WEB"}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-2">
              {config.column2.links?.map((link, idx) => (
                <Link 
                  key={idx} 
                  to={link.url} 
                  className="text-xs font-semibold text-slate-400 hover:text-white hover:translate-x-1 whitespace-nowrap overflow-hidden text-ellipsis transition-all duration-200 flex items-center gap-1.5"
                >
                  <span className="text-indigo-400 font-extrabold text-[10px]">›</span> {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Column 3: FACEBOOK FANPAGE */}
          <div className="space-y-6">
            <h3 className="text-white text-base font-black tracking-wider uppercase">
              {config.column3.title || "FACEBOOK FANPAGE"}
            </h3>

            <div className="bg-[#242526] rounded-2xl overflow-hidden shadow-xl border border-slate-800 p-0.5 min-h-[224px]">
              <iframe 
                src={fbIframeSrc} 
                width="100%" 
                height="220" 
                style={{ border: 'none', overflow: 'hidden', borderRadius: '14px' }} 
                scrolling="no" 
                frameBorder="0" 
                allowFullScreen={true} 
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              ></iframe>
            </div>
          </div>
        </div>

        {/* Divider & Payment / Copyright Bar */}
        <div className="border-t border-slate-800 mt-16 pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-xs font-semibold text-slate-400 text-center md:text-left">
            {config.copyright || "Copyright © yuushopvn.com."}
          </p>

          <div>
            {config.payment_image_url ? (
              <img 
                src={config.payment_image_url} 
                alt="Payment Methods" 
                className="h-10 w-auto object-contain" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex items-center gap-2 bg-[#2d2f34] p-2.5 rounded-2xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase mr-1">Chấp nhận thanh toán:</span>
                
                {/* Simulated Beautiful Minimal Payment Badge ATMs */}
                <div className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 rounded-lg text-[10px] font-black tracking-wide leading-none shadow-sm cursor-default">
                  ATM
                </div>
                
                {/* Simulated VISA */}
                <div className="px-2.5 py-1 bg-[#1a1f71] text-white rounded-lg text-[10px] font-extrabold italic leading-none flex items-center shadow-md cursor-default">
                  VISA
                </div>

                {/* Simulated Mastercard */}
                <div className="px-2.5 py-1 bg-slate-800 text-white rounded-lg text-[10px] font-bold flex items-center h-5 leading-none shadow-md cursor-default gap-1">
                  <span className="flex">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full -ml-1" />
                  </span>
                  <span>mc</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

// --- Admin Components ---

const GSheetSyncModal = ({ 
  isOpen, 
  onClose, 
  url, 
  setUrl, 
  mapping, 
  setMapping, 
  preview, 
  onFetchPreview, 
  onSave, 
  onSync, 
  fetchLoading,
  saveLoading,
  syncLoading,
  syncProgress,
  isActive,
  setIsActive,
  lastSync,
  categories,
  setSyncProgress,
  warehouses,
  selectedWarehouseId,
  setSelectedWarehouseId
}: any) => {
  const [activeSheetTab, setActiveSheetTab] = useState('');
  const [oauthStatus, setOauthStatus] = useState<{ connected: boolean; updated_at?: string; expires_at?: number; is_expired?: boolean } | null>(null);
  const [oauthLoading, setOauthLoading] = useState(false);

  const fetchOauthStatus = async () => {
    try {
      const res = await fetch('/api/auth/google/status');
      if (res.ok) {
        const data = await res.json();
        setOauthStatus(data);
      }
    } catch (err) {
      console.error("Failed to fetch Google OAuth status", err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchOauthStatus();
    }
  }, [isOpen]);

  const handleConnectGSheet = async () => {
    setOauthLoading(true);
    try {
      const res = await fetch('/api/auth/google/url');
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Không thể lấy URL liên kết Google.");
        return;
      }
      const { url } = await res.json();
      
      const width = 500;
      const height = 650;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      const popup = window.open(
        url,
        'google-oauth-popup',
        `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes`
      );
      
      if (!popup) {
        alert("popup-blocked: Cửa sổ popup bị chặn. Vui lòng tắt trình chặn popup của bạn.");
        return;
      }
      
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
          fetchOauthStatus();
          window.removeEventListener('message', handleMessage);
        } else if (event.data?.type === 'OAUTH_AUTH_FAILURE') {
          alert(`Liên kết thất bại: ${event.data.error || 'Lỗi không xác định'}`);
          window.removeEventListener('message', handleMessage);
        }
      };
      
      window.addEventListener('message', handleMessage);
      
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          setOauthLoading(false);
          fetchOauthStatus();
        }
      }, 1000);
      
    } catch (err: any) {
      console.error("OAuth flow error:", err);
      alert("Lỗi khi kết nối Google Sheets OAuth: " + err.message);
    } finally {
      setOauthLoading(false);
    }
  };

  const handleDisconnectGSheet = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy liên kết tài khoản Google?")) return;
    setOauthLoading(true);
    try {
      const res = await fetch('/api/auth/google/disconnect', { method: 'POST' });
      if (res.ok) {
        fetchOauthStatus();
      }
    } catch (err) {
      console.error("Disconnect error:", err);
    } finally {
      setOauthLoading(false);
    }
  };

  useEffect(() => {
    if (preview?.sheets?.length > 0 && !activeSheetTab) {
      setActiveSheetTab(preview.sheets[0].name);
    }
  }, [preview, activeSheetTab]);

  if (!isOpen) return null;

  const fields = [
    { key: 'product_code', label: 'Mã sản phẩm' },
    { key: 'name', label: 'Tên sản phẩm' },
    { key: 'description', label: 'Mô tả' },
    { key: 'price', label: 'Giá bán' },
    { key: 'cost_price', label: 'Giá vốn' },
    { key: 'market_price', label: 'Giá thị trường' },
    { key: 'stock_quantity', label: 'Tồn kho' },
    { key: 'category_name', label: 'Danh mục' },
    { key: 'brand_name', label: 'Thương hiệu' },
    { key: 'is_vat', label: 'Hàng có hóa đơn (X)' },
    { key: 'images', label: 'Hình ảnh (URL)' },
  ];

  const currentSheetData = preview?.sheets?.find((s: any) => s.name === activeSheetTab);
  const columns = currentSheetData?.headers ? Object.keys(currentSheetData.headers) : [];

  const handleSheetToggle = (sheetName: string) => {
    const newMapping = { ...mapping };
    if (!newMapping[sheetName]) {
      newMapping[sheetName] = { is_active: true, mapping: {} };
    } else {
      newMapping[sheetName] = { ...newMapping[sheetName], is_active: !newMapping[sheetName].is_active };
    }
    setMapping(newMapping);
  };

  const handleFieldMapping = (sheetName: string, fieldKey: string, col: string) => {
    const newMapping = { ...mapping };
    if (!newMapping[sheetName]) {
      newMapping[sheetName] = { is_active: true, mapping: {} };
    }
    newMapping[sheetName] = {
      ...newMapping[sheetName],
      mapping: { ...newMapping[sheetName].mapping, [fieldKey]: col }
    };
    setMapping(newMapping);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center">
              <RefreshCw size={24} className={syncLoading ? 'animate-spin' : ''} />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">Đồng bộ Google Sheets</h2>
              <p className="text-xs text-slate-500">Tự động cập nhật sản phẩm hàng ngày</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {/* Google Sheets Connection status */}
          <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                  <svg className="w-5 h-5 text-indigo-600" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M19,5V19H5V5H19M10,17H14V14H17V10H14V7H10V10H7V14H10V17Z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-950">Xác thực Google Sheets API</h3>
                  <p className="text-[11px] text-slate-500">Liên kết tài khoản để hệ thống đọc được trang tính riêng tư của bạn</p>
                </div>
              </div>
            </div>

            {oauthStatus?.connected ? (
              <div className="flex items-center justify-between bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
                  <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
                  <span className="ml-1.5">Đã liên kết Google Sheets</span>
                </div>
                <button 
                  onClick={handleDisconnectGSheet}
                  disabled={oauthLoading}
                  className="px-4 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-lg transition-all"
                >
                  {oauthLoading ? 'Đang hủy...' : 'Hủy liên kết'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-amber-50/50 border border-amber-100 rounded-2xl p-4 gap-3">
                <span className="text-amber-800 text-xs font-semibold">Chưa liên kết tài khoản Google.</span>
                <button 
                  onClick={handleConnectGSheet}
                  disabled={oauthLoading}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-100 disabled:opacity-50 flex items-center gap-1.5 self-start sm:self-auto leading-none"
                >
                  {oauthLoading ? (
                    <Loader2 className="animate-spin" size={14} />
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.24 10.285V13.4h6.86c-.277 1.56-1.602 4.585-6.86 4.585-4.54 0-8.24-3.765-8.24-8.4s3.7-8.4 8.24-8.4c2.58 0 4.307 1.095 5.298 2.045l2.465-2.37C18.435 1.21 15.62 0 12.24 0 5.58 0 0 5.37 0 12s5.58 12 12.24 12c6.96 0 11.57-4.89 11.57-11.79 0-.795-.085-1.4-.195-1.925H12.24z"/>
                    </svg>
                  )}
                  {oauthLoading ? 'Đang mở liên kết...' : 'Liên kết Google'}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Google Sheets URL</label>
                <input 
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 transition-all"
                />
              </div>
              <div className="flex items-end">
                <button 
                  onClick={onFetchPreview}
                  disabled={fetchLoading || saveLoading || syncLoading || !url}
                  className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all disabled:opacity-50 flex items-center gap-2 h-[46px]"
                >
                  {fetchLoading ? <Loader2 className="animate-spin" size={18} /> : <Eye size={18} />}
                  Đọc file
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Đồng bộ vào kho hàng</label>
              <select 
                value={selectedWarehouseId}
                onChange={(e) => setSelectedWarehouseId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 transition-all"
              >
                <option value="">-- Chọn kho hàng (Mặc định) --</option>
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400 mt-1 italic">* Sản phẩm mới từ Google Sheets sẽ được gán vào kho hàng này</p>
            </div>
          </div>

          {syncProgress && (syncProgress.status === 'running' || syncProgress.status === 'completed' || syncProgress.status === 'error') && (
            <div className={`p-6 rounded-[2rem] border space-y-3 transition-all ${
              syncProgress.status === 'error' ? 'bg-red-50 border-red-100' : 
              syncProgress.status === 'completed' ? 'bg-blue-50 border-blue-100' : 
              'bg-green-50 border-green-100'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {syncProgress.status === 'running' ? (
                    <Loader2 className="animate-spin text-green-600" size={18} />
                  ) : syncProgress.status === 'error' ? (
                    <AlertCircle className="text-red-600" size={18} />
                  ) : (
                    <CheckCircle2 className="text-blue-600" size={18} />
                  )}
                  <span className={`text-sm font-bold ${
                    syncProgress.status === 'error' ? 'text-red-800' : 
                    syncProgress.status === 'completed' ? 'text-blue-800' : 
                    'text-green-800'
                  }`}>
                    {syncProgress.status === 'running' ? 'Đang đồng bộ sản phẩm...' : 
                     syncProgress.status === 'error' ? 'Lỗi đồng bộ' : 'Đồng bộ hoàn tất'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {syncProgress.total > 0 && (
                    <span className={`text-xs font-bold ${
                      syncProgress.status === 'error' ? 'text-red-600' : 
                      syncProgress.status === 'completed' ? 'text-blue-600' : 
                      'text-green-600'
                    }`}>
                      {Math.round((syncProgress.current / syncProgress.total) * 100)}%
                    </span>
                  )}
                  {(syncProgress.status === 'completed' || syncProgress.status === 'error') && (
                    <button 
                      onClick={() => setSyncProgress(null)}
                      className="p-1 hover:bg-black/5 rounded-lg transition-colors"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
              
              {syncProgress.total > 0 && (
                <div className={`h-3 rounded-full overflow-hidden ${
                  syncProgress.status === 'error' ? 'bg-red-100' : 
                  syncProgress.status === 'completed' ? 'bg-blue-100' : 
                  'bg-green-100'
                }`}>
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
                    className={`h-full transition-all duration-500 ${
                      syncProgress.status === 'error' ? 'bg-red-500' : 
                      syncProgress.status === 'completed' ? 'bg-blue-500' : 
                      'bg-green-500'
                    }`}
                  />
                </div>
              )}

              <div className={`flex justify-between text-[10px] font-bold uppercase tracking-wider ${
                syncProgress.status === 'error' ? 'text-red-600' : 
                syncProgress.status === 'completed' ? 'text-blue-600' : 
                'text-green-600'
              }`}>
                <span>{syncProgress.message}</span>
                {syncProgress.total > 0 && (
                  <span>{syncProgress.current} / {syncProgress.total} sản phẩm</span>
                )}
              </div>
            </div>
          )}

          {preview?.sheets?.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-100 scrollbar-hide">
              {preview.sheets.map((s: any) => (
                <button 
                  key={s.name}
                  onClick={() => setActiveSheetTab(s.name)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeSheetTab === s.name ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}

          {currentSheetData && (
            <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${mapping[activeSheetTab]?.is_active ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></div>
                  <div>
                    <p className="text-xs font-bold text-indigo-900">Đồng bộ sheet "{activeSheetTab}"</p>
                    <p className="text-[10px] text-indigo-600">Bật để hệ thống đọc dữ liệu từ sheet này</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleSheetToggle(activeSheetTab)}
                  className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${mapping[activeSheetTab]?.is_active ? 'bg-green-600 text-white shadow-md shadow-green-100' : 'bg-slate-200 text-slate-500'}`}
                >
                  {mapping[activeSheetTab]?.is_active ? 'Đang bật' : 'Đang tắt'}
                </button>
              </div>

              {mapping[activeSheetTab]?.is_active && (
                <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                  <h4 className="text-sm font-bold text-amber-800 mb-3 flex items-center gap-2">
                    <Settings size={16} /> Cấu hình Mapping Cột
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {fields.map(field => (
                      <div key={field.key}>
                        <label className="block text-[10px] font-bold text-amber-700 uppercase mb-1">{field.label}</label>
                        <select 
                          value={mapping[activeSheetTab]?.mapping?.[field.key] || ''}
                          onChange={(e) => handleFieldMapping(activeSheetTab, field.key, e.target.value)}
                          className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                        >
                          <option value="">-- Không chọn --</option>
                          {columns.map(col => (
                            <option key={col} value={col}>{currentSheetData.headers[col]}</option>
                          ))}
                        </select>
                        {field.key === 'category_name' && (
                          <div className="mt-2">
                            <label className="block text-[8px] font-bold text-slate-500 uppercase mb-1">Hoặc chọn danh mục cố định</label>
                            <select 
                              value={mapping[activeSheetTab]?.mapping?.fixed_category_id || ''}
                              onChange={(e) => handleFieldMapping(activeSheetTab, 'fixed_category_id', e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-[10px] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            >
                              <option value="">-- Theo cột danh mục --</option>
                              {categories.map((cat: any) => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    ))}
                    
                    <div className="col-span-1 md:col-span-2 border-t border-amber-100 pt-4 mt-2">
                      <label className="block text-[10px] font-bold text-amber-700 uppercase mb-2">Cấu hình Size (Dải cột)</label>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <label className="block text-[8px] font-bold text-slate-500 uppercase mb-1">Từ cột</label>
                          <select 
                            value={mapping[activeSheetTab]?.mapping?.sizes_start || ''}
                            onChange={(e) => handleFieldMapping(activeSheetTab, 'sizes_start', e.target.value)}
                            className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                          >
                            <option value="">-- Không chọn --</option>
                            {columns.map(col => (
                              <option key={col} value={col}>{currentSheetData.headers[col]}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex-1">
                          <label className="block text-[8px] font-bold text-slate-500 uppercase mb-1">Đến cột</label>
                          <select 
                            value={mapping[activeSheetTab]?.mapping?.sizes_end || ''}
                            onChange={(e) => handleFieldMapping(activeSheetTab, 'sizes_end', e.target.value)}
                            className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                          >
                            <option value="">-- Không chọn --</option>
                            {columns.map(col => (
                              <option key={col} value={col}>{currentSheetData.headers[col]}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <p className="text-[10px] text-amber-600 mt-2 italic">* Hệ thống sẽ lấy dữ liệu từ dải cột này và ghép lại thành thông tin Size</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Xem trước dữ liệu: {activeSheetTab}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50">
                        {columns.map(col => (
                          <th key={col} className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100 whitespace-nowrap">
                            {currentSheetData.headers[col]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {currentSheetData.preview.slice(1, 6).map((row: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                          {columns.map(col => (
                            <td key={col} className="px-4 py-2 text-xs text-slate-600 border-b border-slate-50 truncate max-w-[150px]">
                              {row[col]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-400'}`}>
                <Clock size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Tự động cập nhật hàng ngày</p>
                <p className="text-xs text-slate-500">Hệ thống sẽ tự động đồng bộ vào 23:59 mỗi ngày</p>
              </div>
            </div>
            <button 
              onClick={() => setIsActive(!isActive)}
              className={`w-12 h-6 rounded-full transition-all relative ${isActive ? 'bg-green-500' : 'bg-slate-300'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isActive ? 'right-1' : 'left-1'}`} />
            </button>
          </div>

          {lastSync && (
            <p className="text-center text-[10px] font-medium text-slate-400">
              Lần đồng bộ cuối: {new Date(lastSync).toLocaleString('vi-VN')}
            </p>
          )}
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button 
            onClick={onSave}
            disabled={fetchLoading || saveLoading || syncLoading}
            className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 flex items-center justify-center gap-2"
          >
            {saveLoading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
            Lưu cấu hình
          </button>
          <button 
            onClick={onSync}
            disabled={fetchLoading || saveLoading || syncLoading || !url}
            className="flex-1 py-4 bg-green-600 text-white rounded-2xl font-bold hover:bg-green-700 transition-all shadow-lg shadow-green-200 flex items-center justify-center gap-2"
          >
            {syncLoading ? <Loader2 className="animate-spin" size={20} /> : <RefreshCw size={20} />}
            Đồng bộ ngay
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const AdminProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState<number | null>(null);
  const [brandToDelete, setBrandToDelete] = useState<number | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<number | null>(null);
  const [deleteContext, setDeleteContext] = useState<'product' | 'category' | 'brand'>('product');
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [newCategory, setNewCategory] = useState({ name: '', alias: '', description: '' });
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [newBrand, setNewBrand] = useState({ name: '', brand_code: '', alias: '', description: '', logo_url: '' });
  const [isEditingBrand, setIsEditingBrand] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [selectedBrandIds, setSelectedBrandIds] = useState<number[]>([]);
  const [deleteType, setDeleteType] = useState<'single' | 'bulk'>('single');

  const [productActiveTab, setProductActiveTab] = useState<'products' | 'categories' | 'brands'>('products');

  const [newProduct, setNewProduct] = useState({ 
    product_code: '',
    name: '', 
    alias: '',
    description: '', 
    price: '', 
    cost_price: '',
    market_price: '', 
    category_id: '' as string | number,
    brand_id: '' as string | number,
    warehouse_id: '' as string | number,
    stock_quantity: '',
    images: [] as string[],
    sizes: '',
    is_active: 1,
    is_vat: 0
  });
  const [imageInput, setImageInput] = useState('');
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiImageUrl, setAiImageUrl] = useState('');
  const [aiImagePreview, setAiImagePreview] = useState<string | null>(null);
  const [aiStep, setAiStep] = useState<'input' | 'result'>('input');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterBrand, setFilterBrand] = useState<string>('all');

  // Bulk AI Edit States
  const [showBulkAiEditModal, setShowBulkAiEditModal] = useState(false);
  const [selectedProductsForAi, setSelectedProductsForAi] = useState<Product[]>([]);
  const [bulkAiResults, setBulkAiResults] = useState<any[]>([]);
  const [bulkAiProgress, setBulkAiProgress] = useState(0);
  const [currentAiEditingIndex, setCurrentAiEditingIndex] = useState(-1);
  const [isBulkAiRunning, setIsBulkAiRunning] = useState(false);
  const [bulkAiMode, setBulkAiMode] = useState<'single' | 'multiple'>('multiple');
  const [bulkAiSearchTerm, setBulkAiSearchTerm] = useState('');
  const [bulkAiFilterCategory, setBulkAiFilterCategory] = useState('all');
  const [bulkAiFilterBrand, setBulkAiFilterBrand] = useState('all');

  // GSheet Sync States
  const [showGSheetSyncModal, setShowGSheetSyncModal] = useState(false);
  const [gsheetUrl, setGsheetUrl] = useState('');
  const [bulkImportLoading, setBulkImportLoading] = useState(false);
  const [gsheetSyncConfig, setGsheetSyncConfig] = useState<any>(null);
  const [gsheetPreview, setGsheetPreview] = useState<any>(null);
  const [gsheetMapping, setGsheetMapping] = useState<any>({});
  const [gsheetIsActive, setGsheetIsActive] = useState(true);
  const [gsheetFetchLoading, setGsheetFetchLoading] = useState(false);
  const [gsheetSaveLoading, setGsheetSaveLoading] = useState(false);
  const [gsheetSyncLoading, setGsheetSyncLoading] = useState(false);
  const [gsheetSyncProgress, setGsheetSyncProgress] = useState<any>(null);
  const [gsheetWarehouseId, setGsheetWarehouseId] = useState<string | number>('');

  const [aiResult, setAiResult] = useState({
    name: '',
    description: '',
    price: '',
    cost_price: '',
    market_price: '',
    stock_quantity: '',
    images: [] as string[],
    brand_name: '',
    sizes: ''
  });
  const [aiSearchLoading, setAiSearchLoading] = useState(false);
  const [isAiEditing, setIsAiEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [showDuplicateConfirmModal, setShowDuplicateConfirmModal] = useState(false);
  const [duplicateProduct, setDuplicateProduct] = useState<Product | null>(null);
  const [pendingNewProduct, setPendingNewProduct] = useState<any>(null);

  // Bulk AI Add States
  const [showBulkAIAddModal, setShowBulkAIAddModal] = useState(false);
  const [bulkAIImages, setBulkAIImages] = useState<File[]>([]);
  const [bulkAIResults, setBulkAIResults] = useState<any[]>([]);
  const [bulkAILoading, setBulkAILoading] = useState(false);
  const [bulkAIProgress, setBulkAIProgress] = useState(0);

  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [isUploadingToMedia, setIsUploadingToMedia] = useState(false);
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoGenerationStatus, setVideoGenerationStatus] = useState('');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showDuplicateCheckModal, setShowDuplicateCheckModal] = useState(false);
  const [duplicateGroups, setDuplicateGroups] = useState<{ [key: string]: Product[] }>({});
  const [duplicateCheckType, setDuplicateCheckType] = useState<'name' | 'code'>('name');

  const handleGenerateVideo = async () => {
    if (!newProduct.name || newProduct.images.length === 0) {
      setNotification({ message: "Vui lòng nhập tên sản phẩm và thêm ít nhất 1 hình ảnh.", type: 'error' });
      return;
    }

    // Check for API key
    if (typeof (window as any).aistudio !== 'undefined') {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      if (!hasKey) {
        const confirmKey = window.confirm("Chức năng Video AI yêu cầu API Key trả phí từ Google Cloud. Bạn có muốn chọn API Key ngay bây giờ không? (Xem hướng dẫn tại ai.google.dev/gemini-api/docs/billing)");
        if (confirmKey) {
          await (window as any).aistudio.openSelectKey();
        } else {
          return;
        }
      }
    }

    setIsGeneratingVideo(true);
    setVideoGenerationStatus('Đang khởi tạo tiến trình tạo video...');
    setGeneratedVideoUrl(null);
    setShowVideoModal(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Use the first image as the starting frame
      const firstImage = newProduct.images[0];
      let imageBytes = '';
      let mimeType = 'image/png';

      setVideoGenerationStatus('Đang xử lý hình ảnh sản phẩm...');
      
      // Fetch and convert image to base64
      try {
        const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(firstImage)}`;
        const imgRes = await fetch(proxyUrl);
        const blob = await imgRes.blob();
        mimeType = blob.type;
        const reader = new FileReader();
        imageBytes = await new Promise((resolve) => {
          reader.onloadend = () => {
            const base64 = (reader.result as string).split(',')[1];
            resolve(base64);
          };
          reader.readAsDataURL(blob);
        });
      } catch (err) {
        console.error("Error processing image for video:", err);
        setVideoGenerationStatus('Lỗi khi xử lý hình ảnh. Đang thử tạo video chỉ bằng văn bản...');
      }

      setVideoGenerationStatus('Đang gửi yêu cầu tới Gemini Veo AI (có thể mất vài phút)...');

      const videoConfig: any = {
        model: 'veo-3.1-lite-generate-preview',
        prompt: `A high-quality cinematic product showcase video for: ${newProduct.name}. ${stripHtml(newProduct.description).substring(0, 200)}. The video should be professional, well-lit, and highlight the product features.`,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      };

      if (imageBytes) {
        videoConfig.image = {
          imageBytes: imageBytes,
          mimeType: mimeType
        };
      }

      let operation = await ai.models.generateVideos(videoConfig);

      // Poll for completion
      const startTime = Date.now();
      const timeout = 10 * 60 * 1000; // 10 minutes timeout

      while (!operation.done) {
        if (Date.now() - startTime > timeout) {
          throw new Error("Quá thời gian chờ tạo video (10 phút).");
        }

        const elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
        setVideoGenerationStatus(`Đang tạo video... (${elapsedSeconds}s). Vui lòng không đóng cửa sổ này.`);
        
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) {
        throw new Error("Không nhận được link tải video.");
      }

      setVideoGenerationStatus('Đang tải video về...');
      
      const videoRes = await fetch(downloadLink, {
        method: 'GET',
        headers: {
          'x-goog-api-key': process.env.GEMINI_API_KEY || '',
        },
      });

      if (!videoRes.ok) {
        throw new Error(`Lỗi khi tải video: ${videoRes.statusText}`);
      }

      const videoBlob = await videoRes.blob();
      const videoUrl = URL.createObjectURL(videoBlob);
      setGeneratedVideoUrl(videoUrl);
      setVideoGenerationStatus('Tạo video thành công! Đang lưu vào hệ thống...');

      // Upload to media library for persistence
      let finalVideoUrl = downloadLink;
      try {
        const formData = new FormData();
        const videoFile = new File([videoBlob], `${newProduct.name || 'product'}-video.mp4`, { type: 'video/mp4' });
        formData.append('files', videoFile);
        
        const uploadRes = await apiFetch('/api/media/upload', {
          method: 'POST',
          body: formData
        });
        
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          if (uploadData && uploadData[0] && uploadData[0].url) {
            finalVideoUrl = uploadData[0].url;
            console.log("Video uploaded to media library:", finalVideoUrl);
          }
        }
      } catch (uploadErr) {
        console.error("Error uploading video to media:", uploadErr);
        // Fallback to downloadLink if upload fails
      }

      // Save to database
      try {
        const videoCode = `VID-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        const fileSize = `${(videoBlob.size / (1024 * 1024)).toFixed(2)} MB`;
        
        await apiFetch('/api/product-videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            product_id: isEditing ? selectedProduct?.id : null,
            video_url: finalVideoUrl,
            video_code: videoCode,
            file_size: fileSize,
            resolution: '720p (16:9)'
          })
        });
      } catch (dbErr) {
        console.error("Error saving video to database:", dbErr);
      }

    } catch (err: any) {
      console.error("Video Generation Error:", err);
      let errorMessage = "Không thể tạo video bằng AI.";
      if (err.message?.includes("Requested entity was not found")) {
        errorMessage = "API Key không hợp lệ hoặc không có quyền truy cập model Veo. Vui lòng kiểm tra lại cấu hình Billing.";
      } else if (err.message) {
        errorMessage = `Lỗi: ${err.message}`;
      }
      setVideoGenerationStatus(errorMessage);
      setNotification({ message: errorMessage, type: 'error' });
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const fetchGSheetConfig = async () => {
    try {
      const res = await apiFetch('/api/gsheet/config');
      const data = await res.json();
      if (data) {
        setGsheetSyncConfig(data);
        setGsheetUrl(data.url);
        setGsheetMapping(typeof data.mapping === 'string' ? JSON.parse(data.mapping) : data.mapping);
        setGsheetIsActive(!!data.is_active);
        setGsheetWarehouseId(data.warehouse_id || '');
      }
    } catch (err) {
      console.error("Failed to fetch GSheet config", err);
    }
  };

  const fetchGSheetPreview = async () => {
    if (!gsheetUrl) return;
    setGsheetFetchLoading(true);
    try {
      const res = await apiFetch(`/api/gsheet/preview?url=${encodeURIComponent(gsheetUrl)}`);
      const data = await res.json();
      if (res.ok) {
        setGsheetPreview(data);
        // Initialize mapping for new sheets if they don't exist
        const newMapping = { ...gsheetMapping };
        data.sheets.forEach((s: any) => {
          if (!newMapping[s.name]) {
            newMapping[s.name] = { is_active: false, mapping: {} };
          }
        });
        setGsheetMapping(newMapping);
      } else {
        setNotification({ message: data.error || "Lỗi khi đọc file", type: 'error' });
      }
    } catch (err) {
      setNotification({ message: "Lỗi kết nối server", type: 'error' });
    } finally {
      setGsheetFetchLoading(false);
    }
  };

  const saveGSheetConfig = async () => {
    if (!gsheetUrl || Object.keys(gsheetMapping).length === 0) {
      setNotification({ message: "Vui lòng nhập URL và cấu hình mapping", type: 'error' });
      return;
    }
    setGsheetSaveLoading(true);
    try {
      const res = await apiFetch('/api/gsheet/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: gsheetUrl,
          mapping: gsheetMapping,
          is_active: gsheetIsActive,
          warehouse_id: gsheetWarehouseId || null
        })
      });
      if (res.ok) {
        setNotification({ message: "Đã lưu cấu hình đồng bộ", type: 'success' });
        fetchGSheetConfig();
      } else {
        const data = await res.json();
        setNotification({ message: data.error || "Lỗi khi lưu cấu hình", type: 'error' });
      }
    } catch (err) {
      setNotification({ message: "Lỗi kết nối server", type: 'error' });
    } finally {
      setGsheetSaveLoading(false);
    }
  };

  const handleManualSync = async () => {
    if (gsheetSyncLoading) return;
    setGsheetSyncLoading(true);
    setGsheetSyncProgress({ total: 0, current: 0, status: 'running', message: 'Đang khởi tạo...' });
    
    let pollInterval: any;

    const startPolling = () => {
      pollInterval = setInterval(async () => {
        try {
          const res = await apiFetch('/api/gsheet/sync-progress');
          if (res.ok) {
            const progress = await res.json();
            setGsheetSyncProgress(progress);
            if (progress.status === 'completed' || progress.status === 'error') {
              clearInterval(pollInterval);
              if (progress.status === 'completed') {
                setNotification({ 
                  message: progress.total > 0 ? "Đồng bộ thành công" : (progress.message || "Không có dữ liệu mới"), 
                  type: progress.total > 0 ? 'success' : 'info' 
                });
                if (progress.total > 0) fetchProducts();
                fetchGSheetConfig();
              } else {
                setNotification({ message: progress.message || "Đồng bộ thất bại", type: 'error' });
              }
              setGsheetSyncLoading(false);
            }
          }
        } catch (err) {
          console.error("Polling error:", err);
        }
      }, 1000);
    };

    try {
      const res = await apiFetch('/api/gsheet/sync', { method: 'POST' });
      if (res.ok) {
        startPolling();
      } else {
        const data = await res.json();
        setNotification({ message: data.error || "Đồng bộ thất bại", type: 'error' });
        setGsheetSyncLoading(false);
        setGsheetSyncProgress(null);
      }
    } catch (err) {
      setNotification({ message: "Lỗi kết nối server", type: 'error' });
      setGsheetSyncLoading(false);
      setGsheetSyncProgress(null);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchBrands();
    fetchWarehouses();
    fetchMedia();
    fetchGSheetConfig();
  }, []);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const fetchMedia = async () => {
    try {
      const res = await apiFetch('/api/media');
      const data = await res.json();
      if (res.ok) {
        setMediaList(data);
      }
    } catch (err) {
      console.error('Fetch media error:', err);
    }
  };

  const handleUploadToMedia = async (files: FileList) => {
    setIsUploadingToMedia(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }

    try {
      const res = await apiFetch('/api/media/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        // data is now an array of results
        const newUrls = data.filter((item: any) => item.url).map((item: any) => item.url);
        if (newUrls.length > 0) {
          setNewProduct(prev => ({
            ...prev,
            images: [...prev.images, ...newUrls]
          }));
        }
        
        // Add all successfully uploaded items to media list
        const successfulUploads = data.filter((item: any) => !item.error);
        setMediaList(prev => [...prev, ...successfulUploads]);
        
        // Check for any errors
        const errors = data.filter((item: any) => item.error);
        if (errors.length > 0) {
          alert(`Đã tải lên ${successfulUploads.length} file. Có ${errors.length} file lỗi.`);
        }
      } else {
        alert(data.error || 'Upload failed');
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      alert("Lỗi upload: " + (err.message || "Lỗi không xác định"));
    } finally {
      setIsUploadingToMedia(false);
    }
  };

  const importImageToMedia = async (url: string) => {
    if (!url) return null;
    
    // If already a local media URL, don't re-import
    if (url.includes(window.location.host) || url.startsWith('/uploads/') || url.startsWith('http') === false) {
      return url;
    }

    // Check if URL is already in mediaList (as source_url)
    const existing = Array.isArray(mediaList) ? mediaList.find(m => m.source_url === url || m.url === url) : null;
    if (existing) return existing.url;

    try {
      // Handle data URLs or Blobs by uploading them as files
      if (url.startsWith('data:') || url.startsWith('blob:')) {
        const response = await fetch(url);
        const blob = await response.blob();
        const file = new File([blob], `imported-image-${Date.now()}.${blob.type.split('/')[1] || 'png'}`, { type: blob.type });
        
        const formData = new FormData();
        formData.append('files', file);
        
        const res = await apiFetch('/api/media/upload', {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data) && data[0]?.url) {
          setMediaList(prev => [...prev, data[0]]);
          return data[0].url;
        } else {
          throw new Error(data.error || (Array.isArray(data) && data[0]?.error) || "Lỗi upload file");
        }
      }

      let absoluteUrl = url;
      if (url.startsWith('/')) {
        absoluteUrl = window.location.origin + url;
      } else if (url.startsWith('//')) {
        absoluteUrl = window.location.protocol + url;
      }

      const res = await apiFetch('/api/media/import-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: absoluteUrl })
      });
      const data = await res.json();
      if (res.ok) {
        setMediaList(prev => [...prev, data]);
        return data.url;
      } else {
        throw new Error(data.error || "Lỗi import URL");
      }
    } catch (err: any) {
      console.error("Import image error:", err);
      throw err;
    }
  };

  const handleOptimizeAllImages = async () => {
    if (!newProduct.images || newProduct.images.length === 0) return;
    
    setIsAiEditing(true);
    try {
      let optimizedImages = [...new Set(newProduct.images)];
      let changed = false;
      
      for (let i = 0; i < optimizedImages.length; i++) {
        const img = optimizedImages[i];
        const isExternal = (img.startsWith('http') || img.startsWith('//')) && 
                          !img.includes(window.location.host) && 
                          !img.includes('yuushopvn.com') && 
                          !img.includes('/uploads/');
        
        const mediaItem = Array.isArray(mediaList) ? mediaList.find(m => m.url === img || m.source_url === img) : null;
        const isWebp = img.toLowerCase().endsWith('.webp');
        const isLocal = img.startsWith('/') || img.includes(window.location.host) || img.includes('yuushopvn.com') || img.includes('/uploads/');
        const isOptimized = !!mediaItem || (isWebp && isLocal);

        if (isExternal && !isOptimized) {
          const newUrl = await importImageToMedia(img);
          if (newUrl) {
            optimizedImages[i] = newUrl;
            changed = true;
          }
        }
      }
      
      // Final deduplication
      optimizedImages = [...new Set(optimizedImages)];

      if (changed || optimizedImages.length !== newProduct.images.length) {
        setNewProduct(prev => ({
          ...prev,
          images: optimizedImages
        }));
      }
    } catch (err) {
      console.error("Optimize all images error:", err);
    } finally {
      setIsAiEditing(false);
    }
  };

  const handleImportToMedia = async (url: string, idx: number) => {
    try {
      const newUrl = await importImageToMedia(url);
      if (newUrl) {
        setNewProduct(prev => {
          const newImages = [...prev.images];
          newImages[idx] = newUrl;
          // Deduplicate to prevent issues if same URL was already present
          const uniqueImages = [...new Set(newImages)];
          return { ...prev, images: uniqueImages };
        });
        // Success feedback could be added here if needed
      } else {
        alert("Không thể tối ưu ảnh này. Vui lòng kiểm tra cấu hình FTP.");
      }
    } catch (err: any) {
      console.error('Import error:', err);
      alert("Lỗi tối ưu ảnh: " + (err.message || "Lỗi không xác định"));
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await apiFetch('/api/products?all=true');
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      // If the entire response is truncated, we might need to handle it here
      // But usually it's individual fields that are broken
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await apiFetch('/api/product-categories');
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories');
    }
  };

  const fetchBrands = async () => {
    try {
      const res = await apiFetch('/api/brands');
      const data = await res.json();
      setBrands(data);
    } catch (err) {
      console.error('Failed to fetch brands');
    }
  };

  const fetchWarehouses = async () => {
    try {
      const res = await apiFetch('/api/warehouses');
      const data = await res.json();
      setWarehouses(data);
    } catch (err) {
      console.error('Failed to fetch warehouses');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = isEditingCategory && selectedCategory ? `/api/product-categories/${selectedCategory.id}` : '/api/product-categories';
      const method = isEditingCategory ? 'PUT' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCategory)
      });
      if (res.ok) {
        fetchCategories();
        setNewCategory({ name: '', alias: '', description: '' });
        setIsEditingCategory(false);
        setSelectedCategory(null);
        setShowCategoryModal(false);
        setNotification({ message: 'Lưu danh mục thành công!', type: 'success' });
      } else {
        const errData = await res.json();
        setNotification({ message: `Lỗi khi lưu danh mục: ${errData.error || 'Vui lòng thử lại sau.'}`, type: 'error' });
      }
    } catch (err) {
      console.error('Failed to save category');
      setNotification({ message: 'Lỗi kết nối khi lưu danh mục.', type: 'error' });
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      const res = await apiFetch(`/api/product-categories/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchCategories();
        setNotification({ message: 'Xóa danh mục thành công!', type: 'success' });
      } else {
        const errData = await res.json();
        setNotification({ message: `Lỗi khi xóa danh mục: ${errData.error || 'Vui lòng thử lại sau.'}`, type: 'error' });
      }
    } catch (err) {
      console.error('Failed to delete category');
      setNotification({ message: 'Lỗi kết nối khi xóa danh mục.', type: 'error' });
    }
  };

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = isEditingBrand && selectedBrand ? `/api/brands/${selectedBrand.id}` : '/api/brands';
      const method = isEditingBrand ? 'PUT' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBrand)
      });
      
      if (res.ok) {
        fetchBrands();
        setNewBrand({ name: '', brand_code: '', alias: '', description: '', logo_url: '' });
        setIsEditingBrand(false);
        setSelectedBrand(null);
        setShowBrandModal(false);
        setNotification({ 
          message: isEditingBrand ? 'Cập nhật thương hiệu thành công!' : 'Thêm thương hiệu mới thành công!', 
          type: 'success' 
        });
      } else {
        const errData = await res.json();
        setNotification({ 
          message: `Lỗi khi ${isEditingBrand ? 'cập nhật' : 'thêm'} thương hiệu: ${errData.error || 'Vui lòng thử lại sau.'}`, 
          type: 'error' 
        });
      }
    } catch (err) {
      console.error('Failed to save brand', err);
      setNotification({ message: 'Lỗi kết nối khi lưu thương hiệu.', type: 'error' });
    }
  };

  const handleDeleteBrand = async (id: number) => {
    try {
      const res = await apiFetch(`/api/brands/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchBrands();
        setSelectedBrandIds(prev => prev.filter(bid => bid !== id));
        setNotification({ message: 'Xóa thương hiệu thành công!', type: 'success' });
      } else {
        const errData = await res.json();
        setNotification({ 
          message: `Lỗi khi xóa thương hiệu: ${errData.error || 'Vui lòng thử lại sau.'}\nCó thể thương hiệu này đang được sử dụng cho một số sản phẩm.`, 
          type: 'error' 
        });
      }
    } catch (err) {
      console.error('Failed to delete brand', err);
      setNotification({ message: 'Lỗi kết nối khi xóa thương hiệu.', type: 'error' });
    }
  };

  const handleBulkDeleteBrands = async () => {
    if (selectedBrandIds.length === 0) return;

    try {
      const res = await apiFetch('/api/brands/bulk', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedBrandIds })
      });
      
      const data = await res.json();
      if (res.ok) {
        fetchBrands();
        setSelectedBrandIds([]);
        setNotification({ 
          message: `Đã xóa thành công ${data.success} thương hiệu.${data.failed > 0 ? ` ${data.failed} thương hiệu đang được sử dụng.` : ''}`, 
          type: data.failed > 0 ? 'error' : 'success' 
        });
      } else {
        setNotification({ message: `Lỗi khi xóa hàng loạt: ${data.error || 'Vui lòng thử lại sau.'}`, type: 'error' });
      }
    } catch (err) {
      console.error('Failed to delete brands bulk', err);
      setNotification({ message: 'Lỗi kết nối khi xóa hàng loạt thương hiệu.', type: 'error' });
    }
  };

  const parseNumber = (val: string | number) => {
    if (!val && val !== 0) return '';
    let str = val.toString().trim().replace(/\s/g, '');
    
    // If it's just digits, return it
    if (/^\d+$/.test(str)) return str;

    // Normalize: replace commas with dots
    const normalized = str.replace(/,/g, '.');
    
    // Find the last dot
    const lastDotIndex = normalized.lastIndexOf('.');
    if (lastDotIndex !== -1) {
      const afterDot = normalized.substring(lastDotIndex + 1);
      // If there are 1 or 2 digits after the last dot, it's a decimal
      if (/^\d{1,2}$/.test(afterDot)) {
        const integerPart = normalized.substring(0, lastDotIndex);
        return integerPart.replace(/\./g, '');
      }
    }
    
    // Fallback: just remove everything that's not a digit
    return str.replace(/\D/g, '');
  };

  const formatNumber = (val: string | number) => {
    if (!val && val !== 0) return '';
    // Use parseNumber to get only the integer part correctly
    const cleanNumStr = parseNumber(val);
    return cleanNumStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      const url = isEditing && selectedProduct ? `/api/products/${selectedProduct.id}` : '/api/products';
      const method = isEditing && selectedProduct ? 'PUT' : 'POST';
      
      console.log(`[Debug] Saving product: ${method} ${url}`, newProduct);
      
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newProduct,
          price: Number(parseNumber(newProduct.price)) || 0,
          cost_price: Number(parseNumber(newProduct.cost_price)) || 0,
          market_price: Number(parseNumber(newProduct.market_price)) || 0,
          category_id: newProduct.category_id || null,
          brand_id: newProduct.brand_id || null,
          warehouse_id: newProduct.warehouse_id || null,
          images: JSON.stringify([...new Set(newProduct.images)]),
          stock_quantity: Number(parseNumber(newProduct.stock_quantity)) || 0,
          sizes: newProduct.sizes || '',
          is_active: newProduct.is_active,
          is_vat: newProduct.is_vat
        })
      });
      if (res.ok) {
        fetchProducts();
        setShowModal(false);
        setIsEditing(false);
        setSelectedProduct(null);
        setNewProduct({ 
          product_code: '',
          name: '', 
          alias: '',
          description: '', 
          price: '', 
          cost_price: '',
          market_price: '', 
          category_id: '',
          brand_id: '',
          warehouse_id: '',
          stock_quantity: '',
          images: [],
          sizes: '',
          is_active: 1,
          is_vat: 0
        });
        setNotification({ 
          message: isEditing ? 'Cập nhật sản phẩm thành công!' : 'Đăng sản phẩm thành công!', 
          type: 'success' 
        });
      } else {
        const errData = await safeResJson(res);
        setNotification({ 
          message: `Lỗi khi ${isEditing ? 'cập nhật' : 'đăng'} sản phẩm: ${errData.error || 'Vui lòng thử lại sau.'}`, 
          type: 'error' 
        });
      }
    } catch (err: any) {
      console.error('Failed to save product:', err);
      setNotification({ message: `Lỗi kết nối khi lưu sản phẩm: ${err.message || ''}`, type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      const res = await apiFetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchProducts();
        setSelectedProductIds(prev => prev.filter(pId => pId !== id));
        setNotification({ message: 'Xóa sản phẩm thành công!', type: 'success' });
      } else {
        const errData = await res.json();
        setNotification({ message: `Lỗi khi xóa sản phẩm: ${errData.error || 'Vui lòng thử lại sau.'}`, type: 'error' });
      }
    } catch (err) {
      console.error('Failed to delete product');
      setNotification({ message: 'Lỗi kết nối khi xóa sản phẩm.', type: 'error' });
    }
  };

  const handleBulkDeleteProducts = async () => {
    if (selectedProductIds.length === 0) return;
    try {
      const res = await apiFetch('/api/products/bulk', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedProductIds })
      });
      if (res.ok) {
        fetchProducts();
        setSelectedProductIds([]);
        setShowConfirmModal(false);
        setNotification({ message: `Đã xóa thành công ${selectedProductIds.length} sản phẩm.`, type: 'success' });
      } else {
        const errData = await res.json();
        setNotification({ message: `Lỗi khi xóa hàng loạt: ${errData.error || 'Vui lòng thử lại sau.'}`, type: 'error' });
      }
    } catch (err) {
      console.error('Failed to delete products bulk');
      setNotification({ message: 'Lỗi kết nối khi xóa hàng loạt sản phẩm.', type: 'error' });
    }
  };

  const handleCheckDuplicates = (type: 'name' | 'code') => {
    setDuplicateCheckType(type);
    const groups: { [key: string]: Product[] } = {};
    
    products.forEach(p => {
      const key = type === 'name' 
        ? p.name.trim().toLowerCase() 
        : (p.product_code?.trim().toLowerCase() || '');
      
      if (!key && type === 'code') return;
      
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(p);
    });

    const onlyDuplicates: { [key: string]: Product[] } = {};
    Object.keys(groups).forEach(key => {
      if (groups[key].length > 1) {
        onlyDuplicates[key] = groups[key];
      }
    });

    setDuplicateGroups(onlyDuplicates);
    setShowDuplicateCheckModal(true);
  };

  const handleEditClick = (product: Product) => {
    setSelectedProduct(product);
    let productImages: string[] = [];
    try {
      productImages = safeJsonParse(product.images);
    } catch (e) {
      productImages = [];
    }
    setNewProduct({
      product_code: product.product_code || '',
      name: product.name,
      alias: product.alias || '',
      description: product.description || '',
      price: product.price.toString(),
      cost_price: (product.cost_price || 0).toString(),
      market_price: (product.market_price || 0).toString(),
      category_id: product.category_id || '',
      brand_id: product.brand_id || '',
      warehouse_id: product.warehouse_id || '',
      stock_quantity: product.stock_quantity.toString(),
      images: productImages,
      sizes: product.sizes || '',
      is_active: product.is_active,
      is_vat: product.is_vat || 0
    });
    setIsEditing(true);
    setShowModal(true);
  };

  const extractProductInfoFromImage = async (imageSource: { url?: string, preview?: string }) => {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Gemini API key is not configured in the environment.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = "gemini-3-flash-preview";

    let imagePart: any;

    if (imageSource.preview) {
      const base64Data = imageSource.preview.split(",")[1] || imageSource.preview;
      const mimeType = imageSource.preview.split(";")[0].split(":")[1] || "image/jpeg";
      imagePart = {
        inlineData: {
          data: base64Data,
          mimeType: mimeType
        }
      };
    } else if (imageSource.url) {
      const res = await apiFetch('/api/proxy-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: imageSource.url })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to fetch image from URL");
      }
      const proxyData = await res.json();
      imagePart = {
        inlineData: {
          data: proxyData.data,
          mimeType: proxyData.mimeType
        }
      };
    } else {
      throw new Error("No image source provided");
    }

    const prompt = `Hãy trích xuất thông tin sản phẩm từ hình ảnh này. 
    Trả về kết quả dưới dạng JSON với các trường:
    - name: Tên sản phẩm (chuỗi)
    - brand_name: Tên thương hiệu sản phẩm (chuỗi)
    - description: Mô tả chi tiết sản phẩm bằng tiếng Việt, hỗ trợ Markdown (chuỗi)
    - price: Giá bán hiện tại (số, VND)
    - market_price: Giá thị trường hoặc giá gốc nếu có (số, VND)
    - stock_quantity: Số lượng tồn kho nếu có đề cập, nếu không mặc định là 10 (số)
    - sizes: Các size có sẵn (chuỗi)
    
    Lưu ý: Nếu không tìm thấy giá, hãy để là 0. Tên sản phẩm nên ngắn gọn và súc tích.`;

    const result = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { text: prompt },
          imagePart
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            brand_name: { type: Type.STRING },
            description: { type: Type.STRING },
            price: { type: Type.NUMBER },
            market_price: { type: Type.NUMBER },
            stock_quantity: { type: Type.NUMBER },
            sizes: { type: Type.STRING }
          },
          required: ["name", "description", "price"]
        }
      }
    });

    return safeJsonParse(result.text, {});
  };

  const handleAIExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiImageUrl && !aiImagePreview) return;

    setAiLoading(true);
    try {
      const data = await extractProductInfoFromImage({ url: aiImageUrl, preview: aiImagePreview || undefined });
      
      setAiResult({
        name: data.name || '',
        brand_name: data.brand_name || '',
        description: data.description || '',
        price: (data.price || 0).toString(),
        cost_price: '0',
        market_price: (data.market_price || 0).toString(),
        stock_quantity: (data.stock_quantity || 10).toString(),
        images: [aiImageUrl || aiImagePreview || ''],
        sizes: data.sizes || ''
      });
      setAiStep('result');
    } catch (err: any) {
      console.error("AI Extraction Error:", err);
      alert("Lỗi khi trích xuất thông tin: " + (err.message || "Unknown error"));
    } finally {
      setAiLoading(false);
    }
  };

  const runBulkAIAdd = async () => {
    if (bulkAIImages.length === 0) return;
    setBulkAILoading(true);
    setBulkAIProgress(0);
    setBulkAIResults([]);

    const results = [];
    for (let i = 0; i < bulkAIImages.length; i++) {
      const file = bulkAIImages[i];
      try {
        const reader = new FileReader();
        const preview = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        const data = await extractProductInfoFromImage({ preview });
        results.push({
          success: true,
          data: {
            ...data,
            images: [preview],
            price: data.price?.toString() || '0',
            cost_price: '0',
            market_price: data.market_price?.toString() || '0',
            stock_quantity: data.stock_quantity?.toString() || '10',
          }
        });
      } catch (err: any) {
        results.push({ success: false, error: err.message, fileName: file.name });
      }
      setBulkAIProgress(Math.round(((i + 1) / bulkAIImages.length) * 100));
    }
    setBulkAIResults(results);
    setBulkAILoading(false);
  };

  const saveBulkAIAddResults = async () => {
    setBulkAILoading(true);
    let successCount = 0;
    for (const result of bulkAIResults) {
      if (!result.success) continue;
      
      try {
        // Match brand
        let matchedBrandId: string | number = '';
        if (result.data.brand_name) {
          const matched = brands.find(b => b.name.toLowerCase() === result.data.brand_name.toLowerCase());
          if (matched) matchedBrandId = matched.id;
        }

        // Upload image to media first
        const imageUrl = await importImageToMedia(result.data.images[0]);

        await apiFetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            product_code: '',
            name: result.data.name,
            alias: '',
            description: result.data.description,
            price: Number(result.data.price) || 0,
            cost_price: 0,
            market_price: Number(result.data.market_price) || 0,
            category_id: null,
            brand_id: matchedBrandId || null,
            warehouse_id: null,
            stock_quantity: Number(result.data.stock_quantity) || 10,
            images: JSON.stringify([imageUrl]),
            sizes: result.data.sizes || '',
            is_active: 1,
            is_vat: 0
          })
        });
        successCount++;
      } catch (err) {
        console.error("Error saving bulk product:", err);
      }
    }
    setBulkAILoading(false);
    setShowBulkAIAddModal(false);
    setBulkAIResults([]);
    setBulkAIImages([]);
    fetchProducts();
    setNotification({ message: `Đã thêm thành công ${successCount} sản phẩm!`, type: 'success' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        alert("Hình ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 10MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAiImagePreview(reader.result as string);
        setAiImageUrl('');
      };
      reader.readAsDataURL(file);
    }
  };

  const validateImageUrl = async (url: string): Promise<boolean> => {
    try {
      const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(url)}`;
      let response = await fetch(proxyUrl, { method: 'HEAD' });
      
      // If HEAD is not allowed, try GET but only for a small chunk or just check status
      if (response.status === 405 || response.status === 403) {
        response = await fetch(proxyUrl, { method: 'GET' });
      }
      
      return response.ok;
    } catch (err) {
      return false;
    }
  };

  const handleManualAISearchImages = async () => {
    if (!newProduct.name) return;
    setIsAiSearching(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Tìm 10 URL hình ảnh TRỰC TIẾP (kết thúc bằng .jpg, .png, .webp, .jpeg) và CHẤT LƯỢNG CAO cho sản phẩm: ${newProduct.name}. 
        YÊU CẦU QUAN TRỌNG: 
        1. Chỉ trả về URL hình ảnh thực sự, không trả về URL trang web hoặc trang tìm kiếm.
        2. Ưu tiên các nguồn hình ảnh uy tín, dễ truy cập, không bị chặn hotlinking.
        3. Nếu các trang chính thức (như adidas.com, nike.com) thường xuyên lỗi, hãy tìm ảnh từ các trang bán lẻ uy tín (như Amazon, eBay, Farfetch, ASOS, hoặc các trang TMĐT lớn tại Việt Nam như Shopee, Lazada, Tiki) vì chúng thường có link ảnh ổn định hơn.
        4. Trả về danh sách URL dưới dạng JSON array chuỗi.
        5. Đảm bảo URL là link trực tiếp đến file ảnh và ĐANG HOẠT ĐỘNG.`,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      
      const newImages = safeJsonParse(response.text);
      if (Array.isArray(newImages) && newImages.length > 0) {
        // Filter out obviously non-image URLs
        const filteredImages = newImages.filter(url => 
          typeof url === 'string' && 
          (url.startsWith('http') || url.startsWith('https')) &&
          !url.includes('google.com/search') &&
          !url.includes('bing.com/images') &&
          !url.includes('gstatic.com') &&
          (url.match(/\.(jpg|jpeg|png|webp|gif|avif)($|\?)/i) || url.includes('images.unsplash.com') || url.includes('cloudinary.com'))
        );

        // Validate URLs in parallel
        const validationResults = await Promise.all(
          filteredImages.map(async (url) => ({
            url,
            isValid: await validateImageUrl(url)
          }))
        );

        const validImages = validationResults
          .filter(res => res.isValid)
          .map(res => res.url)
          .slice(0, 5); // Keep top 5 valid ones

        if (validImages.length === 0 && filteredImages.length > 0) {
          // If all failed validation but we have filtered ones, maybe the proxy is having issues
          // or the HEAD request is blocked. Let's fallback to adding them anyway but warn.
          console.warn("All images failed validation, adding top 3 anyway as fallback.");
          setNewProduct(prev => ({
            ...prev,
            images: [...prev.images, ...filteredImages.slice(0, 3).filter(url => !prev.images.includes(url))]
          }));
        } else {
          setNewProduct(prev => ({
            ...prev,
            images: [...prev.images, ...validImages.filter(url => !prev.images.includes(url))]
          }));
        }
      }
    } catch (err) {
      console.error("AI Image Search Error:", err);
      alert("Không thể tìm thêm hình ảnh tự động.");
    } finally {
      setIsAiSearching(false);
    }
  };

  const handleManualAIEdit = async () => {
    if (!newProduct.name) return;
    setIsAiEditing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Tối ưu hóa thông tin sản phẩm sau đây để hấp dẫn hơn cho khách hàng. 
        Tên hiện tại: ${newProduct.name}
        Mô tả hiện tại: ${newProduct.description}
        
        Trả về kết quả dưới dạng JSON với 3 trường: "name", "brand_name" và "description".
        LƯU Ý QUAN TRỌNG: Trường "description" PHẢI là định dạng HTML (sử dụng các thẻ như <p>, <strong>, <ul>, <li>, <h3>) để hiển thị trực tiếp trong trình soạn thảo văn bản. KHÔNG DÙNG MARKDOWN.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              brand_name: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ["name", "description"]
          }
        }
      });
      
      const result = safeJsonParse(response.text, {});
      if (result.name && result.description) {
        // Try to match brand
        let matchedBrandId = newProduct.brand_id;
        if (result.brand_name) {
          const matched = brands.find(b => b.name.toLowerCase() === result.brand_name.toLowerCase());
          if (matched) matchedBrandId = matched.id;
        }

        // Optimize and upload images if they are external
        let optimizedImages = [...new Set(newProduct.images)];
        for (let i = 0; i < optimizedImages.length; i++) {
          const img = optimizedImages[i];
          const isExternal = (img.startsWith('http') || img.startsWith('//')) && 
                            !img.includes(window.location.host) && 
                            !img.includes('yuushopvn.com') && 
                            !img.includes('/uploads/');
          
          const mediaItem = Array.isArray(mediaList) ? mediaList.find(m => m.url === img || m.source_url === img) : null;
          const isWebp = img.toLowerCase().endsWith('.webp');
          const isLocal = img.startsWith('/') || img.includes(window.location.host) || img.includes('yuushopvn.com') || img.includes('/uploads/');
          const isOptimized = !!mediaItem || (isWebp && isLocal);

          if (isExternal && !isOptimized) {
            const newUrl = await importImageToMedia(img);
            if (newUrl) optimizedImages[i] = newUrl;
          }
        }
        
        // Final deduplication after optimization
        optimizedImages = [...new Set(optimizedImages)];

        setNewProduct(prev => ({
          ...prev,
          name: result.name,
          description: result.description,
          brand_id: matchedBrandId,
          images: optimizedImages
        }));
      }
    } catch (err) {
      console.error("AI Edit Error:", err);
      alert("Không thể tối ưu hóa bằng AI.");
    } finally {
      setIsAiEditing(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    
    // Handle image files (from "Copy Image")
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const formData = new FormData();
          formData.append('files', blob, `pasted_image_${Date.now()}.png`);
          
          try {
            console.log(`[Paste] Uploading image to /api/media/upload...`);
            const res = await apiFetch('/api/media/upload', {
              method: 'POST',
              body: formData
            });
            console.log(`[Paste] Response status: ${res.status}, ok: ${res.ok}`);
            const data = await safeResJson(res);
            if (res.ok && Array.isArray(data) && data[0]?.url) {
              setNewProduct(prev => ({
                ...prev,
                images: [...prev.images, data[0].url]
              }));
            } else {
              throw new Error(data.error || (Array.isArray(data) && data[0]?.error) || 'Upload failed');
            }
          } catch (err) {
            console.error('Failed to upload pasted image:', err);
            // Fallback to base64 if upload fails
            const reader = new FileReader();
            reader.onload = (event) => {
              const base64 = event.target?.result as string;
              setNewProduct(prev => ({
                ...prev,
                images: [...prev.images, base64]
              }));
            };
            reader.readAsDataURL(blob);
          }
        }
      }
    }

    // Handle image URLs (from "Copy Image Address" or just text)
    const target = e.target as HTMLElement;
    const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
    
    if (!isInput) {
      const pastedText = e.clipboardData.getData('text');
      if (pastedText && (pastedText.startsWith('http') || pastedText.startsWith('https'))) {
        const isImageUrl = /\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(pastedText);
        if (isImageUrl) {
          // Try to import the URL to the server
          try {
            const importRes = await apiFetch('/api/media/import-url', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: pastedText })
            });
            const data = await importRes.json();
            if (importRes.ok && data.url) {
              setNewProduct(prev => ({
                ...prev,
                images: [...prev.images, data.url]
              }));
            } else {
              // Fallback to original URL if import fails
              setNewProduct(prev => ({
                ...prev,
                images: [...prev.images, pastedText]
              }));
            }
          } catch (err) {
            console.error('Failed to import pasted image URL:', err);
            setNewProduct(prev => ({
              ...prev,
              images: [...prev.images, pastedText]
            }));
          }
        }
      }
    }
  };

  const handlePasteAI = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const formData = new FormData();
          formData.append('files', blob, `pasted_ai_image_${Date.now()}.png`);
          
          try {
            const res = await apiFetch('/api/media/upload', {
              method: 'POST',
              body: formData
            });
            const data = await res.json();
            if (res.ok && Array.isArray(data) && data[0]?.url) {
              setAiResult(prev => ({
                ...prev,
                images: [...prev.images, data[0].url]
              }));
            } else {
              throw new Error(data.error || (Array.isArray(data) && data[0]?.error) || 'Upload failed');
            }
          } catch (err) {
            console.error('Failed to upload pasted AI image:', err);
            // Fallback to base64 if upload fails
            const reader = new FileReader();
            reader.onload = (event) => {
              const base64 = event.target?.result as string;
              setAiResult(prev => ({
                ...prev,
                images: [...prev.images, base64]
              }));
            };
            reader.readAsDataURL(blob);
          }
        }
      }
    }
    
    // Handle image URLs in AI view
    const pastedText = e.clipboardData.getData('text');
    if (pastedText && (pastedText.startsWith('http') || pastedText.startsWith('https'))) {
      const isImageUrl = /\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(pastedText);
      if (isImageUrl) {
        try {
          const importRes = await apiFetch('/api/media/import-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: pastedText })
          });
          const data = await importRes.json();
          if (importRes.ok && data.url) {
            setAiResult(prev => ({
              ...prev,
              images: [...prev.images, data.url]
            }));
          } else {
            setAiResult(prev => ({
              ...prev,
              images: [...prev.images, pastedText]
            }));
          }
        } catch (err) {
          console.error('Failed to import pasted AI image URL:', err);
          setAiResult(prev => ({
            ...prev,
            images: [...prev.images, pastedText]
          }));
        }
      }
    }
  };

  const handleAISearchImages = async () => {
    if (!aiResult.name) return;
    setAiSearchLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Tìm 10 URL hình ảnh TRỰC TIẾP (kết thúc bằng .jpg, .png, .webp, .jpeg) và CHẤT LƯỢNG CAO cho sản phẩm: ${aiResult.name}. 
        YÊU CẦU QUAN TRỌNG: 
        1. Chỉ trả về URL hình ảnh thực sự, không trả về URL trang web hoặc trang tìm kiếm.
        2. Ưu tiên các nguồn hình ảnh uy tín, dễ truy cập, không bị chặn hotlinking (như Unsplash, Pexels, Pixabay, hoặc các trang TMĐT lớn).
        3. Nếu các trang chính thức (như adidas.com, nike.com) thường xuyên lỗi, hãy tìm ảnh từ các trang bán lẻ uy tín (như Amazon, eBay, Farfetch, ASOS, hoặc các trang TMĐT lớn tại Việt Nam như Shopee, Lazada, Tiki) vì chúng thường có link ảnh ổn định hơn.
        4. Trả về danh sách URL dưới dạng JSON array chuỗi.
        5. Đảm bảo URL là link trực tiếp đến file ảnh và ĐANG HOẠT ĐỘNG.`,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      
      const newImages = safeJsonParse(response.text);
      if (Array.isArray(newImages) && newImages.length > 0) {
        // Filter out obviously non-image URLs
        const filteredImages = newImages.filter(url => 
          typeof url === 'string' && 
          (url.startsWith('http') || url.startsWith('https')) &&
          !url.includes('google.com/search') &&
          !url.includes('bing.com/images') &&
          !url.includes('gstatic.com') &&
          (url.match(/\.(jpg|jpeg|png|webp|gif|avif)($|\?)/i) || url.includes('images.unsplash.com') || url.includes('cloudinary.com'))
        );

        // Try to import the top 6 images to the server
        const imagesToImport = filteredImages.slice(0, 6);
        
        // Import images to the server sequentially with a small delay to avoid FTP issues
        const importedImages = [];
        for (const url of imagesToImport) {
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 20000);

            const importRes = await apiFetch('/api/media/import-url', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url }),
              signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            const data = await importRes.json();
            if (importRes.ok && data.url) {
              importedImages.push(data.url);
              // Small delay between imports
              await new Promise(resolve => setTimeout(resolve, 500));
            }
          } catch (err) {
            console.error('Failed to import AI image:', url, err);
          }
        }

        const validImportedImages = importedImages.filter((url): url is string => url !== null);

        if (validImportedImages.length === 0) {
          // If all imports failed, maybe try adding the original URLs as a last resort
          setAiResult(prev => ({
            ...prev,
            images: [...prev.images, ...filteredImages.slice(0, 3).filter(url => !prev.images.includes(url))]
          }));
          console.warn("All image imports failed, falling back to original URLs.");
        } else {
          setAiResult(prev => ({
            ...prev,
            images: [...prev.images, ...validImportedImages.filter(url => !prev.images.includes(url))]
          }));
        }
      }
    } catch (err) {
      console.error("AI Image Search Error:", err);
      alert("Không thể tìm thêm hình ảnh tự động.");
    } finally {
      setAiSearchLoading(false);
    }
  };

  const runBulkAiEdit = async () => {
    if (selectedProductsForAi.length === 0) return;
    setIsBulkAiRunning(true);
    setBulkAiProgress(0);
    setBulkAiResults([]);
    
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const results = [];
    
    for (let i = 0; i < selectedProductsForAi.length; i++) {
      setCurrentAiEditingIndex(i);
      const product = selectedProductsForAi[i];
      
      try {
        // 1. AI Content Optimization
        const contentResponse = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: `Hãy tối ưu hóa thông tin sản phẩm sau để thu hút khách hàng hơn.
          Tên gốc: ${product.name}
          Mô tả gốc: ${stripHtml(product.description)}
          Thương hiệu: ${product.brand_name || 'N/A'}
          
          Yêu cầu:
          1. Tên sản phẩm: Viết lại chuyên nghiệp, đầy đủ thông tin (Thương hiệu + Tên + Đặc điểm chính).
          2. Alias: Tạo alias chuẩn SEO (ví dụ: giay-adidas-stan-smith).
          3. Mô tả: Viết lại mô tả chi tiết, hấp dẫn, sử dụng định dạng Markdown (bullet points, bold text).
          4. Trả về kết quả dưới dạng JSON.`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                alias: { type: Type.STRING },
                description: { type: Type.STRING }
              },
              required: ["name", "alias", "description"]
            }
          }
        });
        
        const aiContent = safeJsonParse(contentResponse.text, null);
        
        // 2. AI Image Search (if no images or requested)
        let aiImages = safeJsonParse(product.images);
        if (aiImages.length === 0) {
          const imageResponse = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Tìm 5 URL hình ảnh TRỰC TIẾP và CHẤT LƯỢNG CAO cho sản phẩm: ${aiContent?.name || product.name}. 
            Ưu tiên các nguồn uy tín, dễ truy cập. Trả về JSON array chuỗi.`,
            config: {
              tools: [{ googleSearch: {} }],
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            }
          });
          const foundImages = safeJsonParse(imageResponse.text);
          if (Array.isArray(foundImages)) {
            // Simple validation
            const validImages = [];
            for (const url of foundImages.slice(0, 5)) {
              if (await validateImageUrl(url)) {
                // Optimize and upload to FTP immediately
                const optimizedUrl = await importImageToMedia(url);
                validImages.push(optimizedUrl || url);
              }
            }
            if (validImages.length > 0) aiImages = validImages;
          }
        } else {
          // Optimize existing external images
          const optimizedImages = [];
          for (const imgUrl of aiImages) {
            const isExternal = (imgUrl.startsWith('http') || imgUrl.startsWith('//')) && !imgUrl.includes(window.location.host);
            if (isExternal) {
              const newUrl = await importImageToMedia(imgUrl);
              optimizedImages.push(newUrl || imgUrl);
            } else {
              optimizedImages.push(imgUrl);
            }
          }
          aiImages = optimizedImages;
        }
        
        results.push({
          original: product,
          optimized: {
            ...product,
            name: aiContent?.name || product.name,
            alias: aiContent?.alias || product.alias,
            description: aiContent?.description || product.description,
            images: JSON.stringify(aiImages)
          }
        });
        
      } catch (err) {
        console.error(`Error editing product ${product.id}:`, err);
        results.push({
          original: product,
          optimized: product,
          error: "Lỗi xử lý AI"
        });
      }
      
      setBulkAiProgress(Math.round(((i + 1) / selectedProductsForAi.length) * 100));
      setBulkAiResults([...results]);
    }
    
    setIsBulkAiRunning(false);
    setCurrentAiEditingIndex(-1);
  };

  const saveBulkAiResults = async () => {
    setBulkImportLoading(true);
    try {
      for (const res of bulkAiResults) {
        if (res.error) continue;
        await apiFetch(`/api/products/${res.original.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(res.optimized)
        });
      }
      fetchProducts();
      setShowBulkAiEditModal(false);
      alert("Đã cập nhật thành công!");
    } catch (err) {
      alert("Lỗi khi lưu kết quả.");
    } finally {
      setBulkImportLoading(false);
    }
  };

  const filteredProductsForBulk = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(bulkAiSearchTerm.toLowerCase()) || 
                          (p.product_code && p.product_code.toLowerCase().includes(bulkAiSearchTerm.toLowerCase()));
    const matchesCategory = bulkAiFilterCategory === 'all' || p.category_id?.toString() === bulkAiFilterCategory;
    const matchesBrand = bulkAiFilterBrand === 'all' || p.brand_id?.toString() === bulkAiFilterBrand;
    return matchesSearch && matchesCategory && matchesBrand;
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (p.product_code && p.product_code.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = filterCategory === 'all' 
      ? true 
      : filterCategory === 'none' 
        ? !p.category_id 
        : p.category_id?.toString() === filterCategory;
    const matchesBrand = filterBrand === 'all' 
      ? true 
      : filterBrand === 'none' 
        ? !p.brand_id 
        : p.brand_id?.toString() === filterBrand;
    return matchesSearch && matchesCategory && matchesBrand;
  });

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <>
      <div className="p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý sản phẩm</h1>
          <p className="text-slate-500">Quản lý thông tin, danh mục và thương hiệu</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setShowAIModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-200"
          >
            <Sparkles size={16} />
            Thêm bằng AI
          </button>
          <button 
            onClick={() => {
              setBulkAIImages([]);
              setBulkAIResults([]);
              setShowBulkAIAddModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-bold hover:bg-teal-700 transition-all shadow-md shadow-teal-200"
          >
            <Sparkles size={16} />
            Thêm hàng loạt AI
          </button>
          <button 
            onClick={() => handleCheckDuplicates('name')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-600 text-white rounded-lg text-xs font-bold hover:bg-slate-700 transition-all shadow-md shadow-slate-200"
          >
            <Copy size={16} />
            Kiểm tra trùng lặp
          </button>
          <button 
            onClick={() => setShowGSheetSyncModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-bold hover:bg-amber-600 transition-all shadow-md shadow-amber-200"
          >
            <FileSpreadsheet size={16} />
            Nhập Excel
          </button>
          <button 
            onClick={() => {
              setSelectedProductsForAi([]);
              setBulkAiResults([]);
              setBulkAiProgress(0);
              setCurrentAiEditingIndex(-1);
              setIsBulkAiRunning(false);
              setShowBulkAiEditModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-200"
          >
            <Sparkles size={16} />
            Sửa hàng loạt AI
          </button>
          <button 
            onClick={() => {
              setIsEditing(false);
              setSelectedProduct(null);
              setNewProduct({ 
                product_code: '',
                name: '', 
                alias: '',
                description: '', 
                price: '', 
                cost_price: '',
                market_price: '', 
                category_id: '',
                brand_id: '',
                warehouse_id: '',
                stock_quantity: '',
                images: [],
                sizes: '',
                is_active: 1,
                is_vat: 0
              });
              setShowModal(true);
            }}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200"
          >
            <Plus size={16} />
            Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit mb-8">
        <button
          onClick={() => setProductActiveTab('products')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${productActiveTab === 'products' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Package size={16} />
          Sản phẩm
        </button>
        <button
          onClick={() => setProductActiveTab('categories')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${productActiveTab === 'categories' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <LayoutGrid size={16} />
          Danh mục
        </button>
        <button
          onClick={() => setProductActiveTab('brands')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${productActiveTab === 'brands' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Globe size={16} />
          Thương hiệu
        </button>
      </div>

      {productActiveTab === 'products' && (
        <>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              Hiển thị {Math.min(filteredProducts.length, (currentPage - 1) * itemsPerPage + 1)}-{Math.min(filteredProducts.length, currentPage * itemsPerPage)} trong tổng số {filteredProducts.length} sản phẩm
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Số lượng:</span>
              <select 
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {[5, 10, 20, 50, 100].map(val => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-4 bg-white">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="Tìm kiếm theo tên hoặc mã sản phẩm..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Danh mục:</span>
              <select 
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="all">Tất cả danh mục</option>
                <option value="none">Chưa phân loại</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Thương hiệu:</span>
              <select 
                value={filterBrand}
                onChange={(e) => {
                  setFilterBrand(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="all">Tất cả thương hiệu</option>
                <option value="none">Chưa phân loại</option>
                {brands.map(brand => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
              </select>
            </div>
            <div className="ml-auto flex items-center gap-4">
              {selectedProductIds.length > 0 && (
                <button 
                  onClick={() => {
                    setDeleteType('bulk');
                    setDeleteContext('product');
                    setShowConfirmModal(true);
                  }}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                >
                  <Trash2 size={14} />
                  Xóa {selectedProductIds.length} mục
                </button>
              )}
              {(searchTerm || filterCategory !== 'all' || filterBrand !== 'all') && (
                <button 
                  onClick={() => {
                    setSearchTerm('');
                    setFilterCategory('all');
                    setFilterBrand('all');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                >
                  <RotateCcw size={14} />
                  Xóa lọc
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 w-10">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={paginatedProducts.length > 0 && paginatedProducts.every(p => selectedProductIds.includes(p.id))}
                    onChange={(e) => {
                      if (e.target.checked) {
                        const newIds = [...new Set([...selectedProductIds, ...paginatedProducts.map(p => p.id)])];
                        setSelectedProductIds(newIds);
                      } else {
                        const paginatedIds = paginatedProducts.map(p => p.id);
                        setSelectedProductIds(selectedProductIds.filter(id => !paginatedIds.includes(id)));
                      }
                    }}
                  />
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">STT</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Mã SP</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Sản phẩm</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Thương hiệu</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Kho hàng</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Giá vốn</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Giá bán</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Tồn kho</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Ngày tạo</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Cập nhật</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Trạng thái</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">VAT</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {paginatedProducts.map((product) => {
                let firstImage = '';
                try {
                  const imgs = safeJsonParse(product.images);
                  if (imgs.length > 0) firstImage = imgs[0];
                } catch (e) {}

                return (
                  <tr key={product.id} className={`border-b border-slate-100 hover:bg-slate-50 transition-all ${selectedProductIds.includes(product.id) ? 'bg-indigo-50/30' : ''}`}>
                    <td className="px-4 py-3">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        checked={selectedProductIds.includes(product.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedProductIds([...selectedProductIds, product.id]);
                          } else {
                            setSelectedProductIds(selectedProductIds.filter(id => id !== product.id));
                          }
                        }}
                      />
                    </td>
                    <td className="px-4 py-3 text-center text-[10px] font-bold text-slate-400">
                      {(currentPage - 1) * itemsPerPage + paginatedProducts.indexOf(product) + 1}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-[10px] font-bold text-slate-400 font-mono">{product.product_code || '---'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {firstImage ? (
                          <img 
                            src={(firstImage.startsWith('http') && !firstImage.includes(window.location.host)) ? `/api/image-proxy?url=${encodeURIComponent(firstImage)}` : firstImage} 
                            alt={product.name} 
                            className="w-10 h-10 rounded-lg object-cover border border-slate-100" 
                            referrerPolicy="no-referrer" 
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                            <Package size={16} />
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            {product.name}
                            <Link to={`/product/${product.alias || product.id}`} target="_blank" className="text-indigo-600 hover:text-indigo-800">
                              <Eye size={12} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center">
                        <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded w-fit">
                          {product.brand_name || '---'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center">
                        <span className="text-[10px] font-medium text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded w-fit">
                          {product.warehouse_name || '---'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-amber-600 text-xs">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.cost_price || 0)}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-indigo-600 text-xs">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${product.stock_quantity > 10 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {formatNumber(product.stock_quantity)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-[10px] text-slate-500 font-medium">
                      {product.created_at ? new Date(product.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '---'}
                    </td>
                    <td className="px-4 py-3 text-center text-[10px] text-slate-500 font-medium">
                      {product.updated_at ? new Date(product.updated_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '---'}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {product.is_active ? (
                        <CheckCircle2 size={18} className="text-emerald-500 mx-auto" />
                      ) : (
                        <X size={18} className="text-slate-300 mx-auto" />
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {product.is_vat ? (
                        <div className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-tighter mx-auto w-fit">VAT</div>
                      ) : (
                        <span className="text-slate-300 text-[10px] font-bold uppercase mx-auto">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button 
                        onClick={() => {
                          handleEditClick(product);
                          setTimeout(() => {
                            handleGenerateVideo();
                          }, 100);
                        }}
                        title="Tạo Video AI"
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                      >
                        <Video size={16} />
                      </button>
                      <button 
                        onClick={() => handleEditClick(product)}
                        className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Pencil size={16} />
                      </button>
                      <button 
                        onClick={() => {
                          setProductToDelete(product.id);
                          setShowConfirmModal(true);
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>

      {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ArrowLeft size={16} />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                  // Show limited pages if there are too many
                  if (
                    page === 1 || 
                    page === totalPages || 
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return (
                      <button 
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${currentPage === page ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                      >
                        {page}
                      </button>
                    );
                  } else if (
                    (page === currentPage - 2 && page > 1) || 
                    (page === currentPage + 2 && page < totalPages)
                  ) {
                    return <span key={page} className="text-slate-400 px-1">...</span>;
                  }
                  return null;
                })}
              </div>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ArrowRight size={16} />
              </button>
            </div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              Trang {currentPage} / {totalPages}
            </div>
          </div>
        )}
      </>
    )}
  </>
)}

      {productActiveTab === 'categories' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <h3 className="font-black text-slate-900">Danh sách danh mục</h3>
                <span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs font-bold rounded-full">
                  {categories.length} danh mục
                </span>
              </div>
              <button 
                onClick={() => {
                  setIsEditingCategory(false);
                  setSelectedCategory(null);
                  setNewCategory({ name: '', alias: '', description: '' });
                  setShowCategoryModal(true);
                }}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-sm shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2"
              >
                <Plus size={18} />
                Thêm danh mục
              </button>
            </div>
            <div className="divide-y divide-slate-50">
              {categories.length === 0 ? (
                <div className="p-12 text-center text-slate-400 italic">Chưa có danh mục nào</div>
              ) : (
                categories.map(cat => (
                  <div key={cat.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                        <LayoutGrid size={24} />
                      </div>
                      <div>
                        <p className="font-black text-slate-900">{cat.name}</p>
                        <p className="text-xs font-mono text-slate-400 mb-1">{cat.alias || '-'}</p>
                        <p className="text-sm text-slate-500 line-clamp-1">{cat.description || 'Không có mô tả'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={() => {
                          setIsEditingCategory(true);
                          setSelectedCategory(cat);
                          setNewCategory({ 
                            name: cat.name, 
                            alias: cat.alias || '', 
                            description: cat.description || '' 
                          });
                          setShowCategoryModal(true);
                        }}
                        className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                        title="Sửa"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => {
                          setCategoryToDelete(cat.id);
                          setDeleteContext('category');
                          setDeleteType('single');
                          setShowConfirmModal(true);
                        }}
                        className="p-2.5 text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                        title="Xóa"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {productActiveTab === 'brands' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <input 
                  type="checkbox"
                  className="w-5 h-5 rounded-lg border-slate-300 text-indigo-600 focus:ring-indigo-500 transition-all cursor-pointer"
                  checked={brands.length > 0 && selectedBrandIds.length === brands.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedBrandIds(brands.map(b => b.id));
                    } else {
                      setSelectedBrandIds([]);
                    }
                  }}
                />
                <h3 className="font-black text-slate-900">Danh sách thương hiệu</h3>
              </div>
              <div className="flex items-center gap-3">
                {selectedBrandIds.length > 0 && (
                  <button 
                    onClick={() => {
                      setDeleteContext('brand');
                      setDeleteType('bulk');
                      setShowConfirmModal(true);
                    }}
                    className="px-4 py-1.5 bg-rose-50 text-rose-600 text-xs font-bold rounded-full hover:bg-rose-100 transition-all flex items-center gap-2"
                  >
                    <Trash2 size={14} />
                    Xóa {selectedBrandIds.length} mục
                  </button>
                )}
                <span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs font-bold rounded-full mr-2">
                  {brands.length} thương hiệu
                </span>
                <button 
                  onClick={() => {
                    setIsEditingBrand(false);
                    setSelectedBrand(null);
                    setNewBrand({ name: '', brand_code: '', alias: '', description: '', logo_url: '' });
                    setShowBrandModal(true);
                  }}
                  className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-sm shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2"
                >
                  <Plus size={18} />
                  Thêm thương hiệu
                </button>
              </div>
            </div>
            <div className="divide-y divide-slate-50">
              {brands.length === 0 ? (
                <div className="p-12 text-center text-slate-400 italic">Chưa có thương hiệu nào</div>
              ) : (
                brands.map(brand => (
                  <div key={brand.id} className={`p-6 flex items-center justify-between hover:bg-slate-50 transition-all group ${selectedBrandIds.includes(brand.id) ? 'bg-indigo-50/30' : ''}`}>
                    <div className="flex items-center gap-4">
                      <input 
                        type="checkbox"
                        className="w-5 h-5 rounded-lg border-slate-300 text-indigo-600 focus:ring-indigo-500 transition-all cursor-pointer"
                        checked={selectedBrandIds.includes(brand.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedBrandIds(prev => [...prev, brand.id]);
                          } else {
                            setSelectedBrandIds(prev => prev.filter(id => id !== brand.id));
                          }
                        }}
                      />
                      <div className="w-16 h-16 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center overflow-hidden p-2">
                        {brand.logo_url ? (
                          <img src={brand.logo_url} alt="" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                        ) : (
                          <Globe size={24} className="text-slate-300" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-black text-slate-900">{brand.name}</p>
                          {brand.brand_code && (
                            <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                              {brand.brand_code}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-mono text-slate-400 mb-1">{brand.alias || '-'}</p>
                        <p className="text-sm text-slate-500 line-clamp-1">{brand.description || 'Không có mô tả'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={() => {
                          setIsEditingBrand(true);
                          setSelectedBrand(brand);
                          setNewBrand({ 
                            name: brand.name, 
                            brand_code: brand.brand_code || '', 
                            alias: brand.alias || '',
                            description: brand.description || '', 
                            logo_url: brand.logo_url || '' 
                          });
                          setShowBrandModal(true);
                        }}
                        className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                        title="Sửa"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => {
                          setBrandToDelete(brand.id);
                          setDeleteContext('brand');
                          setDeleteType('single');
                          setShowConfirmModal(true);
                        }}
                        className="p-2.5 text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                        title="Xóa"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>

      {/* Duplicate Check Modal */}
      <AnimatePresence>
        {showDuplicateCheckModal && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setShowDuplicateCheckModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-4xl max-h-[85vh] rounded-[2rem] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center">
                    <Copy size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-slate-900">Kiểm tra sản phẩm trùng lặp</h2>
                    <p className="text-xs text-slate-500 font-bold group">Tìm kiếm dựa trên: <span className="text-indigo-600 uppercase underline cursor-pointer" onClick={() => handleCheckDuplicates(duplicateCheckType === 'name' ? 'code' : 'name')}>{duplicateCheckType === 'name' ? 'Tên sản phẩm' : 'Mã sản phẩm'}</span></p>
                  </div>
                </div>
                <button onClick={() => setShowDuplicateCheckModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-all">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-50/30">
                {Object.keys(duplicateGroups).length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4">
                      <CheckCircle size={40} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-1">Dữ liệu sạch!</h3>
                    <p className="text-slate-500">Không tìm thấy sản phẩm nào bị trùng lặp theo {duplicateCheckType === 'name' ? 'tên' : 'mã'}.</p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-4 items-start">
                      <AlertCircle className="text-amber-500 shrink-0 mt-0.5" size={20} />
                      <div>
                        <p className="text-sm font-bold text-amber-900">Phát hiện {Object.keys(duplicateGroups).length} nhóm sản phẩm trùng lặp</p>
                        <p className="text-xs text-amber-700 mt-1">Vui lòng kiểm tra và xóa bỏ các bản ghi không cần thiết để đảm bảo tính nhất quán của dữ liệu.</p>
                      </div>
                    </div>

                    {Object.entries(duplicateGroups).map(([key, group], idx) => (
                      <div key={idx} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="px-2.5 py-1 bg-indigo-600 text-white text-[10px] font-black rounded-lg">NHÓM {idx + 1}</span>
                            <span className="font-black text-slate-900 uppercase text-xs tracking-wider line-clamp-1">{key || '(Không có)'}</span>
                          </div>
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{group.length} sản phẩm</span>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {group.map(product => (
                            <div key={product.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-all">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                                  {safeJsonParse(product.images)[0] ? (
                                    <img src={safeJsonParse(product.images)[0]} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-300"><Image size={20} /></div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-black text-slate-900 truncate max-w-md">{product.name}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">#{product.id}</p>
                                    <span className="text-[10px] text-slate-300">•</span>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{product.product_code || 'N/A'}</p>
                                    <span className="text-[10px] text-slate-300">•</span>
                                    <p className="text-[10px] font-bold text-indigo-600 tracking-wider">{product.price.toLocaleString()} VND</p>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => {
                                    handleEditClick(product);
                                    setShowDuplicateCheckModal(false);
                                  }}
                                  className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                  title="Chỉnh sửa"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button 
                                  onClick={() => {
                                    if (confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
                                      handleDeleteProduct(product.id);
                                      // Remove from local list to update modal UI
                                      setDuplicateGroups(prev => {
                                        const newGroups = { ...prev };
                                        newGroups[key] = (newGroups[key] || []).filter(p => p.id !== product.id);
                                        if (newGroups[key] && newGroups[key].length <= 1) {
                                          delete newGroups[key];
                                        }
                                        return newGroups;
                                      });
                                    }
                                  }}
                                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                  title="Xóa"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-6 border-t border-slate-100 bg-white flex justify-end">
                <button 
                  onClick={() => setShowDuplicateCheckModal(false)}
                  className="px-8 py-3 bg-slate-100 text-slate-600 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showBulkAiEditModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isBulkAiRunning) {
                  setShowBulkAiEditModal(false);
                }
              }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-6xl h-[90vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shadow-inner">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Chỉnh sửa AI hàng loạt</h2>
                    <p className="text-sm text-slate-500 font-medium">Tối ưu hóa nội dung và hình ảnh bằng trí tuệ nhân tạo</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {isBulkAiRunning && (
                    <div className="flex items-center gap-4 mr-6">
                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Tiến độ xử lý</div>
                        <div className="text-sm font-black text-emerald-600">{bulkAiProgress}% ({currentAiEditingIndex + 1}/{selectedProductsForAi.length})</div>
                      </div>
                      <div className="w-48 h-3 bg-slate-100 rounded-full overflow-hidden shadow-inner border border-slate-200">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500"
                          initial={{ width: 0 }}
                          animate={{ width: `${bulkAiProgress}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>
                  )}
                  <button 
                    onClick={() => setShowBulkAiEditModal(false)}
                    disabled={isBulkAiRunning}
                    className="p-3 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-2xl transition-all disabled:opacity-30"
                  >
                    <X size={24} />
                  </button>
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 flex overflow-hidden bg-slate-50/30">
                {/* Left Panel: Selection & Progress */}
                <div className="w-1/3 border-r border-slate-100 flex flex-col bg-white">
                  <div className="p-6 border-b border-slate-100 bg-slate-50/30">
                    <div className="flex bg-slate-100 p-1 rounded-2xl mb-6 shadow-inner">
                      <button 
                        onClick={() => setBulkAiMode('multiple')}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${bulkAiMode === 'multiple' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        Nhiều sản phẩm
                      </button>
                      <button 
                        onClick={() => setBulkAiMode('single')}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${bulkAiMode === 'single' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        Một sản phẩm
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                          type="text"
                          placeholder="Tìm sản phẩm..."
                          value={bulkAiSearchTerm}
                          onChange={(e) => setBulkAiSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <select 
                          value={bulkAiFilterCategory}
                          onChange={(e) => setBulkAiFilterCategory(e.target.value)}
                          className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/10"
                        >
                          <option value="all">Tất cả danh mục</option>
                          {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                        </select>
                        <select 
                          value={bulkAiFilterBrand}
                          onChange={(e) => setBulkAiFilterBrand(e.target.value)}
                          className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/10"
                        >
                          <option value="all">Tất cả thương hiệu</option>
                          {brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                    {filteredProductsForBulk.map(product => {
                      const isSelected = selectedProductsForAi.some(p => p.id === product.id);
                      const isEditing = currentAiEditingIndex !== -1 && selectedProductsForAi[currentAiEditingIndex]?.id === product.id;
                      const isDone = bulkAiResults.some(r => r.original.id === product.id);
                      
                      return (
                        <div 
                          key={product.id}
                          onClick={() => {
                            if (isBulkAiRunning) return;
                            if (bulkAiMode === 'single') {
                              setSelectedProductsForAi([product]);
                            } else {
                              if (isSelected) {
                                setSelectedProductsForAi(prev => prev.filter(p => p.id !== product.id));
                              } else {
                                setSelectedProductsForAi(prev => [...prev, product]);
                              }
                            }
                          }}
                          className={`p-4 rounded-2xl border-2 transition-all cursor-pointer group relative overflow-hidden ${
                            isSelected 
                              ? 'border-indigo-500 bg-indigo-50/30' 
                              : 'border-slate-100 hover:border-slate-200 bg-white'
                          } ${isEditing ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`}
                        >
                          {isEditing && (
                            <motion.div 
                              className="absolute inset-0 bg-emerald-500/5 flex items-center justify-center"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                            >
                              <Loader2 className="animate-spin text-emerald-500" size={24} />
                            </motion.div>
                          )}
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                              {safeJsonParse(product.images)[0] ? (
                                <img src={safeJsonParse(product.images)[0]} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300"><Image size={20} /></div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-bold text-slate-900 truncate group-hover:text-indigo-600 transition-colors">{product.name}</h4>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{product.brand_name || 'N/A'} • {product.category_name || 'N/A'}</p>
                            </div>
                            {isDone && <CheckCircle2 className="text-emerald-500 shrink-0" size={18} />}
                            {isSelected && !isDone && !isEditing && <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-white text-[10px] font-bold shadow-sm shadow-indigo-200">{selectedProductsForAi.findIndex(p => p.id === product.id) + 1}</div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-slate-50/50 shrink-0">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Đã chọn: <span className="text-indigo-600">{selectedProductsForAi.length}</span> sản phẩm</div>
                      {selectedProductsForAi.length > 0 && !isBulkAiRunning && (
                        <button 
                          onClick={() => setSelectedProductsForAi([])}
                          className="text-[10px] font-bold text-rose-500 hover:text-rose-600 uppercase tracking-widest"
                        >
                          Xóa tất cả
                        </button>
                      )}
                    </div>
                    <button 
                      onClick={runBulkAiEdit}
                      disabled={selectedProductsForAi.length === 0 || isBulkAiRunning}
                      className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xl shadow-slate-200"
                    >
                      {isBulkAiRunning ? (
                        <>
                          <Loader2 className="animate-spin" size={20} />
                          Đang xử lý AI...
                        </>
                      ) : (
                        <>
                          <Sparkles size={20} />
                          Bắt đầu chỉnh sửa AI
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Right Panel: Preview & Results */}
                <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/30">
                  {bulkAiResults.length === 0 && !isBulkAiRunning ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                      <div className="w-24 h-24 bg-white rounded-[2rem] shadow-xl flex items-center justify-center text-slate-200 mb-6 border border-slate-100">
                        <Sparkles size={48} />
                      </div>
                      <h3 className="text-xl font-black text-slate-900 mb-2">Sẵn sàng tối ưu hóa</h3>
                      <p className="text-slate-500 max-w-md mx-auto font-medium leading-relaxed">Chọn các sản phẩm bên trái và nhấn nút "Bắt đầu" để AI tự động viết lại mô tả, tối ưu tiêu đề và tìm kiếm hình ảnh chất lượng cao.</p>
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                      {bulkAiResults.map((result, idx) => (
                        <motion.div 
                          key={idx}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden"
                        >
                          <div className="px-8 py-4 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black shadow-lg shadow-slate-200">{idx + 1}</span>
                              <h4 className="font-black text-slate-900 truncate max-w-md">{result.original.name}</h4>
                            </div>
                            {result.error ? (
                              <div className="flex items-center gap-2 text-rose-500 text-xs font-bold bg-rose-50 px-3 py-1.5 rounded-full border border-rose-100">
                                <AlertCircle size={14} />
                                {result.error}
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
                                <CheckCircle2 size={14} />
                                Đã tối ưu hóa
                              </div>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 divide-x divide-slate-100">
                            {/* Original */}
                            <div className="p-8 space-y-6 opacity-50 grayscale transition-all hover:opacity-100 hover:grayscale-0">
                              <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Thông tin gốc</div>
                              <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Tên sản phẩm</label>
                                <div className="text-sm font-bold text-slate-900 leading-relaxed">{result.original.name}</div>
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Mô tả</label>
                                <div className="text-xs text-slate-600 line-clamp-4 leading-relaxed">{stripHtml(result.original.description)}</div>
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Hình ảnh ({safeJsonParse(result.original.images).length})</label>
                                <div className="flex gap-2 overflow-x-auto py-2">
                                  {safeJsonParse(result.original.images).map((img: string, i: number) => (
                                    <img key={i} src={img} className="w-16 h-16 rounded-xl object-cover border border-slate-200" referrerPolicy="no-referrer" />
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* AI Optimized */}
                            <div className="p-8 space-y-6 bg-emerald-50/10">
                              <div className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                <Sparkles size={12} />
                                Chỉnh sửa bởi AI
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest block mb-1.5">Tên sản phẩm mới</label>
                                <div className="text-sm font-black text-slate-900 leading-relaxed">{result.optimized.name}</div>
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest block mb-1.5">Mô tả tối ưu</label>
                                <div className="text-xs text-slate-700 leading-relaxed bg-white/50 p-4 rounded-2xl border border-emerald-100/50 shadow-inner">
                                  <ReactMarkdown>{result.optimized.description}</ReactMarkdown>
                                </div>
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest block mb-1.5">Hình ảnh mới ({safeJsonParse(result.optimized.images).length})</label>
                                <div className="flex gap-2 overflow-x-auto py-2">
                                  {safeJsonParse(result.optimized.images).map((img: string, i: number) => (
                                    <img key={i} src={img} className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-400 shadow-lg shadow-emerald-100" referrerPolicy="no-referrer" />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                      
                      {isBulkAiRunning && (
                        <div className="flex items-center justify-center p-12">
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center">
                              <Loader2 className="animate-spin text-emerald-500" size={32} />
                            </div>
                            <p className="text-sm font-bold text-slate-500 animate-pulse">Đang tối ưu hóa sản phẩm tiếp theo...</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {bulkAiResults.length > 0 && !isBulkAiRunning && (
                    <div className="p-8 border-t border-slate-100 bg-white shrink-0 flex items-center justify-between shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
                      <div className="text-sm font-medium text-slate-500">
                        Đã tối ưu hóa <span className="font-black text-emerald-600">{bulkAiResults.filter(r => !r.error).length}</span> sản phẩm. Nhấn "Lưu tất cả" để cập nhật vào hệ thống.
                      </div>
                      <div className="flex gap-4">
                        <button 
                          onClick={() => setBulkAiResults([])}
                          className="px-8 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                        >
                          Hủy bỏ
                        </button>
                        <button 
                          onClick={saveBulkAiResults}
                          disabled={bulkImportLoading}
                          className="px-12 py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 flex items-center gap-2"
                        >
                          {bulkImportLoading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                          Lưu tất cả kết quả
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Duplicate Confirmation Modal */}
      <AnimatePresence>
        {showDuplicateConfirmModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setShowDuplicateConfirmModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-8"
            >
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={32} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 text-center mb-2">Sản phẩm đã tồn tại</h2>
              <p className="text-slate-500 text-center mb-8">
                Sản phẩm <span className="font-bold text-slate-900">"{duplicateProduct?.name}"</span> đã có trong hệ thống. Bạn muốn làm gì?
              </p>
              <div className="space-y-3">
                <button 
                  onClick={() => {
                    if (duplicateProduct) {
                      setSelectedProduct(duplicateProduct);
                      setNewProduct({
                        ...pendingNewProduct,
                        product_code: duplicateProduct.product_code || '',
                        category_id: duplicateProduct.category_id || '',
                        brand_id: duplicateProduct.brand_id || '',
                        warehouse_id: duplicateProduct.warehouse_id || '',
                      });
                      setIsEditing(true);
                      setShowDuplicateConfirmModal(false);
                      setShowAIModal(false);
                      setShowModal(true);
                    }
                  }}
                  className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                >
                  <Pencil size={18} />
                  Chỉnh sửa sản phẩm hiện có
                </button>
                <button 
                  onClick={() => {
                    setNewProduct(pendingNewProduct);
                    setIsEditing(false);
                    setShowDuplicateConfirmModal(false);
                    setShowAIModal(false);
                    setShowModal(true);
                  }}
                  className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                >
                  <Plus size={18} />
                  Thêm như sản phẩm mới
                </button>
                <button 
                  onClick={() => setShowDuplicateConfirmModal(false)}
                  className="w-full py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                >
                  Hủy bỏ
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bulk AI Add Modal */}
      <AnimatePresence>
        {showBulkAIAddModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => !bulkAILoading && setShowBulkAIAddModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-5xl h-[85vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Thêm hàng loạt bằng AI</h2>
                    <p className="text-xs text-slate-500">Tải lên nhiều ảnh để AI tự động tạo danh sách sản phẩm</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowBulkAIAddModal(false)}
                  className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-all"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                {bulkAIResults.length === 0 && !bulkAILoading ? (
                  <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-[2rem] bg-slate-50/50">
                    <input 
                      type="file" 
                      id="bulk-ai-upload" 
                      multiple 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => {
                        if (e.target.files) {
                          setBulkAIImages(Array.from(e.target.files));
                        }
                      }}
                    />
                    {bulkAIImages.length > 0 ? (
                      <div className="text-center">
                        <div className="flex flex-wrap justify-center gap-2 mb-6 max-w-2xl">
                          {bulkAIImages.map((file, i) => (
                            <div key={i} className="w-16 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                              <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                            </div>
                          ))}
                        </div>
                        <p className="text-slate-600 font-bold mb-4">Đã chọn {bulkAIImages.length} ảnh</p>
                        <div className="flex gap-3 justify-center">
                          <label htmlFor="bulk-ai-upload" className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 cursor-pointer transition-all">
                            Chọn lại ảnh
                          </label>
                          <button 
                            onClick={runBulkAIAdd}
                            className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 flex items-center gap-2"
                          >
                            <Sparkles size={18} />
                            Bắt đầu phân tích
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="bulk-ai-upload" className="flex flex-col items-center cursor-pointer group">
                        <div className="w-20 h-20 bg-white rounded-3xl shadow-xl flex items-center justify-center text-slate-300 mb-6 group-hover:scale-110 transition-all border border-slate-100">
                          <Upload size={32} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Tải lên nhiều hình ảnh</h3>
                        <p className="text-slate-500 text-sm">Nhấn để chọn hoặc kéo thả nhiều ảnh vào đây</p>
                      </label>
                    )}
                  </div>
                ) : bulkAILoading ? (
                  <div className="h-full flex flex-col items-center justify-center">
                    <div className="w-24 h-24 bg-emerald-50 rounded-[2rem] flex items-center justify-center mb-8">
                      <Loader2 className="animate-spin text-emerald-600" size={48} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Đang phân tích dữ liệu...</h3>
                    <p className="text-slate-500 mb-8">AI đang trích xuất thông tin từ các hình ảnh của bạn</p>
                    <div className="w-full max-w-md h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <motion.div 
                        className="h-full bg-emerald-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${bulkAIProgress}%` }}
                      />
                    </div>
                    <p className="mt-4 text-sm font-bold text-emerald-600">{bulkAIProgress}% Hoàn thành</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {bulkAIResults.map((result, i) => (
                        <div key={i} className={`p-6 rounded-3xl border-2 transition-all ${result.success ? 'border-slate-100 bg-white' : 'border-rose-100 bg-rose-50'}`}>
                          {result.success ? (
                            <div className="flex gap-4">
                              <div className="w-24 h-24 rounded-2xl overflow-hidden border border-slate-100 shrink-0">
                                <img src={result.data.images[0]} className="w-full h-full object-cover" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-slate-900 truncate mb-1">{result.data.name}</h4>
                                <p className="text-xs text-slate-500 line-clamp-2 mb-3">{stripHtml(result.data.description)}</p>
                                <div className="flex items-center gap-4">
                                  <div className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                                    {formatNumber(result.data.price)}đ
                                  </div>
                                  <div className="text-xs font-bold text-slate-400">
                                    Kho: {result.data.stock_quantity}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center shrink-0">
                                <AlertCircle size={24} />
                              </div>
                              <div>
                                <h4 className="font-bold text-rose-900 text-sm">Lỗi xử lý: {result.fileName}</h4>
                                <p className="text-xs text-rose-600">{result.error}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {bulkAIResults.length > 0 && !bulkAILoading && (
                <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div className="text-sm font-medium text-slate-500">
                    Đã phân tích xong <span className="font-bold text-slate-900">{bulkAIResults.filter(r => r.success).length}</span> sản phẩm.
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => {
                        setBulkAIResults([]);
                        setBulkAIImages([]);
                      }}
                      className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all"
                    >
                      Hủy bỏ
                    </button>
                    <button 
                      onClick={saveBulkAIAddResults}
                      className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 flex items-center gap-2"
                    >
                      <Save size={18} />
                      Lưu tất cả sản phẩm
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add/Edit Product Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowModal(false);
                setIsEditing(false);
                setSelectedProduct(null);
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onPaste={handlePaste}
              className="relative bg-white w-full max-w-7xl rounded-3xl shadow-2xl p-8 h-[95vh] flex flex-col"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-black text-slate-900">{isEditing ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
                <div className="flex items-center gap-3">
                  <button 
                    type="button"
                    onClick={handleGenerateVideo}
                    disabled={isGeneratingVideo || !newProduct.name || newProduct.images.length === 0}
                    className="flex items-center gap-2 px-3 py-1.5 bg-rose-50 text-rose-600 rounded-xl text-sm font-bold hover:bg-rose-100 transition-all disabled:opacity-50"
                  >
                    {isGeneratingVideo ? <Loader2 className="animate-spin" size={16} /> : <Video size={16} />}
                    <span>Video AI</span>
                  </button>
                  <button 
                    type="button"
                    onClick={handleManualAIEdit}
                    disabled={isAiEditing || !newProduct.name}
                    className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-all disabled:opacity-50"
                  >
                    {isAiEditing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                    <span>Tối ưu bằng AI</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleAddProduct} className="flex-1 flex flex-col min-h-0">
                <div className="grid lg:grid-cols-2 gap-8 flex-1 overflow-y-auto pr-4 -mr-4 py-2">
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-1">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Mã sản phẩm</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-sm text-indigo-600"
                          value={newProduct.product_code}
                          onChange={e => setNewProduct({...newProduct, product_code: e.target.value})}
                          placeholder="Mã SP"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Tên sản phẩm</label>
                        <input 
                          required
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-sm"
                          value={newProduct.name}
                          onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                          placeholder="Ví dụ: iPhone 15 Pro Max"
                        />
                      </div>
                    </div>
                    {isEditing && (
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Đường dẫn tĩnh (Alias)</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-sm text-slate-500"
                          value={newProduct.alias}
                          onChange={e => setNewProduct({...newProduct, alias: e.target.value})}
                          placeholder="iphone-15-pro-max"
                        />
                        <p className="text-[10px] text-slate-400 mt-1 italic">* Để trống để hệ thống tự động tạo lại theo tên.</p>
                      </div>
                    )}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Mô tả chi tiết (Hỗ trợ Markdown)</label>
                      <div className="bg-slate-50 border border-slate-100 rounded-xl overflow-hidden min-h-[350px]">
                        <ReactQuill 
                          theme="snow"
                          value={newProduct.description}
                          onChange={val => setNewProduct({...newProduct, description: val})}
                          placeholder="Nhập mô tả chi tiết sản phẩm..."
                          className="h-[300px]"
                          modules={quillModules}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Giá vốn</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-amber-500 font-bold text-amber-600 text-base"
                          value={formatNumber(newProduct.cost_price)}
                          onChange={e => setNewProduct({...newProduct, cost_price: parseNumber(e.target.value)})}
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Giá bán</label>
                        <input 
                          required
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold text-indigo-600 text-base"
                          value={formatNumber(newProduct.price)}
                          onChange={e => setNewProduct({...newProduct, price: parseNumber(e.target.value)})}
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Giá thị trường</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 text-slate-400 line-through text-base"
                          value={formatNumber(newProduct.market_price)}
                          onChange={e => setNewProduct({...newProduct, market_price: parseNumber(e.target.value)})}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Danh mục</label>
                        <select 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-sm"
                          value={newProduct.category_id}
                          onChange={e => setNewProduct({...newProduct, category_id: e.target.value})}
                        >
                          <option value="">Chọn danh mục</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Thương hiệu</label>
                        <select 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-sm"
                          value={newProduct.brand_id}
                          onChange={e => setNewProduct({...newProduct, brand_id: e.target.value})}
                        >
                          <option value="">Chọn thương hiệu</option>
                          {brands.map(brand => (
                            <option key={brand.id} value={brand.id}>{brand.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Kho hàng</label>
                        <select 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-sm"
                          value={newProduct.warehouse_id}
                          onChange={e => setNewProduct({...newProduct, warehouse_id: e.target.value})}
                        >
                          <option value="">Chọn kho hàng</option>
                          {warehouses.map(wh => (
                            <option key={wh.id} value={wh.id}>{wh.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Tồn kho</label>
                        <input 
                          required
                          type="text" 
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold text-slate-700 text-base"
                          value={formatNumber(newProduct.stock_quantity)}
                          onChange={e => setNewProduct({...newProduct, stock_quantity: parseNumber(e.target.value)})}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Size sản phẩm & Số lượng</label>
                      <textarea 
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-sm min-h-[120px]"
                        value={newProduct.sizes || ''}
                        onChange={e => setNewProduct({...newProduct, sizes: e.target.value})}
                        placeholder="Ví dụ: Size 35 - Số lượng: 1&#10;Size 36 - Số lượng: 2"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <input 
                          type="checkbox" 
                          id="is_active"
                          className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          checked={newProduct.is_active === 1}
                          onChange={e => setNewProduct({...newProduct, is_active: e.target.checked ? 1 : 0})}
                        />
                        <label htmlFor="is_active" className="text-sm font-bold text-slate-700 cursor-pointer select-none">
                          Hiển thị sản phẩm
                        </label>
                      </div>
                      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <input 
                          type="checkbox" 
                          id="is_vat"
                          className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          checked={newProduct.is_vat === 1}
                          onChange={e => setNewProduct({...newProduct, is_vat: e.target.checked ? 1 : 0})}
                        />
                        <label htmlFor="is_vat" className="text-sm font-bold text-slate-700 cursor-pointer select-none">
                          ISVAT (Có xuất hóa đơn)
                        </label>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Hình ảnh sản phẩm (URL)</label>
                        <div className="flex gap-3">
                          <button 
                            type="button"
                            onClick={() => setShowMediaPicker(true)}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                          >
                            <LayoutGrid size={12} />
                            Chọn từ thư viện
                          </button>
                          <label className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer">
                            {isUploadingToMedia ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                            Tải lên Media
                            <input 
                              type="file" 
                              className="hidden" 
                              multiple
                              onChange={e => e.target.files && handleUploadToMedia(e.target.files)}
                              accept="image/*"
                            />
                          </label>
                          <button 
                            type="button"
                            onClick={handleManualAISearchImages}
                            disabled={isAiSearching || !newProduct.name}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 disabled:opacity-50"
                          >
                            {isAiSearching ? <Loader2 size={12} className="animate-spin" /> : <ImagePlus size={12} />}
                            AI tìm thêm ảnh
                          </button>
                        </div>
                      </div>
                      <div className="flex gap-2 mb-4">
                        <input 
                          type="text" 
                          className="flex-1 px-5 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm"
                          value={imageInput}
                          onChange={e => setImageInput(e.target.value)}
                          placeholder="Dán link hình ảnh..."
                        />
                        <button 
                          type="button"
                          onClick={() => {
                            const trimmedUrl = imageInput.trim();
                            if (trimmedUrl) {
                              if (trimmedUrl.startsWith('blob:')) {
                                alert("Link 'blob:' là link tạm thời của trình duyệt và không thể sử dụng được. Vui lòng tải ảnh về máy và sử dụng chức năng 'Thêm bằng AI' để tải ảnh lên, hoặc tìm link ảnh trực tiếp (bắt đầu bằng http/https).");
                                return;
                              }
                              
                              if (!trimmedUrl.startsWith('http') && !trimmedUrl.startsWith('data:')) {
                                alert("Link hình ảnh không hợp lệ. Link phải bắt đầu bằng http:// hoặc https://");
                                return;
                              }

                              setNewProduct({
                                ...newProduct,
                                images: [...newProduct.images, trimmedUrl]
                              });
                              setImageInput('');
                            }
                          }}
                          className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all"
                        >
                          Thêm
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        {newProduct.images.map((img, idx) => {
                          const isBlob = img.startsWith('blob:');
                          const isData = img.startsWith('data:');
                          const isExternal = (img.startsWith('http') || img.startsWith('//')) && 
                                            !img.includes(window.location.host) && 
                                            !img.includes('yuushopvn.com') && 
                                            !img.includes('/uploads/');
                          const isWebp = img.toLowerCase().endsWith('.webp');
                          const isLocal = img.startsWith('/') || img.includes(window.location.host) || img.includes('yuushopvn.com') || img.includes('/uploads/');
                          
                          // Check if URL is in mediaList (either as direct URL or source_url)
                          const mediaItem = Array.isArray(mediaList) ? mediaList.find(m => m.url === img || m.source_url === img) : null;

                          const isOptimized = !!mediaItem || (isWebp && isLocal);
                          const size = mediaItem?.size;
                          const displayUrl = (isExternal && !isBlob && !isData) 
                            ? `/api/image-proxy?url=${encodeURIComponent(img)}` 
                            : img;
                            
                          return (
                            <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 flex flex-col">
                              <div className="relative flex-1 overflow-hidden">
                                <img 
                                  src={displayUrl} 
                                  alt="" 
                                  className="w-full h-full object-cover" 
                                  referrerPolicy="no-referrer" 
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'https://placehold.co/400x400?text=Ảnh+lỗi';
                                    console.warn("Failed to load image:", img);
                                  }}
                                />
                                
                                {/* Badges */}
                                <div className="absolute top-1.5 left-1.5 flex flex-col gap-1 z-20">
                                  {isOptimized ? (
                                    <div className="px-1.5 py-0.5 bg-emerald-500 text-white text-[8px] font-black rounded shadow-sm flex items-center gap-1">
                                      <Check size={8} />
                                      ĐÃ TỐI ƯU
                                    </div>
                                  ) : (
                                    <div className="px-1.5 py-0.5 bg-orange-500 text-white text-[8px] font-black rounded shadow-sm flex items-center gap-1">
                                      <AlertCircle size={8} />
                                      CHƯA TỐI ƯU
                                    </div>
                                  )}
                                  {size && (
                                    <div className="px-1.5 py-0.5 bg-slate-900/80 text-white text-[8px] font-bold rounded shadow-sm backdrop-blur-sm">
                                      {(size / 1024).toFixed(1)} KB
                                    </div>
                                  )}
                                </div>

                                {/* Delete Button */}
                                <button 
                                  type="button"
                                  onClick={() => {
                                    setNewProduct({
                                      ...newProduct,
                                      images: newProduct.images.filter((_, i) => i !== idx)
                                    });
                                  }}
                                  className="absolute top-1.5 right-1.5 p-1.5 bg-rose-500 text-white rounded-full shadow-lg z-20 hover:bg-rose-600 transition-colors"
                                >
                                  <X size={12} />
                                </button>
                              </div>

                              {/* Optimization Action Bar */}
                              {!isOptimized && (
                                <button 
                                  type="button"
                                  onClick={() => handleImportToMedia(img, idx)}
                                  className="w-full py-2 bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center gap-1.5 hover:bg-indigo-700 transition-colors z-20"
                                >
                                  <Zap size={10} fill="currentColor" />
                                  TỐI ƯU NGAY
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 flex gap-4 border-t border-slate-100">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setIsEditing(false);
                      setSelectedProduct(null);
                    }}
                    className="flex-1 px-4 py-4 rounded-2xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="flex-[2] px-4 py-4 rounded-2xl font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSaving && <Loader2 className="animate-spin" size={20} />}
                    {isSaving ? 'Đang lưu...' : (isEditing ? 'Cập nhật sản phẩm' : 'Đăng sản phẩm')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      <MediaPickerModal 
        isOpen={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        multiple={true}
        onSelect={(urls) => {
          setNewProduct(prev => ({
            ...prev,
            images: [...prev.images, ...urls.filter(u => !prev.images.includes(u))]
          }));
        }}
      />

      <CategoryModal 
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        onSave={handleAddCategory}
        category={newCategory}
        setCategory={setNewCategory}
        isEditing={isEditingCategory}
      />

      <BrandModal 
        isOpen={showBrandModal}
        onClose={() => setShowBrandModal(false)}
        onSave={handleAddBrand}
        brand={newBrand}
        setBrand={setNewBrand}
        isEditing={isEditingBrand}
      />

      <ConfirmModal 
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setProductToDelete(null);
          setBrandToDelete(null);
          setCategoryToDelete(null);
          setDeleteType('single');
          setDeleteContext('product');
        }}
        onConfirm={() => {
          if (deleteContext === 'product') {
            if (deleteType === 'bulk') {
              handleBulkDeleteProducts();
            } else if (productToDelete) {
              handleDeleteProduct(productToDelete);
              setShowConfirmModal(false);
              setProductToDelete(null);
            }
          } else if (deleteContext === 'brand') {
            if (deleteType === 'bulk') {
              handleBulkDeleteBrands();
              setShowConfirmModal(false);
            } else if (brandToDelete) {
              handleDeleteBrand(brandToDelete);
              setShowConfirmModal(false);
              setBrandToDelete(null);
            }
          } else if (deleteContext === 'category') {
            if (categoryToDelete) {
              handleDeleteCategory(categoryToDelete);
              setShowConfirmModal(false);
              setCategoryToDelete(null);
            }
          }
        }}
        title={
          deleteContext === 'brand' 
            ? (deleteType === 'bulk' ? "Xóa hàng loạt thương hiệu" : "Xóa thương hiệu")
            : deleteContext === 'category'
              ? "Xóa danh mục"
              : (deleteType === 'bulk' ? "Xóa hàng loạt sản phẩm" : "Xóa sản phẩm")
        }
        message={
          deleteContext === 'brand'
            ? (deleteType === 'bulk' 
                ? `Bạn có chắc chắn muốn xóa ${selectedBrandIds.length} thương hiệu đã chọn? Hành động này không thể hoàn tác.`
                : "Bạn có chắc chắn muốn xóa thương hiệu này? Hành động này không thể hoàn tác.")
            : deleteContext === 'category'
              ? "Bạn có chắc chắn muốn xóa danh mục này? Hành động này không thể hoàn tác."
              : (deleteType === 'bulk' 
                  ? `Bạn có chắc chắn muốn xóa ${selectedProductIds.length} sản phẩm đã chọn? Hành động này không thể hoàn tác.`
                  : "Bạn có chắc chắn muốn xóa sản phẩm này? Hành động này không thể hoàn tác.")
        }
      />

      <AnimatePresence>
        {showVideoModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isGeneratingVideo && setShowVideoModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Video className="text-rose-500" size={20} />
                  Video AI Showcase
                </h3>
                {!isGeneratingVideo && (
                  <button onClick={() => setShowVideoModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <X size={20} className="text-slate-400" />
                  </button>
                )}
              </div>

              <div className="p-8">
                {isGeneratingVideo ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="relative mb-8">
                      <div className="w-24 h-24 border-4 border-rose-100 border-t-rose-500 rounded-full animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Video className="text-rose-500 animate-pulse" size={32} />
                      </div>
                    </div>
                    <h4 className="text-xl font-bold text-slate-900 mb-2">Đang tạo video bằng AI</h4>
                    <p className="text-slate-500 text-sm max-w-sm leading-relaxed">
                      {videoGenerationStatus}
                    </p>
                    <div className="mt-8 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 120, ease: "linear" }}
                        className="h-full bg-rose-500"
                      />
                    </div>
                    <p className="mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Vui lòng không đóng trình duyệt. Quá trình này có thể mất 1-3 phút.
                    </p>
                  </div>
                ) : generatedVideoUrl ? (
                  <div className="space-y-6">
                    <div className="aspect-video rounded-2xl overflow-hidden bg-black shadow-inner">
                      <video 
                        src={generatedVideoUrl} 
                        controls 
                        autoPlay 
                        className="w-full h-full"
                      />
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="flex gap-4">
                        <a 
                          href={generatedVideoUrl} 
                          download={`${newProduct.name || 'product'}-video.mp4`}
                          className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
                        >
                          <Download size={20} />
                          Tải video về máy
                        </a>
                        <button 
                          onClick={handleGenerateVideo}
                          className="flex-1 flex items-center justify-center gap-2 bg-rose-50 text-rose-600 py-4 rounded-2xl font-bold hover:bg-rose-100 transition-all"
                        >
                          <RefreshCw size={20} />
                          Thử lại
                        </button>
                      </div>
                      <Link 
                        to="/admin/video-ai" 
                        onClick={() => setShowVideoModal(false)}
                        className="w-full flex items-center justify-center gap-2 py-3 text-indigo-600 font-bold hover:underline"
                      >
                        <Eye size={18} /> Xem tất cả video trong Tab Video AI
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <AlertCircle className="text-rose-500 mx-auto mb-4" size={48} />
                    <p className="text-slate-600 font-medium">{videoGenerationStatus || "Đã có lỗi xảy ra trong quá trình tạo video."}</p>
                    <button 
                      onClick={handleGenerateVideo}
                      className="mt-6 px-8 py-3 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 transition-all shadow-lg shadow-rose-100"
                    >
                      Thử lại
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className={`fixed bottom-8 left-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 min-w-[300px] border ${
              notification.type === 'success' 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : notification.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${
              notification.type === 'success' ? 'bg-emerald-500' : 
              notification.type === 'info' ? 'bg-blue-500' : 
              'bg-red-500'
            }`} />
            <span className="font-medium">{notification.message}</span>
            <button 
              onClick={() => setNotification(null)}
              className="ml-auto p-1 hover:bg-black/5 rounded-lg transition-colors"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Extraction Modal */}
      <AnimatePresence>
        {showAIModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!aiLoading) {
                  setShowAIModal(false);
                  setAiStep('input');
                }
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onPaste={handlePasteAI}
              className={`relative bg-white w-full ${aiStep === 'result' ? 'max-w-5xl' : 'max-w-md'} rounded-3xl shadow-2xl p-8 transition-all duration-300 max-h-[90vh] overflow-y-auto`}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Thêm sản phẩm bằng AI</h2>
                    <p className="text-xs text-slate-500">
                      {aiStep === 'input' ? 'Tự động trích xuất thông tin từ hình ảnh' : 'Kiểm tra và chỉnh sửa thông tin đã trích xuất'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowAIModal(false);
                    setAiStep('input');
                  }}
                  className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              {aiStep === 'input' ? (
                <form onSubmit={handleAIExtract} className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Dán URL hình ảnh</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-emerald-500 transition-all text-sm"
                      placeholder="https://example.com/product-image.jpg"
                      value={aiImageUrl}
                      onChange={e => {
                        setAiImageUrl(e.target.value);
                        setAiImagePreview(null);
                      }}
                    />
                  </div>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-100"></div>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-slate-400 font-bold">Hoặc tải ảnh lên</span>
                    </div>
                  </div>

                  <div>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                      id="ai-image-upload"
                    />
                    <label 
                      htmlFor="ai-image-upload"
                      className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-200 rounded-2xl hover:border-emerald-500 hover:bg-emerald-50 transition-all cursor-pointer overflow-hidden"
                    >
                      {aiImagePreview ? (
                        <img src={aiImagePreview} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <Upload className="text-slate-400 mb-2" size={24} />
                          <span className="text-xs font-bold text-slate-500">Chọn ảnh từ thiết bị</span>
                        </>
                      )}
                    </label>
                  </div>

                  <div className="pt-4 flex gap-3">
                    <button 
                      type="button"
                      onClick={() => setShowAIModal(false)}
                      className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
                    >
                      Hủy
                    </button>
                    <button 
                      type="submit"
                      disabled={aiLoading || (!aiImageUrl && !aiImagePreview)}
                      className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {aiLoading ? (
                        <>
                          <RefreshCw size={18} className="animate-spin" />
                          Đang phân tích...
                        </>
                      ) : (
                        <>
                          <Sparkles size={18} />
                          Phân tích ảnh
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid md:grid-cols-5 gap-8">
                  {/* Image Preview Column */}
                  <div className="md:col-span-2 space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      {aiResult.images.map((img, idx) => {
                        const isExternal = img.startsWith('http') && !img.includes(window.location.host) && !img.includes('yuushopvn.com');
                        const isBlob = img.startsWith('blob:');
                        
                        const displayUrl = (isExternal && !isBlob) 
                          ? `/api/image-proxy?url=${encodeURIComponent(img)}` 
                          : img;
                          
                        return (
                          <div key={idx} className={`relative group aspect-square rounded-xl overflow-hidden border-2 transition-all ${idx === 0 ? 'col-span-2 border-emerald-500' : 'border-slate-100'}`}>
                            <img 
                              src={displayUrl} 
                              alt="" 
                              className="w-full h-full object-cover" 
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://placehold.co/400x400?text=Ảnh+lỗi';
                                if (isBlob) {
                                  console.warn("Blob URLs are session-specific and cannot be loaded across different origins or sessions.");
                                }
                              }}
                            />
                            <button 
                              onClick={() => setAiResult(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }))}
                              className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <X size={12} />
                            </button>
                            {idx === 0 && (
                              <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-bold rounded-md">Ảnh chính</div>
                            )}
                          </div>
                        );
                      })}
                      {/* Paste Placeholder */}
                      <div className="aspect-square rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400 group hover:border-indigo-300 hover:bg-indigo-50 transition-all cursor-pointer">
                        <div className="p-2 bg-white rounded-full shadow-sm mb-2 group-hover:scale-110 transition-transform">
                          <Plus size={20} className="text-slate-400 group-hover:text-indigo-500" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider">Dán ảnh (Ctrl+V)</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={handleAISearchImages}
                        disabled={aiSearchLoading}
                        className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-50 text-emerald-600 rounded-xl font-bold hover:bg-emerald-100 transition-all disabled:opacity-50"
                      >
                        {aiSearchLoading ? <RefreshCw size={18} className="animate-spin" /> : <Sparkles size={18} />}
                        AI tìm thêm ảnh
                      </button>
                      
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Dán link ảnh mới..."
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs"
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              const val = (e.target as HTMLInputElement).value;
                              if (val) {
                                setAiResult(prev => ({ ...prev, images: [...prev.images, val] }));
                                (e.target as HTMLInputElement).value = '';
                              }
                            }
                          }}
                        />
                      </div>

                      <button 
                        onClick={() => setAiStep('input')}
                        className="w-full flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                      >
                        <RefreshCw size={18} />
                        Phân tích lại từ đầu
                      </button>
                    </div>
                  </div>

                  {/* Info Column */}
                  <div className="md:col-span-3 space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-3">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Tên sản phẩm</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-emerald-500 font-bold"
                          value={aiResult.name}
                          onChange={e => setAiResult({...aiResult, name: e.target.value})}
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Thương hiệu</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-emerald-500 font-bold"
                          value={aiResult.brand_name}
                          onChange={e => setAiResult({...aiResult, brand_name: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Giá vốn</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-emerald-500 text-amber-600 font-bold"
                          value={formatNumber(aiResult.cost_price)}
                          onChange={e => setAiResult({...aiResult, cost_price: parseNumber(e.target.value)})}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Giá bán</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-emerald-500 text-emerald-600 font-bold"
                          value={formatNumber(aiResult.price)}
                          onChange={e => setAiResult({...aiResult, price: parseNumber(e.target.value)})}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Giá gốc</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-emerald-500 text-slate-400 line-through"
                          value={formatNumber(aiResult.market_price)}
                          onChange={e => setAiResult({...aiResult, market_price: parseNumber(e.target.value)})}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Mô tả chi tiết (Soạn thảo văn bản)</label>
                      <div className="bg-slate-50 border border-slate-100 rounded-xl overflow-hidden min-h-[250px]">
                        <ReactQuill 
                          theme="snow"
                          value={aiResult.description}
                          onChange={val => setAiResult({...aiResult, description: val})}
                          className="h-[200px]"
                          modules={quillModules}
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                      <button 
                        onClick={() => {
                          // Check for duplicate
                          const matched = products.find(p => p.name.toLowerCase() === aiResult.name.toLowerCase());
                          
                          // Try to match brand
                          let matchedBrandId: string | number = '';
                          if (aiResult.brand_name) {
                            const brand = brands.find(b => b.name.toLowerCase() === aiResult.brand_name.toLowerCase());
                            if (brand) matchedBrandId = brand.id;
                          }

                          const productData = {
                            product_code: '',
                            name: aiResult.name,
                            alias: '',
                            description: aiResult.description,
                            price: aiResult.price,
                            cost_price: aiResult.cost_price,
                            market_price: aiResult.market_price,
                            category_id: '',
                            brand_id: matchedBrandId,
                            warehouse_id: '',
                            stock_quantity: aiResult.stock_quantity,
                            images: aiResult.images,
                            sizes: aiResult.sizes || '',
                            is_active: 1,
                            is_vat: 0
                          };

                          if (matched) {
                            setDuplicateProduct(matched);
                            setPendingNewProduct(productData);
                            setShowDuplicateConfirmModal(true);
                          } else {
                            setNewProduct(productData);
                            setShowAIModal(false);
                            setAiStep('input');
                            setShowModal(true);
                            setIsEditing(false);
                          }
                        }}
                        className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200"
                      >
                        Xác nhận & Thêm sản phẩm
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <GSheetSyncModal 
        isOpen={showGSheetSyncModal}
        onClose={() => setShowGSheetSyncModal(false)}
        url={gsheetUrl}
        setUrl={setGsheetUrl}
        mapping={gsheetMapping}
        setMapping={setGsheetMapping}
        preview={gsheetPreview}
        onFetchPreview={fetchGSheetPreview}
        onSave={saveGSheetConfig}
        onSync={handleManualSync}
        fetchLoading={gsheetFetchLoading}
        saveLoading={gsheetSaveLoading}
        syncLoading={gsheetSyncLoading}
        syncProgress={gsheetSyncProgress}
        isActive={gsheetIsActive}
        setIsActive={setGsheetIsActive}
        lastSync={gsheetSyncConfig?.last_sync}
        categories={categories}
        warehouses={warehouses}
        selectedWarehouseId={gsheetWarehouseId}
        setSelectedWarehouseId={setGsheetWarehouseId}
        setSyncProgress={setGsheetSyncProgress}
      />
    </>
  );
};

const AdminCustomerOrders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/customer-orders');
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error('Failed to fetch customer orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      // We need a PATCH endpoint for this
      const res = await apiFetch(`/api/customer-orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const viewOrderDetails = async (id: number) => {
    try {
      const res = await apiFetch(`/api/customer-orders/${id}`);
      const data = await res.json();
      setSelectedOrder(data);
    } catch (err) {
      console.error('Failed to fetch order details:', err);
    }
  };

  if (loading) return <div className="p-8 text-center">Đang tải...</div>;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black text-slate-900">Đơn hàng khách hàng</h1>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Mã đơn</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Khách hàng</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tổng tiền</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Trạng thái</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Thanh toán</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Ngày đặt</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {orders.map(order => (
              <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4 font-bold text-slate-900">#{order.id}</td>
                <td className="px-6 py-4">
                  <div className="font-bold text-slate-900">{order.customer_name}</div>
                  <div className="text-xs text-slate-500">{order.customer_phone}</div>
                </td>
                <td className="px-6 py-4 font-black text-indigo-600">
                  {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(order.total_amount)}
                </td>
                <td className="px-6 py-4">
                  <select 
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    className={`text-xs font-bold px-3 py-1 rounded-full border-0 focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                      order.status === 'delivered' ? 'bg-emerald-50 text-emerald-600' :
                      order.status === 'cancelled' ? 'bg-rose-50 text-rose-600' :
                      order.status === 'shipped' ? 'bg-blue-50 text-blue-600' :
                      'bg-amber-50 text-amber-600'
                    }`}
                  >
                    <option value="pending">Chờ xử lý</option>
                    <option value="processing">Đang xử lý</option>
                    <option value="shipped">Đang giao</option>
                    <option value="delivered">Đã giao</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                    {order.payment_status === 'paid' ? 'Đã trả' : 'Chưa trả'}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-slate-500">
                  {new Date(order.created_at).toLocaleDateString('vi-VN')}
                </td>
                <td className="px-6 py-4">
                  <button 
                    onClick={() => viewOrderDetails(order.id)}
                    className="p-2 text-slate-400 hover:text-indigo-600 transition-all"
                  >
                    <Eye size={20} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh]">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Chi tiết đơn hàng #{selectedOrder.id}</h2>
                <p className="text-slate-500 text-sm">Ngày đặt: {new Date(selectedOrder.created_at).toLocaleString('vi-VN')}</p>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                className="p-3 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-rose-500 transition-all shadow-sm"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-8 overflow-y-auto flex-1 space-y-8">
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Thông tin khách hàng</h3>
                  <div className="space-y-2">
                    <p className="font-bold text-slate-900">{selectedOrder.customer_name}</p>
                    <p className="text-sm text-slate-600">{selectedOrder.customer_phone}</p>
                    <p className="text-sm text-slate-600">{selectedOrder.customer_email}</p>
                    <p className="text-sm text-slate-600">{selectedOrder.customer_address}</p>
                  </div>
                </div>
                <div>
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Thanh toán</h3>
                  <div className="space-y-2">
                    <p className="text-sm text-slate-600">Phương thức: <span className="font-bold text-slate-900 uppercase">{selectedOrder.payment_method}</span></p>
                    <p className="text-sm text-slate-600">Trạng thái: 
                      <span className={`ml-2 font-bold ${selectedOrder.payment_status === 'paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {selectedOrder.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                      </span>
                    </p>
                    {selectedOrder.is_vat_requested === 1 && (
                      <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                        <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-2">Yêu cầu hóa đơn VAT</p>
                        <p className="text-xs text-slate-700 font-bold">{selectedOrder.vat_company_name}</p>
                        <p className="text-[10px] text-slate-500">MST: {selectedOrder.vat_tax_code}</p>
                        <p className="text-[10px] text-slate-500">ĐC: {selectedOrder.vat_address}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Sản phẩm</h3>
                <div className="space-y-4">
                  {selectedOrder.items.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <img 
                        src={safeJsonParse(item.images)[0] || 'https://picsum.photos/seed/product/100/100'} 
                        alt={item.product_name} 
                        className="w-16 h-16 rounded-xl object-cover bg-white"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1">
                        <p className="font-bold text-slate-900">{item.product_name}</p>
                        <p className="text-xs text-slate-500">Số lượng: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-indigo-600">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}</p>
                        <p className="text-[10px] text-slate-400">Tổng: {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price * item.quantity)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 flex justify-between items-center">
                <span className="text-lg font-bold text-slate-900">Tổng cộng đơn hàng</span>
                <span className="text-3xl font-black text-indigo-600">
                  {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(selectedOrder.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const AdminVideos = () => {
  const [videos, setVideos] = useState<ProductVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [videoToDelete, setVideoToDelete] = useState<number | null>(null);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/product-videos');
      const data = await res.json();
      setVideos(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch videos", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      const res = await apiFetch(`/api/product-videos/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setVideos(prev => prev.filter(v => v.id !== id));
        setShowConfirmModal(false);
      }
    } catch (err) {
      console.error("Failed to delete video", err);
    }
  };

  const filteredVideos = videos.filter(v => 
    v.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.video_code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Quản lý Video AI</h1>
          <p className="text-slate-500 text-sm">Danh sách các video được tạo từ trí tuệ nhân tạo</p>
        </div>
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm theo tên sản phẩm hoặc mã video..." 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 text-sm font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100">
          <Loader2 className="animate-spin text-indigo-600 mb-4" size={40} />
          <p className="text-slate-500 font-medium">Đang tải danh sách video...</p>
        </div>
      ) : filteredVideos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVideos.map(video => (
            <motion.div 
              key={video.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden group hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300"
            >
              <div className="aspect-video bg-slate-900 relative group-hover:scale-[1.02] transition-transform duration-500">
                <video 
                  src={video.video_url} 
                  className="w-full h-full object-cover opacity-80"
                  onMouseOver={e => e.currentTarget.play()}
                  onMouseOut={e => {
                    e.currentTarget.pause();
                    e.currentTarget.currentTime = 0;
                  }}
                  muted
                  loop
                />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg">
                    <Video className="text-indigo-600" size={24} />
                  </div>
                </div>
                <div className="absolute top-3 right-3 flex gap-2">
                  <button 
                    onClick={() => {
                      setVideoToDelete(video.id);
                      setShowConfirmModal(true);
                    }}
                    className="p-2 bg-white/90 backdrop-blur-sm text-rose-600 rounded-xl shadow-sm hover:bg-rose-600 hover:text-white transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="absolute bottom-3 left-3">
                  <span className="px-2 py-1 bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold rounded-lg uppercase tracking-wider">
                    {video.resolution}
                  </span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-slate-900 line-clamp-1">{video.product_name || 'Sản phẩm không tên'}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Mã: {video.video_code}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Database size={14} />
                    <span className="text-xs font-medium">{video.file_size}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Clock size={14} />
                    <span className="text-[10px] font-medium">{new Date(video.created_at).toLocaleDateString('vi-VN')}</span>
                  </div>
                </div>
                <a 
                  href={video.video_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-600 hover:text-white transition-all"
                >
                  <Eye size={16} /> Xem video gốc
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-white p-20 rounded-3xl border border-dashed border-slate-300 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <Video className="text-slate-300" size={40} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Chưa có video nào</h3>
          <p className="text-slate-500 max-w-sm mx-auto">Bạn có thể tạo video AI từ trang quản lý sản phẩm để giới thiệu sản phẩm sinh động hơn.</p>
        </div>
      )}

      <ConfirmModal 
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={() => videoToDelete && handleDelete(videoToDelete)}
        title="Xóa Video AI"
        message="Bạn có chắc chắn muốn xóa video này? Hành động này không thể hoàn tác."
      />
    </div>
  );
};

const AdminWarehouses = () => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [warehouseToDelete, setWarehouseToDelete] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newWarehouse, setNewWarehouse] = useState({ name: '', address: '' });

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const fetchWarehouses = async () => {
    try {
      const res = await apiFetch('/api/warehouses');
      const data = await res.json();
      setWarehouses(data);
    } catch (err) {
      console.error('Failed to fetch warehouses');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = isEditing ? `/api/warehouses/${selectedId}` : '/api/warehouses';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWarehouse)
      });
      if (res.ok) {
        fetchWarehouses();
        setShowModal(false);
        setIsEditing(false);
        setSelectedId(null);
        setNewWarehouse({ name: '', address: '' });
      }
    } catch (err) {
      console.error('Failed to save warehouse');
    }
  };

  const handleEditClick = (warehouse: Warehouse) => {
    setNewWarehouse({ name: warehouse.name, address: warehouse.address });
    setSelectedId(warehouse.id);
    setIsEditing(true);
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await apiFetch(`/api/warehouses/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchWarehouses();
      } else {
        const errorData = await res.json();
        console.error('Delete failed:', errorData);
      }
    } catch (err) {
      console.error('Failed to delete warehouse', err);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý kho hàng</h1>
          <p className="text-slate-500">Quản lý danh sách các kho hàng trong hệ thống</p>
        </div>
        <button 
          onClick={() => {
            setIsEditing(false);
            setSelectedId(null);
            setNewWarehouse({ name: '', address: '' });
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus size={20} />
          Thêm kho hàng
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-sm font-bold text-slate-600">Tên kho</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600">Địa chỉ</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600">Ngày tạo</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {warehouses.map((warehouse) => (
                <tr key={warehouse.id} className="border-b border-slate-100 hover:bg-slate-50 transition-all">
                  <td className="px-6 py-4 font-bold text-slate-900">{warehouse.name}</td>
                  <td className="px-6 py-4 text-slate-600">{warehouse.address || 'N/A'}</td>
                  <td className="px-6 py-4 text-slate-400 text-sm">
                    {new Date(warehouse.created_at).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleEditClick(warehouse)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Pencil size={18} />
                      </button>
                      <button 
                        onClick={() => {
                          setWarehouseToDelete(warehouse.id);
                          setShowConfirmModal(true);
                        }}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-8"
            >
              <h2 className="text-xl font-bold text-slate-900 mb-6">
                {isEditing ? 'Chỉnh sửa kho hàng' : 'Thêm kho hàng mới'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Tên kho</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={newWarehouse.name}
                    onChange={e => setNewWarehouse({...newWarehouse, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Địa chỉ</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={newWarehouse.address}
                    onChange={e => setNewWarehouse({...newWarehouse, address: e.target.value})}
                  />
                </div>
                
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                  >
                    {isEditing ? 'Cập nhật' : 'Thêm kho'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal 
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setWarehouseToDelete(null);
        }}
        onConfirm={() => warehouseToDelete && handleDelete(warehouseToDelete)}
        title="Xóa kho hàng"
        message="Bạn có chắc chắn muốn xóa kho hàng này? Hành động này không thể hoàn tác."
      />
    </div>
  );
};

const AdminCustomers = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [groups, setGroups] = useState<CustomerGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'customers' | 'groups'>('customers');
  const [showModal, setShowModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [deleteType, setDeleteType] = useState<'customer' | 'group' | null>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newCustomer, setNewCustomer] = useState({ name: '', email: '', phone: '', address: '', group_id: '' });
  const [newGroup, setNewGroup] = useState({ name: '', description: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [cRes, gRes] = await Promise.all([
        apiFetch('/api/customers'),
        apiFetch('/api/customer-groups')
      ]);
      const [cData, gData] = await Promise.all([cRes.json(), gRes.json()]);
      setCustomers(cData);
      setGroups(gData);
    } catch (err) {
      console.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = isEditing ? `/api/customers/${selectedId}` : '/api/customers';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCustomer)
      });
      if (res.ok) {
        fetchData();
        setShowModal(false);
        setIsEditing(false);
        setSelectedId(null);
        setNewCustomer({ name: '', email: '', phone: '', address: '', group_id: '' });
      }
    } catch (err) {
      console.error('Failed to save customer');
    }
  };

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = isEditing ? `/api/customer-groups/${selectedId}` : '/api/customer-groups';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newGroup)
      });
      if (res.ok) {
        fetchData();
        setShowModal(false);
        setIsEditing(false);
        setSelectedId(null);
        setNewGroup({ name: '', description: '' });
      }
    } catch (err) {
      console.error('Failed to save group');
    }
  };

  const handleEditCustomerClick = (customer: Customer) => {
    setNewCustomer({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      group_id: customer.group_id?.toString() || ''
    });
    setSelectedId(customer.id);
    setIsEditing(true);
    setShowModal(true);
  };

  const handleEditGroupClick = (group: CustomerGroup) => {
    setNewGroup({
      name: group.name,
      description: group.description
    });
    setSelectedId(group.id);
    setIsEditing(true);
    setShowModal(true);
  };

  const handleDeleteCustomer = async (id: number) => {
    try {
      await apiFetch(`/api/customers/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (err) {
      console.error('Failed to delete customer');
    }
  };

  const handleDeleteGroup = async (id: number) => {
    try {
      await apiFetch(`/api/customer-groups/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (err) {
      console.error('Failed to delete group');
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý khách hàng</h1>
          <p className="text-slate-500">Quản lý cơ sở dữ liệu và phân nhóm khách hàng</p>
        </div>
        <button 
          onClick={() => {
            setIsEditing(false);
            setSelectedId(null);
            setNewCustomer({ name: '', email: '', phone: '', address: '', group_id: '' });
            setNewGroup({ name: '', description: '' });
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus size={20} />
          {activeTab === 'customers' ? 'Thêm khách hàng' : 'Thêm nhóm'}
        </button>
      </div>

      <div className="flex gap-4 mb-6 border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('customers')}
          className={`px-4 py-2 font-bold transition-all border-b-2 ${activeTab === 'customers' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}
        >
          Danh sách khách hàng
        </button>
        <button 
          onClick={() => setActiveTab('groups')}
          className={`px-4 py-2 font-bold transition-all border-b-2 ${activeTab === 'groups' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}
        >
          Nhóm khách hàng
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : activeTab === 'customers' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-sm font-bold text-slate-600">Tên khách hàng</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600">Email</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600">Số điện thoại</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600">Nhóm</th>
                <th className="px-6 py-4 text-sm font-bold text-slate-600 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id} className="border-b border-slate-100 hover:bg-slate-50 transition-all">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{customer.name}</div>
                    <div className="text-xs text-slate-400">{customer.address}</div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{customer.email}</td>
                  <td className="px-6 py-4 text-slate-600">{customer.phone}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold">
                      {customer.group_name || 'Chưa phân nhóm'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleEditCustomerClick(customer)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Pencil size={18} />
                      </button>
                      <button 
                        onClick={() => {
                          setItemToDelete(customer.id);
                          setDeleteType('customer');
                          setShowConfirmModal(true);
                        }}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((group) => (
            <div key={group.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                  <Users size={24} />
                </div>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => handleEditGroupClick(group)}
                    className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                  >
                    <Pencil size={18} />
                  </button>
                  <button 
                    onClick={() => {
                      setItemToDelete(group.id);
                      setDeleteType('group');
                      setShowConfirmModal(true);
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">{group.name}</h3>
              <p className="text-slate-500 text-sm mb-4">{group.description}</p>
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-400">
                  {new Date(group.created_at).toLocaleDateString('vi-VN')}
                </span>
                <span className="text-xs font-bold text-indigo-600">
                  {customers.filter(c => c.group_id === group.id).length} khách hàng
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-8"
            >
              <h2 className="text-xl font-bold text-slate-900 mb-6">
                {activeTab === 'customers' 
                  ? (isEditing ? 'Chỉnh sửa khách hàng' : 'Thêm khách hàng mới') 
                  : (isEditing ? 'Chỉnh sửa nhóm' : 'Thêm nhóm mới')}
              </h2>
              
              <form onSubmit={activeTab === 'customers' ? handleAddCustomer : handleAddGroup} className="space-y-4">
                {activeTab === 'customers' ? (
                  <>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Tên khách hàng</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                        value={newCustomer.name}
                        onChange={e => setNewCustomer({...newCustomer, name: e.target.value})}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Email</label>
                        <input 
                          type="email" 
                          className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                          value={newCustomer.email}
                          onChange={e => setNewCustomer({...newCustomer, email: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Số điện thoại</label>
                        <input 
                          type="text" 
                          className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                          value={newCustomer.phone}
                          onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Địa chỉ</label>
                      <input 
                        type="text" 
                        className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                        value={newCustomer.address}
                        onChange={e => setNewCustomer({...newCustomer, address: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Nhóm khách hàng</label>
                      <select 
                        className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                        value={newCustomer.group_id}
                        onChange={e => setNewCustomer({...newCustomer, group_id: e.target.value})}
                      >
                        <option value="">Chưa phân nhóm</option>
                        {groups.map(g => (
                          <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Tên nhóm</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                        value={newGroup.name}
                        onChange={e => setNewGroup({...newGroup, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Mô tả</label>
                      <textarea 
                        className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 min-h-[100px]"
                        value={newGroup.description}
                        onChange={e => setNewGroup({...newGroup, description: e.target.value})}
                      />
                    </div>
                  </>
                )}
                
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                  >
                    {activeTab === 'customers' 
                      ? (isEditing ? 'Cập nhật' : 'Thêm khách hàng') 
                      : (isEditing ? 'Cập nhật' : 'Thêm nhóm')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal 
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setItemToDelete(null);
          setDeleteType(null);
        }}
        onConfirm={() => {
          if (itemToDelete) {
            if (deleteType === 'customer') handleDeleteCustomer(itemToDelete);
            else if (deleteType === 'group') handleDeleteGroup(itemToDelete);
          }
        }}
        title={deleteType === 'customer' ? 'Xóa khách hàng' : 'Xóa nhóm khách hàng'}
        message={`Bạn có chắc chắn muốn xóa ${deleteType === 'customer' ? 'khách hàng' : 'nhóm'} này? Hành động này không thể hoàn tác.`}
      />
    </div>
  );
};

const MediaPickerModal = ({ 
  isOpen, 
  onClose, 
  onSelect, 
  multiple = false 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSelect: (urls: string[]) => void,
  multiple?: boolean
}) => {
  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      fetchMedia();
      setSelectedUrls([]);
    }
  }, [isOpen]);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/media');
      const data = await res.json();
      setMedia(data.filter((m: any) => m.type === 'image'));
    } catch (err) {
      console.error('Failed to fetch media:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (url: string) => {
    if (multiple) {
      if (selectedUrls.includes(url)) {
        setSelectedUrls(selectedUrls.filter(u => u !== url));
      } else {
        setSelectedUrls([...selectedUrls, url]);
      }
    } else {
      onSelect([url]);
      onClose();
    }
  };

  const handleConfirm = () => {
    onSelect(selectedUrls);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative bg-white w-full max-w-4xl rounded-3xl shadow-2xl p-8 max-h-[80vh] flex flex-col"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-slate-900">Chọn từ thư viện Media</h2>
              <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-all">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0">
              {loading ? (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                    <div key={i} className="aspect-square bg-slate-100 animate-pulse rounded-xl"></div>
                  ))}
                </div>
              ) : media.length === 0 ? (
                <div className="text-center py-20 text-slate-400 italic">Thư viện trống</div>
              ) : (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {media.map(item => (
                    <button 
                      key={item.id}
                      onClick={() => handleSelect(item.url)}
                      className={`relative aspect-square rounded-xl overflow-hidden border-4 transition-all ${selectedUrls.includes(item.url) ? 'border-indigo-600' : 'border-transparent hover:border-slate-200'}`}
                    >
                      <img src={item.url} alt="" className="w-full h-full object-cover" />
                      {selectedUrls.includes(item.url) && (
                        <div className="absolute top-2 right-2 bg-indigo-600 text-white rounded-full p-1">
                          <CheckCircle2 size={16} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {multiple && selectedUrls.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={handleConfirm}
                  className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                >
                  Xác nhận ({selectedUrls.length})
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const AdminMedia = () => {
  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncingFTP, setSyncingFTP] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0 });
  const [dragActive, setDragActive] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [originUrl, setOriginUrl] = useState('');
  const [syncResults, setSyncResults] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm,
    });
  };

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/media');
      if (!res.ok) throw new Error('Không thể tải danh sách media');
      const data = await res.json();
      setMedia(data);
    } catch (err) {
      console.error('Failed to fetch media:', err);
      setUploadError('Không thể tải danh sách media từ máy chủ');
    } finally {
      setLoading(false);
    }
  };

  const handleSyncFromFTP = () => {
    showConfirm(
      'Xác nhận quét FTP',
      'Bạn có muốn quét lại toàn bộ thư mục trên máy chủ FTP để cập nhật danh sách không?',
      async () => {
        setSyncingFTP(true);
        setUploadError(null);
        setSuccessMessage(null);
        try {
          const res = await apiFetch('/api/media/sync-from-ftp', { method: 'POST' });
          let data;
          try {
            data = await res.json();
          } catch (e) {
            throw new Error('Máy chủ trả về phản hồi không hợp lệ');
          }
          
          if (res.ok) {
            setSuccessMessage(data.message || 'Đồng bộ thành công!');
            fetchMedia();
          } else {
            setUploadError(data.error || 'Lỗi khi đồng bộ từ FTP');
          }
        } catch (err) {
          console.error('Sync FTP error:', err);
          setUploadError(err instanceof Error ? err.message : 'Lỗi kết nối khi đồng bộ từ FTP. Vui lòng kiểm tra cấu hình FTP.');
        } finally {
          setSyncingFTP(false);
        }
      }
    );
  };

  const handleDeduplicateMedia = () => {
    showConfirm(
      'Xác nhận xóa trùng lặp',
      'Hệ thống sẽ tìm và xóa các bản ghi media bị trùng lặp dựa trên URL gốc hoặc tên và kích thước tệp. Bạn có muốn tiếp tục?',
      async () => {
        setCleaning(true);
        setUploadError(null);
        setSuccessMessage(null);
        try {
          const res = await apiFetch('/api/media/deduplicate', { method: 'POST' });
          let data;
          try {
            data = await res.json();
          } catch (e) {
            throw new Error('Máy chủ trả về phản hồi không hợp lệ');
          }
          
          if (res.ok) {
            setSuccessMessage(data.message || 'Đã xóa các bản ghi trùng lặp!');
            fetchMedia();
          } else {
            setUploadError(data.error || 'Lỗi khi xóa trùng lặp');
          }
        } catch (err) {
          console.error('Deduplicate error:', err);
          setUploadError(err instanceof Error ? err.message : 'Lỗi kết nối khi xóa trùng lặp');
        } finally {
          setCleaning(false);
        }
      }
    );
  };

  const handleCleanupMissing = () => {
    showConfirm(
      'Xác nhận dọn dẹp',
      'Bạn có muốn dọn dẹp các bản ghi trong cơ sở dữ liệu mà không còn tệp tin tương ứng trên máy chủ FTP không?',
      async () => {
        setCleaning(true);
        setUploadError(null);
        setSuccessMessage(null);
        try {
          const res = await apiFetch('/api/media/cleanup-missing', { method: 'POST' });
          let data;
          try {
            data = await res.json();
          } catch (e) {
            throw new Error('Máy chủ trả về phản hồi không hợp lệ');
          }
          
          if (res.ok) {
            setSuccessMessage(data.message || 'Dọn dẹp thành công!');
            fetchMedia();
          } else {
            setUploadError(data.error || 'Lỗi khi dọn dẹp dữ liệu');
          }
        } catch (err) {
          console.error('Cleanup error:', err);
          setUploadError(err instanceof Error ? err.message : 'Lỗi kết nối khi dọn dẹp dữ liệu');
        } finally {
          setCleaning(false);
        }
      }
    );
  };

  const handleDeleteAll = () => {
    showConfirm(
      'CẢNH BÁO XÓA TẤT CẢ',
      'Bạn có chắc chắn muốn xóa TOÀN BỘ bản ghi media trong cơ sở dữ liệu không? Thao tác này không thể hoàn tác.',
      async () => {
        setCleaning(true);
        setUploadError(null);
        setSuccessMessage(null);
        try {
          const res = await apiFetch('/api/media/delete-all', { method: 'POST' });
          let data;
          try {
            data = await res.json();
          } catch (e) {
            throw new Error('Máy chủ trả về phản hồi không hợp lệ');
          }
          
          if (res.ok) {
            setSuccessMessage(data.message || 'Đã xóa toàn bộ media!');
            fetchMedia();
          } else {
            setUploadError(data.error || 'Lỗi khi xóa dữ liệu');
          }
        } catch (err) {
          console.error('Delete all error:', err);
          setUploadError(err instanceof Error ? err.message : 'Lỗi kết nối khi xóa dữ liệu');
        } finally {
          setCleaning(false);
        }
      }
    );
  };

  const handleSyncProductImages = () => {
    showConfirm(
      'Xác nhận đồng bộ ảnh SP',
      'Hệ thống sẽ quét toàn bộ sản phẩm và tải các ảnh từ URL bên ngoài về thư viện Media. Bạn có muốn tiếp tục?',
      async () => {
        setSyncing(true);
        setSyncProgress({ current: 0, total: 0 });
        setUploadError(null);
        setSuccessMessage(null);
        try {
          const res = await apiFetch('/api/products?all=true');
          const products = await res.json();
          setSyncProgress({ current: 0, total: products.length });
          
          let count = 0;
          for (let pIdx = 0; pIdx < products.length; pIdx++) {
            const product = products[pIdx];
            setSyncProgress(prev => ({ ...prev, current: pIdx + 1 }));
            
            let images = [];
            try {
              images = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
              if (!Array.isArray(images)) images = [];
            } catch (e) {
              continue;
            }
            
            const updatedImages = [...images];
            let changed = false;
            for (let i = 0; i < images.length; i++) {
              const img = images[i];
              if (img && typeof img === 'string' && img.startsWith('http') && !img.includes(window.location.host)) {
                try {
                  const importRes = await apiFetch('/api/media/import-url', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: img })
                  });
                  const data = await importRes.json();
                  if (importRes.ok) {
                    updatedImages[i] = data.url;
                    changed = true;
                    count++;
                  }
                } catch (err) {
                  console.error('Failed to import image:', img, err);
                }
              }
            }
            
            if (changed) {
              const updateData = {
                ...product,
                images: JSON.stringify(updatedImages)
              };
              
              await apiFetch(`/api/products/${product.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updateData)
              });
            }
          }
          setSuccessMessage(`Đã đồng bộ xong ${count} ảnh sản phẩm!`);
          fetchMedia();
        } catch (err) {
          console.error('Sync error:', err);
          setUploadError('Lỗi khi đồng bộ ảnh sản phẩm');
        } finally {
          setSyncing(false);
          setSyncProgress({ current: 0, total: 0 });
        }
      }
    );
  };

  const handleSyncFromOrigin = async () => {
    if (!originUrl) {
      console.warn('Vui lòng nhập URL ứng dụng gốc');
      return;
    }
    setSyncing(true);
    setSyncResults(null);
    try {
      const res = await apiFetch('/api/media/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originUrl })
      });
      const data = await res.json();
      if (res.ok) {
        setSyncResults(data);
        fetchMedia();
      } else {
        console.error(data.error || 'Lỗi khi đồng bộ');
      }
    } catch (err) {
      console.error('Sync error:', err);
    } finally {
      setSyncing(false);
    }
  };

  const fetchOriginUrl = async () => {
    try {
      const res = await apiFetch('/api/settings/origin_url');
      const data = await res.json();
      if (data.value) {
        setOriginUrl(data.value);
      }
    } catch (err) {
      console.error('Failed to fetch origin url:', err);
    }
  };

  useEffect(() => {
    fetchMedia();
    fetchOriginUrl();
  }, []);

  const handleUpload = async (files: FileList) => {
    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }

    try {
      const res = await apiFetch('/api/media/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        fetchMedia();
        
        // Check for any errors in the bulk upload
        const errors = data.filter((item: any) => item.error);
        if (errors.length > 0) {
          const successfulCount = data.length - errors.length;
          alert(`Đã tải lên ${successfulCount} file. Có ${errors.length} file lỗi.`);
        }
      } else {
        setUploadError(data.error || 'Tải lên thất bại');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setUploadError('Lỗi kết nối khi tải lên máy chủ FTP. Vui lòng kiểm tra lại cấu hình.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (id: number) => {
    showConfirm(
      'Xác nhận xóa',
      'Bạn có chắc chắn muốn xóa tệp này? Thao tác này sẽ xóa tệp trên cả máy chủ FTP.',
      async () => {
        setUploadError(null);
        setSuccessMessage(null);
        try {
          const res = await apiFetch(`/api/media/${id}`, { method: 'DELETE' });
          let data;
          try {
            data = await res.json();
          } catch (e) {
            throw new Error('Máy chủ trả về phản hồi không hợp lệ');
          }
          
          if (res.ok) {
            setSuccessMessage('Đã xóa tệp thành công!');
            fetchMedia();
          } else {
            setUploadError(data.error || 'Lỗi khi xóa tệp');
          }
        } catch (err) {
          console.error('Delete error:', err);
          setUploadError('Lỗi kết nối khi xóa tệp');
        }
      }
    );
  };

  const copyToClipboard = (url: string) => {
    const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl);
    alert('Đã sao chép đường dẫn!');
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setUploadError(null);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Thư viện Media</h1>
          <p className="text-slate-500 mt-2 text-lg">Quản lý hình ảnh và video trực tiếp trên máy chủ FTP</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            onClick={handleSyncFromFTP}
            disabled={syncingFTP}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={syncingFTP ? "animate-spin" : ""} size={18} />
            {syncingFTP ? "Đang quét..." : "Quét Host FTP"}
          </button>
          <button 
            onClick={handleDeduplicateMedia}
            disabled={cleaning}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-amber-600 rounded-2xl font-bold hover:bg-amber-50 hover:border-amber-100 transition-all disabled:opacity-50 shadow-sm"
          >
            <Copy className={cleaning ? "animate-spin" : ""} size={18} />
            {cleaning ? "Đang xóa..." : "Xóa trùng lặp"}
          </button>
          <button 
            onClick={handleCleanupMissing}
            disabled={cleaning}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-rose-600 rounded-2xl font-bold hover:bg-rose-50 hover:border-rose-100 transition-all disabled:opacity-50 shadow-sm"
          >
            <Trash2 className={cleaning ? "animate-spin" : ""} size={18} />
            {cleaning ? "Đang dọn..." : "Dọn dẹp DB"}
          </button>
          <button 
            onClick={handleDeleteAll}
            disabled={cleaning}
            className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 transition-all disabled:opacity-50 shadow-md"
          >
            <Trash2 className={cleaning ? "animate-spin" : ""} size={18} />
            {cleaning ? "Đang xóa..." : "Xóa tất cả"}
          </button>
          <button 
            onClick={handleSyncProductImages}
            disabled={syncing}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 shadow-lg shadow-indigo-100"
          >
            {syncing ? (
              <div className="flex items-center gap-2">
                <RefreshCw className="animate-spin" size={18} />
                <span>{syncProgress.current}/{syncProgress.total}</span>
              </div>
            ) : <RefreshCw size={18} />}
            Đồng bộ ảnh SP
          </button>
          <label className="bg-emerald-600 text-white px-6 py-2.5 rounded-2xl font-bold cursor-pointer hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center gap-2">
            <Upload size={18} />
            Tải lên mới
            <input 
              type="file" 
              className="hidden" 
              multiple
              onChange={e => {
                if (e.target.files && e.target.files.length > 0) {
                  handleUpload(e.target.files);
                }
              }}
              accept="image/*,video/*"
            />
          </label>
        </div>
      </div>

      <div 
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-[2rem] p-16 text-center transition-all mb-10 ${dragActive ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-200 bg-slate-50/30'}`}
      >
        {uploading ? (
          <div className="flex flex-col items-center gap-5">
            <div className="relative">
              <Loader2 className="animate-spin text-indigo-600" size={64} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 bg-indigo-600 rounded-full animate-ping"></div>
              </div>
            </div>
            <div>
              <p className="font-black text-slate-900 text-2xl">Đang tải lên host...</p>
              <p className="text-slate-500 mt-1">Hệ thống đang nén ảnh và chuyển sang máy chủ FTP</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6">
            <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-indigo-600 shadow-xl shadow-slate-200/50">
              <ImagePlus size={40} />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">Kéo thả hình ảnh vào đây</p>
              <p className="text-slate-500 mt-1 text-lg">Tự động tối ưu hóa WebP để tăng tốc độ website</p>
            </div>
          </div>
        )}
      </div>

      {uploadError && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 p-6 bg-rose-50 border border-rose-100 rounded-3xl flex items-start gap-4 text-rose-700 shadow-sm"
        >
          <div className="bg-rose-100 p-2 rounded-xl">
            <AlertCircle size={24} />
          </div>
          <div className="flex-1">
            <p className="font-black text-lg">Thông báo lỗi</p>
            <p className="text-rose-600/80 mt-1 font-medium">{uploadError}</p>
          </div>
          <button 
            onClick={() => setUploadError(null)}
            className="p-2 hover:bg-rose-100 rounded-xl transition-all"
          >
            <X size={24} />
          </button>
        </motion.div>
      )}

      {successMessage && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 p-6 bg-emerald-50 border border-emerald-100 rounded-3xl flex items-start gap-4 text-emerald-700 shadow-sm"
        >
          <div className="bg-emerald-100 p-2 rounded-xl">
            <CheckCircle2 size={24} />
          </div>
          <div className="flex-1">
            <p className="font-black text-lg">Thành công</p>
            <p className="text-emerald-600/80 mt-1 font-medium">{successMessage}</p>
          </div>
          <button 
            onClick={() => setSuccessMessage(null)}
            className="p-2 hover:bg-emerald-100 rounded-xl transition-all"
          >
            <X size={24} />
          </button>
        </motion.div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => (
            <div key={i} className="aspect-square bg-slate-100 animate-pulse rounded-[2rem]"></div>
          ))}
        </div>
      ) : media.length === 0 ? (
        <div className="text-center py-20 bg-slate-50 rounded-[2rem] border border-slate-100">
          <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-slate-300 mx-auto mb-6 shadow-sm">
            <Image size={40} />
          </div>
          <p className="text-xl font-bold text-slate-900">Thư viện đang trống</p>
          <p className="text-slate-500 mt-2">Hãy tải lên hình ảnh đầu tiên của bạn</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {media.map((item, index) => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="group relative aspect-square bg-white rounded-[2rem] border border-slate-200 overflow-hidden hover:shadow-2xl hover:shadow-indigo-100/50 hover:-translate-y-1 transition-all duration-300"
            >
              {item.type === 'image' ? (
                <img 
                  src={item.url} 
                  alt={item.original_name} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full bg-slate-900 flex items-center justify-center text-white">
                  <Video size={40} />
                </div>
              )}
              
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-5">
                <p className="text-white text-xs font-bold truncate mb-3">{item.original_name}</p>
                <div className="flex gap-2">
                  <button 
                    onClick={() => copyToClipboard(item.url)}
                    className="flex-1 py-2.5 bg-white/20 hover:bg-white/30 text-white rounded-xl backdrop-blur-md transition-all flex items-center justify-center gap-2 text-xs font-bold"
                  >
                    <RefreshCw size={14} />
                    Link
                  </button>
                  <button 
                    onClick={() => handleDelete(item.id)}
                    className="p-2.5 bg-rose-500/80 hover:bg-rose-500 text-white rounded-xl backdrop-blur-md transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-[10px] text-white/60 font-medium">{(item.size / 1024).toFixed(1)} KB</span>
                  <span className="text-[10px] text-white/60 font-medium uppercase">{item.name.split('.').pop()}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Sync from Origin Modal */}
      <AnimatePresence>
        {showSyncModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                    <RefreshCw size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Đồng bộ từ App gốc</h3>
                    <p className="text-sm text-slate-500">Tải lại toàn bộ ảnh bị thiếu</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowSyncModal(false)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-all"
                >
                  <X size={24} className="text-slate-400" />
                </button>
              </div>

              <div className="p-8 space-y-6">
                {!syncResults ? (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">URL ỨNG DỤNG GỐC</label>
                      <input 
                        type="text"
                        value={originUrl}
                        onChange={e => setOriginUrl(e.target.value)}
                        placeholder="https://ais-dev-xxx.run.app"
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-emerald-500 transition-all font-medium text-slate-700"
                      />
                      <p className="text-[10px] text-slate-400 italic">
                        * Nhập URL của ứng dụng mà bạn đã remix (bao gồm cả https://)
                      </p>
                    </div>

                    <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex gap-3">
                      <AlertCircle className="text-amber-600 shrink-0" size={20} />
                      <p className="text-xs text-amber-700 leading-relaxed">
                        Hệ thống sẽ quét toàn bộ danh sách Media và tự động tải về những tệp tin còn thiếu từ ứng dụng gốc. Quá trình này có thể mất vài phút tùy vào số lượng ảnh.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-center mb-4">
                      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                        <Check size={32} />
                      </div>
                    </div>
                    <h4 className="text-center font-bold text-slate-900 text-lg">Đồng bộ hoàn tất!</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-4 rounded-2xl text-center">
                        <p className="text-xs text-slate-400 font-bold uppercase mb-1">Thành công</p>
                        <p className="text-2xl font-black text-emerald-600">{syncResults.synced}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl text-center">
                        <p className="text-xs text-slate-400 font-bold uppercase mb-1">Đã có sẵn</p>
                        <p className="text-2xl font-black text-slate-400">{syncResults.skipped}</p>
                      </div>
                    </div>
                    {syncResults.failed > 0 && (
                      <div className="bg-red-50 p-4 rounded-2xl text-center">
                        <p className="text-xs text-red-400 font-bold uppercase mb-1">Thất bại</p>
                        <p className="text-2xl font-black text-red-600">{syncResults.failed}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-8 bg-slate-50 flex gap-4">
                {!syncResults ? (
                  <>
                    <button 
                      onClick={() => setShowSyncModal(false)}
                      className="flex-1 py-4 rounded-2xl font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-all"
                    >
                      Hủy
                    </button>
                    <button 
                      onClick={handleSyncFromOrigin}
                      disabled={syncing || !originUrl}
                      className="flex-1 py-4 rounded-2xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {syncing ? <Loader2 className="animate-spin" size={20} /> : <Zap size={20} />}
                      {syncing ? 'Đang đồng bộ...' : 'Bắt đầu'}
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => {
                      setShowSyncModal(false);
                      setSyncResults(null);
                    }}
                    className="w-full py-4 rounded-2xl font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all"
                  >
                    Đóng
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal 
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

const AdminLayout = ({ children, user }: { children: React.ReactNode, user: User }) => {
  const location = useLocation();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Tổng quan', path: '/admin', roles: ['admin', 'editor', 'user'], group: 'orders' },
    { icon: <ShoppingCart size={20} />, label: 'Đơn hàng', path: '/admin/orders', roles: ['admin', 'editor', 'user'], group: 'orders' },
    { icon: <ClipboardList size={20} />, label: 'Quản lý Order', path: '/admin/order-requests', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <ShoppingBag size={20} />, label: 'Đơn hàng KH', path: '/admin/customer-orders', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <Package size={20} />, label: 'Sản phẩm', path: '/admin/products', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <Video size={20} />, label: 'Video AI', path: '/admin/video-ai', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <Warehouse size={20} />, label: 'Kho hàng', path: '/admin/warehouses', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <Users size={20} />, label: 'Khách hàng', path: '/admin/customers', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <FileText size={20} />, label: 'Bài viết', path: '/admin/posts', roles: ['admin', 'editor'], group: 'web' },
    { icon: <BookOpen size={20} />, label: 'Trang tĩnh', path: '/admin/pages', roles: ['admin', 'editor'], group: 'web' },
    { icon: <Palette size={20} />, label: 'Giao diện web', path: '/admin/themes', roles: ['admin'], group: 'web' },
    { icon: <MessageSquare size={20} />, label: 'Hội thoại', path: '/admin/facebook', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <Image size={20} />, label: 'Quản lý Media', path: '/admin/media', roles: ['admin', 'editor'], group: 'orders' },
    { icon: <Users size={20} />, label: 'Tài khoản', path: '/admin/users', roles: ['admin'], group: 'web' },
    { icon: <Settings size={20} />, label: 'Cài đặt chung', path: '/admin/general-settings', roles: ['admin'], group: 'web' },
    { icon: <Settings size={20} />, label: 'Cài đặt CSDL', path: '/admin/database-settings', roles: ['admin'], group: 'web' },
  ];

  const filteredMenuItems = menuItems.filter(item => item.roles.includes(user.role));
  const orderItems = filteredMenuItems.filter(item => item.group === 'orders');
  const webItems = filteredMenuItems.filter(item => item.group === 'web');

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-slate-100">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center overflow-hidden border border-slate-100">
              <img src="https://yuushopvn.com/images/products/1775457522708-logo.webp" alt="Yuu Shop Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </div>
            <span className="text-lg font-bold text-slate-900">Yuu Shop Admin</span>
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
          {orderItems.length > 0 && (
            <div>
              <h3 className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Quản trị đơn hàng</h3>
              <div className="space-y-1">
                {orderItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                      location.pathname === item.path 
                        ? 'bg-indigo-50 text-indigo-600' 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {webItems.length > 0 && (
            <div>
              <h3 className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Quản trị web</h3>
              <div className="space-y-1">
                {webItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                      location.pathname === item.path 
                        ? 'bg-indigo-50 text-indigo-600' 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </nav>
        <div className="p-4 border-t border-slate-100 space-y-1">
          <button 
            onClick={() => setIsChangePasswordOpen(true)}
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-slate-600 hover:bg-slate-50 w-full transition-all"
          >
            <ShieldCheck size={20} />
            Đổi mật khẩu
          </button>
          <button className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-red-600 hover:bg-red-50 w-full transition-all">
            <LogOut size={20} />
            Đăng xuất
          </button>
        </div>
      </aside>

      <ChangePasswordModal 
        isOpen={isChangePasswordOpen} 
        onClose={() => setIsChangePasswordOpen(false)} 
        userId={user.id} 
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-10">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm..." 
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="w-8 h-8 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-xs">
              AD
            </div>
          </div>
        </header>
        <div className="p-8 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

const AdminFacebookChat = () => {
  const [pages, setPages] = useState<any[]>([]);
  const [selectedPage, setSelectedPage] = useState<any>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConv, setSelectedConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Settings state
  const [showSettings, setShowSettings] = useState(false);
  const [fbAppId, setFbAppId] = useState('');
  const [fbAppSecret, setFbAppSecret] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    apiFetch('/api/facebook/pages')
      .then(res => res.json())
      .then(data => {
        setPages(data);
        if (data.length > 0) setSelectedPage(data[0]);
      });

    apiFetch('/api/settings/facebook')
      .then(res => res.json())
      .then(data => {
        setFbAppId(data.FB_APP_ID || '');
        setFbAppSecret(data.FB_APP_SECRET || '');
      });

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        window.location.reload();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiFetch('/api/settings/facebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId: fbAppId, appSecret: fbAppSecret })
      });
      alert('Đã lưu cấu hình Facebook!');
      setShowSettings(false);
    } catch (err) {
      alert('Lỗi khi lưu cấu hình');
    } finally {
      setSavingSettings(false);
    }
  };

  useEffect(() => {
    if (selectedPage) {
      apiFetch(`/api/facebook/conversations/${selectedPage.page_id}`)
        .then(res => res.json())
        .then(data => setConversations(data));
    }
  }, [selectedPage]);

  useEffect(() => {
    if (selectedConv && selectedPage) {
      apiFetch(`/api/facebook/messages/${selectedConv.id}?pageId=${selectedPage.page_id}`)
        .then(res => res.json())
        .then(data => setMessages(data));
    }
  }, [selectedConv, selectedPage]);

  const handleConnect = async () => {
    try {
      const res = await apiFetch('/api/auth/facebook/url');
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Lỗi kết nối');
        return;
      }
      window.open(data.url, 'fb_oauth', 'width=600,height=700');
    } catch (err) {
      alert('Không thể kết nối server');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConv || !selectedPage) return;

    const recipientId = selectedConv.participants.data.find((p: any) => p.id !== selectedPage.page_id)?.id;
    
    setLoading(true);
    try {
      await apiFetch('/api/facebook/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId: selectedPage.page_id,
          recipientId,
          message: newMessage
        })
      });
      setNewMessage('');
      // Refresh messages
      const msgRes = await apiFetch(`/api/facebook/messages/${selectedConv.id}?pageId=${selectedPage.page_id}`);
      const data = await msgRes.json();
      setMessages(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (pages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 bg-slate-50 relative">
        <button 
          onClick={() => setShowSettings(true)}
          className="absolute top-6 right-6 p-3 bg-white rounded-xl shadow-sm hover:bg-slate-50 text-slate-500"
        >
          <Settings size={20} />
        </button>

        <div className="bg-white p-12 rounded-3xl shadow-xl text-center max-w-md">
          <div className="w-20 h-20 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mx-auto mb-6">
            <MessageSquare size={40} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Kết nối Facebook</h2>
          <p className="text-slate-500 mb-8">Kết nối trang Facebook của bạn để quản lý tin nhắn và chat trực tiếp với khách hàng ngay tại đây.</p>
          <button 
            onClick={handleConnect}
            className="w-full bg-indigo-600 text-white font-bold py-4 rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
            <Globe size={20} /> Kết nối ngay
          </button>
        </div>

        {/* Settings Modal */}
        <AnimatePresence>
          {showSettings && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="p-8">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-slate-900">Cấu hình Facebook</h3>
                    <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600">
                      <X size={24} />
                    </button>
                  </div>
                  <form onSubmit={handleSaveSettings} className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Facebook App ID</label>
                      <input 
                        type="text"
                        className="w-full p-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500"
                        value={fbAppId}
                        onChange={e => setFbAppId(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Facebook App Secret</label>
                      <input 
                        type="password"
                        className="w-full p-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500"
                        value={fbAppSecret}
                        onChange={e => setFbAppSecret(e.target.value)}
                        required
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={savingSettings}
                      className="w-full bg-indigo-600 text-white font-bold py-4 rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50"
                    >
                      {savingSettings ? 'Đang lưu...' : 'Lưu cấu hình'}
                    </button>
                  </form>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="flex-1 flex overflow-hidden bg-white">
      {/* Conversations Sidebar */}
      <div className="w-80 border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-100">
          <select 
            className="w-full p-3 rounded-xl border-slate-200 font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500"
            value={selectedPage?.page_id}
            onChange={(e) => setSelectedPage(pages.find(p => p.page_id === e.target.value))}
          >
            {pages.map(p => (
              <option key={p.page_id} value={p.page_id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map(conv => {
            const lastMsg = conv.messages?.data[0];
            const participant = conv.participants.data.find((p: any) => p.id !== selectedPage.page_id);
            return (
              <button
                key={conv.id}
                onClick={() => setSelectedConv(conv)}
                className={`w-full p-4 flex items-start gap-3 border-b border-slate-50 transition-all text-left ${
                  selectedConv?.id === conv.id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-slate-200 flex-shrink-0 flex items-center justify-center text-slate-500 font-bold">
                  {participant?.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h4 className="font-bold text-slate-900 truncate">{participant?.name}</h4>
                    <span className="text-[10px] text-slate-400">
                      {new Date(conv.updated_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{lastMsg?.message || 'Tin nhắn mới'}</p>
                </div>
                {conv.unread_count > 0 && (
                  <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[10px] text-white font-bold">
                    {conv.unread_count}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-slate-50">
        {selectedConv ? (
          <>
            <div className="h-16 bg-white border-b border-slate-200 flex items-center px-6 justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                  {selectedConv.participants.data.find((p: any) => p.id !== selectedPage.page_id)?.name[0]}
                </div>
                <h3 className="font-bold text-slate-900">
                  {selectedConv.participants.data.find((p: any) => p.id !== selectedPage.page_id)?.name}
                </h3>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((msg: any) => {
                const isMe = msg.from.id === selectedPage.page_id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] p-4 rounded-2xl text-sm shadow-sm ${
                      isMe ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white text-slate-700 rounded-tl-none'
                    }`}>
                      {msg.message}
                      <div className={`text-[10px] mt-1 opacity-60 ${isMe ? 'text-right' : 'text-left'}`}>
                        {new Date(msg.created_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4 bg-white border-t border-slate-200">
              <form onSubmit={handleSendMessage} className="flex gap-3">
                <input 
                  type="text"
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 p-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500"
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                />
                <button 
                  type="submit"
                  disabled={loading || !newMessage.trim()}
                  className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50"
                >
                  <Send size={24} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <MessageSquare size={64} className="mb-4 opacity-20" />
            <p>Chọn một cuộc hội thoại để bắt đầu chat</p>
          </div>
        )}
      </div>
    </div>
  );
};

const AdminDashboard = () => {
  const [stats, setStats] = useState({ orders: 0, users: 0, posts: 0 });

  useEffect(() => {
    Promise.all([
      apiFetch('/api/orders').then(r => r.json()),
      apiFetch('/api/users').then(r => r.json()),
      apiFetch('/api/posts').then(r => r.json())
    ]).then(([orders, users, posts]) => {
      setStats({
        orders: Array.isArray(orders) ? orders.length : 0,
        users: Array.isArray(users) ? users.length : 0,
        posts: Array.isArray(posts) ? posts.length : 0
      });
    });
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-8">Tổng quan hệ thống</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {[
          { label: 'Tổng đơn hàng', value: stats.orders, icon: <ShoppingCart className="text-blue-600" />, bg: 'bg-blue-50' },
          { label: 'Tài khoản', value: stats.users, icon: <Users className="text-emerald-600" />, bg: 'bg-emerald-50' },
          { label: 'Bài viết', value: stats.posts, icon: <FileText className="text-amber-600" />, bg: 'bg-amber-50' }
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 ${stat.bg} rounded-2xl flex items-center justify-center`}>
                {stat.icon}
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">+12%</span>
            </div>
            <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
            <h3 className="text-3xl font-bold text-slate-900 mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>
      
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-6">Hoạt động gần đây</h3>
        <div className="space-y-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-colors">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <Package size={18} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-slate-900">Đơn hàng mới #ORD-00{i}</p>
                <p className="text-xs text-slate-500">Bởi khách hàng Nguyễn Văn {i}</p>
              </div>
              <span className="text-xs text-slate-400">2 giờ trước</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AdminOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ordersRes, productsRes, customersRes, warehousesRes] = await Promise.all([
        apiFetch('/api/orders').then(r => r.json()),
        apiFetch('/api/products').then(r => r.json()),
        apiFetch('/api/customers').then(r => r.json()),
        apiFetch('/api/warehouses').then(r => r.json())
      ]);
      setOrders(Array.isArray(ordersRes) ? ordersRes : []);
      setProducts(Array.isArray(productsRes) ? productsRes : []);
      setCustomers(Array.isArray(customersRes) ? customersRes : []);
      setWarehouses(Array.isArray(warehousesRes) ? warehousesRes : []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdate = async (id: number, field: string, value: any) => {
    setIsSaving(true);
    try {
      const response = await apiFetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value })
      });
      if (response.ok) {
        // Refresh to get calculated fields like profit
        const updatedOrders = await apiFetch('/api/orders').then(r => r.json());
        setOrders(updatedOrders);
      }
    } catch (error) {
      console.error('Error updating order:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const addRow = async () => {
    try {
      const response = await apiFetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_date: new Date().toISOString().split('T')[0],
          warehouse: 'Kho 1',
          payment_status: 'pending'
        })
      });
      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error adding row:', error);
    }
  };

  const deleteOrder = async (id: number) => {
    try {
      const response = await apiFetch(`/api/orders/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setOrders(prev => prev.filter(o => o.id !== id));
        setShowConfirmModal(false);
        setOrderToDelete(null);
      }
    } catch (error) {
      console.error('Error deleting order:', error);
    }
  };

  const filteredOrders = orders.filter(order => 
    (order.order_code?.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (order.tracking_code?.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (order.product_name?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) return <div className="p-8 text-center">Đang tải dữ liệu...</div>;

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-slate-900">Quản lý đơn hàng</h1>
          {isSaving && (
            <span className="text-xs text-indigo-600 flex items-center gap-1 animate-pulse">
              <div className="w-2 h-2 bg-indigo-600 rounded-full"></div>
              Đang lưu...
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm mã đơn, khách, sản phẩm..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm w-64"
            />
          </div>
          <button 
            onClick={addRow}
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-sm"
          >
            <Plus size={20} /> Thêm dòng
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-white border border-slate-200 rounded-xl shadow-sm">
        <table className="w-full text-[10px] border-collapse min-w-[2200px]">
          <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-300">
            <tr>
              <th className="p-2 border-r border-slate-300 w-10">STT</th>
              <th className="p-2 border-r border-slate-300 w-28">Ngày đơn</th>
              <th className="p-2 border-r border-slate-300 w-32">Kho</th>
              <th className="p-2 border-r border-slate-300 w-32">Mã đơn</th>
              <th className="p-2 border-r border-slate-300 w-32">Mã vận đơn</th>
              <th className="p-2 border-r border-slate-300 w-28">Ngày KNN</th>
              <th className="p-2 border-r border-slate-300 w-28">Ngày KVN</th>
              <th className="p-2 border-r border-slate-300 w-28">Ngày nhận</th>
              <th className="p-2 border-r border-slate-300 w-40">Sản phẩm</th>
              <th className="p-2 border-r border-slate-300 w-40">Khách hàng</th>
              <th className="p-2 border-r border-slate-300 w-48">Link đơn</th>
              <th className="p-2 border-r border-slate-300 w-16 text-center">SL</th>
              <th className="p-2 border-r border-slate-300 w-24 text-right">Giá ngoại</th>
              <th className="p-2 border-r border-slate-300 w-20 text-right">Tỷ giá</th>
              <th className="p-2 border-r border-slate-300 w-32 text-right">Giá mua VND</th>
              <th className="p-2 border-r border-slate-300 w-24 text-right">Cân thực</th>
              <th className="p-2 border-r border-slate-300 w-32 text-right">Giá bán</th>
              <th className="p-2 border-r border-slate-300 w-24 text-right">Cân khách</th>
              <th className="p-2 border-r border-slate-300 w-32 text-right">Lợi nhuận</th>
              <th className="p-2 border-r border-slate-300 w-32">Thanh toán</th>
              <th className="p-2 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order, index) => (
              <tr key={order.id} className="border-b border-slate-200 hover:bg-slate-50 group">
                <td className="p-1 border-r border-slate-200 text-center text-slate-400">{index + 1}</td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="date" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    defaultValue={order.order_date ? order.order_date.split('T')[0] : ''}
                    onBlur={(e) => {
                      if (e.target.value !== (order.order_date ? order.order_date.split('T')[0] : '')) {
                        handleUpdate(order.id, 'order_date', e.target.value);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <select 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    value={order.warehouse || ''}
                    onChange={(e) => handleUpdate(order.id, 'warehouse', e.target.value)}
                  >
                    <option value="">Chọn kho</option>
                    {warehouses.map(w => <option key={w.id} value={w.name}>{w.name}</option>)}
                  </select>
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="text" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none font-bold"
                    defaultValue={order.order_code}
                    onBlur={(e) => {
                      if (e.target.value !== order.order_code) {
                        handleUpdate(order.id, 'order_code', e.target.value);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="text" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    defaultValue={order.tracking_code}
                    onBlur={(e) => {
                      if (e.target.value !== order.tracking_code) {
                        handleUpdate(order.id, 'tracking_code', e.target.value);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="date" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    defaultValue={order.knn_date ? order.knn_date.split('T')[0] : ''}
                    onBlur={(e) => {
                      if (e.target.value !== (order.knn_date ? order.knn_date.split('T')[0] : '')) {
                        handleUpdate(order.id, 'knn_date', e.target.value);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="date" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    defaultValue={order.kvn_date ? order.kvn_date.split('T')[0] : ''}
                    onBlur={(e) => {
                      if (e.target.value !== (order.kvn_date ? order.kvn_date.split('T')[0] : '')) {
                        handleUpdate(order.id, 'kvn_date', e.target.value);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="date" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    defaultValue={order.received_date ? order.received_date.split('T')[0] : ''}
                    onBlur={(e) => {
                      if (e.target.value !== (order.received_date ? order.received_date.split('T')[0] : '')) {
                        handleUpdate(order.id, 'received_date', e.target.value);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <select 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    value={order.product_id || ''}
                    onChange={(e) => handleUpdate(order.id, 'product_id', e.target.value || null)}
                  >
                    <option value="">Chọn SP</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </td>
                <td className="p-0 border-r border-slate-200">
                  <select 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    value={order.customer_id || ''}
                    onChange={(e) => handleUpdate(order.id, 'customer_id', e.target.value || null)}
                  >
                    <option value="">Chọn khách</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="text" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    defaultValue={order.order_link}
                    onBlur={(e) => {
                      if (e.target.value !== order.order_link) {
                        handleUpdate(order.id, 'order_link', e.target.value);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="number" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none text-center"
                    defaultValue={order.quantity}
                    onBlur={(e) => {
                      if (parseInt(e.target.value) !== order.quantity) {
                        handleUpdate(order.id, 'quantity', parseInt(e.target.value) || 0);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="number" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none text-right"
                    defaultValue={order.unit_price_foreign}
                    onBlur={(e) => {
                      if (parseFloat(e.target.value) !== order.unit_price_foreign) {
                        handleUpdate(order.id, 'unit_price_foreign', parseFloat(e.target.value) || 0);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="number" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none text-right"
                    defaultValue={order.exchange_rate}
                    onBlur={(e) => {
                      if (parseFloat(e.target.value) !== order.exchange_rate) {
                        handleUpdate(order.id, 'exchange_rate', parseFloat(e.target.value) || 0);
                      }
                    }}
                  />
                </td>
                <td className="p-2 border-r border-slate-200 text-right font-medium text-slate-600 bg-slate-50">
                  {order.purchase_price_vnd?.toLocaleString()}
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="number" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none text-right"
                    defaultValue={order.actual_weight_cost}
                    onBlur={(e) => {
                      if (parseFloat(e.target.value) !== order.actual_weight_cost) {
                        handleUpdate(order.id, 'actual_weight_cost', parseFloat(e.target.value) || 0);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="number" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none text-right"
                    defaultValue={order.selling_price}
                    onBlur={(e) => {
                      if (parseFloat(e.target.value) !== order.selling_price) {
                        handleUpdate(order.id, 'selling_price', parseFloat(e.target.value) || 0);
                      }
                    }}
                  />
                </td>
                <td className="p-0 border-r border-slate-200">
                  <input 
                    type="number" 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none text-right"
                    defaultValue={order.customer_weight_cost}
                    onBlur={(e) => {
                      if (parseFloat(e.target.value) !== order.customer_weight_cost) {
                        handleUpdate(order.id, 'customer_weight_cost', parseFloat(e.target.value) || 0);
                      }
                    }}
                  />
                </td>
                <td className={`p-2 border-r border-slate-200 text-right font-bold ${order.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'} bg-slate-50`}>
                  {order.profit?.toLocaleString()}
                </td>
                <td className="p-0 border-r border-slate-200">
                  <select 
                    className="w-full p-2 bg-transparent border-none focus:ring-1 focus:ring-indigo-500 outline-none"
                    value={order.payment_status}
                    onChange={(e) => handleUpdate(order.id, 'payment_status', e.target.value)}
                  >
                    <option value="pending">Chờ TT</option>
                    <option value="paid">Đã TT</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </td>
                <td className="p-2 text-center">
                  <button 
                    onClick={() => {
                      setOrderToDelete(order.id);
                      setShowConfirmModal(true);
                    }}
                    className="text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal 
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setOrderToDelete(null);
        }}
        onConfirm={() => {
          if (orderToDelete) deleteOrder(orderToDelete);
        }}
        title="Xóa đơn hàng"
        message="Bạn có chắc chắn muốn xóa đơn hàng này? Hành động này không thể hoàn tác."
      />
    </div>
  );
};

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<number | null>(null);
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    password: '',
    role: 'user' as 'admin' | 'editor' | 'user'
  });

  const fetchUsers = () => {
    apiFetch('/api/users').then(r => r.json()).then(setUsers);
  };

  useEffect(fetchUsers, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = isEditing ? `/api/users/${selectedId}` : '/api/users';
    const method = isEditing ? 'PATCH' : 'POST';

    try {
      const response = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser)
      });

      if (response.ok) {
        setShowModal(false);
        fetchUsers();
        setNewUser({ username: '', email: '', password: '', role: 'user' });
        setIsEditing(false);
        setSelectedId(null);
      }
    } catch (error) {
      console.error('Error saving user:', error);
    }
  };

  const handleEdit = (user: User) => {
    setIsEditing(true);
    setSelectedId(user.id);
    setNewUser({
      username: user.username,
      email: user.email,
      password: '', // Don't pre-fill password
      role: user.role
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await apiFetch(`/api/users/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        fetchUsers();
        setShowConfirmModal(false);
        setUserToDelete(null);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Quản lý tài khoản</h1>
        <button 
          onClick={() => {
            setIsEditing(false);
            setNewUser({ username: '', email: '', password: '', role: 'user' });
            setShowModal(true);
          }}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all"
        >
          <Plus size={20} /> Thêm tài khoản
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">ID</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Tên đăng nhập</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Email</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Vai trò</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Ngày tham gia</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 text-slate-400">#{user.id}</td>
                <td className="px-6 py-4 font-bold text-slate-900">{user.username}</td>
                <td className="px-6 py-4 text-slate-600">{user.email}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    user.role === 'admin' ? 'bg-indigo-50 text-indigo-600' : 
                    user.role === 'editor' ? 'bg-emerald-50 text-emerald-600' :
                    'bg-slate-50 text-slate-600'
                  }`}>
                    {user.role === 'admin' ? 'Quản trị' : 
                     user.role === 'editor' ? 'Chỉnh sửa' : 'Thành viên'}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs text-slate-400">{new Date(user.created_at).toLocaleDateString()}</td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button 
                      onClick={() => handleEdit(user)}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                    >
                      <Pencil size={18} />
                    </button>
                    <button 
                      onClick={() => {
                        setUserToDelete(user.id);
                        setShowConfirmModal(true);
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-8"
            >
              <h2 className="text-xl font-bold text-slate-900 mb-6">
                {isEditing ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản mới'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Tên đăng nhập</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={newUser.username}
                    onChange={e => setNewUser({...newUser, username: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Email</label>
                  <input 
                    required
                    type="email" 
                    className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={newUser.email}
                    onChange={e => setNewUser({...newUser, email: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Mật khẩu {isEditing && '(Để trống nếu không đổi)'}
                  </label>
                  <input 
                    required={!isEditing}
                    type="password" 
                    className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={newUser.password}
                    onChange={e => setNewUser({...newUser, password: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Vai trò</label>
                  <select 
                    className="w-full px-4 py-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={newUser.role}
                    onChange={e => setNewUser({...newUser, role: e.target.value as any})}
                  >
                    <option value="admin">Quản trị toàn bộ</option>
                    <option value="editor">Người chỉnh sửa</option>
                    <option value="user">Tài khoản thường</option>
                  </select>
                </div>
                
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                  >
                    {isEditing ? 'Cập nhật' : 'Thêm tài khoản'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal 
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setUserToDelete(null);
        }}
        onConfirm={() => userToDelete && handleDelete(userToDelete)}
        title="Xóa tài khoản"
        message="Bạn có chắc chắn muốn xóa tài khoản này? Hành động này không thể hoàn tác."
      />
    </div>
  );
};

const AdminPosts = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [activeTab, setActiveTab] = useState<'posts' | 'categories'>('posts');
  
  // Modals & Forms for Posts
  const [showPostModal, setShowPostModal] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    content: '',
    author: 'Admin',
    category_id: '' as string,
    thumbnail: ''
  });

  // Modals & Forms for Categories
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<PostCategory | null>(null);
  const [isSubmittingCategory, setIsSubmittingCategory] = useState(false);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    parent_id: '' as string
  });

  // Helper to build deep/nested child-category hierarchies
  const buildCategoryTree = (flatCategories: PostCategory[]): (PostCategory & { level: number })[] => {
    const tree: (PostCategory & { level: number })[] = [];
    const topLevels = flatCategories.filter(c => !c.parent_id);
    
    const addChildren = (parent: PostCategory, level: number) => {
      const children = flatCategories.filter(c => c.parent_id === parent.id);
      children.forEach(child => {
        tree.push({ ...child, level });
        addChildren(child, level + 1);
      });
    };

    topLevels.forEach(top => {
      tree.push({ ...top, level: 0 });
      addChildren(top, 1);
    });

    const addedIds = new Set(tree.map(t => t.id));
    flatCategories.forEach(c => {
      if (!addedIds.has(c.id)) {
        tree.push({ ...c, level: 0 });
      }
    });

    return tree;
  };

  const categoryTree = buildCategoryTree(categories);

  // Safe Inline Deletion confirmation
  const [confirmDeleteType, setConfirmDeleteType] = useState<'post' | 'category' | null>(null);
  const [toDeleteId, setToDeleteId] = useState<number | null>(null);

  const fetchPosts = () => {
    apiFetch('/api/posts').then(r => r.json()).then(setPosts).catch(console.error);
  };

  const fetchCategories = () => {
    apiFetch('/api/post-categories').then(r => r.json()).then(setCategories).catch(console.error);
  };

  useEffect(() => {
    fetchPosts();
    fetchCategories();
  }, []);

  // Submit Post handler
  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingPost) return;
    setIsSubmittingPost(true);

    const payload = {
      title: postForm.title,
      content: postForm.content,
      author: postForm.author || 'Admin',
      thumbnail: postForm.thumbnail || '',
      category_id: postForm.category_id ? Number(postForm.category_id) : null
    };

    const url = editingPost ? `/api/posts/${editingPost.id}` : '/api/posts';
    const method = editingPost ? 'PUT' : 'POST';

    apiFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(r => {
      if (!r.ok) throw new Error("Failed to save post");
      return r.json();
    })
    .then(() => {
      setShowPostModal(false);
      setEditingPost(null);
      fetchPosts();
      setPostForm({ title: '', content: '', author: 'Admin', category_id: '', thumbnail: '' });
    })
    .catch(err => {
      console.error(err);
    })
    .finally(() => {
      setIsSubmittingPost(false);
    });
  };

  // Submit Category handler
  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingCategory) return;
    setIsSubmittingCategory(true);

    const payload = {
      name: categoryForm.name,
      description: categoryForm.description,
      parent_id: categoryForm.parent_id ? Number(categoryForm.parent_id) : null
    };

    const url = editingCategory ? `/api/post-categories/${editingCategory.id}` : '/api/post-categories';
    const method = editingCategory ? 'PUT' : 'POST';

    apiFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(r => {
      if (!r.ok) throw new Error("Failed to save category");
      return r.json();
    })
    .then(() => {
      setShowCategoryModal(false);
      setEditingCategory(null);
      fetchCategories();
      fetchPosts();
      setCategoryForm({ name: '', description: '', parent_id: '' });
    })
    .catch(err => {
      console.error(err);
    })
    .finally(() => {
      setIsSubmittingCategory(false);
    });
  };

  // Executing safe deletes
  const executeDelete = () => {
    if (!toDeleteId) return;

    if (confirmDeleteType === 'post') {
      apiFetch(`/api/posts/${toDeleteId}`, { method: 'DELETE' })
        .then(() => {
          fetchPosts();
          setConfirmDeleteType(null);
          setToDeleteId(null);
        })
        .catch(console.error);
    } else if (confirmDeleteType === 'category') {
      apiFetch(`/api/post-categories/${toDeleteId}`, { method: 'DELETE' })
        .then(() => {
          fetchCategories();
          fetchPosts();
          setConfirmDeleteType(null);
          setToDeleteId(null);
        })
        .catch(console.error);
    }
  };

  return (
    <div>
      {/* Tab Navigation header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản trị bài viết & danh mục</h1>
          <p className="text-slate-500 text-sm mt-1">Soạn thảo bài viết theo định dạng HTML chuyên nghiệp và tạo danh mục lưu trữ.</p>
        </div>
        
        <div className="flex gap-2 bg-slate-100 p-1.5 rounded-2xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'posts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <FileText size={18} />
            Bài viết ({posts.length})
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'categories' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Tag size={18} />
            Danh mục ({categories.length})
          </button>
        </div>
      </div>

      {activeTab === 'posts' ? (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-800 text-lg">Tất cả bài viết</h3>
            <button 
              onClick={() => {
                setEditingPost(null);
                setPostForm({ title: '', content: '', author: 'Admin', category_id: '', thumbnail: '' });
                setShowPostModal(true);
              }}
              className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-md active:scale-95"
            >
              <Plus size={18} /> Viết bài mới
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {posts.length === 0 ? (
              <div className="col-span-full bg-slate-50 py-16 px-6 rounded-3xl text-center border-2 border-dashed border-slate-200">
                <FileText className="mx-auto text-slate-300 mb-4" size={48} />
                <h4 className="font-bold text-slate-700 mb-1">Chưa có bài viết nào</h4>
                <p className="text-slate-400 text-sm max-w-sm mx-auto">Nhấp vào "Viết bài mới" ở trên để tạo và định dạng HTML cho bài viết đầu tiên của bạn.</p>
              </div>
            ) : (
              posts.map((post) => (
                <div key={post.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex gap-4 hover:shadow-md transition-all relative group">
                  <div className="w-24 h-24 rounded-2xl bg-slate-100 flex-shrink-0 overflow-hidden border border-slate-100">
                    <img 
                      src={post.thumbnail || `https://picsum.photos/seed/${post.id}/200/200`} 
                      alt="Thumbnail" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer" 
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between mb-1 gap-2">
                        <h4 className="font-bold text-slate-900 line-clamp-1 flex-1 leading-tight">{post.title}</h4>
                        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                          <Link to={`/posts/${post.alias || post.id}`} target="_blank" className="text-slate-500 hover:text-indigo-600 p-1 bg-slate-50 hover:bg-indigo-50 rounded-lg transition-all" title="Xem bài viết">
                            <Eye size={15} />
                          </Link>
                          <button 
                            onClick={() => {
                              setEditingPost(post);
                              setPostForm({
                                title: post.title,
                                content: post.content,
                                author: post.author || 'Admin',
                                category_id: post.category_id ? String(post.category_id) : '',
                                thumbnail: post.thumbnail || ''
                              });
                              setShowPostModal(true);
                            }}
                            className="text-slate-500 hover:text-amber-600 p-1 bg-slate-50 hover:bg-amber-50 rounded-lg transition-all"
                            title="Chỉnh sửa"
                          >
                            <Pencil size={15} />
                          </button>
                          <button 
                            onClick={() => {
                              setConfirmDeleteType('post');
                              setToDeleteId(post.id);
                            }}
                            className="text-slate-500 hover:text-red-600 p-1 bg-slate-50 hover:bg-red-50 rounded-lg transition-all"
                            title="Xóa bài"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        {post.category_name ? (
                          <span className="text-[10px] uppercase font-bold tracking-wider bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-100">
                            {post.category_name}
                          </span>
                        ) : (
                          <span className="text-[10px] uppercase font-bold tracking-wider bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full border border-slate-200">
                            Chưa phân loại
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-slate-400">/{post.alias || '-'}</span>
                      </div>
                      
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                        {stripHtml(post.content)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-400">
                      <span>Tác giả: <strong className="text-slate-600">{post.author}</strong></span>
                      <span>{new Date(post.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-800 text-lg">Danh mục bài viết</h3>
            <button 
              onClick={() => {
                setEditingCategory(null);
                setCategoryForm({ name: '', description: '', parent_id: '' });
                setShowCategoryModal(true);
              }}
              className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-md active:scale-95"
            >
              <Plus size={18} /> Thêm danh mục mới
            </button>
          </div>

          {categories.length === 0 ? (
            <div className="bg-slate-50 py-16 px-6 rounded-3xl text-center border-2 border-dashed border-slate-200 max-w-2xl mx-auto">
              <Tag className="mx-auto text-slate-300 mb-4" size={48} />
              <h4 className="font-bold text-slate-700 mb-1">Chưa có danh mục nào</h4>
              <p className="text-slate-400 text-sm max-w-sm mx-auto">Danh mục giúp tổ chức bài viết của bạn. Nhấp vào "Thêm danh mục mới" để thiết lập.</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
                    <th className="px-6 py-4">Tên danh mục</th>
                    <th className="px-6 py-4">Sự phụ thuộc (Quan hệ cha-con)</th>
                    <th className="px-6 py-4">Đường dẫn tĩnh (Alias)</th>
                    <th className="px-6 py-4">Mô tả</th>
                    <th className="px-6 py-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {categoryTree.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center" style={{ paddingLeft: `${cat.level * 24}px` }}>
                          {cat.level > 0 && (
                            <span className="text-slate-300 mr-2 font-mono text-sm select-none">└──</span>
                          )}
                          <div className={`p-1.5 rounded-lg mr-2 ${cat.level === 0 ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                            <Tag size={14} />
                          </div>
                          <strong className={`font-bold ${cat.level === 0 ? 'text-slate-900 text-sm' : 'text-slate-700 text-xs'}`}>{cat.name}</strong>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {cat.parent_name ? (
                          <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-semibold bg-indigo-50/50 px-2.5 py-1 rounded-full border border-indigo-100 w-fit">
                            <span className="text-slate-400 font-normal">Con của:</span>
                            <span>{cat.parent_name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Là danh mục gốc</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <code className="bg-slate-100 text-slate-600 font-mono text-xs px-2 py-0.5 rounded border border-slate-200">
                          {cat.alias || '-'}
                        </code>
                      </td>
                      <td className="px-6 py-4 text-slate-500 max-w-xs truncate">
                        {cat.description || <em className="text-slate-300">Không có mô tả</em>}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => {
                              setEditingCategory(cat);
                              setCategoryForm({ 
                                name: cat.name, 
                                description: cat.description || '',
                                parent_id: cat.parent_id ? String(cat.parent_id) : ''
                              });
                              setShowCategoryModal(true);
                            }}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold p-2 rounded-xl transition-all"
                            title="Sửa danh mục"
                          >
                            <Pencil size={16} />
                          </button>
                          <button 
                            onClick={() => {
                              setConfirmDeleteType('category');
                              setToDeleteId(cat.id);
                            }}
                            className="bg-red-50 hover:bg-red-100 text-red-700 font-semibold p-2 rounded-xl transition-all"
                            title="Xóa danh mục"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Write / Edit Post Modal */}
      <AnimatePresence>
        {showPostModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isSubmittingPost) {
                  setShowPostModal(false);
                  setEditingPost(null);
                }
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl p-6 md:p-8 relative z-10 flex flex-col max-h-[90vh] overflow-hidden border border-slate-100"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {editingPost ? 'Chỉnh sửa bài viết' : 'Viết bài viết mới'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">Xuất bản bài viết bài bản bằng mã HTML.</p>
                </div>
                <button 
                  onClick={() => {
                    setShowPostModal(false);
                    setEditingPost(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 font-bold text-xl p-1 hover:bg-slate-50 rounded-xl transition-all"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handlePostSubmit} className="space-y-4 flex-1 overflow-y-auto pr-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Tiêu đề bài viết</label>
                    <input 
                      required
                      type="text" 
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-800"
                      value={postForm.title}
                      onChange={e => setPostForm({...postForm, title: e.target.value})}
                      placeholder="Nhập tiêu đề hấp dẫn..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Danh mục bài viết</label>
                    <select
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-800 font-medium bg-white"
                      value={postForm.category_id}
                      onChange={e => setPostForm({...postForm, category_id: e.target.value})}
                    >
                      <option value="">-- Chưa phân loại danh mục --</option>
                      {categoryTree.map(c => (
                        <option key={c.id} value={c.id}>
                          {Array(c.level).fill("\u00A0\u00A0\u00A0\u00A0").join("")}
                          {c.level > 0 ? "└── " : ""}
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Tác giả</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-700"
                      value={postForm.author}
                      onChange={e => setPostForm({...postForm, author: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Ảnh đại diện (Thumbnail URL)</label>
                    <input 
                      type="text" 
                      placeholder="https://example.com/image.jpg"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-700"
                      value={postForm.thumbnail}
                      onChange={e => setPostForm({...postForm, thumbnail: e.target.value})}
                    />
                  </div>
                </div>

                {/* PRO HTML WRITER FIELD (MS-WORD WYSIWYG & HTML REALT-TIME SYNC ENGINE) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Nội dung soạn thảo bài viết
                  </label>
                  <RichTextEditor 
                    value={postForm.content}
                    onChange={(newValue) => setPostForm({ ...postForm, content: newValue })}
                    placeholder="Hãy soạn thảo bài viết của bạn với phong cách Word ở đây. Các định dạng Bold, Italic, Màu chữ, Căn lề, Chèn ảnh, Chèn bảng, Link Đều được hỗ trợ đầy đủ..."
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-3">
                  <button 
                    type="button"
                    disabled={isSubmittingPost}
                    onClick={() => {
                      setShowPostModal(false);
                      setEditingPost(null);
                    }}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all disabled:opacity-50"
                  >
                    Hủy bỏ
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmittingPost}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed"
                  >
                    {isSubmittingPost ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
                        Đang lưu lại bài viết...
                      </>
                    ) : (
                      editingPost ? "Lưu thay đổi bài viết" : "Đăng bài viết mới"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Write / Edit Category Modal */}
      <AnimatePresence>
        {showCategoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isSubmittingCategory) {
                  setShowCategoryModal(false);
                  setEditingCategory(null);
                }
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 relative z-10 border border-slate-100"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingCategory ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
                </h2>
                <button 
                  onClick={() => {
                    setShowCategoryModal(false);
                    setEditingCategory(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 font-bold text-xl p-1 hover:bg-slate-50 rounded-xl transition-all"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleCategorySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Tên danh mục</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-800"
                    value={categoryForm.name}
                    onChange={e => setCategoryForm({...categoryForm, name: e.target.value})}
                    placeholder="Ví dụ: Tin tức, Chia sẻ, Blog..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Danh mục cha (Thuộc về danh mục)</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-800 font-medium bg-white"
                    value={categoryForm.parent_id}
                    onChange={e => setCategoryForm({...categoryForm, parent_id: e.target.value})}
                  >
                    <option value="">-- Là danh mục gốc (Cấp cao nhất) --</option>
                    {categoryTree
                      .filter(c => !editingCategory || c.id !== editingCategory.id)
                      .map(c => (
                        <option key={c.id} value={c.id}>
                          {Array(c.level).fill("\u00A0\u00A0\u00A0\u00A0").join("")}
                          {c.level > 0 ? "└── " : ""}
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Mô tả danh mục</label>
                  <textarea 
                    rows={4}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-slate-700"
                    placeholder="Nhập mô tả cụ thể cho danh mục lưu trữ này..."
                    value={categoryForm.description}
                    onChange={e => setCategoryForm({...categoryForm, description: e.target.value})}
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-3">
                  <button 
                    type="button"
                    disabled={isSubmittingCategory}
                    onClick={() => {
                      setShowCategoryModal(false);
                      setEditingCategory(null);
                    }}
                    className="flex-1 px-4 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all text-sm"
                  >
                    Hủy bỏ
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmittingCategory}
                    className="flex-1 px-4 py-2.5 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 text-sm disabled:opacity-75"
                  >
                    {isSubmittingCategory ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
                        Đang xử lý...
                      </>
                    ) : (
                      editingCategory ? "Lưu thay đổi" : "Tạo danh mục"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Safe Modal Delete Confirmation (No window.confirm iframe-free!) */}
      <AnimatePresence>
        {confirmDeleteType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setConfirmDeleteType(null);
                setToDeleteId(null);
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 relative z-10 border border-slate-100"
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-600 mb-4">
                  <AlertCircle size={28} />
                </div>
                <h3 className="font-bold text-slate-900 text-lg">Bạn có chắc chắn muốn xóa?</h3>
                <p className="text-slate-500 text-sm mt-1 mb-6">
                  {confirmDeleteType === 'post' 
                    ? "Bài viết này sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu. Thao tác này không thể khôi phục."
                    : "Danh mục này sẽ bị xóa. Toàn bộ bài viết thuộc danh mục này sẽ tự động chuyển về trạng thái 'Chưa phân loại'."
                  }
                </p>
                
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => {
                      setConfirmDeleteType(null);
                      setToDeleteId(null);
                    }}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all text-sm"
                  >
                    Quay lại
                  </button>
                  <button
                    onClick={executeDelete}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-md shadow-red-100 text-sm"
                  >
                    Đồng ý xóa
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const AdminPages = () => {
  const [pages, setPages] = useState<StaticPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals & Forms
  const [showModal, setShowModal] = useState(false);
  const [editingPage, setEditingPage] = useState<StaticPage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    alias: '',
    content: '',
    author: 'Admin',
    status: 'publish' as 'publish' | 'draft',
    thumbnail: ''
  });

  // Safe Inline Deletion confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [toDeleteId, setToDeleteId] = useState<number | null>(null);

  const fetchPages = () => {
    setLoading(true);
    apiFetch('/api/pages')
      .then(r => r.json())
      .then(data => {
        setPages(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPages();
  }, []);

  const handleOpenAdd = () => {
    setEditingPage(null);
    setForm({
      title: '',
      alias: '',
      content: '',
      author: 'Admin',
      status: 'publish',
      thumbnail: ''
    });
    setShowModal(true);
  };

  const handleOpenEdit = (page: StaticPage) => {
    setEditingPage(page);
    setForm({
      title: page.title,
      alias: page.alias,
      content: page.content,
      author: page.author,
      status: page.status,
      thumbnail: page.thumbnail || ''
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const url = editingPage ? `/api/pages/${editingPage.id}` : '/api/pages';
    const method = editingPage ? 'PUT' : 'POST';

    apiFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    .then(r => {
      if (!r.ok) throw new Error("Failed to save static page");
      return r.json();
    })
    .then(() => {
      setShowModal(false);
      fetchPages();
    })
    .catch(err => {
      console.error(err);
      alert("Đã xảy ra lỗi khi lưu trang tĩnh!");
    })
    .finally(() => {
      setIsSubmitting(false);
    });
  };

  const handleDeleteClick = (id: number) => {
    setToDeleteId(id);
    setShowDeleteConfirm(true);
  };

  const executeDelete = () => {
    if (!toDeleteId) return;
    apiFetch(`/api/pages/${toDeleteId}`, { method: 'DELETE' })
      .then(r => {
        if (!r.ok) throw new Error("Failed to delete page");
        setShowDeleteConfirm(false);
        setToDeleteId(null);
        fetchPages();
      })
      .catch(console.error);
  };

  const filteredPages = pages.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.alias.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 bg-slate-50 min-h-screen">
      <Helmet>
        <title>Quản lý Trang tĩnh | Hệ thống Admin Yuu Shop</title>
      </Helmet>

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="text-indigo-600" size={28} />
            Quản Lý Trang Tĩnh (WordPress Page)
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Thiết kế và biên tập các trang nội dung tĩnh (Giới thiệu, Liên hệ, Chính sách, Điều khoản...) ít khi thay đổi.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-2xl flex items-center gap-2 transition-all shadow-lg shadow-indigo-100"
        >
          <Plus size={18} />
          Tạo Trang Mới
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-3">
        <Search className="text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Tìm kiếm trang tĩnh theo tiêu đề, đường dẫn url hoặc nội dung..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full text-sm font-medium focus:outline-none bg-transparent"
        />
      </div>

      {/* Table List */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-slate-500 text-sm font-medium">Đang tải danh sách trang tĩnh...</p>
          </div>
        ) : filteredPages.length === 0 ? (
          <div className="p-16 text-center">
            <BookOpen className="text-slate-300 mx-auto mb-4" size={48} />
            <h3 className="text-lg font-bold text-slate-800">Không tìm thấy trang tĩnh nào</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto mt-2">
              Chưa có trang tĩnh nào được tạo phù hợp với từ khóa của bạn. Hãy nhấn nút "Tạo Trang Mới" để bắt đầu thiết lập.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <th className="p-5 pl-8">ID</th>
                  <th className="p-5">Tiêu đề trang</th>
                  <th className="p-5">URL / Alias / Slug</th>
                  <th className="p-5">Tác giả</th>
                  <th className="p-5">Trạng thái</th>
                  <th className="p-5">Ngày tạo</th>
                  <th className="p-5 pr-8 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPages.map(page => (
                  <tr key={page.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-5 pl-8 text-xs font-mono font-bold text-slate-400">#{page.id}</td>
                    <td className="p-5">
                      <div className="font-extrabold text-slate-900 text-sm">{page.title}</div>
                      <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                        <Link to={`/page/${page.alias}`} target="_blank" className="text-indigo-600 hover:underline inline-flex items-center gap-1 font-bold">
                          Xem trang <ExternalLink size={10} />
                        </Link>
                      </div>
                    </td>
                    <td className="p-5">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold font-mono">
                        /page/{page.alias}
                      </span>
                    </td>
                    <td className="p-5 font-bold text-slate-700 text-xs">{page.author}</td>
                    <td className="p-5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        page.status === 'publish'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {page.status === 'publish' ? 'Đã Xuất bản' : 'Bản nháp'}
                      </span>
                    </td>
                    <td className="p-5 text-xs text-slate-400 font-medium">
                      {new Date(page.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="p-5 pr-8 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleOpenEdit(page)}
                        className="p-2.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-xl transition-all inline-flex items-center gap-1 font-bold text-xs"
                      >
                        <Pencil size={14} /> Sửa
                      </button>
                      <button
                        onClick={() => handleDeleteClick(page.id)}
                        className="p-2.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-xl transition-all inline-flex items-center gap-1 font-bold text-xs"
                      >
                        <Trash2 size={14} /> Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Editor Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="bg-white rounded-[2.5rem] w-full max-w-4xl max-h-[90vh] overflow-hidden border border-slate-200 shadow-2xl relative z-60 flex flex-col"
            >
              <div className="p-6 md:p-8 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="text-xl font-black text-slate-900">
                    {editingPage ? "Chỉnh Sửa Trang Tĩnh" : "Tạo Mới Trang Tĩnh"}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Lập kế hoạch và biên tập thông tin trang tĩnh, giao diện tối giản chuẩn WordPress.</p>
                </div>
                <button 
                  onClick={() => setShowModal(false)} 
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-full transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-5 overflow-y-auto flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="text-xs font-bold text-slate-500 block mb-1.5 uppercase tracking-wide">Tiêu Đề Trang Tĩnh</label>
                    <input 
                      type="text" 
                      required
                      value={form.title}
                      onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Ví dụ: Giới thiệu Yuu Shop, Điều khoản..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-semibold text-slate-900 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 block mb-1.5 uppercase tracking-wide">Đường dẫn tĩnh / Alias / Slug</label>
                    <input 
                      type="text" 
                      value={form.alias}
                      onChange={e => setForm(prev => ({ ...prev, alias: e.target.value }))}
                      placeholder="Ví dụ: gioi-thieu, dieu-khoan-dich-vu (để trống tự sinh)"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-medium text-slate-700 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="text-xs font-bold text-slate-500 block mb-1.5 uppercase tracking-wide">Trạng Thái</label>
                    <select 
                      value={form.status}
                      onChange={e => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold text-slate-800 bg-white"
                    >
                      <option value="publish">Đã Xuất bản (Publish)</option>
                      <option value="draft">Bản nháp (Draft)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 block mb-1.5 uppercase tracking-wide">Tác Giả Biên Tập</label>
                    <input 
                      type="text" 
                      value={form.author}
                      onChange={e => setForm(prev => ({ ...prev, author: e.target.value }))}
                      placeholder="Người viết..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold text-slate-800 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 block mb-1.5 uppercase tracking-wide">Ảnh Đại Diện (URL)</label>
                    <input 
                      type="text" 
                      value={form.thumbnail}
                      onChange={e => setForm(prev => ({ ...prev, thumbnail: e.target.value }))}
                      placeholder="Mã/URL ảnh đại diện nếu có..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold text-slate-850 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1.5 uppercase tracking-wide">Nội Dung Trang Tĩnh (Tương thích mã HTML / văn bản thô)</label>
                  <textarea 
                    rows={12}
                    required
                    value={form.content}
                    onChange={e => setForm(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Nhập nội dung đầy đủ của trang. Hỗ trợ đầy đủ các thẻ HTML như <h2>, <p>, <ul>, <li> để trang trí trực tiếp..."
                    className="w-full p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-medium font-mono text-slate-800 bg-white min-h-[250px]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-6 py-3 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-sm transition-all"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold px-8 py-3 rounded-xl text-sm transition-all shadow-lg shadow-indigo-100"
                  >
                    {isSubmitting ? "Đang xử lý..." : "Lưu Thay Đổi"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md border border-slate-200 shadow-2xl relative z-60 text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={28} />
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-2">Bạn có chắc chắn muốn xóa?</h3>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                Hành động này sẽ xóa vĩnh viễn trang tĩnh này ra khỏi cơ sở dữ liệu và không thể hoàn tác. Người dùng sẽ không thể truy cập URL trang này nữa.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 text-slate-600 hover:bg-slate-100 font-bold rounded-xl transition-all text-sm"
                >
                  Quay lại
                </button>
                <button
                  onClick={executeDelete}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-100 text-sm"
                >
                  Đồng ý xóa
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const EditHighlightWrapper = ({ 
  children, 
  sectionId, 
  title,
  activeSection,
  setActiveSection 
}: { 
  children: React.ReactNode; 
  sectionId: string; 
  title: string;
  activeSection: string;
  setActiveSection: (id: string) => void;
}) => {
  const isSelected = activeSection === sectionId;
  return (
    <div 
      onClick={(e) => {
        e.stopPropagation();
        setActiveSection(sectionId);
        const element = document.getElementById(`accordion-header-${sectionId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }}
      className={`group/preview relative border border-dashed rounded-xl transition-all duration-200 cursor-pointer ${
        isSelected 
        ? 'border-indigo-650 bg-indigo-50/15 shadow-md ring-2 ring-indigo-500/20' 
        : 'border-slate-100 hover:border-indigo-400 hover:bg-slate-50/20'
      }`}
      title={`Nhấp chuột để chỉnh sửa ${title}`}
    >
      <span className="absolute top-1.5 right-1.5 opacity-0 group-hover/preview:opacity-100 transition-opacity duration-200 bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded flex items-center gap-0.5 z-40 select-none pointer-events-none shadow-sm font-sans uppercase">
        <Edit2 size={9} />
        Sửa {title}
      </span>
      {children}
    </div>
  );
};

const AdminThemes = () => {
  const [themes, setThemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<any>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | ''; text: string }>({ type: '', text: '' });
  const [newThemeName, setNewThemeName] = useState('');
  const [showNewThemeModal, setShowNewThemeModal] = useState(false);

  // Live Customizer Workspace States
  const [activeSection, setActiveSection] = useState<string>('giao-dien');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showThemeSelectorModal, setShowThemeSelectorModal] = useState(false);

  // Dynamic Navigation menu state
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [allPages, setAllPages] = useState<StaticPage[]>([]);
  const [allPosts, setAllPosts] = useState<Post[]>([]);

  // Presets for faster premium configuration
  const presetBanners = [
    { name: 'Quốc Tế Logistics', url: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?q=80&w=1200' },
    { name: 'Mua Sắm Trendy', url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1200' },
    { name: 'Không Gian Kho Bãi', url: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=1200' },
    { name: 'Xuân Đắc Lộc', url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?q=80&w=1200' }
  ];

  const presetLogos = [
    { name: 'Yuu Shop Logo Tròn', url: 'https://yuushopvn.com/images/products/1775457522708-logo.webp' },
    { name: 'Yuu Flat Modern', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=200' },
    { name: 'Cosmic Star', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=200' }
  ];

  const colorPresets = [
    { name: 'Xanh Hải Quân (Indigo)', primary: '#4f46e5', secondary: '#0f172a', bg: '#f8fafc' },
    { name: 'Đất Nung hoàng hôn (Amber)', primary: '#b45309', secondary: '#1e293b', bg: '#fffbeb' },
    { name: 'Tím tinh vân (Cosmic Violet)', primary: '#8b5cf6', secondary: '#1e1b4b', bg: '#0b0f19' },
    { name: 'Sắc Hồng Mùa Xuân (Rose)', primary: '#be123c', secondary: '#4c0519', bg: '#fff1f2' },
    { name: 'Xanh Lá Tảo Biên (Emerald)', primary: '#059669', secondary: '#064e3b', bg: '#f0fdf4' },
    { name: 'Đen Tuyến Tuyệt Đối (Black)', primary: '#27272a', secondary: '#09090b', bg: '#fafafa' }
  ];

  const fetchThemes = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/themes');
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        setThemes(data);
        if (data && data.length > 0) {
          const active = data.find((t: any) => t.is_active === 1) || data[0];
          setSelectedTheme(JSON.parse(JSON.stringify(active)));
        }
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Không thể đọc dữ liệu giao diện từ máy chủ.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThemes();
    
    // Fetch static pages
    apiFetch('/api/pages')
      .then(res => (res.ok && res.headers.get("content-type")?.includes("application/json")) ? res.json() : [])
      .then(data => setAllPages(data || []))
      .catch(err => console.error("Error loading pages in menu customizer:", err));

    // Fetch news posts
    apiFetch('/api/posts')
      .then(res => (res.ok && res.headers.get("content-type")?.includes("application/json")) ? res.json() : [])
      .then(data => setAllPosts(data || []))
      .catch(err => console.error("Error loading posts in menu customizer:", err));
  }, []);

  // Synchronize menuItems state when selectedTheme shifts
  useEffect(() => {
    if (selectedTheme) {
      if (selectedTheme.menu_items_json) {
        try {
          const parsed = JSON.parse(selectedTheme.menu_items_json);
          setMenuItems(parsed || []);
        } catch (e) {
          setMenuItems([
            { label: 'Trang chủ', path: '/' },
            { label: 'Sản phẩm', path: '/products' },
            { label: 'Order', path: '/orders' },
            { label: 'Tin tức', path: '/news' },
            { label: 'Tài chính', path: '/finance' },
            { label: 'Chính sách', path: '/policies' },
            { label: 'Giới thiệu', path: '/landing' }
          ]);
        }
      } else {
        setMenuItems([
          { label: 'Trang chủ', path: '/' },
          { label: 'Sản phẩm', path: '/products' },
          { label: 'Order', path: '/orders' },
          { label: 'Tin tức', path: '/news' },
          { label: 'Tài chính', path: '/finance' },
          { label: 'Chính sách', path: '/policies' },
          { label: 'Giới thiệu', path: '/landing' }
        ]);
      }
    }
  }, [selectedTheme?.id]);

  // Synchronize design draft to localStorage for live storefront preview
  useEffect(() => {
    if (selectedTheme) {
      const updatedTheme = {
        ...selectedTheme,
        menu_items_json: JSON.stringify(menuItems)
      };
      localStorage.setItem('yuushop_preview_theme_draft', JSON.stringify(updatedTheme));
    }
  }, [selectedTheme, menuItems]);

  const handleSelectTheme = (theme: any) => {
    setSelectedTheme(JSON.parse(JSON.stringify(theme)));
    setActiveSection('giao-dien');
  };

  const handleUpdateField = (key: string, value: any) => {
    setSelectedTheme((prev: any) => {
      if (!prev) return prev;
      return { ...prev, [key]: value };
    });
  };

  const handleUpdateMenuItems = (updatedMenu: any[]) => {
    setMenuItems(updatedMenu);
    handleUpdateField('menu_items_json', JSON.stringify(updatedMenu));
  };

  const handleSaveTheme = async () => {
    if (!selectedTheme) return;
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await apiFetch(`/api/themes/${selectedTheme.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(selectedTheme)
      });
      if (res.ok) {
        setMessage({ type: 'success', text: 'Đã lưu cấu hình thiết kế giao diện thành công!' });
        setThemes(prev => prev.map(t => t.id === selectedTheme.id ? { ...t, ...selectedTheme } : t));
        
        if (selectedTheme.is_active === 1) {
          document.documentElement.style.setProperty('--theme-primary', selectedTheme.primary_color || '#4f46e5');
          document.documentElement.style.setProperty('--theme-secondary', selectedTheme.secondary_color || '#0f172a');
          document.documentElement.style.setProperty('--theme-bg', selectedTheme.background_color || '#f8fafc');
          if (selectedTheme.font_sans) {
            document.documentElement.style.setProperty('--font-sans-overwrite', `'${selectedTheme.font_sans}', sans-serif`);
          }
          // Emit custom event to notify App dynamic color adjustments
          window.dispatchEvent(new Event('theme-changed'));
        }
      } else {
        const errMsg = await res.json();
        setMessage({ type: 'error', text: errMsg.error || 'Có lỗi xảy ra khi lưu thiết kế.' });
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Không thể kết nối đến máy chủ để lưu cấu hình.' });
    } finally {
      setSaving(false);
    }
  };

  const handleActivateTheme = async (id: number) => {
    setMessage({ type: '', text: '' });
    try {
      const res = await apiFetch(`/api/themes/${id}/activate`, {
        method: 'POST'
      });
      if (res.ok) {
        setMessage({ type: 'success', text: 'Kích hoạt diện mạo thành công! Toàn bộ hệ thống đã được cập nhật diện mạo mới.' });
        
        setThemes(prev => prev.map(t => ({
          ...t,
          is_active: t.id === id ? 1 : 0
        })));

        setSelectedTheme((prev: any) => {
          if (!prev) return prev;
          if (prev.id === id) {
            return { ...prev, is_active: 1 };
          } else if (prev.is_active === 1) {
            return { ...prev, is_active: 0 };
          }
          return prev;
        });

        const activeItem = themes.find(t => t.id === id);
        if (activeItem) {
          document.documentElement.style.setProperty('--theme-primary', activeItem.primary_color || '#4f46e5');
          document.documentElement.style.setProperty('--theme-secondary', activeItem.secondary_color || '#0f172a');
          document.documentElement.style.setProperty('--theme-bg', activeItem.background_color || '#f8fafc');
          if (activeItem.font_sans) {
            document.documentElement.style.setProperty('--font-sans-overwrite', `'${activeItem.font_sans}', sans-serif`);
          }
          window.dispatchEvent(new Event('theme-changed'));
        }
        setShowThemeSelectorModal(false);
      } else {
        const errMsg = await res.json();
        setMessage({ type: 'error', text: errMsg.error || 'Không thể kích hoạt giao diện này.' });
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Không thể kết nối đến máy chủ để kích hoạt giao diện.' });
    }
  };

  const handleCreateTheme = async () => {
    if (!newThemeName.trim()) {
      alert("Vui lòng điền tên giao diện mới.");
      return;
    }
    try {
      const bodyPayload = {
        name: newThemeName,
        primary_color: selectedTheme ? selectedTheme.primary_color : '#4f46e5',
        secondary_color: selectedTheme ? selectedTheme.secondary_color : '#0f172a',
        background_color: selectedTheme ? selectedTheme.background_color : '#f8fafc',
        font_sans: selectedTheme ? selectedTheme.font_sans : 'Inter',
        layout_style: selectedTheme ? selectedTheme.layout_style : 'modern',
        banner_style: selectedTheme ? selectedTheme.banner_style : 'carousel',
        categories_style: selectedTheme ? selectedTheme.categories_style : 'bento',
        announcement: "🔥 Đại lễ săn sale: Yuu Shop miễn cước vận chuyển quốc tế cho đơn hàng đầu tiên!",
        footer_text: "© 2026 Yuu Shop - Ship hàng Taobao, Tmall, 1688 đỉnh cao, tự động hóa 100%!",
        logo_url: ""
      };

      const res = await apiFetch('/api/themes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bodyPayload)
      });
      if (res.ok) {
        const data = await res.json();
        const copyThemeSpec = {
          ...bodyPayload,
          id: data.id,
          is_active: 0
        };
        setThemes(prev => [...prev, copyThemeSpec]);
        setSelectedTheme(copyThemeSpec);
        setShowNewThemeModal(false);
        setNewThemeName('');
        setMessage({ type: 'success', text: `Tạo mới giao diện "${bodyPayload.name}" thành công!` });
      } else {
        const errMsg = await res.json();
        alert(errMsg.error || "Gặp lỗi khi lưu giao diện.");
      }
    } catch (err: any) {
      console.error(err);
      alert("Kết nối máy chủ thất bại.");
    }
  };

  const handleDeleteTheme = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa mẫu giao diện này không? Thao tác này không thể hoàn tác.")) {
      return;
    }
    try {
      const res = await apiFetch(`/api/themes/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setMessage({ type: 'success', text: "Đã xóa mẫu giao diện thành công!" });
        setThemes(prev => prev.filter(t => t.id !== id));
        if (selectedTheme?.id === id) {
          const firstLeft = themes.find(t => t.id !== id);
          if (firstLeft) setSelectedTheme(firstLeft);
        }
      } else {
        const errMsg = await res.json();
        setMessage({ type: 'error', text: errMsg.error || "Không thể thực hiện xóa giao diện." });
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: "Kết nối máy chủ bị ngắt quãng." });
    }
  };

  // Menu Navigation modifiers
  const handleAddMenuItem = () => {
    const updated = [...menuItems, { label: 'Liên kết mới', path: '/products' }];
    handleUpdateMenuItems(updated);
  };

  const handleRemoveMenuItem = (index: number) => {
    const updated = menuItems.filter((_, i) => i !== index);
    handleUpdateMenuItems(updated);
  };

  const handleEditMenuItem = (index: number, key: 'label' | 'path', value: string) => {
    const updated = menuItems.map((item, i) => i === index ? { ...item, [key]: value } : item);
    handleUpdateMenuItems(updated);
  };

  const handleOrderMenuItem = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === menuItems.length - 1) return;
    
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const updated = [...menuItems];
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    handleUpdateMenuItems(updated);
  };

  const handleToggleMenuDropdown = (idx: number, enable: boolean) => {
    const updated = [...menuItems];
    if (enable) {
      updated[idx] = {
        ...updated[idx],
        columns: updated[idx].columns || [{ title: 'Cột 1', items: [] }]
      };
    } else {
      const { columns, ...rest } = updated[idx] as any;
      updated[idx] = rest;
    }
    handleUpdateMenuItems(updated);
  };

  const handleAddColumn = (menuIdx: number) => {
    const updated = [...menuItems];
    const columns = [...(updated[menuIdx].columns || [])];
    columns.push({ title: `Cột ${columns.length + 1}`, items: [] });
    updated[menuIdx] = { ...updated[menuIdx], columns };
    handleUpdateMenuItems(updated);
  };

  const handleRemoveColumn = (menuIdx: number, colIdx: number) => {
    const updated = [...menuItems];
    const columns = (updated[menuIdx].columns || []).filter((_, i) => i !== colIdx);
    updated[menuIdx] = { ...updated[menuIdx], columns };
    handleUpdateMenuItems(updated);
  };

  const handleEditColumnTitle = (menuIdx: number, colIdx: number, title: string) => {
    const updated = [...menuItems];
    const columns = (updated[menuIdx].columns || []).map((col, i) => 
      i === colIdx ? { ...col, title } : col
    );
    updated[menuIdx] = { ...updated[menuIdx], columns };
    handleUpdateMenuItems(updated);
  };

  const handleAddColumnItem = (menuIdx: number, colIdx: number) => {
    const updated = [...menuItems];
    const columns = [...(updated[menuIdx].columns || [])];
    const items = [...(columns[colIdx].items || [])];
    items.push({ label: 'Liên kết mới', path: '/' });
    columns[colIdx] = { ...columns[colIdx], items };
    updated[menuIdx] = { ...updated[menuIdx], columns };
    handleUpdateMenuItems(updated);
  };

  const handleRemoveColumnItem = (menuIdx: number, colIdx: number, itemIdx: number) => {
    const updated = [...menuItems];
    const columns = [...(updated[menuIdx].columns || [])];
    const items = (columns[colIdx].items || []).filter((_, i) => i !== itemIdx);
    columns[colIdx] = { ...columns[colIdx], items };
    updated[menuIdx] = { ...updated[menuIdx], columns };
    handleUpdateMenuItems(updated);
  };

  const handleEditColumnItemField = (menuIdx: number, colIdx: number, itemIdx: number, key: 'label' | 'path', value: string) => {
    const updated = [...menuItems];
    const columns = [...(updated[menuIdx].columns || [])];
    const items = (columns[colIdx].items || []).map((item, i) => 
      i === itemIdx ? { ...item, [key]: value } : item
    );
    columns[colIdx] = { ...columns[colIdx], items };
    updated[menuIdx] = { ...updated[menuIdx], columns };
    handleUpdateMenuItems(updated);
  };

  if (loading || !selectedTheme) {
    return (
      <div className="flex bg-white items-center justify-center p-12 rounded-2xl shadow-sm min-h-[400px]">
        <Loader2 className="animate-spin text-indigo-600 mr-2" size={32} />
        <span className="text-slate-600 font-medium font-sans">Đang tải cấu hình giao diện...</span>
      </div>
    );
  }

  // Define 17 sections metadata
  const sectionsList = [
    { id: 'giao-dien', title: 'Giao diện đang sử dụng', sub: selectedTheme?.name || 'Chưa chọn', isHighlight: true },
    { id: 'pro', title: selectedTheme?.name + ' Pro', sub: 'Nâng cấp lên Premium', isPro: true },
    { id: 'trang-chu', title: 'Cài đặt Trang chủ', sub: 'Hero Sliders, banner chính, slogan' },
    { id: 'general', title: 'General', sub: 'Tiêu đề thương hiệu, SEO, toàn cục' },
    { id: 'bo-cuc', title: 'Bố cục web', sub: 'Tràn viền, viền hộp, lề trang' },
    { id: 'dau-trang', title: 'Đầu trang', sub: 'Sticky header, logo, thanh thông báo' },
    { id: 'trang', title: 'Trang', sub: 'Cấu hình tiêu đề cột, cách phân cấp' },
    { id: 'mau-sac', title: 'Màu sắc', sub: 'Bảng màu chính phụ, nền hệ thống' },
    { id: 'cot-ben', title: 'Cột bên', sub: 'Sidebar cấu hình ẩn hiện, tỷ lệ cột' },
    { id: 'cuoi-trang', title: 'Cuối trang', sub: 'Copyright, mạng xã hội, thông tin chân' },
    { id: 'tom-tat', title: 'Tóm tắt', sub: 'Bật hiển thị đánh giá, tắt giỏ nhanh' },
    { id: 'accessibility', title: 'Accessibility', sub: 'Hỗ trợ trợ năng, cỡ chữ phóng đại' },
    { id: 'nen', title: 'Nền', sub: 'Hình nền cơ thể, lặp lại chất liệu' },
    { id: 'thiết-lập-menu', title: 'Thiết lập Menu', sub: 'Thêm, xóa, thay đổi mục liên kết' },
    { id: 'tien-ich', title: 'Cấu hình cột tiện ích', sub: 'Widget danh mục, thanh tìm kiếm' },
    { id: 'woocommerce', title: 'WooCommerce / Shop', sub: 'Bố cục lưới sản phẩm, cột hiển thị' },
    { id: 'css', title: 'CSS bổ sung', sub: 'Tự biên soạn CSS chèn trực tiếp' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Palette className="text-indigo-600 animate-pulse" size={26} />
            Bộ Chỉnh Sửa Giao Diện Trực Quan (Live Customizer)
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Thiết kế chi tiết từng thành phần giao diện, chỉnh sửa banner, cấu hình Menu chính và Custom CSS như ý thích.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full xl:w-auto">
          <button
            onClick={() => setShowThemeSelectorModal(true)}
            className="flex-1 xl:flex-none flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-700 bg-white rounded-xl shadow-xs font-semibold hover:bg-slate-50 transition-all text-sm"
          >
            <Layers size={18} />
            Bộ sưu tập Mẫu ({themes.length})
          </button>
          <button
            onClick={() => setShowNewThemeModal(true)}
            className="flex-1 xl:flex-none flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-700 bg-white rounded-xl shadow-xs font-semibold hover:bg-slate-50 transition-all text-sm"
          >
            <Plus size={18} />
            Tạo thiết kế mới
          </button>
          <button
            onClick={() => {
              if (selectedTheme) {
                const updatedTheme = {
                  ...selectedTheme,
                  menu_items_json: JSON.stringify(menuItems)
                };
                localStorage.setItem('yuushop_preview_theme_draft', JSON.stringify(updatedTheme));
                localStorage.setItem('yuushop_preview_mode', 'true');
                setMessage({ type: 'success', text: 'Đã sẵn sàng! Đang mở cửa hàng trong tab mới với chế độ xem trước trực tiếp...' });
                setTimeout(() => {
                  window.open('/', '_blank');
                  setMessage({ type: '', text: '' });
                }, 1000);
              }
            }}
            className="flex-1 xl:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl shadow-md font-semibold hover:bg-emerald-700 transition-all text-sm"
            title="Xem trước sự thay đổi diện mạo trên toàn trang web thực tế"
          >
            <Eye size={18} />
            Xem trước ngoài Website (Đầy đủ)
          </button>
        </div>
      </div>

      {message.text && (
        <div className={`p-4 rounded-xl flex items-center gap-2 border ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200 animate-bounce' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
          {message.type === 'success' ? <CheckCircle className="text-emerald-600" size={20} /> : <AlertCircle className="text-rose-600" size={20} />}
          <span className="text-sm font-medium">{message.text}</span>
        </div>
      )}

      {/* Main Splits Workspace layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: THE ACCORDION SIDEBAR (Matching Vietnamese image layout directly) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
          
          {sectionsList.map((sect) => {
            const isCurrentActive = activeSection === sect.id;
            return (
              <div key={sect.id} id={`accordion-header-${sect.id}`} className="transition-all">
                {/* Header item of Accordion */}
                <div 
                  onClick={() => {
                    if (sect.isPro) {
                      setShowUpgradeModal(true);
                      return;
                    }
                    setActiveSection(isCurrentActive ? '' : sect.id);
                  }}
                  className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${
                    sect.isHighlight ? 'bg-slate-50/80 hover:bg-slate-100' :
                    sect.isPro ? 'bg-amber-50/40 hover:bg-amber-50/80' : 'hover:bg-slate-50'
                  } ${isCurrentActive ? 'bg-indigo-50/20' : ''}`}
                >
                  <div className="flex-1 pr-2">
                    {sect.isHighlight && <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider mb-0.5">Mẫu giao diện</span>}
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold ${
                        isCurrentActive ? 'text-indigo-600' : 
                        sect.isPro ? 'text-amber-800' : 'text-slate-700'
                      }`}>
                        {sect.title}
                      </span>
                      {sect.isPro && (
                        <span className="bg-amber-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shadow-xs uppercase tracking-wider">
                          <Zap size={9} strokeWidth={3} />
                          Pro
                        </span>
                      )}
                    </div>
                    <span className="text-slate-400 text-xs line-clamp-1 mt-0.5">{sect.sub}</span>
                  </div>

                  {sect.isHighlight ? (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowThemeSelectorModal(true);
                      }}
                      className="px-3 py-1 bg-white border border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 hover:text-indigo-600 text-indigo-600 text-xs font-bold rounded-lg transition-all shadow-xs shrink-0"
                    >
                      Đổi Giao diện
                    </button>
                  ) : sect.isPro ? (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowUpgradeModal(true);
                      }}
                      className="px-3 py-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white text-xs font-bold rounded-lg transition-all shadow-xs uppercase tracking-wider shrink-0 flex items-center gap-1"
                    >
                      Nâng cấp
                      <ChevronRight size={10} strokeWidth={3} />
                    </button>
                  ) : (
                    <div className={`transition-transform duration-200 shrink-0 ${isCurrentActive ? 'rotate-180 text-indigo-600' : 'text-slate-400'}`}>
                      <ChevronDown size={16} />
                    </div>
                  )}
                </div>

                {/* Sub-panels container when active */}
                {isCurrentActive && !sect.isHighlight && !sect.isPro && (
                  <div className="bg-slate-50/55 p-4 border-t border-slate-100 space-y-4 text-sm animate-fade-in divide-y divide-slate-100/50">
                    
                    {/* 3. Cài đặt trang chủ panel */}
                    {sect.id === 'trang-chu' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Tiêu Tiêu Đề Banner Lớn (Hero Header)</label>
                          <input 
                            type="text"
                            value={selectedTheme.banner_title || ''}
                            onChange={(e) => handleUpdateField('banner_title', e.target.value)}
                            placeholder="Nhập tiêu đề hoặc câu chào chính..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Mô tả Slogan phụ</label>
                          <textarea 
                            rows={3}
                            value={selectedTheme.banner_subtitle || ''}
                            onChange={(e) => handleUpdateField('banner_subtitle', e.target.value)}
                            placeholder="Giới thiệu nhanh tối ưu chi phí, chất lượng, thời gian vận chuyển..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-800 resize-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Nút bấm chính (CTA Label)</label>
                          <input 
                            type="text"
                            value={selectedTheme.banner_button_text || ''}
                            onChange={(e) => handleUpdateField('banner_button_text', e.target.value)}
                            placeholder="Ví dụ: Bắt đầu ngay"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 outline-none text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Đường dẫn liên kết nút bấm</label>
                          <input 
                            type="text"
                            value={selectedTheme.banner_button_link || ''}
                            onChange={(e) => handleUpdateField('banner_button_link', e.target.value)}
                            placeholder="Ví dụ: /products hay /orders"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 outline-none text-slate-800"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="block text-xs font-bold text-slate-600">Đăng hình ảnh Banner nền</label>
                            <span className="text-[10px] text-slate-400">Chọn ảnh mẫu có sẵn</span>
                          </div>
                          <input 
                            type="text"
                            value={selectedTheme.banner_image_url || ''}
                            onChange={(e) => handleUpdateField('banner_image_url', e.target.value)}
                            placeholder="Nhập liên kết hình ảnh banner hoặc chọn bên dưới"
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-800 font-mono"
                          />

                          <div className="grid grid-cols-2 gap-1.5 mt-2">
                            {presetBanners.map(p => (
                              <button
                                key={p.name}
                                type="button"
                                onClick={() => handleUpdateField('banner_image_url', p.url)}
                                className="p-1 border border-slate-200 rounded hover:border-indigo-600 bg-white text-left transition-all"
                              >
                                <img src={p.url} alt={p.name} className="w-full h-10 object-cover rounded mb-0.5" />
                                <span className="text-[8px] font-bold text-slate-500 block truncate">{p.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Kiểu Banner hiển thị</label>
                          <select
                            value={selectedTheme.banner_style || 'carousel'}
                            onChange={(e) => handleUpdateField('banner_style', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none text-slate-800 bg-white"
                          >
                            <option value="carousel">Slide trình trượt chuyển màu</option>
                            <option value="grid">Grid Split (Banner quảng cáo chia đôi)</option>
                            <option value="minimal">Minimal Typography (Sạch, tối giản tập trung chữ)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 4. General panel */}
                    {sect.id === 'general' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Tên Thương hiệu Shop (Store Name)</label>
                          <input 
                            type="text"
                            value={selectedTheme.store_name || 'Yuu Shop'}
                            onChange={(e) => handleUpdateField('store_name', e.target.value)}
                            placeholder="Nhập tên shop..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Mô tả SEO trang chủ (Meta Description)</label>
                          <textarea 
                            rows={3}
                            value={selectedTheme.store_description || ''}
                            onChange={(e) => handleUpdateField('store_description', e.target.value)}
                            placeholder="Mô tả website hiển thị công cụ tìm kiếm Google..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 outline-none resize-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Phông chữ hiển thị chủ đạo</label>
                          <select
                            value={selectedTheme.font_sans || 'Inter'}
                            onChange={(e) => handleUpdateField('font_sans', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white text-slate-800"
                          >
                            <option value="Inter">Inter (Sans-serif, Trung tính thanh lịch)</option>
                            <option value="Outfit">Outfit (Bo tròn thời thượng, trẻ trung)</option>
                            <option value="Space Grotesk">Space Grotesk (Tech Mono mạnh mẽ)</option>
                            <option value="Playfair Display">Playfair Display (Cổ điển quý phái)</option>
                            <option value="Montserrat">Montserrat (Thời trang tinh xảo)</option>
                            <option value="Nunito">Nunito (Thân thiện, trẻ nhỏ & thanh niên)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 5. Bố cục web panel */}
                    {sect.id === 'bo-cuc' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Dạng khung thiết kế chính (Main Canvas)</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdateField('layout_style', 'modern')}
                              className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                                selectedTheme.layout_style === 'modern' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              Toàn diện rộng (Fluid)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateField('layout_style', 'elegant')}
                              className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                                selectedTheme.layout_style === 'elegant' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              Khung hộp (Boxed)
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Chiều rộng tối đa (Max Content Container)</label>
                          <select 
                            value={selectedTheme.header_layout === 'boxed' ? '1280px' : '1440px'}
                            onChange={(e) => handleUpdateField('header_layout', e.target.value === '1280px' ? 'boxed' : 'default')}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                          >
                            <option value="1280px">Chuẩn tiêu chuẩn 1280px (Tương thích tốt laptop cũ)</option>
                            <option value="1440px">Chuẩn siêu rộng 1440px (Đẹp tuyệt đối màn hình lớn)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 6. Đầu trang panel */}
                    {sect.id === 'dau-trang' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Thanh thông báo khẩn ở đầu trang (Announcement Bar)</label>
                          <input 
                            type="text"
                            value={selectedTheme.announcement || ''}
                            onChange={(e) => handleUpdateField('announcement', e.target.value)}
                            placeholder="Nhập thông báo chạy dọc..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="block text-xs font-bold text-slate-600">Đường dẫn ảnh Logo tùy biến</label>
                            <span className="text-[10px] text-slate-400">Xem mẫu</span>
                          </div>
                          <input 
                            type="text"
                            value={selectedTheme.logo_url || ''}
                            onChange={(e) => handleUpdateField('logo_url', e.target.value)}
                            placeholder="Dán liên kết logo .png hoặc .webp..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono mb-2"
                          />
                          <div className="flex gap-1">
                            {presetLogos.map(logo => (
                              <button
                                key={logo.name}
                                type="button"
                                onClick={() => handleUpdateField('logo_url', logo.url)}
                                className="p-1 border border-slate-200 rounded bg-white hover:border-indigo-600 flex items-center justify-center w-8 h-8"
                                title={logo.name}
                              >
                                <img src={logo.url} alt="Logo sample" className="w-full h-full object-contain" />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Sticky Header (Giữ đỉnh khi cuộn trang)</label>
                          <select 
                            value={selectedTheme.footer_layout || 'sticky'}
                            onChange={(e) => handleUpdateField('footer_layout', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                          >
                            <option value="sticky">Bật (Luôn giữ dính trên cùng để theo dõi giỏ hàng)</option>
                            <option value="relative">Tắt (Di cuộn trôi lên trên như mặc định)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 7. Trang panel */}
                    {sect.id === 'trang' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Độ dầy chữ tiêu đề trang (Heading Weight)</label>
                          <select
                            value={selectedTheme.font_sans ? 'bold' : 'normal'}
                            onChange={() => {}}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                          >
                            <option value="normal">Normal / Regular (400)</option>
                            <option value="medium">Medium (500)</option>
                            <option value="bold">Extra Bold (800 - Nổi bật, cá tính)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 8. Màu sắc panel */}
                    {sect.id === 'mau-sac' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-2">Bảng màu sắc mẫu (Preset Palettes)</label>
                          <div className="grid grid-cols-2 gap-2">
                            {colorPresets.map((preset) => (
                              <button
                                key={preset.name}
                                type="button"
                                onClick={() => {
                                  handleUpdateField('primary_color', preset.primary);
                                  handleUpdateField('secondary_color', preset.secondary);
                                  handleUpdateField('background_color', preset.bg);
                                }}
                                className="p-2 border border-slate-200 rounded-xl bg-white hover:border-indigo-600 text-left transition-all flex items-center justify-between"
                              >
                                <div>
                                  <span className="text-[10px] font-bold text-slate-700 block truncate leading-tight">{preset.name}</span>
                                  <div className="flex gap-1 mt-1">
                                    <span className="w-3 h-3 rounded-full inline-block border border-slate-100" style={{ backgroundColor: preset.primary }} />
                                    <span className="w-3 h-3 rounded-full inline-block border border-slate-100" style={{ backgroundColor: preset.secondary }} />
                                    <span className="w-3 h-3 rounded-full inline-block border border-slate-100" style={{ backgroundColor: preset.bg }} />
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Màu Chủ Đạo</label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={selectedTheme.primary_color || '#4f46e5'}
                                onChange={(e) => handleUpdateField('primary_color', e.target.value)}
                                className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
                              />
                              <input
                                type="text"
                                value={selectedTheme.primary_color || '#4f46e5'}
                                onChange={(e) => handleUpdateField('primary_color', e.target.value)}
                                className="w-full text-[11px] font-mono px-1 py-1 border border-slate-200 rounded outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Màu Bổ Trợ</label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={selectedTheme.secondary_color || '#0f172a'}
                                onChange={(e) => handleUpdateField('secondary_color', e.target.value)}
                                className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
                              />
                              <input
                                type="text"
                                value={selectedTheme.secondary_color || '#0f172a'}
                                onChange={(e) => handleUpdateField('secondary_color', e.target.value)}
                                className="w-full text-[11px] font-mono px-1 py-1 border border-slate-200 rounded outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Màu Nền Web</label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={selectedTheme.background_color || '#f8fafc'}
                                onChange={(e) => handleUpdateField('background_color', e.target.value)}
                                className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
                              />
                              <input
                                type="text"
                                value={selectedTheme.background_color || '#f8fafc'}
                                onChange={(e) => handleUpdateField('background_color', e.target.value)}
                                className="w-full text-[11px] font-mono px-1 py-1 border border-slate-200 rounded outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Chữ nội dung</label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={selectedTheme.body_text_color || '#334155'}
                                onChange={(e) => handleUpdateField('body_text_color', e.target.value)}
                                className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
                              />
                              <input
                                type="text"
                                value={selectedTheme.body_text_color || '#334155'}
                                onChange={(e) => handleUpdateField('body_text_color', e.target.value)}
                                className="w-full text-[11px] font-mono px-1 py-1 border border-slate-200 rounded outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 9. Cột bên panel */}
                    {sect.id === 'cot-ben' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Vị trí tương tác Cột bên (Sidebar Place)</label>
                          <select
                            value={selectedTheme.sidebar_layout || 'none'}
                            onChange={(e) => handleUpdateField('sidebar_layout', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800"
                          >
                            <option value="none">Không hiển thị (Tràn rộng tối đa diện tích catalog)</option>
                            <option value="left">Cột bên trái (Tối ưu cho lọc bộ lọc và menu phụ)</option>
                            <option value="right">Cột bên phải (Xu hướng báo chí, tin tức hỗ trợ)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 10. Cuối trang panel */}
                    {sect.id === 'cuoi-trang' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Nội dung dòng Bản quyền chân trang</label>
                          <textarea 
                            rows={3}
                            value={selectedTheme.footer_text || ''}
                            onChange={(e) => handleUpdateField('footer_text', e.target.value)}
                            placeholder="© 2026 Yuu Shop - Ship hàng Taobao, Tmall..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 outline-none resize-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* 11. Tóm tắt panel */}
                    {sect.id === 'tom-tat' && (
                      <div className="space-y-3 pt-2 first:pt-0">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" defaultChecked className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-550 w-4 h-4" />
                          <span className="text-xs text-slate-700 font-bold">Hiển thị đánh giá sao của sản phẩm</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" defaultChecked className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-550 w-4 h-4" />
                          <span className="text-xs text-slate-700 font-bold">Hiển thị nhãn thương hiệu (Taobao / 1688)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-550 w-4 h-4" />
                          <span className="text-xs text-slate-700 font-bold">Bật hiệu ứng phóng ảnh khi rê chuột</span>
                        </label>
                      </div>
                    )}

                    {/* 12. Accessibility panel */}
                    {sect.id === 'accessibility' && (
                      <div className="space-y-3 pt-2 first:pt-0">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4" />
                          <span className="text-xs text-slate-700 font-bold">Chế độ chữ tương phản sắc nét màn hình</span>
                        </label>
                        <p className="text-[10px] text-slate-400">Tối ưu thẻ mô tả alt và nhãn trợ năng hỗ trợ khách khiếm thị đọc màn hình.</p>
                      </div>
                    )}

                    {/* 13. Nền panel */}
                    {sect.id === 'nen' && (
                      <div className="space-y-3 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Kiểu phủ nền (Background Cover Options)</label>
                          <select className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
                            <option>Màu trơn đồng bộ (Mặc định được khuyến cáo)</option>
                            <option>Lặp lại hoa văn (Tile Pattern Repeat)</option>
                            <option>Dàn đều căng viền (Strech Background Image)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 14. Thiết lập Menu panel (Interactive dynamically editable Menu builder!) */}
                    {sect.id === 'thiết-lập-menu' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div className="flex justify-between items-center">
                          <label className="block text-xs font-bold text-indigo-600 uppercase tracking-wide">Danh sách liên kết chính ({menuItems.length})</label>
                          <button
                            type="button"
                            onClick={handleAddMenuItem}
                            className="text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-xs"
                          >
                            <Plus size={12} />
                            Thêm mục
                          </button>
                        </div>

                        <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                          {menuItems.map((item, idx) => {
                            const hasDropdown = !!(item.columns && item.columns.length > 0);
                            return (
                              <div key={idx} className="p-4 bg-white border border-slate-200 rounded-xl relative space-y-3 shadow-xs group/item">
                                <div className="flex justify-between items-center bg-slate-50 px-2.5 py-1.5 rounded border border-slate-100">
                                  <span className="text-xs font-bold text-slate-700">Mục #{idx + 1}: {item.label || 'Không tên'}</span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleOrderMenuItem(idx, 'up')}
                                      disabled={idx === 0}
                                      className="p-1 hover:bg-slate-200 disabled:opacity-30 rounded text-slate-500"
                                      title="Di chuyển lên"
                                    >
                                      <ArrowUp size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOrderMenuItem(idx, 'down')}
                                      disabled={idx === menuItems.length - 1}
                                      className="p-1 hover:bg-slate-200 disabled:opacity-30 rounded text-slate-500"
                                      title="Di chuyển xuống"
                                    >
                                      <ArrowDown size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveMenuItem(idx)}
                                      className="p-1 hover:bg-rose-100 hover:text-rose-600 text-slate-450 rounded transition-colors ml-1"
                                      title="Xóa mục liên kết"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] text-slate-400 font-bold uppercase mb-0.5">Tên mục</label>
                                    <input 
                                      type="text"
                                      value={item.label || ''}
                                      onChange={(e) => handleEditMenuItem(idx, 'label', e.target.value)}
                                      className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs outline-none text-slate-800 font-semibold"
                                      placeholder="Ví dụ: Order"
                                    />
                                  </div>
                                  {!hasDropdown ? (
                                    <div>
                                      <label className="block text-[10px] text-slate-400 font-bold uppercase mb-0.5">Đường dẫn / Path</label>
                                      <input 
                                        type="text"
                                        value={item.path || ''}
                                        onChange={(e) => handleEditMenuItem(idx, 'path', e.target.value)}
                                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs outline-none text-slate-800 font-mono"
                                        placeholder="Ví dụ: /orders"
                                      />
                                    </div>
                                  ) : (
                                    <div className="flex flex-col justify-end">
                                      <span className="text-[10px] text-indigo-500 font-bold bg-indigo-50 px-2 py-1.5 rounded border border-indigo-100">
                                        👉 Đường dẫn bị vô hiệu hóa khi có Dropdown nhiều cột.
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Toggle Mega Dropdown */}
                                <div className="pt-2 flex items-center justify-between border-t border-dashed border-slate-100">
                                  <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input 
                                      type="checkbox" 
                                      checked={hasDropdown}
                                      onChange={(e) => handleToggleMenuDropdown(idx, e.target.checked)}
                                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5" 
                                    />
                                    <span className="text-[11px] text-slate-600 font-bold">Kích hoạt Menu Thả Xuống Nhiều Cột (Mega Dropdown)</span>
                                  </label>
                                </div>

                                {/* Columns Customizer */}
                                {hasDropdown && (
                                  <div className="mt-3 p-3 bg-indigo-50/40 rounded-xl border border-indigo-100/50 space-y-4">
                                    <div className="flex justify-between items-center">
                                      <span className="text-[10px] font-extrabold uppercase text-indigo-600 tracking-wide">Cấu hình Cột Dropdown ({item.columns?.length || 0})</span>
                                      <button
                                        type="button"
                                        onClick={() => handleAddColumn(idx)}
                                        className="text-[9px] font-black text-indigo-700 bg-indigo-100 hover:bg-indigo-200 px-2.5 py-1 rounded-md flex items-center gap-1.5"
                                      >
                                        <Plus size={10} /> Thêm Cột
                                      </button>
                                    </div>

                                    <div className="space-y-3">
                                      {item.columns?.map((col: any, colIdx: number) => (
                                        <div key={colIdx} className="bg-white p-3 rounded-lg border border-indigo-150 space-y-2.5 relative">
                                          <div className="flex justify-between items-center bg-indigo-50/25 px-2 py-1 rounded">
                                            <span className="text-[10px] font-bold text-slate-500 uppercase">Cột #{colIdx + 1}</span>
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveColumn(idx, colIdx)}
                                              className="p-1 hover:bg-rose-100 text-rose-500 rounded"
                                              title="Xóa cột"
                                            >
                                              <Trash2 size={10} />
                                            </button>
                                          </div>

                                          <div>
                                            <label className="block text-[10px] text-slate-450 font-bold mb-0.5">Tiêu đề cột (Column Title)</label>
                                            <input 
                                              type="text"
                                              value={col.title || ''}
                                              onChange={(e) => handleEditColumnTitle(idx, colIdx, e.target.value)}
                                              className="w-full px-2 py-1 border border-slate-200 rounded text-xs text-slate-800 outline-none focus:border-indigo-400 font-semibold"
                                              placeholder="Ví dụ: Trang Liên Kết"
                                            />
                                          </div>

                                          {/* Sub links inside Column */}
                                          <div className="space-y-2 pt-1">
                                            <div className="flex justify-between items-center">
                                              <span className="text-[9px] font-bold text-slate-400 uppercase">Liên kết thuộc cột này ({col.items?.length || 0})</span>
                                              <button
                                                type="button"
                                                onClick={() => handleAddColumnItem(idx, colIdx)}
                                                className="text-[9px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
                                              >
                                                <Plus size={10} /> Thêm liên kết
                                              </button>
                                            </div>

                                            <div className="space-y-2 pl-2 border-l border-indigo-100">
                                              {col.items?.map((sub: any, subIdx: number) => (
                                                <div key={subIdx} className="p-2 bg-slate-50 rounded-md border border-slate-100 space-y-1.5 relative group/sub">
                                                  <div className="absolute right-1.5 top-1.5 opacity-0 group-hover/sub:opacity-100 transition-opacity">
                                                    <button
                                                      type="button"
                                                      onClick={() => handleRemoveColumnItem(idx, colIdx, subIdx)}
                                                      className="p-0.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded animate-fade-in"
                                                      title="Xóa liên kết"
                                                    >
                                                      <Trash2 size={10} />
                                                    </button>
                                                  </div>

                                                  <div className="grid grid-cols-2 gap-1.5 pr-5">
                                                    <div>
                                                      <label className="block text-[8px] text-slate-400 font-bold">Tên nhãn</label>
                                                      <input 
                                                        type="text"
                                                        value={sub.label || ''}
                                                        onChange={(e) => handleEditColumnItemField(idx, colIdx, subIdx, 'label', e.target.value)}
                                                        className="w-full px-1.5 py-0.5 border border-slate-200 rounded text-[11px] text-slate-700 font-medium"
                                                        placeholder="Nhãn liên kết"
                                                      />
                                                    </div>
                                                    <div>
                                                      <label className="block text-[8px] text-slate-400 font-bold">Đường dẫn / Router</label>
                                                      <input 
                                                        type="text"
                                                        value={sub.path || ''}
                                                        onChange={(e) => handleEditColumnItemField(idx, colIdx, subIdx, 'path', e.target.value)}
                                                        className="w-full px-1.5 py-0.5 border border-slate-200 rounded text-[10px] text-slate-500 font-mono"
                                                        placeholder="Ví dụ: /services"
                                                      />
                                                    </div>
                                                  </div>

                                                  {/* Quick Assign Dropdowns */}
                                                  <div className="grid grid-cols-2 gap-1.5 pt-1 mt-1 border-t border-slate-200/50">
                                                    <div>
                                                      <select
                                                        onChange={(e) => {
                                                          const val = e.target.value;
                                                          if (val) {
                                                            const pg = allPages.find(p => p.id === parseInt(val));
                                                            if (pg) {
                                                              handleEditColumnItemField(idx, colIdx, subIdx, 'label', pg.title);
                                                              handleEditColumnItemField(idx, colIdx, subIdx, 'path', `/page/${pg.alias}`);
                                                            }
                                                          }
                                                        }}
                                                        className="w-full px-1 py-0.5 rounded text-[10px] bg-white border border-slate-200 text-slate-600 focus:ring-1 focus:ring-indigo-300 pointer-events-auto"
                                                        defaultValue=""
                                                      >
                                                        <option value="" disabled>⚡ Gán Trang Tĩnh...</option>
                                                        {allPages.map(p => (
                                                          <option key={p.id} value={p.id}>{p.title}</option>
                                                        ))}
                                                      </select>
                                                    </div>
                                                    <div>
                                                      <select
                                                        onChange={(e) => {
                                                          const val = e.target.value;
                                                          if (val) {
                                                            const pst = allPosts.find(p => p.id === parseInt(val));
                                                            if (pst) {
                                                              handleEditColumnItemField(idx, colIdx, subIdx, 'label', pst.title);
                                                              handleEditColumnItemField(idx, colIdx, subIdx, 'path', `/posts/${pst.alias}`);
                                                            }
                                                          }
                                                        }}
                                                        className="w-full px-1 py-0.5 rounded text-[10px] bg-white border border-slate-200 text-slate-600 focus:ring-1 focus:ring-indigo-300 pointer-events-auto"
                                                        defaultValue=""
                                                      >
                                                        <option value="" disabled>⚡ Gán Bài Viết...</option>
                                                        {allPosts.map(p => (
                                                          <option key={p.id} value={p.id}>{p.title}</option>
                                                        ))}
                                                      </select>
                                                    </div>
                                                  </div>
                                                </div>
                                              ))}

                                              {(!col.items || col.items.length === 0) && (
                                                <span className="text-[10px] text-slate-400 block italic pl-2">Chưa có liên kết. Thêm mới và gán trang/bài viết.</span>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      ))}

                                      {(!item.columns || item.columns.length === 0) && (
                                        <div className="text-center py-3 bg-white/50 rounded-lg border border-dashed border-indigo-100 text-[11px] text-slate-450">
                                          Nhấp "Thêm Cột" để thiết lập cột chứa danh sách liên kết.
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {menuItems.length === 0 && (
                            <div className="text-center py-4 bg-white rounded-xl border border-dashed border-slate-200 text-xs text-slate-450">
                              Chưa có liên kết tùy chỉnh nào. Nhấn Thêm mục để tạo mới.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 15. Tiện ích panel */}
                    {sect.id === 'tien-ich' && (
                      <div className="space-y-3 pt-2 first:pt-0">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" defaultChecked className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4" />
                          <span className="text-xs text-slate-700 font-bold">Hộp tìm kiếm thông minh từ khóa</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" defaultChecked className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4" />
                          <span className="text-xs text-slate-700 font-bold">Danh sách chuyên mục nổi bật</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4" />
                          <span className="text-xs text-slate-700 font-bold">Bài viết hướng dẫn Order Taobao mới nhất</span>
                        </label>
                      </div>
                    )}

                    {/* 16. WooCommerce panel */}
                    {sect.id === 'woocommerce' && (
                      <div className="space-y-4 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Mật độ dòng lưới sản phẩm (Shop Layout Grid)</label>
                          <select
                            value={selectedTheme.shop_grid_columns || 4}
                            onChange={(e) => handleUpdateField('shop_grid_columns', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800"
                          >
                            <option value={3}>Hàng 3 Cột (Sản phẩm hiển thị to, rộng rãi)</option>
                            <option value={4}>Hàng 4 Cột (Tỉ lệ chuẩn tối ưu tuyệt vời)</option>
                            <option value={5}>Hàng 5 Cột (Thích hợp cho danh mục dày đặc)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 17. CSS bổ sung panel */}
                    {sect.id === 'css' && (
                      <div className="space-y-3 pt-2 first:pt-0">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">Raw Custom CSS (Injected directly to active applet)</label>
                          <textarea 
                            rows={8}
                            value={selectedTheme.custom_css || ''}
                            onChange={(e) => handleUpdateField('custom_css', e.target.value)}
                            placeholder=".my-custom-element { border-color: red !important; }"
                            className="w-full p-2 border border-slate-200 rounded-lg text-xs font-mono focus:ring-1 focus:ring-indigo-500 outline-none text-indigo-900 bg-slate-900 text-emerald-400 placeholder-slate-500"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">Các đoạn mã CSS trên sẽ được nhúng ngay lập tức lên phần đầu trang để ghi đè diện mạo portal.</p>
                        </div>
                      </div>
                    )}

                  </div>
                )}
              </div>
            );
          })}

          {/* Persistent Customizer Save Controls */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
            <button
              onClick={handleSaveTheme}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white font-extrabold rounded-xl text-xs hover:bg-indigo-700 shadow-md shadow-indigo-100 transition-all disabled:bg-indigo-400"
            >
              {saving ? <Loader2 className="animate-spin" size={15} /> : <Save size={15} />}
              LƯU TOÀN BỘ CẤU HÌNH THIẾT KẾ
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN: REAL-TIME PREMIUM DESKTOP PREVIEW FRAME */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Quick interactive editing guide helper bar */}
          <div className="bg-amber-50/70 border border-amber-200/60 rounded-2xl p-4 flex items-start gap-2.5 text-xs text-amber-800 font-sans shadow-xs transition-all decoration-indigo-600">
            <Sparkles size={16} className="text-amber-600 shrink-0 mt-0.5 animate-pulse" />
            <div>
              <span className="font-extrabold block mb-0.5 text-amber-900">✨ Mẹo Chỉnh Sửa Trực Tiếp Trên Giao Diện:</span>
              <span>Bạn có thể di chuột và <strong className="font-extrabold text-indigo-700">bấm trực tiếp</strong> vào bất kỳ thành phần nào (Thanh thông báo, Logo/Header, Banner, Tiện ích, Bố cục Shop, Footer, v.v.) bên dưới. Thanh công cụ bên trái sẽ tự động mở rộng và điều hướng đến mục cấu hình tương ứng giúp bạn tùy biến nhanh như chớp!</span>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden flex flex-col">
            {/* Chrome Bar / Frame look */}
            <div className="bg-slate-100 px-4 py-2 flex items-center justify-between border-b border-slate-200 select-none">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="w-3 h-3 rounded-full bg-rose-400 block" />
                <span className="w-3 h-3 rounded-full bg-amber-400 block" />
                <span className="w-3 h-3 rounded-full bg-emerald-400 block" />
              </div>
              
              {/* Fake web URL */}
              <div className="bg-white rounded-lg border border-slate-200 px-3 py-1 text-[11px] font-mono font-bold text-slate-500 flex items-center justify-center gap-1.5 w-full max-w-sm shrink truncate mx-4">
                <Globe size={11} className="text-indigo-500" />
                ship.yuushopvn.com (LIVE PREVIEW)
              </div>
              <div className="w-12 shrink-0 flex justify-end">
                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-md border border-indigo-100">XEM TRỰC TIẾP</span>
              </div>
            </div>

            {/* Simulated Frame Website rendering */}
            <div 
              className="p-6 min-h-[500px] transition-all relative overflow-y-auto"
              style={{ 
                backgroundColor: selectedTheme.background_color,
                fontFamily: `${selectedTheme.font_sans}, 'Inter', sans-serif`
              }}
            >
              <style>{selectedTheme.custom_css || ''}</style>

              {/* Dynamic announcement bar */}
              {selectedTheme.announcement && (
                <EditHighlightWrapper sectionId="dau-trang" title="Thanh thông báo" activeSection={activeSection} setActiveSection={setActiveSection}>
                  <div 
                    className="px-4 py-2.5 text-center text-[11px] font-bold text-white shadow-xs rounded-xl flex items-center justify-center gap-2 select-none"
                    style={{ backgroundColor: selectedTheme.primary_color }}
                  >
                    <Sparkles size={12} className="animate-pulse shrink-0 text-white" />
                    <span className="truncate">{selectedTheme.announcement}</span>
                  </div>
                </EditHighlightWrapper>
              )}

              {/* Dynamic Header / Navbar */}
              <EditHighlightWrapper sectionId="thiết-lập-menu" title="Menu & Logo Đầu trang" activeSection={activeSection} setActiveSection={setActiveSection}>
                <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex justify-between items-center relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center overflow-hidden">
                      <img 
                        src={selectedTheme.logo_url || "https://yuushopvn.com/images/products/1775457522708-logo.webp"} 
                        alt="Mock logo" 
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="font-extrabold text-xs tracking-tight" style={{ color: selectedTheme.secondary_color }}>
                      {selectedTheme.store_name || 'Yuu Shop'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-slate-500 font-bold">
                    {menuItems && menuItems.length > 0 ? (
                      menuItems.slice(0, 5).map((m, idx) => (
                        <span key={idx} className="cursor-pointer hover:underline" style={{ color: idx === 0 ? selectedTheme.primary_color : undefined }}>
                          {m.label}
                        </span>
                      ))
                    ) : (
                      <>
                        <span className="hover:underline" style={{ color: selectedTheme.primary_color }}>Order</span>
                        <span className="hover:underline">Tin tức</span>
                        <span className="hover:underline">Tài chính</span>
                      </>
                    )}
                  </div>
                </div>
              </EditHighlightWrapper>

              {/* Homepage Hero preview */}
              <EditHighlightWrapper sectionId="trang-chu" title="Banner chính" activeSection={activeSection} setActiveSection={setActiveSection}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center p-6 bg-white rounded-2xl border border-slate-100 shadow-xs relative overflow-hidden">
                  <div className="space-y-3 relative z-10">
                    <span className="text-[9px] font-bold text-white px-2 py-0.5 rounded uppercase tracking-wider select-none" style={{ backgroundColor: selectedTheme.primary_color }}>
                      CHIẾN DỊCH HOT
                    </span>
                    <h4 className="text-xl font-black leading-tight text-slate-900" style={{ fontFamily: selectedTheme.font_sans }}>
                      {selectedTheme.banner_title || 'Order hàng nước ngoài Dễ dàng & Nhanh chóng'}
                    </h4>
                    <p className="text-slate-500 text-[11px] leading-relaxed line-clamp-3">
                      {selectedTheme.banner_subtitle || 'Yuu Shop giúp bạn mua sắm từ các website quốc tế (Mỹ, Nhật, Hàn, Trung) với chi phí tối ưu và thời gian nhanh.'}
                    </p>
                    <div>
                      <button 
                        type="button" 
                        onClick={() => alert(`Sẽ chuyển đến liên kết: ${selectedTheme.banner_button_link || '#'}`)}
                        className="px-4 py-2 text-white font-extrabold text-[10px] rounded-lg shadow-md transition-all uppercase tracking-wide inline-flex items-center gap-1"
                        style={{ backgroundColor: selectedTheme.primary_color }}
                      >
                        {selectedTheme.banner_button_text || 'Bắt đầu ngay'}
                        <ChevronRight size={10} strokeWidth={3} />
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <img 
                      src={selectedTheme.banner_image_url || "https://picsum.photos/seed/shopping/800/600"} 
                      alt="Shopping placeholder" 
                      className="w-full h-32 object-cover rounded-xl shadow-md border-4 border-slate-50"
                    />
                  </div>
                </div>
              </EditHighlightWrapper>

              {/* Dynamic grids options */}
              <EditHighlightWrapper sectionId="tien-ich" title="Cột tiện ích bổ sung" activeSection={activeSection} setActiveSection={setActiveSection}>
                <div className="space-y-2 p-1">
                  <span className="text-xs font-bold block" style={{ color: selectedTheme.secondary_color }}>Dịch vụ tiêu biểu & Tin tức</span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-xs text-center space-y-1">
                      <span className="w-6 h-6 rounded-full bg-slate-50 inline-flex items-center justify-center text-xs">🚀</span>
                      <span className="font-extrabold text-[10px] block text-slate-700">Vận chuyển hỏa tốc</span>
                      <span className="text-[8px] text-slate-400 block line-clamp-1">3 - 5 ngày làm việc</span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-xs text-center space-y-1">
                      <span className="w-6 h-6 rounded-full bg-slate-50 inline-flex items-center justify-center text-xs">🛡️</span>
                      <span className="font-extrabold text-[10px] block text-slate-700">Bảo hiểm trọn gói</span>
                      <span className="text-[8px] text-slate-400 block line-clamp-1">Cam kết đền bù 100%</span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-xs text-center space-y-1">
                      <span className="w-6 h-6 rounded-full bg-slate-50 inline-flex items-center justify-center text-xs">🤖</span>
                      <span className="font-extrabold text-[10px] block text-slate-700">Báo giá Taobao AI</span>
                      <span className="text-[8px] text-slate-400 block line-clamp-1">Tỷ giá tự động đổi</span>
                    </div>
                  </div>
                </div>
              </EditHighlightWrapper>

              {/* Dynamic Columns product catalog sample */}
              <EditHighlightWrapper sectionId="woocommerce" title="Bố cục Shop WooCommerce" activeSection={activeSection} setActiveSection={setActiveSection}>
                <div className="space-y-2 p-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold" style={{ color: selectedTheme.secondary_color }}>Sản phẩm mới cập bến</span>
                    <span className="text-[9px] font-bold text-slate-400">Xem tất cả</span>
                  </div>

                  <div className={`grid gap-2 grid-cols-${selectedTheme.shop_grid_columns || 4}`}>
                    {Array.from({ length: selectedTheme.shop_grid_columns || 4 }).map((_, i) => (
                      <div key={i} className="bg-white border border-slate-100 shadow-xs rounded-xl p-2 font-sans overflow-hidden">
                        <div className="bg-slate-50 h-16 w-full rounded-lg mb-1.5 flex items-center justify-center text-[10px] text-slate-400 font-bold">Image</div>
                        <span className="text-[9px] font-bold text-slate-800 block truncate">Sản phẩm mẫu VIP #{i+1}</span>
                        <span className="text-[10px] text-rose-600 font-extrabold block">265.000đ</span>
                      </div>
                    ))}
                  </div>
                </div>
              </EditHighlightWrapper>

              {/* Footer preview */}
              <EditHighlightWrapper sectionId="cuoi-trang" title="Bản quyền cuối trang" activeSection={activeSection} setActiveSection={setActiveSection}>
                <div 
                  className="p-4 rounded-xl text-center text-[10px] text-slate-400 border border-slate-100 shadow-xs"
                  style={{ backgroundColor: 'white' }}
                >
                  {selectedTheme.footer_text || '© 2026 Yuu Shop | Toàn quyền kiểm soát và phát triển hệ thống.'}
                </div>
              </EditHighlightWrapper>

            </div>
          </div>
        </div>

      </div>

      {/* --- POPUP DIALOGS --- */}

      {/* Gold Upgrade to Pro Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl relative border border-amber-250 animate-fade-in text-slate-800">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-2">
                <div className="bg-amber-100 p-2 rounded-xl text-amber-600">
                  <Zap size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Nâng cấp Lên Yuu Shop Pro</h3>
                  <p className="text-slate-500 text-xs">Giải pháp tối ưu hóa kinh doanh biên mậu vượt bậc</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowUpgradeModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 text-center">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest bg-amber-200/50 px-2 py-0.5 rounded-full inline-block">Ưu đãi độc quyền</span>
                <p className="text-2xl font-black text-amber-900 mt-1">999.000 đ <span className="text-xs font-bold text-slate-505">/ năm</span></p>
                <p className="text-xs text-amber-700 mt-0.5">Tối ưu hoàn hảo, tiết kiệm 50% chi phí chuyển phát.</p>
              </div>

              <div className="space-y-2.5">
                {[
                  "Phát hành tối đa 50 phác thảo Thiết kế khác nhau cho các ngày lễ Tết.",
                  "Tích hợp Tên miền (Custom Domain) thương hiệu riêng biệt.",
                  "Hệ thống Băng thông VIP tối cước máy chủ tốc độ cao.",
                  "Ưu đãi tỷ giá trao đổi ngoại tệ tối ưu hàng ngày.",
                  "Trợ lý chăm khóc khách hàng tự động gửi SMS thông báo vận đơn hành trình.",
                  "Hỗ trợ phân quyền Đa người dùng, nhân viên chốt doanh số."
                ].map((feature, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <CheckCircle className="text-amber-500 shrink-0 mt-0.5" size={14} />
                    <span className="text-slate-600 font-medium">{feature}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 hover:bg-slate-50 font-semibold rounded-xl text-xs"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    alert("Cổng thanh toán nâng cấp Pro đang kết nối! Hệ thống sẽ liên hệ với quản trị viên qua email madokahomura152053@gmail.com.");
                    setShowUpgradeModal(false);
                  }}
                  className="px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold rounded-xl text-xs hover:brightness-110 shadow-md shadow-amber-200 uppercase tracking-wider"
                >
                  Đăng ký ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selector collection model popup */}
      {showThemeSelectorModal && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl relative border border-slate-100 animate-fade-in">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Bộ Sưu Tập Giao Diện Đang Có ({themes.length})</h3>
                <p className="text-slate-500 text-xs">Chọn lựa một mẫu diện mạo để làm việc hoặc kích hoạt trực tuyến.</p>
              </div>
              <button 
                type="button" 
                onClick={() => setShowThemeSelectorModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {themes.map((item) => {
                const isActive = item.is_active === 1;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectTheme(item)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex justify-between items-center ${
                      selectedTheme?.id === item.id 
                        ? 'border-indigo-600 bg-indigo-50/10' 
                        : 'border-slate-150 bg-white hover:border-slate-350'
                    }`}
                  >
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        {item.name}
                        {isActive && (
                          <span className="px-2 py-0.5 bg-emerald-500 text-white text-[9px] font-bold rounded-full uppercase">ĐANG DÙNG</span>
                        )}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">Màu: {item.primary_color} • Font: {item.font_sans} • Bố cục: {item.layout_style}</p>
                    </div>

                    <div className="flex gap-2">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleActivateTheme(item.id);
                          }}
                          className="px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-bold rounded-lg transition-all"
                        >
                          Áp dụng ngay
                        </button>
                      )}
                      {!isActive && item.id > 4 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTheme(item.id);
                          }}
                          className="p-1.5 border border-slate-200 hover:bg-slate-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                          title="Xóa giao diện này"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* New Theme Modal creation popup */}
      {showNewThemeModal && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl relative border border-slate-100 animate-fade-in">
            <h3 className="text-base font-bold text-slate-800 mb-1">Tạo mới Bản thiết kế Giao diện</h3>
            <p className="text-slate-500 text-xs mb-3">Đặt tên hiển thị gợi nhớ cho mẫu thiết kế của bạn.</p>
            
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">Tên Giao diện mới</label>
                <input
                  type="text"
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none text-slate-800 text-sm"
                  placeholder="Ví dụ: Giao diện Tết Ấm Áp"
                  autoFocus
                />
              </div>

              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewThemeModal(false);
                    setNewThemeName('');
                  }}
                  className="px-3 py-1.5 border border-slate-200 text-slate-500 hover:bg-slate-50 font-semibold rounded-xl text-xs"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleCreateTheme}
                  className="px-3.5 py-1.5 bg-indigo-600 text-white font-semibold rounded-xl text-xs hover:bg-indigo-700 shadow-sm"
                >
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

const AdminGeneralSettings = () => {
  const [fbUrl, setFbUrl] = useState('');
  const [zaloUrl, setZaloUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Dynamic Footer configuration state
  const [footerConfig, setFooterConfig] = useState<FooterConfig>(DEFAULT_FOOTER_CONFIG);
  const [activeFooterTab, setActiveFooterTab] = useState<'col1' | 'col2' | 'col3'>('col1');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch('/api/settings/facebook_url').then(res => res.json()),
      apiFetch('/api/settings/zalo_url').then(res => res.json()),
      apiFetch('/api/settings/footer_config').then(res => res.json())
    ]).then(([fb, zalo, footer]) => {
      setFbUrl(fb.value || '');
      setZaloUrl(zalo.value || '');
      if (footer.value) {
        try {
          const parsed = JSON.parse(footer.value);
          setFooterConfig({
            ...DEFAULT_FOOTER_CONFIG,
            ...parsed,
            column1: { ...DEFAULT_FOOTER_CONFIG.column1, ...(parsed.column1 || {}) },
            column2: { ...DEFAULT_FOOTER_CONFIG.column2, ...(parsed.column2 || {}) },
            column3: { ...DEFAULT_FOOTER_CONFIG.column3, ...(parsed.column3 || {}) }
          });
        } catch (e) {
          console.error("Error parsing footer config", e);
        }
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      await Promise.all([
        apiFetch('/api/settings/facebook_url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: fbUrl })
        }),
        apiFetch('/api/settings/zalo_url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: zaloUrl })
        }),
        apiFetch('/api/settings/footer_config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: JSON.stringify(footerConfig) })
        })
      ]);
      setMessage({ type: 'success', text: 'Đã lưu thay đổi thành công!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi khi lưu cấu hình' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">Cài đặt chung & Chân trang</h1>
      </div>

      {message.text && (
        <div className={`p-4 rounded-2xl border flex items-center gap-3 ${message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'}`}>
          {message.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12 bg-white rounded-3xl border border-slate-100">
          <Loader2 className="animate-spin text-indigo-600" size={32} />
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-8">
          {/* Section 1: Contact Links */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-8">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Globe size={20} className="text-indigo-600" />
                Liên kết liên hệ (Order)
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Link Facebook</label>
                  <div className="relative">
                    <Facebook className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="url" 
                      value={fbUrl}
                      onChange={(e) => setFbUrl(e.target.value)}
                      placeholder="https://facebook.com/yourpage"
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Link Zalo</label>
                  <div className="relative">
                    <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="url" 
                      value={zaloUrl}
                      onChange={(e) => setZaloUrl(e.target.value)}
                      placeholder="https://zalo.me/yourphone"
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: 3-column Footer Configuration */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-8">
              <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
                <Settings size={20} className="text-indigo-600" />
                Quản lý giao diện Chân trang (Footer 3 cột)
              </h2>
              <p className="text-xs text-slate-500 mb-6">Tùy chỉnh tiêu đề, nội dung giới thiệu, các liên kết nhanh và Fanpage ở chân trang</p>

              {/* Tabs selector */}
              <div className="flex border-b border-slate-100 mb-6 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveFooterTab('col1')}
                  className={`px-5 py-3 font-bold text-xs rounded-t-xl border-b-2 transition-all ${activeFooterTab === 'col1' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/20' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  Cột 1: Giới thiệu & Địa chỉ
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFooterTab('col2')}
                  className={`px-5 py-3 font-bold text-xs rounded-t-xl border-b-2 transition-all ${activeFooterTab === 'col2' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/20' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  Cột 2: Sơ đồ Web (Links)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFooterTab('col3')}
                  className={`px-5 py-3 font-bold text-xs rounded-t-xl border-b-2 transition-all ${activeFooterTab === 'col3' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/20' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  Cột 3 & Chân trang
                </button>
              </div>

              {/* Tab 1: Col 1 */}
              {activeFooterTab === 'col1' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Tiêu đề Cột 1</label>
                      <input 
                        type="text" 
                        value={footerConfig.column1.title}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, title: e.target.value }
                        })}
                        placeholder="GIỚI THIỆU"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Link Ảnh Logo</label>
                      <input 
                        type="text" 
                        value={footerConfig.column1.logo_url}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, logo_url: e.target.value }
                        })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 uppercase">Mô tả tóm tắt doanh nghiệp</label>
                    <textarea 
                      rows={3}
                      value={footerConfig.column1.description}
                      onChange={e => setFooterConfig({
                        ...footerConfig,
                        column1: { ...footerConfig.column1, description: e.target.value }
                      })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-sm leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Địa chỉ kinh doanh</label>
                      <input 
                        type="text" 
                        value={footerConfig.column1.address}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, address: e.target.value }
                        })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Số điện thoại liên hệ</label>
                      <input 
                        type="text" 
                        value={footerConfig.column1.phone}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, phone: e.target.value }
                        })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Email</label>
                      <input 
                        type="email" 
                        value={footerConfig.column1.email}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, email: e.target.value }
                        })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Thời gian hoạt động</label>
                      <input 
                        type="text" 
                        value={footerConfig.column1.working_hours}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, working_hours: e.target.value }
                        })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Ảnh thông báo Bộ Công Thương (Link ảnh)</label>
                      <input 
                        type="text" 
                        value={footerConfig.column1.badge_image_url}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, badge_image_url: e.target.value }
                        })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Link dẫn trang Bộ Công Thương (Khi bấm)</label>
                      <input 
                        type="text" 
                        value={footerConfig.column1.badge_link_url}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column1: { ...footerConfig.column1, badge_link_url: e.target.value }
                        })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Col 2 - Links list dynamic editor */}
              {activeFooterTab === 'col2' && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 uppercase">Tiêu đề Cột 2</label>
                    <input 
                      type="text" 
                      value={footerConfig.column2.title}
                      onChange={e => setFooterConfig({
                        ...footerConfig,
                        column2: { ...footerConfig.column2, title: e.target.value }
                      })}
                      placeholder="SỜ ĐỒ WEB"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-700 uppercase flex items-center justify-between">
                      Danh sách liên kết chân trang ({footerConfig.column2.links?.length || 0})
                    </label>

                    <div className="space-y-3.5 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                      {footerConfig.column2.links?.map((link, idx) => (
                        <div key={idx} className="flex gap-3 items-center bg-slate-50/50 p-3 rounded-2xl border border-slate-100 shadow-sm">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-400 w-4">{idx + 1}.</span>
                              <input 
                                type="text" 
                                value={link.label} 
                                onChange={e => {
                                  const newLinks = [...footerConfig.column2.links];
                                  newLinks[idx].label = e.target.value;
                                  setFooterConfig({
                                    ...footerConfig,
                                    column2: { ...footerConfig.column2, links: newLinks }
                                  });
                                }}
                                placeholder="Tên đường dẫn (ví dụ: Trang chủ)"
                                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold"
                              />
                            </div>
                            <input 
                              type="text" 
                              value={link.url} 
                              onChange={e => {
                                const newLinks = [...footerConfig.column2.links];
                                newLinks[idx].url = e.target.value;
                                setFooterConfig({
                                  ...footerConfig,
                                  column2: { ...footerConfig.column2, links: newLinks }
                                });
                              }}
                              placeholder="Trang rẽ nhánh (ví dụ: / hoặc /cart)"
                              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-indigo-600 font-mono"
                            />
                          </div>

                          <button 
                            type="button"
                            onClick={() => {
                              const newLinks = footerConfig.column2.links.filter((_, i) => i !== idx);
                              setFooterConfig({
                                ...footerConfig,
                                column2: { ...footerConfig.column2, links: newLinks }
                              });
                            }}
                            className="p-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const links = footerConfig.column2.links || [];
                        setFooterConfig({
                          ...footerConfig,
                          column2: {
                            ...footerConfig.column2,
                            links: [...links, { label: '', url: '' }]
                          }
                        });
                      }}
                      className="w-full py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-dashed border-indigo-200 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2"
                    >
                      <Plus size={16} /> Thêm liên kết mới
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 3: Col 3 & copyright */}
              {activeFooterTab === 'col3' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Tiêu đề Cột 3</label>
                      <input 
                        type="text" 
                        value={footerConfig.column3.title}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column3: { ...footerConfig.column3, title: e.target.value }
                        })}
                        placeholder="FACEBOOK FANPAGE"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Link Trang Facebook (Fanpage)</label>
                      <input 
                        type="url" 
                        value={footerConfig.column3.facebook_page_url}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          column3: { ...footerConfig.column3, facebook_page_url: e.target.value }
                        })}
                        placeholder="https://www.facebook.com/yourpage"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Chữ bản quyền (Chân trang)</label>
                      <input 
                        type="text" 
                        value={footerConfig.copyright}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          copyright: e.target.value
                        })}
                        placeholder="Copyright © yuushopvn.com."
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase">Link ảnh Cổng Thanh Toán (Để trống để dùng hình mặc định)</label>
                      <input 
                        type="text" 
                        value={footerConfig.payment_image_url}
                        onChange={e => setFooterConfig({
                          ...footerConfig,
                          payment_image_url: e.target.value
                        })}
                        placeholder="Link ảnh .png"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-8 border-t border-slate-100 flex justify-end">
                <button 
                  disabled={saving}
                  type="submit"
                  className="bg-indigo-600 text-white px-8 py-3.5 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-150 disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                  Lưu thay đổi Chân trang
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

const AdminDatabaseSettings = () => {
  const [config, setConfig] = useState({
    host: '',
    port: 3306,
    user: '',
    password: '',
    database: ''
  });
  const [ftpConfig, setFtpConfig] = useState({
    FTP_HOST: '145.79.28.39',
    FTP_USER: 'u776033371',
    FTP_PASS: '',
    FTP_PORT: '21',
    FTP_SECURE: 'false',
    FTP_REMOTE_PATH: 'domains/yuushopvn.com/public_html/images/products',
    FTP_PUBLIC_URL: 'https://yuushopvn.com/images/products'
  });
  const [currentConfig, setCurrentConfig] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testingFtp, setTestingFtp] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updatingFtp, setUpdatingFtp] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [ftpMessage, setFtpMessage] = useState({ type: '', text: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showFtpPassword, setShowFtpPassword] = useState(false);

  const fetchConfig = () => {
    setLoading(true);
    apiFetch('/api/db/config')
      .then(res => res.json())
      .then(data => {
        setCurrentConfig(data);
        setConfig({
          host: data.host,
          port: data.port,
          user: data.user,
          password: data.password || '',
          database: data.database
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const fetchFtpConfig = () => {
    apiFetch('/api/settings/ftp')
      .then(res => res.json())
      .then(data => {
        setFtpConfig({
          FTP_HOST: data.FTP_HOST || '',
          FTP_USER: data.FTP_USER || '',
          FTP_PASS: data.FTP_PASS || '',
          FTP_PORT: data.FTP_PORT || '21',
          FTP_SECURE: data.FTP_SECURE || 'false',
          FTP_REMOTE_PATH: data.FTP_REMOTE_PATH || 'domains/yuushopvn.com/public_html/images/products/',
          FTP_PUBLIC_URL: data.FTP_PUBLIC_URL || 'https://yuushopvn.com/images/products'
        });
      });
  };

  useEffect(() => {
    fetchConfig();
    fetchFtpConfig();
  }, []);

  const handleTest = async () => {
    setTesting(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/db/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      const result = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: result.message });
      } else {
        setMessage({ type: 'error', text: result.error });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi kết nối server' });
    } finally {
      setTesting(false);
    }
  };

  const handleTestFtp = async () => {
    setTestingFtp(true);
    setFtpMessage({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/settings/ftp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ftpConfig)
      });
      const result = await res.json();
      if (res.ok) {
        setFtpMessage({ type: 'success', text: result.message });
      } else {
        setFtpMessage({ type: 'error', text: result.error });
      }
    } catch (err) {
      setFtpMessage({ type: 'error', text: 'Lỗi kết nối server' });
    } finally {
      setTestingFtp(false);
    }
  };

  const handleUpdate = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn cập nhật cấu hình CSDL cho phiên làm việc này?')) return;
    
    setUpdating(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/db/update-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      const result = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: result.message });
        fetchConfig();
      } else {
        setMessage({ type: 'error', text: result.error });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi kết nối server' });
    } finally {
      setUpdating(false);
    }
  };

  const [migrating, setMigrating] = useState(false);

  const handleMigrate = async () => {
    const oldDomain = window.prompt('Nhập tên miền cũ cần thay thế (ví dụ: mydomain.com):', 'mydomain.com');
    if (!oldDomain) return;
    const newDomain = window.prompt('Nhập tên miền mới (ví dụ: yuushopvn.com):', 'yuushopvn.com');
    if (!newDomain) return;

    if (!window.confirm(`Bạn có chắc chắn muốn thay thế tất cả link ảnh từ ${oldDomain} sang ${newDomain}?`)) return;

    setMigrating(true);
    setFtpMessage({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/settings/ftp/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldDomain, newDomain })
      });
      const result = await res.json();
      if (res.ok) {
        setFtpMessage({ type: 'success', text: result.message });
      } else {
        setFtpMessage({ type: 'error', text: result.error });
      }
    } catch (err) {
      setFtpMessage({ type: 'error', text: 'Lỗi kết nối server' });
    } finally {
      setMigrating(false);
    }
  };

  const handleUpdateFtp = async () => {
    setUpdatingFtp(true);
    setFtpMessage({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/settings/ftp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ftpConfig)
      });
      const result = await res.json();
      if (res.ok) {
        setFtpMessage({ type: 'success', text: result.message });
        fetchFtpConfig();
      } else {
        setFtpMessage({ type: 'error', text: result.error });
      }
    } catch (err) {
      setFtpMessage({ type: 'error', text: 'Lỗi kết nối server' });
    } finally {
      setUpdatingFtp(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn khôi phục cấu hình mặc định?')) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/db/reset-config', { method: 'POST' });
      const result = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: result.message });
        fetchConfig();
      } else {
        setMessage({ type: 'error', text: result.error });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi kết nối server' });
    } finally {
      setLoading(false);
    }
  };

  const today = new Date();
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dateStr = `${days[today.getDay()]}, ${today.getDate()} tháng ${today.getMonth() + 1} ${today.getFullYear()}`;

  return (
    <div className="space-y-10 pb-20">
      {/* Header Section */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-1">Cài đặt CSDL</h1>
          <p className="text-slate-500">Chào mừng trở lại, hôm nay là {dateStr}</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchConfig}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-full transition-all"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-full shadow-sm">
            <div className={`w-2 h-2 rounded-full ${currentConfig ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
            <span className="text-sm font-medium text-slate-700">Connected</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left Column: Current Status & Notice */}
        <div className="lg:w-1/3 space-y-8">
          <h2 className="text-xl font-bold text-slate-900">Cấu Hình Cơ Sở Dữ Liệu</h2>
          
          {/* Current Status Card */}
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center gap-3 text-slate-900 font-bold">
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <Database size={20} />
              </div>
              Trạng Thái Hiện Tại
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between">
              <span className="text-slate-500 text-sm">Kết nối:</span>
              <div className="flex items-center gap-2 text-emerald-600 font-bold">
                <CheckCircle size={18} /> Đã kết nối
              </div>
            </div>

            <div className="space-y-4 px-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Host:</span>
                <span className="text-slate-700 font-medium">{currentConfig?.host}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Database:</span>
                <span className="text-slate-700 font-medium">{currentConfig?.database}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">User:</span>
                <span className="text-slate-700 font-medium">{currentConfig?.user}</span>
              </div>
            </div>
          </div>

          {/* Important Notice Card */}
          <div className="bg-amber-50 rounded-[2rem] p-8 border border-amber-100 space-y-4">
            <div className="flex items-center gap-3 text-amber-700 font-bold">
              <AlertCircle size={20} />
              Lưu ý quan trọng
            </div>
            <p className="text-amber-800 text-sm leading-relaxed">
              Việc thay đổi thông số kết nối ở đây chỉ mang tính chất kiểm tra. Để áp dụng thay đổi lâu dài, bạn cần cập nhật các biến môi trường trong tệp <code className="bg-amber-100 px-1 rounded">.env</code> hoặc chỉnh sửa trực tiếp trong <code className="bg-amber-100 px-1 rounded">server.ts</code>.
            </p>
          </div>
        </div>

        {/* Right Column: Edit Form */}
        <div className="lg:w-2/3">
          <div className="bg-white rounded-[2rem] p-10 border border-slate-100 shadow-sm space-y-8">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">Chỉnh Sửa Thông Số Kết Nối</h3>
              <div className="flex gap-3">
                <button 
                  onClick={handleReset}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-500 rounded-xl font-bold hover:bg-slate-50 transition-all text-sm disabled:opacity-50"
                >
                  <RotateCcw size={16} /> Mặc định
                </button>
                <button 
                  onClick={handleTest}
                  disabled={testing}
                  className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
                >
                  <RefreshCw size={18} className={testing ? 'animate-spin' : ''} /> Kiểm tra kết nối
                </button>
              </div>
            </div>

            {message.text && (
              <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'
              }`}>
                {message.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                <span className="font-medium">{message.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">HOST</label>
                <input 
                  type="text" 
                  value={config.host}
                  onChange={e => setConfig({...config, host: e.target.value})}
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="145.79.28.39"
                />
              </div>
              <div className="space-y-2 md:col-span-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">PORT</label>
                <input 
                  type="number" 
                  value={config.port}
                  onChange={e => setConfig({...config, port: parseInt(e.target.value)})}
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="3306"
                />
              </div>
              <div className="space-y-2 md:col-span-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">USERNAME</label>
                <input 
                  type="text" 
                  value={config.user}
                  onChange={e => setConfig({...config, user: e.target.value})}
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="u776033371_3mwV7"
                />
              </div>
              <div className="space-y-2 md:col-span-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">PASSWORD</label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={config.password}
                    onChange={e => setConfig({...config, password: e.target.value})}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="********"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">DATABASE NAME</label>
                <input 
                  type="text" 
                  value={config.database}
                  onChange={e => setConfig({...config, database: e.target.value})}
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="u776033371_qJrFj"
                />
              </div>
            </div>

            <button 
              onClick={handleUpdate}
              disabled={updating}
              className="w-full bg-[#0f172a] text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 disabled:opacity-50"
            >
              {updating ? 'Đang cập nhật...' : 'Cập Nhật Cấu Hình'}
            </button>

            {/* FTP Configuration Section */}
            <div className="pt-10 border-t border-slate-100 space-y-8">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Cấu Hình FTP (Hostinger)</h3>
                <div className="flex gap-2">
                  <button 
                    onClick={handleMigrate}
                    disabled={migrating}
                    className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl font-bold hover:bg-amber-100 transition-all shadow-sm disabled:opacity-50"
                    title="Chuyển đổi các link ảnh cũ sang tên miền mới"
                  >
                    <RefreshCw size={18} className={migrating ? 'animate-spin' : ''} /> Đổi Tên Miền Ảnh
                  </button>
                  <button 
                    onClick={handleTestFtp}
                    disabled={testingFtp}
                    className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
                  >
                    <RefreshCw size={18} className={testingFtp ? 'animate-spin' : ''} /> Kiểm tra FTP
                  </button>
                </div>
              </div>

              {ftpMessage.text && (
                <div className={`p-4 rounded-xl border flex flex-col gap-2 ${
                  ftpMessage.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'
                }`}>
                  <div className="flex items-center gap-3">
                    {ftpMessage.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                    <span className="font-medium">{ftpMessage.text}</span>
                  </div>
                  {ftpMessage.type === 'error' && (ftpMessage.text.includes('Timeout') || ftpMessage.text.includes('failed') || ftpMessage.text.includes('socket')) && (
                    <div className="mt-2 text-sm opacity-90 pl-8 space-y-2">
                      <p className="font-bold text-red-600">Lỗi Timeout (Control Socket) thường do:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li><b>Host sai</b>: Đảm bảo không có <code>ftp://</code> ở đầu. Thử dùng IP thay vì tên miền.</li>
                        <li><b>Port sai</b>: Thường là 21. Kiểm tra xem Hostinger có yêu cầu port khác không.</li>
                        <li><b>FTPS (Secure)</b>: Thử <b>TẮT</b> "Sử dụng FTPS (Bảo mật)" nếu server không hỗ trợ TLS.</li>
                        <li><b>Tường lửa</b>: Hostinger có thể đang chặn IP của server này.</li>
                        <li><b>Đường dẫn (404)</b>: Nếu bạn có nhiều tên miền trên Hostinger, <b>REMOTE PATH</b> có thể cần là <code>/domains/yuushopvn.com/public_html/images/products/</code> thay vì chỉ <code>/public_html/...</code></li>
                        <li><b>Đồng bộ</b>: Đảm bảo <b>REMOTE PATH</b> và <b>PUBLIC URL</b> trỏ cùng về một thư mục vật lý trên server.</li>
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">FTP HOST</label>
                  <input 
                    type="text" 
                    value={ftpConfig.FTP_HOST}
                    onChange={e => setFtpConfig({...ftpConfig, FTP_HOST: e.target.value})}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="ftp.yuushopvn.com"
                  />
                  {ftpConfig.FTP_HOST.includes('://') && (
                    <p className="text-[10px] text-red-500 font-medium">Lưu ý: Không bao gồm ftp:// hoặc ftps:// trong Host.</p>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">FTP USER</label>
                  <input 
                    type="text" 
                    value={ftpConfig.FTP_USER}
                    onChange={e => setFtpConfig({...ftpConfig, FTP_USER: e.target.value})}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="user@yuushopvn.com"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">FTP PASSWORD</label>
                  <div className="relative">
                    <input 
                      type={showFtpPassword ? "text" : "password"} 
                      value={ftpConfig.FTP_PASS}
                      onChange={e => setFtpConfig({...ftpConfig, FTP_PASS: e.target.value})}
                      className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                      placeholder="********"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowFtpPassword(!showFtpPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showFtpPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">FTP PORT</label>
                  <input 
                    type="text" 
                    value={ftpConfig.FTP_PORT}
                    onChange={e => setFtpConfig({...ftpConfig, FTP_PORT: e.target.value})}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="21"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">REMOTE PATH (Thư mục trên Hostinger)</label>
                  <input 
                    type="text" 
                    value={ftpConfig.FTP_REMOTE_PATH}
                    onChange={e => setFtpConfig({...ftpConfig, FTP_REMOTE_PATH: e.target.value})}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="/public_html/images/products/ hoặc /domains/yuushopvn.com/public_html/images/products/"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">PUBLIC URL (Link ảnh công khai)</label>
                  <input 
                    type="text" 
                    value={ftpConfig.FTP_PUBLIC_URL}
                    onChange={e => setFtpConfig({...ftpConfig, FTP_PUBLIC_URL: e.target.value})}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="https://yuushopvn.com/images/products/"
                  />
                </div>
                <div className="md:col-span-2 flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="ftp_secure"
                    checked={ftpConfig.FTP_SECURE === 'true'}
                    onChange={e => setFtpConfig({...ftpConfig, FTP_SECURE: e.target.checked ? 'true' : 'false'})}
                    className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="ftp_secure" className="text-sm font-medium text-slate-700">Sử dụng kết nối bảo mật (FTPS)</label>
                </div>
              </div>

              <button 
                onClick={handleUpdateFtp}
                disabled={updatingFtp}
                className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {updatingFtp ? <RefreshCw className="animate-spin" size={20} /> : <Save size={20} />}
                Lưu Cấu Hình FTP
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminDatabase = () => {
  const [schema, setSchema] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [excelData, setExcelData] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState('products');
  const [importing, setImporting] = useState(false);
  const [packaging, setPackaging] = useState(false);

  const handlePackageCode = async () => {
    setPackaging(true);
    try {
      const res = await apiFetch('/api/admin/package-code');
      if (!res.ok) throw new Error("Packaging endpoint returned error");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yuushop-source.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMessage({ type: 'success', text: 'Đóng gói và tải về mã nguồn thành công! Đọc tệp README_HD_HOSTINGER để triển khai.' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Lỗi khi đóng gói tải về mã nguồn' });
    } finally {
      setPackaging(false);
    }
  };

  const fetchSchema = () => {
    setLoading(true);
    setAiSuggestion(null); // Clear AI suggestion on refresh
    apiFetch('/api/db/schema')
      .then(res => res.json())
      .then(data => {
        setSchema(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(fetchSchema, []);

  const handleExportJSON = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/db/export');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yuushop_db_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMessage({ type: 'success', text: 'Xuất dữ liệu JSON thành công!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi khi xuất dữ liệu JSON' });
    } finally {
      setLoading(false);
    }
  };

  const handleExportSQL = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/db/export-sql');
      const sql = await res.text();
      const blob = new Blob([sql], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yuushop_full_db_${new Date().toISOString().split('T')[0]}.sql`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMessage({ type: 'success', text: 'Xuất dữ liệu SQL thành công!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi khi xuất dữ liệu SQL' });
    } finally {
      setLoading(false);
    }
  };

  const handleExportSchemaSQL = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/db/export-schema-sql');
      const sql = await res.text();
      const blob = new Blob([sql], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yuushop_schema_${new Date().toISOString().split('T')[0]}.sql`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMessage({ type: 'success', text: 'Xuất cấu trúc SQL thành công!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi khi xuất cấu trúc SQL' });
    } finally {
      setLoading(false);
    }
  };

  const handleSQLImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const sql = event.target?.result as string;
      try {
        const res = await apiFetch('/api/db/import-sql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sql })
        });
        const result = await res.json();
        if (res.ok) {
          setMessage({ type: 'success', text: 'Nhập dữ liệu SQL thành công!' });
          fetchSchema();
        } else {
          setMessage({ type: 'error', text: result.error || 'Lỗi khi nhập SQL' });
        }
      } catch (err) {
        setMessage({ type: 'error', text: 'Lỗi server khi nhập SQL' });
      } finally {
        setLoading(false);
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleCSVImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const res = await apiFetch('/api/db/import-csv', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ table: 'products', data: results.data })
          });
          if (res.ok) {
            setMessage({ type: 'success', text: 'Nhập dữ liệu CSV thành công!' });
            fetchSchema();
          } else {
            setMessage({ type: 'error', text: 'Lỗi khi nhập dữ liệu CSV' });
          }
        } catch (err) {
          setMessage({ type: 'error', text: 'Lỗi server khi nhập CSV' });
        } finally {
          setLoading(false);
          e.target.value = '';
        }
      },
      error: () => {
        setMessage({ type: 'error', text: 'Lỗi khi đọc file CSV' });
        setLoading(false);
        e.target.value = '';
      }
    });
  };

  const handleExcelPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData('text');
    const rows = text.split('\n').filter(row => row.trim().length > 0);
    const data = rows.map(row => row.split('\t'));
    
    if (data.length > 0) {
      // Assume first row is header if it matches some expected fields
      // For now, let's just show the data in a grid
      setExcelData(data);
    }
  };

  const handleImportExcel = async () => {
    if (excelData.length === 0) return;
    setImporting(true);
    try {
      // Simple mapping for products: name, category, price, stock, unit
      const mappedData = excelData.map(row => ({
        name: row[0],
        category: row[1],
        price: parseFloat(row[2]) || 0,
        stock: parseInt(row[3]) || 0,
        unit: row[4] || 'Cái'
      }));

      const res = await apiFetch('/api/db/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: selectedTable, data: mappedData })
      });

      if (res.ok) {
        setMessage({ type: 'success', text: 'Nhập dữ liệu từ Excel thành công!' });
        setShowExcelModal(false);
        setExcelData([]);
        fetchSchema();
      } else {
        setMessage({ type: 'error', text: 'Lỗi khi nhập dữ liệu' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Lỗi server' });
    } finally {
      setImporting(false);
    }
  };

  const handleAISuggestion = async () => {
    if (!schema) return;
    setAiLoading(true);
    setAiSuggestion(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Analyze this database schema and provide a detailed analysis of table relationships, potential optimizations, data integrity considerations, and a logical explanation of how the data flows. Schema: ${JSON.stringify(schema)}`,
        config: {
          systemInstruction: "You are a world-class database architect. Provide a comprehensive, professional, and insightful analysis of the database schema in Vietnamese. Use clear headings, bullet points, and highlight key relationships and potential performance bottlenecks. Explain the logic so a developer can quickly understand the system."
        }
      });
      setAiSuggestion(response.text);
    } catch (err) {
      console.error("AI Error:", err);
      setMessage({ type: 'error', text: 'Lỗi khi gọi AI phân tích' });
    } finally {
      setAiLoading(false);
    }
  };

  const today = new Date();
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dateStr = `${days[today.getDay()]}, ${today.getDate()} tháng ${today.getMonth() + 1} ${today.getFullYear()}`;

  return (
    <div className="space-y-10 pb-20">
      {/* Header Section */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-1">Quản Lý Cơ Sở Dữ Liệu</h1>
          <p className="text-slate-500">Chào mừng trở lại, hôm nay là {dateStr}</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchSchema}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-full transition-all"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-full shadow-sm">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-slate-700">Connected</span>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">Tính Năng Hệ Thống</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Quick Import Card */}
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 text-emerald-600">
              <Plus size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Nhập Dữ Liệu</h3>
            <p className="text-slate-500 text-xs mb-6 max-w-[200px]">
              Kéo thả file CSV hoặc dán từ Excel để cập nhật nhanh danh mục.
            </p>
            <div className="flex flex-col gap-3 w-full mt-auto">
              <label className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all cursor-pointer text-center flex items-center justify-center gap-2 text-sm">
                <Upload size={16} /> Chọn File CSV
                <input type="file" accept=".csv" className="hidden" onChange={handleCSVImport} />
              </label>
              <button 
                onClick={() => setShowExcelModal(true)}
                className="w-full bg-white text-slate-700 border border-slate-200 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-2 text-sm"
              >
                <ClipboardList size={16} /> Dán từ Excel
              </button>
            </div>
          </div>

          {/* Backup Card */}
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6 text-indigo-600">
              <Download size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Sao Lưu Dữ Liệu</h3>
            <p className="text-slate-500 text-xs mb-6 max-w-[200px]">
              Xuất toàn bộ dữ liệu ra file SQL để lưu trữ an toàn.
            </p>
            <div className="flex flex-col gap-3 w-full mt-auto">
              <button 
                onClick={handleExportSQL}
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                <FileDown size={16} /> Xuất Full SQL
              </button>
              <button 
                onClick={handleExportSchemaSQL}
                disabled={loading}
                className="w-full bg-white text-indigo-600 border border-indigo-100 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                <FileCode size={16} /> Xuất Cấu Trúc
              </button>
            </div>
          </div>

          {/* Restore Card */}
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mb-6 text-amber-600">
              <Database size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Phục Hồi Dữ Liệu</h3>
            <p className="text-slate-500 text-xs mb-6 max-w-[200px]">
              Nhập dữ liệu từ file SQL để khôi phục trạng thái hệ thống.
            </p>
            <div className="flex flex-col gap-3 w-full mt-auto">
              <label className="w-full bg-amber-600 text-white py-3 rounded-xl font-bold hover:bg-amber-700 transition-all cursor-pointer text-center flex items-center justify-center gap-2 text-sm">
                <Upload size={16} /> Nhập File SQL
                <input type="file" accept=".sql" className="hidden" onChange={handleSQLImport} />
              </label>
              <button 
                onClick={handleExportJSON}
                className="w-full bg-white text-amber-700 border border-amber-100 py-3 rounded-xl font-bold hover:bg-amber-50 transition-all flex items-center justify-center gap-2 text-sm"
              >
                <FileJson size={16} /> Xuất JSON
              </button>
            </div>
          </div>

          {/* Packaging & Deploy Card */}
          <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 text-blue-600">
              <Download size={28} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Đóng Gói Triển Khai</h3>
            <p className="text-slate-500 text-xs mb-6 max-w-[200px]">
              Đóng gói toàn bộ mã nguồn (.zip) kèm hướng dẫn triển khai Hostinger.
            </p>
            <div className="flex flex-col gap-3 w-full mt-auto">
              <button 
                onClick={handlePackageCode}
                disabled={packaging}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {packaging ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Đang nén...
                  </>
                ) : (
                  <>
                    <FileDown size={16} /> Tải Mã Nguồn ZIP
                  </>
                )}
              </button>
              <a 
                href="/README_HD_HOSTINGER.md" 
                target="_blank"
                className="w-full bg-white text-blue-600 border border-blue-100 py-3 rounded-xl font-bold hover:bg-blue-50 transition-all flex items-center justify-center gap-2 text-sm text-center"
              >
                <Info size={16} /> Xem Hướng Dẫn
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Schema Section */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center">
              <Database size={24} className="text-indigo-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Cấu Trúc Cơ Sở Dữ Liệu</h3>
              <p className="text-sm text-slate-500">Thông tin chi tiết các bảng và quan hệ dữ liệu thời gian thực</p>
            </div>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <button 
              onClick={fetchSchema}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} /> Tải Cấu Trúc
            </button>
            <button 
              onClick={handleAISuggestion}
              disabled={aiLoading || !schema}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
            >
              <Sparkles size={18} /> {aiLoading ? 'Đang phân tích...' : 'Gợi ý bằng AI'}
            </button>
          </div>
        </div>

        {message.text && (
          <div className="px-8 pt-6">
            <div className={`p-4 rounded-xl border flex items-center gap-3 ${
              message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 
              message.type === 'error' ? 'bg-red-50 border-red-100 text-red-700' : 'bg-blue-50 border-blue-100 text-blue-700'
            }`}>
              {message.type === 'success' ? <CheckCircle2 size={20} /> : message.type === 'error' ? <X size={20} /> : <Info size={20} />}
              <span className="font-medium">{message.text}</span>
            </div>
          </div>
        )}

        {aiSuggestion && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-8 pt-6"
          >
            <div className="bg-white border border-indigo-100 rounded-[2rem] p-10 shadow-xl shadow-indigo-50/50 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Sparkles size={120} className="text-indigo-600" />
              </div>
              <div className="relative z-10">
                <div className="flex items-center gap-3 text-indigo-600 font-bold mb-8 text-xl">
                  <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                    <Sparkles size={20} />
                  </div>
                  Phân Tích & Gợi Ý Từ AI
                </div>
                <div className="prose prose-slate max-w-none prose-headings:text-indigo-900 prose-strong:text-indigo-700 prose-p:text-slate-600 prose-li:text-slate-600">
                  <ReactMarkdown>{aiSuggestion}</ReactMarkdown>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {schema && Object.entries(schema).map(([tableName, columns]: [string, any]) => (
            <div key={tableName} className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-sm">{tableName}</span>
                </div>
                <span className="text-xs font-bold text-slate-400 bg-white px-2 py-1 rounded-md border border-slate-100">
                  {columns.length} FIELDS
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white border-b border-slate-50">
                    <tr>
                      <th className="px-6 py-3 font-bold text-slate-500 text-[11px] uppercase tracking-wider">Trường</th>
                      <th className="px-6 py-3 font-bold text-slate-500 text-[11px] uppercase tracking-wider">Kiểu</th>
                      <th className="px-6 py-3 font-bold text-slate-500 text-[11px] uppercase tracking-wider">Khóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {columns.map((col: any) => (
                      <tr key={col.Field} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-3 font-medium text-slate-900">{col.Field}</td>
                        <td className="px-6 py-3 text-slate-500 font-mono text-xs">{col.Type}</td>
                        <td className="px-6 py-3">
                          {col.Key === 'PRI' && <span className="px-2 py-0.5 bg-amber-50 text-amber-600 rounded text-[10px] font-bold">PRIMARY</span>}
                          {col.Key === 'MUL' && <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold">FOREIGN</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Excel Paste Modal */}
      <AnimatePresence>
        {showExcelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                    <ClipboardList size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Dán Dữ Liệu Từ Excel</h3>
                    <p className="text-sm text-slate-500">Sao chép các ô từ Excel và dán vào ô bên dưới</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowExcelModal(false)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-all"
                >
                  <X size={24} className="text-slate-400" />
                </button>
              </div>

              <div className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">CHỌN BẢNG ĐÍCH</label>
                  <select 
                    value={selectedTable}
                    onChange={e => setSelectedTable(e.target.value)}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-slate-700"
                  >
                    <option value="products">Sản phẩm (Tên, Danh mục, Giá, Kho, Đơn vị)</option>
                    <option value="customers">Khách hàng (Tên, Email, SĐT, Địa chỉ)</option>
                    <option value="customer_groups">Nhóm khách hàng (Tên, Mô tả)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">DÁN DỮ LIỆU TẠI ĐÂY</label>
                  <textarea 
                    onPaste={handleExcelPaste}
                    className="w-full h-48 px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-sm"
                    placeholder="Dán dữ liệu từ Excel (Ctrl+V)..."
                  />
                </div>

                {excelData.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">XEM TRƯỚC ({excelData.length} dòng)</label>
                    <div className="max-h-48 overflow-auto border border-slate-100 rounded-2xl">
                      <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-slate-50">
                          {excelData.slice(0, 5).map((row, i) => (
                            <tr key={i} className="bg-white">
                              {row.map((cell: string, j: number) => (
                                <td key={j} className="px-4 py-2 text-slate-600 border-r border-slate-50">{cell}</td>
                              ))}
                            </tr>
                          ))}
                          {excelData.length > 5 && (
                            <tr>
                              <td colSpan={10} className="px-4 py-2 text-slate-400 italic text-center">... và {excelData.length - 5} dòng khác</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-8 bg-slate-50 flex gap-4">
                <button 
                  onClick={() => setShowExcelModal(false)}
                  className="flex-1 py-4 rounded-2xl font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-all"
                >
                  Hủy
                </button>
                <button 
                  onClick={handleImportExcel}
                  disabled={importing || excelData.length === 0}
                  className="flex-1 py-4 rounded-2xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50"
                >
                  {importing ? 'Đang nhập...' : 'Bắt Đầu Nhập Dữ Liệu'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Main App ---

const PostDetailPage = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const res = await apiFetch(`/api/posts/${slug}`);
        if (res.ok) setPost(await res.json());
      } catch (err) {
        console.error('Failed to fetch post:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
    window.scrollTo(0, 0);
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  if (!post) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-4">Bài viết không tồn tại</h1>
        <Link to="/" className="text-indigo-600 font-bold hover:underline">Quay lại trang chủ</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Helmet>
        <title>{post.title} | Yuu Shop</title>
        <meta name="description" content={post.content?.substring(0, 160).replace(/<[^>]*>/g, '')} />
        <meta property="og:title" content={post.title} />
        <meta property="og:image" content={post.thumbnail} />
      </Helmet>
      <Navbar user={user} onLogout={onLogout} />
      <div className="max-w-4xl mx-auto px-4 pt-12">
        <Link to="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-bold mb-8 transition-colors">
          <ArrowLeft size={20} />
          Quay lại
        </Link>
        
        <article className="bg-white rounded-[3rem] p-8 md:p-12 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-xs font-black uppercase tracking-widest">Hướng dẫn</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500 font-bold">{new Date(post.created_at).toLocaleDateString('vi-VN')}</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-8 leading-tight">{post.title}</h1>
          
          <div className="aspect-video rounded-[2.5rem] overflow-hidden mb-12 shadow-2xl shadow-indigo-100">
            <img 
              src={`https://picsum.photos/seed/${post.id}/1200/800`} 
              alt={post.title} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          
          <div className="prose prose-indigo prose-lg max-w-none prose-headings:font-black prose-headings:text-slate-900 prose-p:text-slate-600 prose-p:leading-relaxed prose-img:rounded-3xl">
            <div dangerouslySetInnerHTML={{ __html: post.content }} />
          </div>
        </article>
      </div>
      <Footer />
    </div>
  );
};

const StaticPageDetailPage = ({ user, onLogout }: { user: User | null; onLogout: () => void }) => {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<StaticPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const res = await apiFetch(`/api/pages/${slug}`);
        if (res.ok) setPage(await res.json());
      } catch (err) {
        console.error('Failed to fetch static page:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPage();
    window.scrollTo(0, 0);
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  if (!page || (page.status === 'draft' && (!user || user.role === 'user'))) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-4">Trang không tồn tại hoặc chưa xuất bản</h1>
        <Link to="/" className="text-indigo-600 font-bold hover:underline">Quay lại trang chủ</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Helmet>
        <title>{page.title} | Yuu Shop</title>
        <meta name="description" content={page.content?.substring(0, 160).replace(/<[^>]*>/g, '')} />
        <meta property="og:title" content={page.title} />
      </Helmet>
      <Navbar user={user} onLogout={onLogout} />
      <div className="max-w-4xl mx-auto px-4 pt-12">
        <Link to="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-bold mb-8 transition-colors">
          <ArrowLeft size={20} />
          Quay lại trang chủ
        </Link>
        
        <article className="bg-white rounded-[3rem] p-8 md:p-12 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <span className="px-4 py-1.5 bg-violet-100 text-violet-700 rounded-full text-xs font-black uppercase tracking-widest">Trang tin</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500 font-bold">Tác giả: {page.author}</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-8 leading-tight">{page.title}</h1>
          
          <div className="prose prose-indigo prose-lg max-w-none prose-headings:font-black prose-headings:text-slate-900 prose-p:text-slate-600 prose-p:leading-relaxed prose-img:rounded-3xl">
            <div dangerouslySetInnerHTML={{ __html: page.content }} />
          </div>
        </article>
      </div>
      <Footer />
    </div>
  );
};

const NewsPage = ({ user, onLogout }: { user: User | null; onLogout: () => void }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNewsData = async () => {
      try {
        const [postsRes, catsRes] = await Promise.all([
          apiFetch('/api/posts'),
          apiFetch('/api/post-categories')
        ]);
        if (postsRes.ok) setPosts(await postsRes.json());
        if (catsRes.ok) setCategories(await catsRes.json());
      } catch (err) {
        console.error("Error fetching news:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchNewsData();
    window.scrollTo(0, 0);
  }, []);

  const filteredPosts = posts.filter(post => {
    const matchesCategory = selectedCatId === null || post.category_id === selectedCatId;
    const matchesSearch = searchQuery === '' || 
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stripHtml(post.content).toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const heroPost = filteredPosts[0];
  const gridPosts = filteredPosts.slice(1);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Helmet>
        <title>Tin Tức & Bản Tin Xu Hướng | Yuu Shop</title>
        <meta name="description" content="Khám phá tin tức mới nhất về xu hướng sản phẩm, hướng dẫn đặt hàng và ưu đãi đặc quyền từ Yuu Shop." />
      </Helmet>
      
      <Navbar user={user} onLogout={onLogout} />

      <div className="bg-gradient-to-r from-indigo-900 to-violet-900 text-white py-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-yellow-300 via-pink-400 to-indigo-600"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-4 inline-block">
            Bản tin & Xu hướng
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4 leading-tight">
            Yuu Shop Editorial
          </h1>
          <p className="text-lg text-indigo-100 max-w-2xl font-light">
            Cập nhật những thông tin mới nhất về sản phẩm thịnh hành, kỹ năng săn ưu đãi, và chia sẻ mẹo đặt hàng xuyên quốc gia tối ưu chi phí.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="bg-white rounded-3xl p-6 shadow-xl shadow-slate-100 border border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center mb-12">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <button
              onClick={() => setSelectedCatId(null)}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                selectedCatId === null 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tất cả bài viết
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCatId(cat.id)}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  selectedCatId === cat.id 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <input 
              type="text" 
              placeholder="Tìm kiếm bài viết..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium bg-white"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse bg-white rounded-[2rem] h-[26rem] border border-slate-100 p-6 flex flex-col justify-end">
                <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
                <div className="h-6 bg-slate-200 rounded mb-3"></div>
                <div className="h-4 bg-slate-200 rounded w-5/6"></div>
              </div>
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-[2.5rem] p-16 text-center shadow-sm">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-400">
              <FileText size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Không tìm thấy bài viết</h3>
            <p className="text-slate-500 max-w-md mx-auto">
              Không tìm thấy kết quả nào phù hợp với danh mục hoặc từ khóa tìm kiếm của bạn. Hãy thử dùng từ khóa khác hoặc danh mục khác nhé!
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {heroPost && !searchQuery && !selectedCatId && (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[3rem] overflow-hidden border border-slate-100 shadow-xl shadow-slate-100/50 grid grid-cols-1 lg:grid-cols-12 gap-0 group"
              >
                <div className="lg:col-span-7 h-80 lg:h-[32rem] overflow-hidden relative">
                  <img 
                    src={heroPost.thumbnail || `https://picsum.photos/seed/${heroPost.id}/1200/800`} 
                    alt={heroPost.title} 
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-6 left-6">
                    <span className="bg-indigo-600 text-white px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-md">
                      {heroPost.category_name || "Nổi bật"}
                    </span>
                  </div>
                </div>
                <div className="lg:col-span-5 p-8 lg:p-12 flex flex-col justify-center">
                  <div className="flex items-center gap-2.5 text-xs text-slate-400 font-bold mb-4">
                    <Clock size={14} />
                    <span>{new Date(heroPost.created_at).toLocaleDateString('vi-VN')}</span>
                    <span>•</span>
                    <span>Bởi {heroPost.author || "Yuu Shop"}</span>
                  </div>
                  <Link to={`/posts/${heroPost.alias || heroPost.id}`} className="block">
                    <h2 className="text-2xl lg:text-3xl font-black text-slate-900 mb-4 group-hover:text-indigo-600 transition-colors leading-snug">
                      {heroPost.title}
                    </h2>
                  </Link>
                  <p className="text-slate-600 text-base leading-relaxed line-clamp-4 mb-6">
                    {stripHtml(heroPost.content)}
                  </p>
                  <div>
                    <Link 
                      to={`/posts/${heroPost.alias || heroPost.id}`}
                      className="inline-flex items-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-6 py-3 rounded-2xl font-bold transition-all hover:translate-x-1"
                    >
                      Đọc chi tiết
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}

            {gridPosts.length > 0 || searchQuery || selectedCatId ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {(searchQuery || selectedCatId ? filteredPosts : gridPosts).map((post, idx) => (
                  <motion.article 
                    key={post.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="bg-white rounded-[2.5rem] border border-slate-100 hover:border-slate-200 shadow-sm hover:shadow-xl hover:shadow-slate-100/80 transition-all overflow-hidden flex flex-col h-full group"
                  >
                    <div className="h-56 overflow-hidden relative">
                      <img 
                        src={post.thumbnail || `https://picsum.photos/seed/${post.id}/600/400`} 
                        alt={post.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      {post.category_name && (
                        <div className="absolute top-4 left-4">
                          <span className="bg-white/95 backdrop-blur-sm text-slate-800 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-100 shadow-sm">
                            {post.category_name}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-6 md:p-8 flex flex-col flex-grow">
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-bold mb-3">
                        <Clock size={12} />
                        <span>{new Date(post.created_at).toLocaleDateString('vi-VN')}</span>
                      </div>
                      <Link to={`/posts/${post.alias || post.id}`} className="block mb-3">
                        <h3 className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">
                          {post.title}
                        </h3>
                      </Link>
                      <p className="text-slate-500 text-sm line-clamp-3 mb-6 leading-relaxed flex-grow">
                        {stripHtml(post.content)}
                      </p>
                      <div className="border-t border-slate-50 pt-4 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-400">Bởi {post.author || "Admin"}</span>
                        <Link 
                          to={`/posts/${post.alias || post.id}`}
                          className="text-indigo-600 hover:text-indigo-800 font-bold text-sm inline-flex items-center gap-1 group-hover:translate-x-1 transition-all"
                        >
                          Đọc ngay <ChevronRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

const FinancePage = ({ user, onLogout }: { user: User | null; onLogout: () => void }) => {
  const [exchangeRateCNY] = useState(3550);
  const [exchangeRateUSD] = useState(25400);
  const [selectedCurrency, setSelectedCurrency] = useState<'CNY' | 'USD'>('CNY');
  const [foreignAmount, setForeignAmount] = useState<string>('100');
  const [packageWeight, setPackageWeight] = useState<string>('2.5');
  const [shippingMethod, setShippingMethod] = useState<'express' | 'air' | 'sea'>('air');
  const [membership, setMembership] = useState<'vip0' | 'vip1' | 'vip2' | 'vip3' | 'vip4'>('vip0');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const getRate = () => selectedCurrency === 'CNY' ? exchangeRateCNY : exchangeRateUSD;
  const originalVND = (Number(foreignAmount) || 0) * getRate();
  
  const getServiceFeePercent = () => {
    switch(membership) {
      case 'vip1': return 0.04;
      case 'vip2': return 0.03;
      case 'vip3': return 0.02;
      case 'vip4': return 0.015;
      default: return 0.05;
    }
  };
  const serviceFee = originalVND * getServiceFeePercent();

  const getWeightRate = () => {
    switch(shippingMethod) {
      case 'express': return 28000;
      case 'sea': return 12000;
      default: return 22000;
    }
  };
  const parsedWeight = Number(packageWeight) || 0;
  const domesticShippingFee = parsedWeight * getWeightRate();
  const insuranceFee = originalVND * 0.01;

  const totalCalculated = originalVND + serviceFee + domesticShippingFee + insuranceFee;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Helmet>
        <title>Tài Chính & Biểu Phí Đặt Hàng | Yuu Shop</title>
        <meta name="description" content="Quản lý giao dịch tài chính, tỷ giá ngoại tệ CNY/USD và bảng tính chi phí dịch vụ đặt hàng tại Yuu Shop." />
      </Helmet>
      
      <Navbar user={user} onLogout={onLogout} />

      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white py-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-indigo-500 via-transparent to-transparent"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-4 inline-block">
            Tài Chính & Cước Phí
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4 leading-tight">
            Cổng Tài Chính & Tỷ Giá
          </h1>
          <p className="text-lg text-slate-300 max-w-2xl font-light">
            Tra cứu tỷ giá ngoại tệ cập nhật và ước tính chính xác 100% hóa đơn đặt hàng quốc tế của bạn chỉ trong vài click.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-100 border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                  <Coins size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900">Bảng Tỷ Giá Hôm Nay</h2>
                  <p className="text-xs text-slate-400">Áp dụng cho mọi đơn hàng tạo trong ngày</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 flex justify-between items-center relative overflow-hidden group hover:border-indigo-100 transition-all">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Tệ Trung Quốc (CNY)</span>
                    <div className="text-2xl font-black text-slate-900 mt-1">1 ¥ = {exchangeRateCNY.toLocaleString('vi-VN')} ₫</div>
                  </div>
                  <div className="bg-white p-3 rounded-xl shadow-sm text-indigo-600 font-black text-sm">CNY</div>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 flex justify-between items-center relative overflow-hidden group hover:border-indigo-100 transition-all">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Đô La Mỹ (USD)</span>
                    <div className="text-2xl font-black text-slate-900 mt-1">1 $ = {exchangeRateUSD.toLocaleString('vi-VN')} ₫</div>
                  </div>
                  <div className="bg-white p-3 rounded-xl shadow-sm text-indigo-600 font-black text-sm">USD</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-100 border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-violet-50 text-violet-600 rounded-2xl">
                  <Calculator size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900">Bảng Tính Chi Phí Hóa Đơn Đặt Hàng</h2>
                  <p className="text-xs text-slate-400">Ước lượng toàn bộ chi phí từ nước ngoài về kho Việt Nam</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Ngoại tệ thanh toán</label>
                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                      <button 
                        onClick={() => setSelectedCurrency('CNY')}
                        className={`py-2 rounded-lg font-bold text-xs transition-colors ${selectedCurrency === 'CNY' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        Nhân Dân Tệ (CNY)
                      </button>
                      <button 
                        onClick={() => setSelectedCurrency('USD')}
                        className={`py-2 rounded-lg font-bold text-xs transition-colors ${selectedCurrency === 'USD' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        Đô La Mỹ (USD)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Giá trị sản phẩm (ngoại tệ)</label>
                    <div className="relative">
                      <input 
                        type="number"
                        value={foreignAmount}
                        onChange={e => setForeignAmount(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold bg-white"
                        placeholder="Nhập số tiền..."
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">{selectedCurrency}</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Tổng khối lượng hàng (kg)</label>
                    <div className="relative">
                      <input 
                        type="number"
                        step="0.1"
                        value={packageWeight}
                        onChange={e => setPackageWeight(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold bg-white"
                        placeholder="Ví dụ: 1.5, 5..."
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">KG</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Hình thức vận chuyển</label>
                    <select
                      value={shippingMethod}
                      onChange={e => setShippingMethod(e.target.value as any)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold bg-white"
                    >
                      <option value="express">Hàng không hỏa tốc (28k/kg, 2-3 ngày)</option>
                      <option value="air">Hàng không thường (22k/kg, 5-7 ngày)</option>
                      <option value="sea">Đường biển tiết kiệm (12k/kg, 12-15 ngày)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Cấp độ tài khoản thành viên</label>
                    <select
                      value={membership}
                      onChange={e => setMembership(e.target.value as any)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold bg-white"
                    >
                      <option value="vip0">Thành viên thường VIP 0 (Phí dịch vụ 5.0%)</option>
                      <option value="vip1">Thành viên Bạc VIP 1 (Phí dịch vụ 4.0%)</option>
                      <option value="vip2">Thành viên Vàng VIP 2 (Phí dịch vụ 3.0%)</option>
                      <option value="vip3">Thành viên Kim Cương VIP 3 (Phí dịch vụ 2.0%)</option>
                      <option value="vip4">Khách hàng đặc biệt VIP 4 (Phí dịch vụ 1.5%)</option>
                    </select>
                  </div>
                </div>

                <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-col justify-between border border-slate-800 shadow-2xl relative overflow-hidden">
                  <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-300 via-transparent to-transparent"></div>
                  
                  <div className="relative z-10 space-y-4">
                    <span className="bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-block">
                      Dự toán hóa đơn
                    </span>
                    
                    <div className="space-y-2 divide-y divide-slate-800 text-slate-400 text-sm">
                      <div className="flex justify-between py-1.5">
                        <span>Giá gốc sản phẩm:</span>
                        <span className="text-white font-mono">{originalVND.toLocaleString('vi-VN')} ₫</span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="flex items-center gap-1">Phí dịch vụ: <span className="text-xs text-indigo-400">({(getServiceFeePercent() * 100).toFixed(1)}%)</span></span>
                        <span className="text-white font-mono">{serviceFee.toLocaleString('vi-VN')} ₫</span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span>Cước vận chuyển ({parsedWeight} kg):</span>
                        <span className="text-white font-mono">{domesticShippingFee.toLocaleString('vi-VN')} ₫</span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span>Bảo hiểm & bảo hành vỡ hỏng (1%):</span>
                        <span className="text-white font-mono">{insuranceFee.toLocaleString('vi-VN')} ₫</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-800 relative z-10">
                    <span className="text-xs font-bold uppercase text-slate-500 tracking-wider">Tổng giá trị đơn hàng dự tính:</span>
                    <div className="text-3xl md:text-4xl font-black text-indigo-300 font-mono mt-1">
                      {totalCalculated.toLocaleString('vi-VN')} <span className="text-lg">₫</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2 italic">
                      * Đã bao gồm phí kiểm hàng tại kho nước ngoài và đóng gói bong bóng chống nước.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-8">
            <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-100 border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">Tài Khoản Giao Dịch</h2>
                  <p className="text-xs text-slate-400">An toàn & Xác thực tuyệt đối</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:border-indigo-100 transition-all">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-black text-red-600 bg-red-50 border border-red-100 px-2.5 py-0.5 rounded-full uppercase tracking-wide">Techcombank</span>
                    <button 
                      onClick={() => handleCopy('19034567890123', 'stk1')}
                      className="text-xs text-indigo-600 font-bold hover:underline"
                    >
                      {copiedText === 'stk1' ? 'Đã sao chép!' : 'Sao chép STK'}
                    </button>
                  </div>
                  <div className="font-extrabold text-slate-900 text-base">HỘ KINH DOANH YUU SHOP</div>
                  <div className="font-semibold text-slate-600 mt-1 font-mono">STK: 19034567890123</div>
                  <div className="text-xs text-slate-400 mt-1">Chi nhánh: Giao dịch trung tâm TPHCM</div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:border-indigo-100 transition-all">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full uppercase tracking-wide">Vietcombank</span>
                    <button 
                      onClick={() => handleCopy('0071001234567', 'stk2')}
                      className="text-xs text-indigo-600 font-bold hover:underline"
                    >
                      {copiedText === 'stk2' ? 'Đã sao chép!' : 'Sao chép STK'}
                    </button>
                  </div>
                  <div className="font-extrabold text-slate-900 text-base">NGUYỄN TUYẾT VÂN</div>
                  <div className="font-semibold text-slate-600 mt-1 font-mono">STK: 0071001234567</div>
                  <div className="text-xs text-slate-400 mt-1">Chi nhánh: Sở giao dịch TPHCM</div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-6 text-center">
                <div className="w-32 h-32 bg-slate-100 border border-slate-200 rounded-2xl mx-auto flex items-center justify-center relative group overflow-hidden mb-3">
                  <Globe size={48} className="text-slate-300" />
                  <div className="absolute inset-0 bg-indigo-600/90 text-white flex flex-col justify-center items-center opacity-0 group-hover:opacity-100 transition-opacity p-2 text-center select-none cursor-pointer">
                    <span className="text-xs font-black uppercase">Quét QR</span>
                    <span className="text-[9px] text-indigo-200 mt-1">Chỉ khả dụng khi tạo hóa đơn đặt hàng</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 font-medium">Di chuột/Chạm để phóng to mã QR Nạp tiền</p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-[2rem] p-6 text-slate-700">
              <div className="flex items-center gap-2 text-amber-800 font-black mb-2 text-sm uppercase">
                <Info size={16} />
                Lưu ý chuyển khoản
              </div>
              <p className="text-xs leading-relaxed text-slate-600 font-medium">
                Nội dung chuyển khoản nạp ví cần điền đúng cú pháp: <strong className="text-amber-900">YUU [Tên tài khoản] YUUSHOP</strong> để hệ thống tự động cộng dồn số dư ví trong vòng 60 giây.
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

const PoliciesPage = ({ user, onLogout }: { user: User | null; onLogout: () => void }) => {
  const [activeTab, setActiveTab] = useState<'refund' | 'shipping' | 'privacy' | 'tos' | 'warranty'>('refund');

  const tabsConfig = [
    { id: 'refund', label: 'Ý kiến / Kiểm hàng / Đổi trả', icon: <RotateCcw size={16} /> },
    { id: 'shipping', label: 'Vận chuyển & Giao nhận', icon: <Package size={16} /> },
    { id: 'privacy', label: 'Bảo mật thông tin', icon: <Shield size={16} /> },
    { id: 'tos', label: 'Điều khoản dịch vụ', icon: <FileCheck size={16} /> },
    { id: 'warranty', label: 'Chính sách bảo hành', icon: <HelpCircle size={16} /> }
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Helmet>
        <title>Chính Sách & Điều Khoản Sử Dụng | Yuu Shop</title>
        <meta name="description" content="Tra cứu toàn bộ thông tin về chính sách hoàn trả, thỏa thuận giao nhận vận chuyển, và cam kết bảo vệ thông tin cá nhân của khách hàng." />
      </Helmet>
      
      <Navbar user={user} onLogout={onLogout} />

      <div className="bg-gradient-to-r from-violet-900 to-indigo-900 text-white py-16 relative overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 top-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-yellow-300 via-rose-500 to-indigo-900"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-4 inline-block">
            Điều khoản hợp tác
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4 leading-tight">
            Trung Tâm Chính Sách Khách Hàng
          </h1>
          <p className="text-lg text-indigo-100 max-w-2xl font-light">
            Chúng tôi cam kết xây dựng một môi trường mua sắm trực tuyến minh bạch, đáng tin cậy và bảo vệ trọn vẹn mọi quyền lợi hợp pháp của bạn.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4">
            <div className="bg-white rounded-[2.5rem] p-6 shadow-xl shadow-slate-100 border border-slate-100 space-y-2 sticky top-24">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 px-3">Mục chính sách</h3>
              {tabsConfig.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold transition-all text-sm ${
                    activeTab === tab.id 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 scale-102' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
                  }`}
                >
                  <span className={activeTab === tab.id ? 'text-white' : 'text-slate-400'}>
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-xl shadow-slate-100 border border-slate-100 min-h-[30rem]">
              {activeTab === 'refund' && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-100 pb-4 mb-6">
                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                      <RotateCcw className="text-indigo-600" size={26} />
                      Chính Sách Kiểm Hàng & Hoàn Trả
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Cập nhật lần cuối: Tháng 5, 2026</p>
                  </div>

                  <div className="space-y-4 text-slate-600 font-medium text-sm leading-relaxed">
                    <p>
                      Hộ Kinh Doanh Yuu Shop cam kết kiểm hàng và bảo lãnh đền bù thiệt hại đối với các đơn hàng mua sắm bị nhầm màu sắc, sai kích thước hoặc vỡ hỏng trong quá trình chuyển phát từ kho nước ngoài về Việt Nam.
                    </p>

                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-2">
                       <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-1.5 mb-2 flex items-center gap-1.5">
                         <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                         Trường hợp được đổi trả, hoàn tiền 100%:
                       </h4>
                       <ul className="list-disc list-inside space-y-1 text-xs">
                         <li>Sản phẩm giao hoàn toàn sai mẫu mã, thương hiệu so với đơn đặt hàng.</li>
                         <li>Sản phẩm hỏng hóc, nứt xước sâu gây ảnh hưởng nghiêm trọng đến giá trị sử dụng.</li>
                         <li>Không đủ số lượng như hóa đơn đăng ký.</li>
                         <li>Ký nhận hư hỏng nguyên bốc tại văn phòng công ty.</li>
                       </ul>
                    </div>

                    <div className="bg-rose-50/50 p-6 rounded-2xl border border-rose-100 space-y-2">
                       <h4 className="font-bold text-rose-900 border-b border-rose-200/50 pb-1.5 mb-2 flex items-center gap-1.5">
                         <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                         Trường hợp không áp dụng đổi trả:
                       </h4>
                       <ul className="list-disc list-inside space-y-1 text-xs text-rose-800">
                         <li>Lỗi hư hao nhỏ do vỏ hộp móp dẹp trong quá trình luân chuyển đường biển.</li>
                         <li>Người mua đổi ý không còn nhu cầu sử dụng dòng máy hoặc size quần áo ban đầu đã duyệt.</li>
                         <li>Đồng ý mua các món hàng đã gán nhãn thanh lý / lỗi nhẹ giá rẻ.</li>
                       </ul>
                    </div>

                    <p>
                      Mọi thắc mắc, bồi thường cần đệ trình kèm theo <strong>video khui kiện hàng nguyên vẹn niêm phong</strong> gửi về bộ phận chăm sóc khách hàng trực tuyến trong vòng tối đa 48 giờ sau khi ký nhận đơn vị vận chuyển.
                    </p>
                  </div>
                </motion.div>
              )}

              {activeTab === 'shipping' && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-100 pb-4 mb-6">
                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                      <Package className="text-indigo-600" size={26} />
                      Chính Sách Vận Chuyển & Giao Nhận
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Cập nhật lần cuối: Tháng 5, 2026</p>
                  </div>

                  <div className="space-y-4 text-slate-600 font-medium text-sm leading-relaxed">
                    <p>
                      Yuu Shop tự hào mang đến quy trình logistics toàn điện. Chúng tôi cung cấp giải pháp vận chuyển đa phương thức (Đường hàng không, đường biển, bưu cục trong nước) với tốc độ và sự an tâm tối đa.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                      <div className="p-5 rounded-2xl border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/10 transition-all">
                        <div className="font-bold text-indigo-700 text-sm">Giao Hỏa Tốc (2 - 3 ngày)</div>
                        <p className="text-xs text-slate-500 mt-2">Dành cho các gói hàng cần nhận gấp, hàng không giá trị cao và mỹ phẩm chính hãng.</p>
                      </div>

                      <div className="p-5 rounded-2xl border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/10 transition-all">
                        <div className="font-bold text-indigo-700 text-sm">Đường Biển Tiết Kiệm (12 - 15 ngày)</div>
                        <p className="text-xs text-slate-500 mt-2">Giải pháp tối ưu nhất cho hàng cồng kềnh, thiết bị công nghiệp nặng hoặc đơn mua số lượng cực lớn sỉ.</p>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-2 text-xs mt-6">
                       <h4 className="font-bold text-slate-900">Chi phí Giao hàng Nội địa Việt Nam:</h4>
                       <p>• Phí vận chuyển nội địa được tính theo biểu phí tiêu chuẩn của các đơn vị Giao Hàng Nhanh (GHN), Giao Hàng Tiết Kiệm (GHTK) hoặc Viettel Post.</p>
                       <p>• Các đơn hàng có giá trị trên 5.000.000 ₫ hoặc trọng lượng trên 30kg sẽ được chiết khấu thêm 10% đến 50% chi phí vận chuyển nội địa.</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'privacy' && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-100 pb-4 mb-6">
                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                      <Shield className="text-indigo-600" size={26} />
                      Chính Sách Bảo Vệ Thông Tin Cá Nhân
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Cập nhật lần cuối: Tháng 5, 2026</p>
                  </div>

                  <div className="space-y-4 text-slate-600 font-medium text-sm leading-relaxed">
                    <p>
                      Tại Yuu Shop, việc bảo vệ sự riêng tư và thông tin tài khoản của quý khách hàng là trọng trách hàng đầu của chúng tôi. Chúng tôi KHÔNG BAO GIỜ mua bán, trao đổi hoặc tiết lộ thông tin cá nhân của bạn cho bên thứ ba ngoài mục đích vận đơn bưu cục.
                    </p>

                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-2">
                       <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-1.5 mb-2">Thông tin chúng tôi lưu trữ bảo mật:</h4>
                       <ul className="list-disc list-inside space-y-1 text-xs">
                         <li>Họ và tên của quý khách hàng.</li>
                         <li>Số điện thoại di động & Email để gửi cảnh báo trạng thái đơn hàng.</li>
                         <li>Địa chỉ nhận hàng bưu cục.</li>
                         <li>Lịch sử thanh toán giao dịch chuyển phát.</li>
                       </ul>
                    </div>

                    <p className="text-xs text-slate-400">
                      Hệ thống website Yuu Shop cài đặt chứng thư an mật độ cao (SSL) mã hóa 256-bit đảm bảo chống rò rỉ dữ liệu tài khoản ngân hàng và thông tin cá nhân trực tuyến.
                    </p>
                  </div>
                </motion.div>
              )}

              {activeTab === 'tos' && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-100 pb-4 mb-6">
                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                      <FileCheck className="text-indigo-600" size={26} />
                      Điều Khoản Dịch Vụ
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Cập nhật lần cuối: Tháng 5, 2026</p>
                  </div>

                  <div className="space-y-4 text-slate-600 font-medium text-sm leading-relaxed">
                    <p>
                      Bằng việc truy cập hệ thống và kích hoạt tài khoản mua sắm tại Yuu Shop, quý khách đồng ý tuân thủ nghiêm ngặt các quy định dịch vụ dưới đây:
                    </p>

                    <ol className="list-decimal list-inside space-y-2 text-xs">
                      <li><strong>Cam kết thanh toán:</strong> Đảm bảo hoàn tất số tiền đặt cọc hoặc thanh toán đầy đủ hóa đơn sản phẩm khi xác nhận thỏa thuận.</li>
                      <li><strong>Khai báo trung thực:</strong> Không sử dụng danh nghĩa ảo, tài khoản ảo mạo nhận mua sắm hoặc nạp tiền trái phép.</li>
                      <li><strong>Sử dụng hợp lý:</strong> Nghiêm cấm mọi hình thức hack hệ thống, copy dữ liệu giao diện hàng loạt bất hợp pháp.</li>
                    </ol>

                    <p className="text-xs text-slate-400">
                      Mọi hành vi vi phạm điều khoản có thể bị khóa tài khoản vĩnh viễn không cần thông báo trước tùy theo mức độ ảnh hưởng hệ thống.
                    </p>
                  </div>
                </motion.div>
              )}

              {activeTab === 'warranty' && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-100 pb-4 mb-6">
                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                      <HelpCircle className="text-indigo-600" size={26} />
                      Chính Sách Bảo Hành Sản Phẩm
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Cập nhật lần cuối: Tháng 5, 2026</p>
                  </div>

                  <div className="space-y-4 text-slate-600 font-medium text-sm leading-relaxed">
                    <p>
                      Sản phẩm điện tử, gia dụng và trang sức cao cấp phân phối tại Yuu Shop được hỗ trợ chế độ bảo hành vàng cực kỳ an tâm.
                    </p>

                    <div className="p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-xs text-indigo-900">
                      <strong>Cam kết 1 đổi 1:</strong> Trong vòng 7 ngày đầu nếu thiết bị xảy ra lỗi kỹ thuật của nhà sản xuất (không tác động ngoại lực).
                    </div>

                    <p className="text-xs text-slate-500">
                      * Các lỗi hỏng phát sinh do môi trường lụt bão, rơi rớt sứt mẻ hoặc tự ý bung ốc máy bên trong bưu kiện không được hỗ trợ bảo trì miễn phí.
                    </p>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

const ProductDetailPage = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedByCategory, setRelatedByCategory] = useState<Product[]>([]);
  const [relatedByBrand, setRelatedByBrand] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await apiFetch(`/api/products/${slug}`);
        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(`Failed to fetch product: ${res.status} ${res.statusText}. Response: ${errorText.substring(0, 100)}`);
        }
        const data = await res.json();
        
        // Check if product is active, if not and user is not admin/editor, hide it
        if (data.is_active === 0 && (!user || !['admin', 'editor'].includes(user.role))) {
          setProduct(null);
          return;
        }

        setProduct(data);
        const imgs = safeJsonParse(data.images);
        if (imgs.length > 0) setActiveImage(imgs[0]);

        // Fetch related products
        if (data.category_id) {
          apiFetch(`/api/products?category_id=${data.category_id}&limit=5`)
            .then(res => res.json())
            .then(items => setRelatedByCategory(items.filter((i: Product) => i.id !== data.id).slice(0, 4)));
        }
        if (data.brand_id) {
          apiFetch(`/api/products?brand_id=${data.brand_id}&limit=5`)
            .then(res => res.json())
            .then(items => setRelatedByBrand(items.filter((i: Product) => i.id !== data.id).slice(0, 4)));
        }
      } catch (err: any) {
        console.error('Failed to fetch product:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
    window.scrollTo(0, 0);
  }, [slug, user]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  if (!product) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-4">Sản phẩm không tồn tại</h1>
        <Link to="/" className="text-indigo-600 font-bold hover:underline">Quay lại trang chủ</Link>
      </div>
    </div>
  );

  const handleAddToCart = () => {
    addToCart(product);
  };

  const handleBuyNow = () => {
    addToCart(product);
    navigate('/cart');
  };

  const images = safeJsonParse(product.images);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Helmet>
        <title>{product.name} | Yuu Shop</title>
        <meta name="description" content={product.description?.substring(0, 160).replace(/<[^>]*>/g, '')} />
        <meta property="og:title" content={product.name} />
        <meta property="og:image" content={images[0] || ''} />
      </Helmet>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden border border-slate-100">
          <div className="lg:grid lg:grid-cols-2">
            {/* Image Gallery */}
            <div className="p-8 lg:p-12 bg-slate-50/50">
              <div className="aspect-square rounded-3xl overflow-hidden bg-white border border-slate-100 mb-6 shadow-sm">
                <img 
                  src={activeImage || 'https://picsum.photos/seed/product/800/800'} 
                  alt={product.name} 
                  className="w-full h-full object-contain p-4"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="grid grid-cols-5 gap-4">
                {images.map((img: string, idx: number) => (
                  <button 
                    key={idx}
                    onClick={() => setActiveImage(img)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-all ${activeImage === img ? 'border-indigo-600 scale-105 shadow-md' : 'border-transparent hover:border-slate-200'}`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            </div>

            {/* Product Info */}
            <div className="p-8 lg:p-12 space-y-8">
              <div>
                <nav className="flex mb-4 text-xs font-bold text-slate-400 uppercase tracking-widest gap-2">
                  <Link to="/" className="hover:text-indigo-600">Trang chủ</Link>
                  <span>/</span>
                  <Link to="/products" className="hover:text-indigo-600">Sản phẩm</Link>
                  {product.category_name && (
                    <>
                      <span>/</span>
                      <Link 
                        to={product.category_alias ? `/products/category/${product.category_alias}` : `/products?category=${product.category_id}`} 
                        className="hover:text-indigo-600"
                      >
                        {product.category_name}
                      </Link>
                    </>
                  )}
                </nav>
                {product.brand_name && (
                  <div className="mb-2 flex items-center gap-3">
                    <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">
                      {product.brand_name}
                    </span>
                    {product.product_code && (
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded uppercase tracking-widest">
                        SKU: {product.product_code}
                      </span>
                    )}
                  </div>
                )}
                <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 mb-2 leading-tight">{product.name}</h1>
                {product.category_name && (
                  <div className="mb-4">
                    <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md uppercase tracking-widest">
                      {product.category_name}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-4">
                  <div className="text-2xl font-black text-indigo-600">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)}
                  </div>
                  {product.market_price > 0 && (
                    <div className="text-lg text-slate-400 line-through decoration-rose-500/30">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.market_price)}
                    </div>
                  )}
                  {product.market_price > product.price && (
                    <div className="bg-rose-500 text-white text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-widest">
                      Tiết kiệm {Math.round((1 - product.price / product.market_price) * 100)}%
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-12 py-6 border-y border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                    <Package size={20} />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tình trạng</div>
                    <div className="text-xs font-bold text-slate-900">{product.is_active === 1 ? 'Còn hàng' : 'Hết hàng'}</div>
                  </div>
                </div>

                {product.sizes && (
                  <div className="flex items-center gap-3 border-l border-slate-100 pl-12">
                    <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                      <Maximize size={20} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Size</div>
                      <div className="text-xs font-bold text-slate-900">{product.sizes}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <button 
                  onClick={handleAddToCart}
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-base hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-200 flex items-center justify-center gap-3"
                >
                  <ShoppingCart size={20} />
                  Thêm vào giỏ hàng
                </button>
                <button 
                  onClick={handleBuyNow}
                  className="w-full py-4 bg-white text-slate-900 border-2 border-slate-900 rounded-2xl font-black text-base hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center gap-3"
                >
                  Mua ngay
                </button>
              </div>

            </div>
          </div>

          {/* Full Width Description */}
          <div className="p-8 lg:p-12 border-t border-slate-100">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-8">
              Mô tả chi tiết
            </h3>
            <div 
              className="prose prose-xs sm:prose-sm prose-slate max-w-full break-words prose-headings:font-bold prose-headings:text-slate-900 prose-headings:mb-4 prose-p:text-slate-600 prose-p:leading-relaxed prose-li:text-slate-600 prose-strong:text-slate-900"
              dangerouslySetInnerHTML={{ __html: product.description }}
            />
          </div>
        </div>

        {/* Related Products Section */}
        <div className="mt-20 space-y-20">
          {relatedByCategory.length > 0 && (
            <section>
              <div className="flex items-end justify-between mb-10">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 mb-2">Sản phẩm cùng danh mục</h2>
                  <p className="text-slate-500 font-medium">Có thể bạn cũng sẽ thích những sản phẩm này</p>
                </div>
                <Link to={product.category_alias ? `/products/category/${product.category_alias}` : `/products?category=${product.category_id}`} className="text-indigo-600 font-bold flex items-center gap-2 hover:underline">
                  Xem tất cả <ChevronRight size={16} />
                </Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {relatedByCategory.map((item) => {
                  const imgs = safeJsonParse(item.images);
                  const firstImg = imgs.length > 0 ? imgs[0] : 'https://picsum.photos/seed/product/400/400';
                  return (
                    <div key={item.id} className="group bg-white rounded-[2rem] border border-slate-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
                      <Link to={`/product/${item.alias || item.id}`} className="aspect-square overflow-hidden relative block">
                        <img src={firstImg} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-500" referrerPolicy="no-referrer" />
                      </Link>
                      <div className="p-6 flex-1 flex flex-col">
                        <Link to={`/product/${item.alias || item.id}`}>
                          <h3 className="font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors text-sm md:text-base leading-tight">{item.name}</h3>
                        </Link>
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-indigo-600 font-bold text-sm md:text-base">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                          </span>
                        </div>
                        <div className="mt-auto flex gap-2">
                          <Link to={`/product/${item.alias || item.id}`} className="flex-1 py-2 bg-slate-50 text-slate-900 rounded-xl text-[10px] font-black hover:bg-slate-100 transition-all text-center">
                            Chi tiết
                          </Link>
                          <button onClick={() => addToCart(item)} className="px-3 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                            <ShoppingCart size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {relatedByBrand.length > 0 && (
            <section>
              <div className="flex items-end justify-between mb-10">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 mb-2">Sản phẩm cùng thương hiệu</h2>
                  <p className="text-slate-500 font-medium">Khám phá thêm các sản phẩm từ {product.brand_name}</p>
                </div>
                <Link to={product.brand_alias ? `/products/brand/${product.brand_alias}` : `/products?brand=${product.brand_id}`} className="text-indigo-600 font-bold flex items-center gap-2 hover:underline">
                  Xem tất cả <ChevronRight size={16} />
                </Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {relatedByBrand.map((item) => {
                  const imgs = safeJsonParse(item.images);
                  const firstImg = imgs.length > 0 ? imgs[0] : 'https://picsum.photos/seed/product/400/400';
                  return (
                    <div key={item.id} className="group bg-white rounded-[2rem] border border-slate-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
                      <Link to={`/product/${item.alias || item.id}`} className="aspect-square overflow-hidden relative block">
                        <img src={firstImg} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-500" referrerPolicy="no-referrer" />
                      </Link>
                      <div className="p-6 flex-1 flex flex-col">
                        <Link to={`/product/${item.alias || item.id}`}>
                          <h3 className="font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors text-sm md:text-base leading-tight">{item.name}</h3>
                        </Link>
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-indigo-600 font-bold text-sm md:text-base">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                          </span>
                        </div>
                        <div className="mt-auto flex gap-2">
                          <Link to={`/product/${item.alias || item.id}`} className="flex-1 py-2 bg-slate-50 text-slate-900 rounded-xl text-[10px] font-black hover:bg-slate-100 transition-all text-center">
                            Chi tiết
                          </Link>
                          <button onClick={() => addToCart(item)} className="px-3 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                            <ShoppingCart size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

const CartPage = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => {
  const { cart, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart();
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [loading, setLoading] = useState(false);
  const [orderInfo, setOrderInfo] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    payment_method: 'cod',
    is_vat_requested: false,
    vat_company_name: '',
    vat_tax_code: '',
    vat_address: ''
  });
  const navigate = useNavigate();

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/customer-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user?.id,
          customer_name: orderInfo.name,
          customer_email: orderInfo.email,
          customer_phone: orderInfo.phone,
          customer_address: orderInfo.address,
          total_amount: cartTotal,
          payment_method: orderInfo.payment_method,
          is_vat_requested: orderInfo.is_vat_requested,
          vat_company_name: orderInfo.vat_company_name,
          vat_tax_code: orderInfo.vat_tax_code,
          vat_address: orderInfo.vat_address,
          items: cart.map(item => ({
            product_id: item.id,
            quantity: item.quantity,
            price: item.price
          }))
        })
      });

      if (res.ok) {
        clearCart();
        setCheckoutStep('success');
      } else {
        const data = await res.json();
        alert(data.error || 'Đặt hàng thất bại');
      }
    } catch (err) {
      console.error('Checkout error:', err);
      alert('Có lỗi xảy ra khi đặt hàng');
    } finally {
      setLoading(false);
    }
  };

  if (checkoutStep === 'success') {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar user={user} onLogout={onLogout} />
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8">
            <CheckCircle2 size={40} />
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-4 text-center">Đặt hàng thành công!</h1>
          <p className="text-slate-500 mb-12 text-center">Cảm ơn bạn đã mua sắm tại Yuu Shop. Chúng tôi sẽ liên hệ với bạn sớm nhất có thể.</p>
          <Link to="/products" className="inline-block px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100">
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex items-center gap-4 mb-12">
          <button 
            onClick={() => checkoutStep === 'checkout' ? setCheckoutStep('cart') : navigate('/products')}
            className="p-3 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all shadow-sm"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">
            {checkoutStep === 'cart' ? 'Giỏ hàng của bạn' : 'Thông tin thanh toán'}
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="bg-white rounded-[2.5rem] p-20 text-center border border-slate-100 shadow-sm">
            <div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingCart size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4 text-center">Giỏ hàng trống</h2>
            <p className="text-slate-500 mb-8 text-center">Hãy chọn cho mình những sản phẩm ưng ý nhé!</p>
            <Link to="/products" className="inline-block px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100">
              Xem sản phẩm
            </Link>
          </div>
        ) : (
          <div className="lg:grid lg:grid-cols-12 lg:gap-12 items-start">
            <div className="lg:col-span-8 space-y-6">
              {checkoutStep === 'cart' ? (
                cart.map(item => (
                  <div key={item.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
                    <img 
                      src={safeJsonParse(item.images)[0] || 'https://picsum.photos/seed/product/200/200'} 
                      alt={item.name} 
                      className="w-24 h-24 rounded-2xl object-cover bg-slate-50"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-slate-900">{item.name}</h3>
                        {item.is_vat === 1 && (
                          <span className="bg-emerald-100 text-emerald-700 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-tighter">VAT</span>
                        )}
                      </div>
                      <div className="text-indigo-600 font-black">
                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-xl">
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded-lg text-slate-600 hover:text-indigo-600 transition-all shadow-sm"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="w-8 text-center font-bold text-slate-900">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded-lg text-slate-600 hover:text-indigo-600 transition-all shadow-sm"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="p-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                ))
              ) : (
                <form id="checkout-form" onSubmit={handleCheckout} className="bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Họ và tên</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900"
                        value={orderInfo.name}
                        onChange={e => setOrderInfo({...orderInfo, name: e.target.value})}
                        placeholder="Nguyễn Văn A"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Số điện thoại</label>
                      <input 
                        required
                        type="tel" 
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900"
                        value={orderInfo.phone}
                        onChange={e => setOrderInfo({...orderInfo, phone: e.target.value})}
                        placeholder="0987654321"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                    <input 
                      required
                      type="email" 
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900"
                      value={orderInfo.email}
                      onChange={e => setOrderInfo({...orderInfo, email: e.target.value})}
                      placeholder="example@gmail.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Địa chỉ nhận hàng</label>
                    <textarea 
                      required
                      rows={3}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900 resize-none"
                      value={orderInfo.address}
                      onChange={e => setOrderInfo({...orderInfo, address: e.target.value})}
                      placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Phương thức thanh toán</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <label className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${orderInfo.payment_method === 'cod' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 hover:border-slate-200'}`}>
                        <input 
                          type="radio" 
                          name="payment" 
                          className="hidden" 
                          checked={orderInfo.payment_method === 'cod'}
                          onChange={() => setOrderInfo({...orderInfo, payment_method: 'cod'})}
                        />
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${orderInfo.payment_method === 'cod' ? 'border-indigo-600' : 'border-slate-300'}`}>
                          {orderInfo.payment_method === 'cod' && <div className="w-3 h-3 bg-indigo-600 rounded-full" />}
                        </div>
                        <div className="font-bold text-slate-900">Thanh toán khi nhận hàng (COD)</div>
                      </label>
                      <label className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${orderInfo.payment_method === 'bank' ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 hover:border-slate-200'}`}>
                        <input 
                          type="radio" 
                          name="payment" 
                          className="hidden" 
                          checked={orderInfo.payment_method === 'bank'}
                          onChange={() => setOrderInfo({...orderInfo, payment_method: 'bank'})}
                        />
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${orderInfo.payment_method === 'bank' ? 'border-indigo-600' : 'border-slate-300'}`}>
                          {orderInfo.payment_method === 'bank' && <div className="w-3 h-3 bg-indigo-600 rounded-full" />}
                        </div>
                        <div className="font-bold text-slate-900">Chuyển khoản ngân hàng</div>
                      </label>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-100 space-y-6">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative flex items-center">
                        <input 
                          type="checkbox" 
                          className="peer h-6 w-6 cursor-pointer appearance-none rounded-lg border-2 border-slate-200 transition-all checked:border-indigo-600 checked:bg-indigo-600"
                          checked={orderInfo.is_vat_requested}
                          onChange={e => setOrderInfo({...orderInfo, is_vat_requested: e.target.checked})}
                        />
                        <Check className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
                      </div>
                      <span className="text-sm font-bold text-slate-700 group-hover:text-indigo-600 transition-colors">Yêu cầu xuất hóa đơn VAT</span>
                    </label>

                    {orderInfo.is_vat_requested && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4"
                      >
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tên công ty</label>
                          <input 
                            required={orderInfo.is_vat_requested}
                            type="text" 
                            className="w-full px-6 py-3 bg-white border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900"
                            value={orderInfo.vat_company_name}
                            onChange={e => setOrderInfo({...orderInfo, vat_company_name: e.target.value})}
                            placeholder="Công ty TNHH Yuu Shop"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mã số thuế</label>
                            <input 
                              required={orderInfo.is_vat_requested}
                              type="text" 
                              className="w-full px-6 py-3 bg-white border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900"
                              value={orderInfo.vat_tax_code}
                              onChange={e => setOrderInfo({...orderInfo, vat_tax_code: e.target.value})}
                              placeholder="0123456789"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Địa chỉ công ty</label>
                            <input 
                              required={orderInfo.is_vat_requested}
                              type="text" 
                              className="w-full px-6 py-3 bg-white border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900"
                              value={orderInfo.vat_address}
                              onChange={e => setOrderInfo({...orderInfo, vat_address: e.target.value})}
                              placeholder="Địa chỉ ghi trên hóa đơn"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-amber-600 font-bold italic">
                          * Lưu ý: Hóa đơn chỉ được xuất cho các sản phẩm có hỗ trợ VAT.
                        </p>
                      </motion.div>
                    )}
                  </div>
                </form>
              )}
            </div>

            <div className="lg:col-span-4 mt-12 lg:mt-0">
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm sticky top-28">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                  <span className="w-8 h-[2px] bg-slate-100"></span>
                  Tổng đơn hàng
                </h3>
                <div className="space-y-4 mb-8">
                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>Tạm tính</span>
                    <span>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(cartTotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>Phí vận chuyển</span>
                    <span className="text-emerald-600 font-bold">Miễn phí</span>
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                    <span className="text-lg font-bold text-slate-900">Tổng cộng</span>
                    <span className="text-2xl font-black text-indigo-600">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(cartTotal)}
                    </span>
                  </div>
                </div>
                
                {checkoutStep === 'cart' ? (
                  <button 
                    onClick={() => setCheckoutStep('checkout')}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-base hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-200 flex items-center justify-center gap-3"
                  >
                    Tiến hành thanh toán
                    <ArrowRight size={20} />
                  </button>
                ) : (
                  <button 
                    form="checkout-form"
                    disabled={loading}
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-base hover:bg-emerald-700 transition-all shadow-2xl shadow-emerald-200 flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    {loading ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
                    {!loading && <CheckCircle2 size={20} />}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

const OrdersPage = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [fbLink, setFbLink] = useState('https://facebook.com');
  const [zaloLink, setZaloLink] = useState('https://zalo.me');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/order-requests');
      if (res.ok) setOrders(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    
    // Fetch contact links
    const fetchSettings = async () => {
      try {
        const [fbRes, zaloRes] = await Promise.all([
          apiFetch('/api/settings/facebook_url'),
          apiFetch('/api/settings/zalo_url')
        ]);
        if (fbRes.ok) {
          const data = await fbRes.json();
          if (data.value) setFbLink(data.value);
        }
        if (zaloRes.ok) {
          const data = await zaloRes.json();
          if (data.value) setZaloLink(data.value);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchSettings();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Navbar user={user} onLogout={onLogout} />
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black text-slate-900 mb-4">Danh sách Order</h1>
          <p className="text-slate-500 max-w-2xl mx-auto">Các sản phẩm order đang có sẵn hoặc đang được xử lý bởi chúng tôi.</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-indigo-600" size={40} />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
            <Package className="mx-auto h-16 w-16 text-slate-200 mb-4" />
            <p className="text-slate-400 font-medium">Hiện chưa có sản phẩm order nào.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {orders.map((order) => (
              <motion.div 
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5 }}
                className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl transition-all cursor-pointer group"
                onClick={() => setSelectedOrder(order)}
              >
                <div className="aspect-[4/3] relative overflow-hidden bg-slate-100">
                  {JSON.parse(order.images || '[]')[0] ? (
                    <img 
                      src={JSON.parse(order.images || '[]')[0]} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Image size={48} />
                    </div>
                  )}
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                    #{order.id}
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors line-clamp-1">
                    {order.name}
                  </h3>
                  <p className="text-slate-500 text-sm line-clamp-2 mb-4">
                    {order.description}
                  </p>
                  <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-50 pt-4">
                    <div className="flex items-center gap-1">
                      <Clock size={14} />
                      {new Date(order.created_at).toLocaleDateString('vi-VN')}
                    </div>
                    <div className="flex items-center gap-1 text-indigo-600 font-bold">
                      Xem chi tiết <ChevronRight size={14} />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">Chi tiết Order #{selectedOrder.id}</h2>
              <button onClick={() => setSelectedOrder(null)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-8 overflow-y-auto space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Tên sản phẩm</h3>
                    <p className="text-2xl font-black text-slate-900">{selectedOrder.name}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Mô tả chi tiết</h3>
                    <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{selectedOrder.description}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-3 text-slate-500 text-sm">
                      <Info size={18} className="text-indigo-500" />
                      <span>Liên hệ với chúng tôi để biết thêm chi tiết về giá và thời gian order.</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 pt-2">
                    <a 
                      href={fbLink} 
                      target="_blank" 
                      rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-3 bg-[#1877F2] text-white py-4 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-blue-100"
                    >
                      <Facebook size={20} />
                      Liên hệ Facebook
                    </a>
                    <a 
                      href={zaloLink} 
                      target="_blank" 
                      rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-3 bg-[#0068FF] text-white py-4 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-blue-100"
                    >
                      <MessageSquare size={20} />
                      Liên hệ Zalo
                    </a>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Hình ảnh sản phẩm</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {JSON.parse(selectedOrder.images || '[]').map((img: string, idx: number) => (
                      <a 
                        key={idx} 
                        href={img} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="aspect-square rounded-2xl overflow-hidden border border-slate-100 hover:ring-2 hover:ring-indigo-500 transition-all shadow-sm"
                      >
                        <img src={img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      <Footer />
    </div>
  );
};

const AdminOrderRequests = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showScrapeModal, setShowScrapeModal] = useState(false);
  const [scrapeUrl, setScrapeUrl] = useState('');
  const [scrapedProducts, setScrapedProducts] = useState<any[]>([]);
  const [isScraping, setIsScraping] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/order-requests');
      if (res.ok) setRequests(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    files.forEach(file => {
      formData.append('images', file);
    });

    try {
      const res = await apiFetch('/api/order-requests', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setName('');
        setDescription('');
        setFiles([]);
        setShowCreateForm(false);
        fetchRequests();
      } else {
        const data = await safeResJson(res);
        alert(data.error || 'Tạo order thất bại');
      }
    } catch (err) {
      alert('Lỗi kết nối server');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa order này?')) return;
    try {
      const res = await apiFetch(`/api/order-requests/${id}`, { method: 'DELETE' });
      if (res.ok) fetchRequests();
    } catch (err) {
      console.error(err);
    }
  };

  const handleScrape = async () => {
    if (!scrapeUrl) return;
    setIsScraping(true);
    try {
      const res = await apiFetch('/api/scrape-products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: scrapeUrl })
      });
      if (res.ok) {
        const data = await res.json();
        setScrapedProducts(data.products.map((p: any) => ({ ...p, editedPrice: p.price })));
      } else {
        alert('Lỗi khi cào dữ liệu');
      }
    } catch (err) {
      console.error(err);
      alert('Lỗi kết nối server');
    } finally {
      setIsScraping(false);
    }
  };

  const handleImportScraped = async (product: any) => {
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/order-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: product.name,
          description: `Giá gốc: ${product.originalPrice}\nGiá sửa: ${product.editedPrice}\nLink: ${product.url || scrapeUrl}`,
          images: JSON.stringify([product.image].filter(Boolean))
        })
      });
      if (res.ok) {
        alert('Đã thêm vào danh sách order');
        fetchRequests();
      } else {
        alert('Thêm thất bại');
      }
    } catch (err) {
      alert('Lỗi kết nối');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">Quản lý Order</h1>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowScrapeModal(true)}
            className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
          >
            <Link2 size={20} />
            Import từ Link
          </button>
          <button 
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
          >
            <Plus size={20} />
            Tạo Order mới
          </button>
          <button onClick={fetchRequests} className="p-2.5 text-slate-500 hover:bg-white rounded-xl transition-all border border-slate-100">
            <RefreshCw size={20} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">ID</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Tên Order</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Ngày tạo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-400">Đang tải...</td></tr>
              ) : requests.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-400">Chưa có order nào</td></tr>
              ) : requests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-slate-500">#{req.id}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{req.name}</div>
                    <div className="text-xs text-slate-400 truncate max-w-xs">{req.description}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {new Date(req.created_at).toLocaleString('vi-VN')}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => setSelectedRequest(req)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Eye size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(req.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-600 text-white">
              <h2 className="text-xl font-bold">Tạo Order mới</h2>
              <button onClick={() => setShowCreateForm(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Tên Order / Sản phẩm</label>
                <input 
                  required
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Giày Adidas Samba OG"
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Mô tả chi tiết</label>
                <textarea 
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả size, màu sắc, link sản phẩm gốc nếu có..."
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Hình ảnh sản phẩm</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-200 border-dashed rounded-2xl hover:border-indigo-400 transition-colors cursor-pointer relative">
                  <input 
                    type="file" 
                    multiple 
                    accept="image/*"
                    onChange={(e) => setFiles(Array.from(e.target.files || []))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-1 text-center">
                    <Image className="mx-auto h-12 w-12 text-slate-400" />
                    <div className="flex text-sm text-slate-600">
                      <span className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500">
                        Tải ảnh lên
                      </span>
                      <p className="pl-1">hoặc kéo thả vào đây</p>
                    </div>
                  </div>
                </div>
                {files.length > 0 && (
                  <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                    {files.map((file, idx) => (
                      <div key={idx} className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-slate-200">
                        <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                          className="absolute top-0.5 right-0.5 bg-white/80 p-0.5 rounded-full text-rose-500"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="flex-1 px-6 py-3 border border-slate-200 rounded-2xl font-bold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Hủy
                </button>
                <button 
                  disabled={submitting}
                  type="submit"
                  className="flex-[2] bg-indigo-600 text-white py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? 'Đang tạo...' : 'Tạo Order'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Scrape Modal */}
      {showScrapeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-emerald-600 text-white">
              <h2 className="text-xl font-bold">Import sản phẩm từ Link</h2>
              <button onClick={() => setShowScrapeModal(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 border-b border-slate-100 bg-slate-50">
              <div className="flex gap-3">
                <input 
                  type="text" 
                  value={scrapeUrl}
                  onChange={(e) => setScrapeUrl(e.target.value)}
                  placeholder="Dán link sản phẩm hoặc link bộ sưu tập (Stanley1913...)"
                  className="flex-1 px-5 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none"
                />
                <button 
                  onClick={handleScrape}
                  disabled={isScraping}
                  className="bg-emerald-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-emerald-700 disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  {isScraping ? <Loader2 size={20} className="animate-spin" /> : <Search size={20} />}
                  Lấy dữ liệu
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {scrapedProducts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 py-20">
                  <Link2 size={48} className="mb-4 opacity-20" />
                  <p>Nhập link và nhấn "Lấy dữ liệu" để bắt đầu</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {scrapedProducts.map((product, idx) => (
                    <div key={idx} className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
                      <div className="aspect-square relative overflow-hidden bg-slate-100">
                        {product.image ? (
                          <img src={product.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <Image size={40} />
                          </div>
                        )}
                      </div>
                      <div className="p-4 space-y-3">
                        <h3 className="font-bold text-slate-900 line-clamp-2 h-10">{product.name}</h3>
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>Giá gốc: {product.originalPrice}</span>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Giá muốn sửa</label>
                          <input 
                            type="text" 
                            value={product.editedPrice}
                            onChange={(e) => {
                              const newProducts = [...scrapedProducts];
                              newProducts[idx].editedPrice = e.target.value;
                              setScrapedProducts(newProducts);
                            }}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-emerald-600"
                          />
                        </div>
                        <button 
                          onClick={() => handleImportScraped(product)}
                          className="w-full bg-slate-900 text-white py-2.5 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                        >
                          <Plus size={18} />
                          Thêm vào Order
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {selectedRequest && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">Chi tiết Order #{selectedRequest.id}</h2>
              <button onClick={() => setSelectedRequest(null)} className="p-2 hover:bg-slate-100 rounded-full">
                <X size={20} />
              </button>
            </div>
            <div className="p-8 overflow-y-auto space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Tên Order</h3>
                <p className="text-lg font-bold text-slate-900">{selectedRequest.name}</p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Mô tả chi tiết</h3>
                <p className="text-slate-600 whitespace-pre-wrap">{selectedRequest.description}</p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Hình ảnh</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {JSON.parse(selectedRequest.images || '[]').map((img: string, idx: number) => (
                    <a key={idx} href={img} target="_blank" rel="noreferrer" className="aspect-square rounded-2xl overflow-hidden border border-slate-100 hover:ring-2 hover:ring-indigo-500 transition-all">
                      <img src={img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

const ProductsPage = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { alias } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const initialCategoryId = searchParams.get('category');
  const initialBrandId = searchParams.get('brand');

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(initialCategoryId ? Number(initialCategoryId) : null);
  const [selectedBrand, setSelectedBrand] = useState<number | null>(initialBrandId ? Number(initialBrandId) : null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const { addToCart } = useCart();

  const totalPages = Math.ceil(products.length / itemsPerPage);
  const paginatedProducts = products.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Sync state with URL (both query params and aliases)
  useEffect(() => {
    if (categories.length === 0 || brands.length === 0) return;

    let catId = initialCategoryId ? Number(initialCategoryId) : null;
    let brndId = initialBrandId ? Number(initialBrandId) : null;

    if (alias) {
      if (location.pathname.includes('/products/category/')) {
        const cat = categories.find(c => c.alias === alias);
        if (cat) catId = cat.id;
      } else if (location.pathname.includes('/products/brand/')) {
        const brnd = brands.find(b => b.alias === alias);
        if (brnd) brndId = brnd.id;
      }
    }

    setSelectedCategory(catId);
    setSelectedBrand(brndId);
  }, [alias, categories, brands, location.pathname, initialCategoryId, initialBrandId]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        let productUrl = '/api/products';
        const params = new URLSearchParams();
        
        const [catsRes, brandsRes] = await Promise.all([
          apiFetch('/api/product-categories'),
          apiFetch('/api/brands')
        ]);

        const cats = catsRes.ok ? await catsRes.json() : [];
        const brnds = brandsRes.ok ? await brandsRes.json() : [];
        
        setCategories(cats);
        setBrands(brnds);

        let categoryId = selectedCategory;
        let brandId = selectedBrand;

        // If alias is present, override ID from alias
        if (alias) {
          if (location.pathname.includes('/products/category/')) {
            const cat = cats.find((c: any) => c.alias === alias);
            if (cat) categoryId = cat.id;
          } else if (location.pathname.includes('/products/brand/')) {
            const brnd = brnds.find((b: any) => b.alias === alias);
            if (brnd) brandId = brnd.id;
          }
        }

        if (categoryId) params.append('category_id', categoryId.toString());
        if (brandId) params.append('brand_id', brandId.toString());
        if (searchTerm) params.append('search', searchTerm);
        if (params.toString()) productUrl += `?${params.toString()}`;

        const productsRes = await apiFetch(productUrl);
        if (productsRes.ok) setProducts(await productsRes.json());
      } catch (err) {
        console.error('Failed to fetch products page data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    window.scrollTo(0, 0);
  }, [selectedCategory, selectedBrand, searchTerm, alias, location.pathname]);

  const handleCategoryChange = (id: number | null) => {
    setSelectedCategory(id);
    setCurrentPage(1);
    
    const params = new URLSearchParams(searchParams);
    params.delete('category');
    const queryString = params.toString();
    
    if (!id) {
      navigate(`/products${queryString ? '?' + queryString : ''}`);
      return;
    }

    const cat = categories.find(c => c.id === id);
    if (cat?.alias) {
      navigate(`/products/category/${cat.alias}${queryString ? '?' + queryString : ''}`);
    } else {
      params.set('category', id.toString());
      navigate(`/products?${params.toString()}`);
    }
  };

  const handleBrandChange = (id: number | null) => {
    setSelectedBrand(id);
    setCurrentPage(1);
    
    const params = new URLSearchParams(searchParams);
    params.delete('brand');
    const queryString = params.toString();
    
    if (!id) {
      navigate(`/products${queryString ? '?' + queryString : ''}`);
      return;
    }

    const brnd = brands.find(b => b.id === id);
    if (brnd?.alias) {
      navigate(`/products/brand/${brnd.alias}${queryString ? '?' + queryString : ''}`);
    } else {
      params.set('brand', id.toString());
      navigate(`/products?${params.toString()}`);
    }
  };

  // Update URL when search term changes
  useEffect(() => {
    const timer = setTimeout(() => {
      const newParams = new URLSearchParams(searchParams);
      if (searchTerm) newParams.set('search', searchTerm);
      else newParams.delete('search');
      
      // Also ensure we don't have redundant category/brand params if on alias route
      const isCategoryAliasRoute = location.pathname.includes('/products/category/');
      const isBrandAliasRoute = location.pathname.includes('/products/brand/');
      
      if (isCategoryAliasRoute) newParams.delete('category');
      if (isBrandAliasRoute) newParams.delete('brand');
      
      setSearchParams(newParams, { replace: true });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Sync search term from URL
  useEffect(() => {
    const search = searchParams.get('search');
    if (search) setSearchTerm(search);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <h1 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">Tất cả sản phẩm</h1>
            <p className="text-slate-500 font-medium">Khám phá danh mục sản phẩm đa dạng từ Yuu Shop</p>
          </div>

          <div className="flex flex-wrap md:flex-nowrap gap-3">
            {/* Search Input */}
            <div className="relative group w-full md:w-64 flex-shrink-0">
              <input 
                type="text"
                placeholder="Tìm kiếm..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-white border border-slate-200 text-slate-700 px-4 py-2.5 pl-10 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-sm"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Search size={16} />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              {/* Items Per Page Filter */}
              <div className="relative group flex-shrink-0">
                <select 
                  value={itemsPerPage} 
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="appearance-none bg-white border border-slate-200 text-slate-700 px-4 py-2.5 pr-8 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer shadow-sm min-w-[60px]"
                >
                  {[5, 10, 20, 50, 100].map(val => (
                    <option key={val} value={val}>{val}</option>
                  ))}
                </select>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <Filter size={14} />
                </div>
              </div>

              {/* Category Filter */}
              <div className="relative group flex-shrink-0">
                <select 
                  value={selectedCategory || ''} 
                  onChange={(e) => handleCategoryChange(e.target.value ? Number(e.target.value) : null)}
                  className="appearance-none bg-white border border-slate-200 text-slate-700 px-4 py-2.5 pr-10 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer shadow-sm"
                >
                  <option value="">Danh mục</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <LayoutGrid size={16} />
                </div>
              </div>

              {/* Brand Filter */}
              <div className="relative group flex-shrink-0">
                <select 
                  value={selectedBrand || ''} 
                  onChange={(e) => handleBrandChange(e.target.value ? Number(e.target.value) : null)}
                  className="appearance-none bg-white border border-slate-200 text-slate-700 px-4 py-2.5 pr-10 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer shadow-sm"
                >
                  <option value="">Thương hiệu</option>
                  {brands.map(brand => (
                    <option key={brand.id} value={brand.id}>{brand.name}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <Tag size={16} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="animate-pulse bg-slate-200 h-96 rounded-[2rem]"></div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
              {paginatedProducts.map((product) => {
                let firstImage = 'https://picsum.photos/seed/product/400/400';
                try {
                  const imgs = safeJsonParse(product.images);
                  if (imgs.length > 0) firstImage = imgs[0];
                } catch (e) {}

                return (
                  <div 
                    key={product.id} 
                    className="group bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 flex flex-col"
                  >
                    <Link to={`/product/${product.alias || product.id}`} className="aspect-square overflow-hidden relative block">
                      <img 
                        src={firstImage} 
                        alt={product.name} 
                        className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700"
                        referrerPolicy="no-referrer"
                      />
                      {product.market_price > product.price && (
                        <div className="absolute top-6 left-6 bg-rose-500 text-white text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest shadow-lg shadow-rose-200">
                          Sale
                        </div>
                      )}
                    </Link>
                    <div className="p-8 flex-1 flex flex-col">
                      <Link to={`/product/${product.alias || product.id}`}>
                        {product.brand_name && (
                          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-1 block">
                            {product.brand_name}
                          </span>
                        )}
                        <h3 className="font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors text-sm md:text-base leading-tight">{product.name}</h3>
                      </Link>
                      <div className="flex items-center gap-3 mb-6">
                        <span className="text-indigo-600 font-bold text-sm md:text-base">
                          {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)}
                        </span>
                        {product.market_price > 0 && (
                          <span className="text-slate-300 text-sm line-through decoration-rose-500/20">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.market_price)}
                          </span>
                        )}
                      </div>
                      <div className="mt-auto flex gap-2">
                        <Link 
                          to={`/product/${product.alias || product.id}`}
                          className="flex-1 py-3 bg-slate-50 text-slate-900 rounded-xl text-xs font-black hover:bg-slate-100 transition-all text-center"
                        >
                          Chi tiết
                        </Link>
                        <button 
                          onClick={() => addToCart(product)}
                          className="px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                        >
                          <ShoppingCart size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <button 
                  onClick={() => {
                    setCurrentPage(prev => Math.max(1, prev - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  disabled={currentPage === 1}
                  className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  <ArrowLeft size={20} />
                </button>
                <div className="flex items-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                    if (
                      page === 1 || 
                      page === totalPages || 
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <button 
                          key={page}
                          onClick={() => {
                            setCurrentPage(page);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-12 h-12 rounded-2xl text-sm font-black transition-all ${currentPage === page ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-200' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                        >
                          {page}
                        </button>
                      );
                    } else if (
                      (page === currentPage - 2 && page > 1) || 
                      (page === currentPage + 2 && page < totalPages)
                    ) {
                      return <span key={page} className="text-slate-400 px-1 font-bold">...</span>;
                    }
                    return null;
                  })}
                </div>
                <button 
                  onClick={() => {
                    setCurrentPage(prev => Math.min(totalPages, prev + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  disabled={currentPage === totalPages}
                  className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  <ArrowRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

interface CartItem extends Product {
  quantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};

const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('yuushop_cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('yuushop_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product: Product, quantity: number = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { ...product, quantity }];
    });
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => prev.map(item => 
      item.id === productId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}>
      {children}
    </CartContext.Provider>
  );
};

const PreviewBanner = () => {
  const isPreview = localStorage.getItem('yuushop_preview_mode') === 'true';
  const isAdmin = window.location.pathname.startsWith('/admin');
  if (!isPreview || isAdmin) return null;

  return (
    <div className="bg-gradient-to-r from-amber-500 via-orange-600 to-amber-600 text-white py-3 px-4 shadow-lg sticky top-0 z-50 flex flex-col md:flex-row items-center justify-between gap-3 text-xs md:text-sm font-sans shrink-0 border-b border-orange-500/30">
      <div className="flex items-center gap-2 font-bold">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
        </span>
        <Sparkles size={16} className="text-amber-200 animate-pulse" />
        <span>Chế độ Xem trước: Bạn đang duyệt website dưới bản thiết kế nháp (Chưa áp dụng chính thức)</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button 
          onClick={() => {
            window.location.href = '/admin/themes';
          }}
          className="px-3.5 py-1.5 bg-white/20 hover:bg-white/30 text-white font-black rounded-lg transition-all border border-white/20 text-xs"
        >
          Quay lại Bộ Tùy Chỉnh
        </button>
        <button 
          onClick={async () => {
            try {
              const savedPreview = localStorage.getItem('yuushop_preview_theme_draft');
              if (!savedPreview) return;
              const data = JSON.parse(savedPreview);
              const res = await fetch(`/api/themes/${data.id}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
              });
              if (res.ok) {
                await fetch(`/api/themes/${data.id}/activate`, { method: 'POST' });
                localStorage.removeItem('yuushop_preview_mode');
                localStorage.removeItem('yuushop_preview_theme_draft');
                alert('Đã lưu và kích hoạt diện mạo mới thành công!');
                window.location.reload();
              } else {
                alert('Không thể lưu giao diện. Hãy thử lại qua bộ Customizer.');
              }
            } catch (e) {
              alert('Lỗi kết nối máy chủ.');
            }
          }}
          className="px-3.5 py-1.5 bg-white text-orange-700 hover:bg-orange-50 font-black rounded-lg shadow-sm transition-all text-xs"
        >
          Áp dụng & Lưu
        </button>
        <button 
          onClick={() => {
            localStorage.removeItem('yuushop_preview_mode');
            localStorage.removeItem('yuushop_preview_theme_draft');
            window.location.reload();
          }}
          className="px-3 py-1.5 bg-transparent hover:underline text-amber-100 font-medium text-xs text-white"
        >
          Hủy xem trước
        </button>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('yuushop_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTheme, setActiveTheme] = useState<any>(null);

  const loadActiveTheme = async () => {
    try {
      const isPreview = localStorage.getItem('yuushop_preview_mode') === 'true';
      const savedPreview = localStorage.getItem('yuushop_preview_theme_draft');
      if (isPreview && savedPreview) {
        try {
          const data = JSON.parse(savedPreview);
          if (data && typeof data === 'object') {
            setActiveTheme(data);
            document.documentElement.style.setProperty('--theme-primary', data.primary_color || '#4f46e5');
            document.documentElement.style.setProperty('--theme-secondary', data.secondary_color || '#0f172a');
            document.documentElement.style.setProperty('--theme-bg', data.background_color || '#f8fafc');
            if (data.font_sans) {
              document.documentElement.style.setProperty('--font-sans-overwrite', `'${data.font_sans}', sans-serif`);
            }
            return;
          }
        } catch (e) {
          console.error("Error parsing preview theme:", e);
        }
      }

      const res = await fetch('/api/themes/active');
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          setActiveTheme(data);
          document.documentElement.style.setProperty('--theme-primary', data.primary_color || '#4f46e5');
          document.documentElement.style.setProperty('--theme-secondary', data.secondary_color || '#0f172a');
          document.documentElement.style.setProperty('--theme-bg', data.background_color || '#f8fafc');
          if (data.font_sans) {
            document.documentElement.style.setProperty('--font-sans-overwrite', `'${data.font_sans}', sans-serif`);
          }
          return;
        }
      }
      
      // Fallback design theme to prevent runtime TypeError if theme table is not ready or returns HTML
      const fbTheme = {
        primary_color: "#4f46e5",
        secondary_color: "#0f172a",
        background_color: "#f8fafc",
        font_sans: "Inter",
        layout_style: "modern"
      };
      if (!activeTheme) {
        setActiveTheme(fbTheme);
        document.documentElement.style.setProperty('--theme-primary', fbTheme.primary_color);
        document.documentElement.style.setProperty('--theme-secondary', fbTheme.secondary_color);
        document.documentElement.style.setProperty('--theme-bg', fbTheme.background_color);
      }
    } catch (err) {
      console.error("Error fetching active portal theme:", err);
      // Ensure fallback is set on error
      if (!activeTheme) {
        const fbTheme = {
          primary_color: "#4f46e5",
          secondary_color: "#0f172a",
          background_color: "#f8fafc",
          font_sans: "Inter",
          layout_style: "modern"
        };
        setActiveTheme(fbTheme);
      }
    }
  };

  useEffect(() => {
    loadActiveTheme();

    const handleThemeChange = () => {
      loadActiveTheme();
    };
    window.addEventListener('theme-changed', handleThemeChange);
    return () => {
      window.removeEventListener('theme-changed', handleThemeChange);
    };
  }, []);

  const themeStyles = activeTheme ? `
    :root {
      --primary-color: ${activeTheme.primary_color || '#4f46e5'};
      --secondary-color: ${activeTheme.secondary_color || '#0f172a'};
      --background-color: ${activeTheme.background_color || '#f8fafc'};
      --font-family: ${activeTheme.font_sans ? `'${activeTheme.font_sans}', 'Inter', sans-serif` : "'Inter', sans-serif"};
    }
    
    body {
      background-color: var(--background-color) !important;
      font-family: var(--font-family) !important;
    }
    
    .text-indigo-600 {
      color: var(--primary-color) !important;
    }
    .bg-indigo-600 {
      background-color: var(--primary-color) !important;
    }
    .hover\\:bg-indigo-700:hover {
      background-color: var(--primary-color) !important;
      filter: brightness(90%) !important;
    }
    .hover\\:text-indigo-600:hover {
      color: var(--primary-color) !important;
    }
    .border-indigo-600 {
      border-color: var(--primary-color) !important;
    }
    .from-indigo-600 {
      --tw-gradient-from: var(--primary-color) !important;
      --tw-gradient-to: var(--secondary-color) !important;
      --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to) !important;
    }
    .to-violet-600 {
      --tw-gradient-to: var(--secondary-color) !important;
    }
    .text-indigo-400 {
      color: var(--primary-color) !important;
      filter: brightness(110%) !important;
    }
    .bg-indigo-50 {
      background-color: var(--primary-color) !important;
      opacity: 0.12 !important;
    }
    .hover\\:bg-indigo-50:hover {
      background-color: var(--primary-color) !important;
      opacity: 0.9 !important;
      color: white !important;
    }
    .text-indigo-500 {
      color: var(--primary-color) !important;
    }
    .border-indigo-500 {
      border-color: var(--primary-color) !important;
    }
    .bg-slate-50 {
      background-color: var(--background-color) !important;
    }
  ` : "";

  const handleLogin = (userData: User) => {
    setUser(userData);
    localStorage.setItem('yuushop_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('yuushop_user');
    window.location.href = '/';
  };

  return (
    <HelmetProvider>
      <Helmet>
        <title>Yuu Shop | Hệ thống quản lý bán hàng thông minh</title>
        <meta name="description" content="Yuu Shop - Giải pháp quản lý bán hàng, kho bãi và vận chuyển toàn diện cho doanh nghiệp của bạn." />
        {activeTheme?.font_sans && activeTheme.font_sans !== 'Inter' && (
          <link href={`https://fonts.googleapis.com/css2?family=${activeTheme.font_sans.replace(/\s+/g, '+')}:wght@300;400;500;600;700;800&display=swap`} rel="stylesheet" />
        )}
        <style>{themeStyles}</style>
        <style>{activeTheme?.custom_css || ''}</style>
      </Helmet>
      <CartProvider>
        <BrowserRouter>
          <PreviewBanner />
          <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage user={user} onLogout={handleLogout} />} />
          <Route path="/orders" element={<OrdersPage user={user} onLogout={handleLogout} />} />
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="/landing" element={<LandingPage user={user} onLogout={handleLogout} />} />
          <Route path="/products" element={<ProductsPage user={user} onLogout={handleLogout} />} />
          <Route path="/products/category/:alias" element={<ProductsPage user={user} onLogout={handleLogout} />} />
          <Route path="/products/brand/:alias" element={<ProductsPage user={user} onLogout={handleLogout} />} />
          <Route path="/product/:slug" element={<ProductDetailPage user={user} onLogout={handleLogout} />} />
          <Route path="/posts/:slug" element={<PostDetailPage user={user} onLogout={handleLogout} />} />
          <Route path="/page/:slug" element={<StaticPageDetailPage user={user} onLogout={handleLogout} />} />
          <Route path="/news" element={<NewsPage user={user} onLogout={handleLogout} />} />
          <Route path="/finance" element={<FinancePage user={user} onLogout={handleLogout} />} />
          <Route path="/policies" element={<PoliciesPage user={user} onLogout={handleLogout} />} />
          <Route path="/cart" element={<CartPage user={user} onLogout={handleLogout} />} />
          
          {/* Member Route */}
          <Route 
            path="/member" 
            element={user ? <MemberPage user={user} onLogout={handleLogout} /> : <LoginPage onLogin={handleLogin} />} 
          />
          
          {/* Admin Routes */}
          <Route 
            path="/admin" 
            element={user && ['admin', 'editor', 'user'].includes(user.role) ? <AdminLayout user={user}><AdminDashboard /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/orders" 
            element={user && ['admin', 'editor', 'user'].includes(user.role) ? <AdminLayout user={user}><AdminOrders /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/customer-orders" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminCustomerOrders /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/order-requests" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminOrderRequests /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/products" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminProducts /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/video-ai" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminVideos /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/warehouses" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminWarehouses /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/users" 
            element={user?.role === 'admin' ? <AdminLayout user={user}><AdminUsers /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/customers" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminCustomers /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/posts" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminPosts /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/pages" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminPages /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/facebook" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminFacebookChat /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/media" 
            element={user && ['admin', 'editor'].includes(user.role) ? <AdminLayout user={user}><AdminMedia /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/database" 
            element={user?.role === 'admin' ? <AdminLayout user={user}><AdminDatabase /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/database-settings" 
            element={user?.role === 'admin' ? <AdminLayout user={user}><AdminDatabaseSettings /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/themes" 
            element={user?.role === 'admin' ? <AdminLayout user={user}><AdminThemes /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin/general-settings" 
            element={user?.role === 'admin' ? <AdminLayout user={user}><AdminGeneralSettings /></AdminLayout> : <LoginPage onLogin={handleLogin} />} 
          />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  </HelmetProvider>
  );
}
