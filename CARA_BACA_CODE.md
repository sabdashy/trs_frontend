# Cara Baca Code — Frontend Dashboard PT TRS

Panduan ini menjelaskan **struktur**, **pola**, dan **konsep React + Tailwind + Recharts** yang dipakai di project ini. Tujuannya: setelah baca dokumen ini, Anda bisa membuka file mana pun dan paham apa yang sedang terjadi, serta bisa menjelaskannya saat sidang.

> Setiap section punya **pointer ke file dan baris** supaya Anda bisa langsung lihat contohnya di code.

---

## Daftar Isi

1. [Arsitektur Aplikasi (Big Picture)](#1-arsitektur-aplikasi-big-picture)
2. [Struktur Folder](#2-struktur-folder)
3. [Flow Saat User Login](#3-flow-saat-user-login)
4. [Konsep React yang Dipakai](#4-konsep-react-yang-dipakai)
   - 4.1 Functional Component
   - 4.2 Props
   - 4.3 `useState`
   - 4.4 `useEffect`
   - 4.5 `useMemo`
   - 4.6 Conditional Rendering
   - 4.7 Form dengan Array Dinamis
   - 4.8 Rendering List (`map` + `key`)
5. [Routing dengan react-router-dom](#5-routing-dengan-react-router-dom)
6. [Komunikasi ke Backend (Axios + Services)](#6-komunikasi-ke-backend-axios--services)
   - 6.1 Axios Instance
   - 6.2 Interceptors
   - 6.3 Service Layer
   - 6.4 Response Shape Laravel
   - 6.5 Parallel Fetch dengan Promise.all
   - 6.6 Computed/Derived Values (Backend Accessor atau Frontend Utility)
   - 6.7 Rule of Thumb: Backend vs Frontend Logic
   - 6.8 Snake_case vs camelCase
7. [Styling dengan Tailwind CSS](#7-styling-dengan-tailwind-css)
8. [Membuat Chart dengan Recharts](#8-membuat-chart-dengan-recharts)
9. [Context API & Custom Hook (Shared Service)](#9-context-api--custom-hook-shared-service)
10. [Generate PDF di Browser (jsPDF)](#10-generate-pdf-di-browser-jspdf)
11. [State Machine — Transaction Workflow](#11-state-machine--transaction-workflow)
12. [Loading UX dengan Skeleton](#12-loading-ux-dengan-skeleton)
13. [Security & Permission](#13-security--permission)
14. [Search + Filter + Pagination Pattern](#14-search--filter--pagination-pattern)
15. [Audit Trail dengan Spatie Activity Log](#15-audit-trail-dengan-spatie-activity-log)
16. [DB Evolution & Migration Pattern](#16-db-evolution--migration-pattern)
17. [Glossary Istilah Teknis](#17-glossary-istilah-teknis)

> 💡 **Untuk database & ERD**, lihat [Backend ERD.md](../project-api-trs/ERD.md) — diagram relasi + per-table breakdown + design decisions.

---

## 1. Arsitektur Aplikasi (Big Picture)

Aplikasi ini adalah **Single Page Application (SPA)** — semua halaman dirender oleh JavaScript di browser, bukan reload halaman penuh dari server.

```
┌────────────────┐   HTTP request    ┌──────────────────┐
│  React (SPA)   │ ─────────────────▶│  Laravel REST API │
│  Vite + React  │ ◀─────────────────│  port 8000        │
│  port 5173     │   JSON response   │                   │
└────────────────┘                   └──────────────────┘
       │
       └─ Tailwind CSS (styling)
       └─ Recharts (visualisasi)
       └─ react-router-dom (navigasi)
       └─ axios (HTTP client)
```

**Pembagian tugas:**
- **Backend (Laravel)**: simpan data, hitung profit, validasi, otorisasi role.
- **Frontend (React)**: tampilkan UI, kumpulkan input, panggil API, render visualisasi.

---

## 2. Struktur Folder

```
src/
├── api/              ← Konfigurasi HTTP client (axios)
│   └── axios.js
├── assets/           ← Static assets (logo.png, dst)
├── components/       ← Komponen UI yang dipakai berulang
│   ├── products/
│   │   └── ProductForm.jsx
│   ├── transactions/
│   │   ├── CostRow.jsx          ← shared Create & Edit
│   │   └── StatusBadge.jsx      ← badge berwarna status
│   └── ui/
│       ├── InputError.jsx
│       ├── Skeleton.jsx
│       ├── Pagination.jsx       ← reusable Prev/Next/page info
│       ├── ToastProvider.jsx    ← Context API: useToast()
│       └── ConfirmProvider.jsx  ← Context API: useConfirm() Promise-based
├── layouts/          ← Layout yang membungkus halaman
│   └── DashboardLayout.jsx
├── pages/            ← Satu file = satu halaman (~28 pages)
├── routes/           ← Logic routing
│   └── ProtectedRoute.jsx       ← auth + optional role guard
├── services/         ← Fungsi pemanggil API per resource
│   ├── activityLogService.js
│   ├── authService.js
│   ├── customerService.js
│   ├── dashboardService.js
│   ├── expeditionService.js
│   ├── productService.js
│   ├── productTypeService.js
│   ├── profileService.js
│   ├── transactionService.js
│   └── userService.js
├── utils/            ← Pure functions reusable (NO state, NO DOM)
│   ├── auth.js                  ← getCurrentUser, isOwner, canDelete, canManageMaster
│   ├── format.js                ← formatRupiah, formatDate, formatCompact, todayISO
│   ├── loadImage.js             ← loadImageAsDataUrl (untuk jsPDF)
│   ├── pdfHelpers.js            ← renderPdfHeader, COMPANY info, brand colors
│   ├── invoiceGenerator.js      ← generateCustomerInvoice, generateFinanceInvoice
│   ├── transactionStatus.js     ← STATUSES, transitions, badge classes
│   ├── transactionCosts.js      ← COST_TYPE_RULES, MAX_COSTS, helpers
│   └── transactionMetrics.js    ← calcMargin
├── App.jsx           ← Definisi semua route + providers (Toast, Confirm)
├── main.jsx          ← Entry point — render <App />
└── index.css         ← Tailwind import + reset minimal
```

**Konvensi yang dipakai:**
- File JSX → PascalCase (`DashboardPage.jsx`)
- File service / utility → camelCase (`dashboardService.js`)
- Satu komponen utama = satu file

**Filosofi `src/utils/`** vs `src/services/`:
- **`services/`** = HTTP/API call (impure — punya side effect network)
- **`utils/`** = pure function transformasi (no side effect)
- **`components/`** = UI yang reusable (presentational atau provider)
- Kalau ada pattern yang dipakai >2 tempat, pertimbangkan extract ke `utils/` atau `components/`

---

## 3. Flow Saat User Login

Ini contoh **flow lengkap** dari user klik tombol Login sampai dashboard tampil. Pahami flow ini, Anda akan paham 80% project.

```
┌─ User isi form login di LoginPage.jsx
│
├─ Klik tombol "Login"
│
├─ handleSubmit() panggil services/authService.js → login(data)
│
├─ authService → api.post('/login', data)  (axios)
│
├─ Axios interceptor di api/axios.js attach token (kalau ada)
│
├─ Request kirim ke http://127.0.0.1:8000/api/login (Laravel)
│
├─ Laravel validasi → return { success, token, user }
│
├─ Frontend simpan token & user ke localStorage
│
├─ navigate('/dashboard')  → react-router pindah halaman
│
├─ ProtectedRoute cek token di localStorage
│   ├─ Ada token  → render <DashboardLayout />
│   └─ Tidak ada  → <Navigate to="/" />  (kembali ke login)
│
└─ DashboardLayout render → <Outlet /> → DashboardPage.jsx
    │
    ├─ useEffect() jalan
    │
    ├─ Promise.all([getDashboard(), getMonthlySales(), ...])
    │
    ├─ 4 endpoint dipanggil paralel via dashboardService.js
    │
    ├─ Setiap response disimpan ke state (useState)
    │
    └─ Re-render → cards, charts, tables tampil
```

---

## 4. Konsep React yang Dipakai

### 4.1 Functional Component

Semua komponen di project ini adalah **function**, bukan class.

```jsx
function DashboardPage() {
    // logic di sini
    return (
        <div>Hello</div>
    );
}
```

Setiap komponen **menerima props** (input) dan **return JSX** (output yang dirender ke DOM).

📍 Contoh sederhana: `src/components/ui/InputError.jsx`

### 4.2 Props (data dari parent ke child)

Props dikirim sebagai atribut JSX, di-destructure di parameter fungsi.

```jsx
// Parent
<StatCard label="Total Sales" value="Rp 1.000.000" />

// Child
function StatCard({ label, value }) {
    return <div>{label}: {value}</div>;
}
```

📍 Contoh: `src/pages/DashboardPage.jsx` (komponen `StatCard`, `PeriodCard`, `ChartCard` di-define di file yang sama, lalu di-render berkali-kali dengan props beda).

### 4.3 Hook: `useState` (state lokal komponen)

State adalah data yang **bisa berubah** dan **memicu re-render** saat berubah.

```jsx
const [count, setCount] = useState(0);
//      ↑       ↑                ↑
//   nilai    setter         nilai awal
```

Konvensi: nama setter selalu `set` + nama state (CamelCase).

📍 Contoh: di hampir semua page. Lihat `src/pages/DashboardPage.jsx:131-135`.

### 4.4 Hook: `useEffect` (jalankan side effect)

`useEffect` menjalankan kode **setelah** komponen render. Biasa dipakai untuk fetch data dari API saat halaman pertama dibuka.

```jsx
useEffect(() => {
    // kode yang jalan setelah render
}, []);
//  ↑ dependency array
```

**Penting:**
- `[]` (kosong) → kode hanya jalan **sekali** saat komponen pertama mount.
- `[someVar]` → kode jalan setiap `someVar` berubah.
- Tidak ada array → jalan setiap re-render (jarang dipakai, sering bikin infinite loop).

📍 Contoh: `src/pages/DashboardPage.jsx:137-156` — fetch 4 endpoint sekaligus saat halaman dibuka.

### 4.5 Hook: `useMemo` (cache hasil komputasi)

`useMemo` menyimpan hasil komputasi mahal dan hanya hitung ulang kalau dependency berubah.

```jsx
const preview = useMemo(() => {
    return { subtotal, taxAmount, profit, ... };
}, [form, transactionCosts, products]);
//  ↑ recompute hanya kalau salah satu ini berubah
```

📍 Contoh: `src/pages/TransactionEditPage.jsx` — live preview perhitungan profit.

**Kenapa penting?** Tanpa `useMemo`, kalkulasi dijalankan setiap kali komponen render (mis. saat user ketik di field lain yang tidak berhubungan). Dengan `useMemo`, hanya dijalankan saat input yang relevan berubah.

### 4.6 Conditional Rendering

JSX bisa pakai operator JavaScript untuk render kondisional.

```jsx
{loading ? <p>Loading...</p> : <DataTable />}

{topProducts.length === 0 ? (
    <p>Belum ada data.</p>
) : (
    <table>...</table>
)}

{errors.qty && <p>{errors.qty[0]}</p>}
```

📍 Contoh: `src/pages/DashboardPage.jsx:158, 233`.

### 4.7 Form dengan Array Dinamis (add/remove/update item)

Pola umum: state berupa array, dengan 3 handler untuk manipulasi.

```jsx
const [items, setItems] = useState([]);

// Tambah item baru di akhir
const addItem = () => setItems([...items, { name: "", price: 0 }]);

// Hapus item di index tertentu
const removeItem = (index) =>
    setItems(items.filter((_, i) => i !== index));

// Update satu field dari item di index tertentu
const updateItem = (index, field, value) =>
    setItems(
        items.map((item, i) =>
            i === index ? { ...item, [field]: value } : item
        )
    );
```

**Prinsip penting:** **JANGAN mutate state langsung**. React membandingkan reference object, jadi mutate (`items[0].name = "x"`) tidak trigger re-render. Selalu buat array baru via `map`, `filter`, atau spread `[...items, x]`.

**Mengapa pakai `map`/`filter` bukan `splice`?**
- `splice` mutate array asli.
- `map` & `filter` return **array baru** → React detect reference berubah → re-render.

📍 Contoh lengkap: `src/pages/TransactionEditPage.jsx` — handlers `addCost`, `removeCost`, `updateCost`.

### 4.8 Rendering List (`map` + `key`)

Untuk render array sebagai list elemen JSX:

```jsx
{products.map((product) => (
    <option key={product.id} value={product.id}>
        {product.name}
    </option>
))}
```

**Wajib pakai `key`** yang unik per item. React pakai key untuk efisiensi re-render. Jangan pakai array index sebagai key kecuali data tidak pernah berubah urutannya.

📍 Contoh: `src/pages/DashboardPage.jsx:250`.

---

## 5. Routing dengan react-router-dom

### 5.1 Definisi Route

Semua route di-define di `src/App.jsx`:

```jsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<LoginPage/>} />
    <Route path="/dashboard" element={<DashboardLayout/>}>
      <Route index element={<DashboardPage/>} />
      <Route path="users" element={<UserPage/>} />
      ...
    </Route>
  </Routes>
</BrowserRouter>
```

**Nested route**: `<Route>` di dalam `<Route>` → parent jadi layout, child di-render di `<Outlet />` parent.

### 5.2 Outlet (titik render child route)

Di `DashboardLayout.jsx`:

```jsx
<main>
    <Outlet />   {/* di sini child route (DashboardPage, ProductPage, dll) dirender */}
</main>
```

Sidebar & header tetap, hanya konten utama yang berganti saat pindah route. Itulah inti SPA.

### 5.3 NavLink vs Link

- `<Link>` — pindah halaman tanpa state aktif.
- `<NavLink>` — sama dengan Link, **plus** menerima className sebagai function yang dapat `isActive`.

```jsx
<NavLink
    to="/dashboard/users"
    className={({ isActive }) =>
        isActive ? "bg-white text-gray-900" : "text-gray-300"
    }
>
    Users
</NavLink>
```

📍 Contoh: `src/layouts/DashboardLayout.jsx:58-69` — highlight menu yang aktif.

### 5.4 Hook Navigasi

- `useNavigate()` — return function untuk pindah halaman secara programmatic (`navigate('/dashboard')`).
- `useParams()` — baca parameter dari URL (`/users/edit/:id` → `useParams().id`).
- `useLocation()` — info path saat ini (dipakai di `DashboardLayout` untuk page title).
- `useSearchParams()` — baca/set query string (`?start_date=2026-01-01`).

📍 Contoh: `src/pages/TransactionEditPage.jsx:11-12` (useParams + useNavigate).

### 5.5 ProtectedRoute

Pattern proteksi route — komponen pembungkus yang cek auth sebelum render children.

```jsx
function ProtectedRoute({ children }) {
    const token = localStorage.getItem("token");
    if (!token) return <Navigate to="/" />;
    return children;
}
```

📍 File: `src/routes/ProtectedRoute.jsx`. Dipakai di `App.jsx:26-28`.

---

## 6. Komunikasi ke Backend (Axios + Services)

### 6.1 Axios Instance

Semua HTTP request lewat satu instance axios yang sudah dikonfigurasi di `src/api/axios.js`:

```js
const api = axios.create({
    baseURL: "http://127.0.0.1:8000/api",
    headers: { Accept: "application/json" },
});
```

Keuntungan: ganti baseURL cukup di satu tempat (mis. saat deploy ke production).

### 6.2 Interceptors

**Request interceptor** — jalan sebelum tiap request, attach token:
```js
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});
```

**Response interceptor** — jalan setelah tiap response, handle 401 (token expired) → auto-logout:
```js
api.interceptors.response.use(
    (res) => res,
    (error) => {
        if (error.response?.status === 401) { /* logout */ }
        return Promise.reject(error);
    }
);
```

📍 File: `src/api/axios.js`.

### 6.3 Service Layer

Setiap resource punya file service tersendiri. Service membungkus call axios jadi fungsi yang ekspresif.

```js
// src/services/dashboardService.js
export const getDashboard = async () => {
    const response = await api.get("/dashboard");
    return response.data;
};
```

**Kenapa pakai service layer?**
1. Logic API terpusat — kalau endpoint berubah, hanya 1 tempat yang di-edit.
2. Component jadi lebih bersih — hanya pakai `await getDashboard()`, tidak peduli detail HTTP.
3. Mudah di-mock saat testing.

### 6.4 Response Shape Laravel

Semua endpoint kita return shape sama (kecuali endpoint paginasi):

```json
{
    "success": true,
    "message": "Dashboard data fetched successfully",
    "data": { ... }
}
```

Endpoint paginasi (sales-transactions list):
```json
{
    "success": true,
    "message": "...",
    "data": [ ...items ],
    "pagination": { "current_page": 1, "last_page": 5, ... }
}
```

**Catatan untuk axios**: `response.data` (level axios) = body JSON. Jadi untuk ambil data sebenarnya: `response.data.data`. Itu sebabnya service kita return `response.data`, lalu di page baca `.data`:

```js
// di service
return response.data;   // { success, message, data: [...] }

// di page
const result = await getDashboard();
setDashboard(result.data);   // ambil isi `data`
```

### 6.5 Parallel Fetch dengan Promise.all

Saat butuh fetch beberapa endpoint sekaligus, **jangan await berurutan** — pakai `Promise.all`:

```jsx
// ❌ LAMBAT (sequential)
const dash = await getDashboard();         // tunggu 200ms
const sales = await getMonthlySales();     // tunggu 200ms lagi
// Total: ~400ms

// ✅ CEPAT (parallel)
const [dash, sales] = await Promise.all([
    getDashboard(),
    getMonthlySales(),
]);
// Total: ~200ms (max dari 2)
```

📍 Contoh: `src/pages/DashboardPage.jsx:140-145`.

### 6.6 Computed/Derived Values — Dua Pendekatan

Kadang ada nilai yang bukan kolom DB tapi **diturunkan dari kolom lain** — misal `margin = profit / subtotal × 100`. Ada dua tempat yang masuk akal:

#### Opsi A — Backend Eloquent Accessor

Eloquent menyediakan **Accessor** untuk expose nilai computed sebagai property model & ikut serialisasi JSON.

```php
class SalesTransaction extends Model
{
    protected $appends = ['margin'];

    public function getMarginAttribute()
    {
        $subtotal = (float) $this->subtotal;
        if ($subtotal <= 0) return 0;
        return round(((float) $this->profit / $subtotal) * 100, 2);
    }
}
```

**Cara pakai:**
- PHP: `$transaction->margin` → otomatis panggil accessor
- JSON: response punya field `"margin": 32.85`

**Pilih opsi A kalau:**
- Banyak client (web, mobile, partner API) — formula konsisten
- Dipakai di aggregate query backend (mis. `SELECT AVG(margin)`)
- Formula kompleks atau berubah-ubah business logic

#### Opsi B — Frontend Utility Function (yang kita pilih untuk PT TRS)

Bikin file utility yang export pure function. Komponen tinggal import.

```js
// src/utils/transactionMetrics.js
export const calcMargin = (profit, subtotal) => {
    const p = Number(profit) || 0;
    const s = Number(subtotal) || 0;
    if (s <= 0) return 0;
    return Number(((p / s) * 100).toFixed(2));
};
```

```jsx
// di component
import { calcMargin } from "../utils/transactionMetrics";
const margin = calcMargin(trx.profit, trx.subtotal);
```

**Pilih opsi B kalau:**
- Formula sederhana (1 baris) & stabil
- Hanya dipakai di frontend (tidak butuh aggregate backend)
- Mau hindari "magic" di Model (backend tetap simple)
- Mau tetap reusable di banyak page

📍 Contoh di project: [src/utils/transactionMetrics.js](src/utils/transactionMetrics.js) — `calcMargin` dipakai di TransactionPage & TransactionDetailPage.

**Aturan kunci untuk Opsi B**: SEMUA fungsi di file utility harus **pure** — tidak akses state, tidak side effect, hanya bergantung pada argumen. Pure function mudah di-test & aman dipanggil di mana saja.

### 6.7 Rule of Thumb: Backend vs Frontend Logic

Saat ada perhitungan baru, tanya 5 pertanyaan:

| # | Pertanyaan | Jawaban Ya → | Jawaban Tidak → |
|---|-----------|--------------|------------------|
| 1 | Perlu disimpan untuk audit/sejarah? | Kolom DB | Jangan store |
| 2 | Turunan dari field existing? | Accessor backend ATAU helper frontend | Bisa di-store |
| 3 | Authoritative untuk decision bisnis? | **Backend wajib** | Frontend OK |
| 4 | Dipakai banyak client (web/mobile/API)? | Backend (DRY) | Frontend cukup |
| 5 | Ada risiko user manipulasi? | **Backend harus re-validate** | Frontend OK |

**Aturan KUNCI** untuk skripsi:
> "Trust no client" — backend HARUS re-compute saat submit, tidak boleh percaya angka yang dikirim frontend (kecuali input mentah dari user seperti `qty`, `selling_price`).

Itulah kenapa di `SalesTransactionController::store/update`, backend re-compute `subtotal/tax/profit` walau frontend juga hitung. Kalau backend trust frontend, user nakal bisa kirim `profit: 999999999` di payload.

**3 kategori perhitungan & dimana letaknya:**

| Kategori | Letaknya | Contoh di project ini |
|----------|----------|------------------------|
| **Authoritative** — disimpan, dipakai decision | Backend (single source) | `subtotal`, `tax_amount`, `total_cost`, `profit` |
| **Display-only** — hanya untuk tampilan | Frontend OK | `formatRupiah`, `formatDate`, warna hijau/merah |
| **Live preview** — UX real-time saat user ketik | Frontend (**mirror** backend) | Summary panel di TransactionEdit/Create |
| **Computed derivative** — turunan dari field existing | Backend accessor ATAU frontend utility (lihat 6.6) | `margin` (di project ini: frontend utility) |

### 6.8 Snake_case vs camelCase

⚠️ **Penting!** Eloquent Laravel meng-serialize relation pakai snake_case (bukan camelCase).

- Method PHP: `transactionCosts()` (camelCase)
- JSON key: `"transaction_costs"` (snake_case) ✅
- JSON key BUKAN `"transactionCosts"` ❌

Penyebab: `Model::$snakeAttributes = true` default di Eloquent. Saat `toJson()` dipanggil, key dikonversi via `Str::snake()`.

📍 Contoh penggunaan: `src/pages/TransactionEditPage.jsx:54` — `trx.transaction_costs`.

---

## 7. Styling dengan Tailwind CSS

### 7.1 Filosofi Utility-First

Tailwind menyediakan **utility class** kecil-kecil. Kita compose class sesuai kebutuhan, tanpa nulis CSS terpisah.

```jsx
<button className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800">
    Logout
</button>
```

Equivalent CSS lama:
```css
.btn-primary {
    background: #111827;
    color: white;
    padding: 8px 16px;
    border-radius: 8px;
}
.btn-primary:hover { background: #1f2937; }
```

Tailwind lebih ringkas saat dibaca **bersama JSX** karena tidak perlu jumping antar file.

### 7.2 Cheatsheet Class Umum yang Dipakai

| Kategori | Class | Arti |
|----------|-------|------|
| Background | `bg-white`, `bg-gray-900`, `bg-blue-500` | Warna background |
| Text | `text-gray-700`, `text-sm`, `font-bold` | Warna/ukuran/weight teks |
| Padding | `p-4` (semua), `px-4` (horizontal), `py-2` (vertical) | Padding |
| Margin | `mb-4` (margin-bottom), `mt-2` | Margin |
| Layout | `flex`, `grid`, `block`, `hidden` | Display |
| Flex | `flex-col`, `items-center`, `justify-between`, `gap-4` | Flex options |
| Grid | `grid-cols-3`, `gap-4`, `col-span-2` | Grid options |
| Border | `border`, `rounded-lg`, `rounded-2xl` | Border + radius |
| Shadow | `shadow`, `shadow-sm`, `shadow-lg` | Box shadow |
| Hover | `hover:bg-gray-800` | State variant |

### 7.3 Responsive Design (mobile-first)

Prefix breakpoint:
- (tanpa prefix) → semua ukuran (default = mobile)
- `sm:` → ≥ 640px
- `md:` → ≥ 768px
- `lg:` → ≥ 1024px
- `xl:` → ≥ 1280px

```jsx
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
```
Artinya: 1 kolom di mobile, 2 kolom di tablet kecil, 4 kolom di desktop besar.

📍 Contoh: `src/pages/DashboardPage.jsx:169` (cards), `:213` (charts).

### 7.4 className Conditional

Pattern umum untuk class dinamis berdasarkan state:

```jsx
className={
    "px-4 py-2 rounded " +
    (isActive ? "bg-blue-500 text-white" : "bg-gray-200")
}
```

Atau pakai template literal:
```jsx
className={`px-4 py-2 ${isActive ? "bg-blue-500" : "bg-gray-200"}`}
```

📍 Contoh: `src/layouts/DashboardLayout.jsx:62-67`.

---

## 8. Membuat Chart dengan Recharts

### 8.1 Struktur Dasar

Recharts komponen-based seperti JSX biasa:

```jsx
<ResponsiveContainer width="100%" height="100%">
    <LineChart data={data}>
        <CartesianGrid />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line dataKey="value" stroke="#3b82f6" />
    </LineChart>
</ResponsiveContainer>
```

**Aturan penting:**
1. `<ResponsiveContainer>` butuh **parent dengan height eksplisit** (mis. `<div className="h-64">`). Kalau tidak, chart tidak akan tampil.
2. `data` adalah array of object. `dataKey` di axis/line menunjuk ke property yang dipakai.

### 8.2 Komponen yang Dipakai

| Komponen | Fungsi |
|----------|--------|
| `LineChart` / `BarChart` / `PieChart` | Tipe chart |
| `ResponsiveContainer` | Bungkus chart agar auto-resize sesuai parent |
| `XAxis`, `YAxis` | Sumbu — `dataKey` menentukan kolom dari data |
| `CartesianGrid` | Grid background |
| `Tooltip` | Box info saat hover titik |
| `Legend` | Label legenda |
| `Line` / `Bar` | Series data — `dataKey` menentukan kolom |

### 8.3 Tick Formatter

Y-axis untuk angka besar (mis. rupiah) sebaiknya diringkas. Pakai `tickFormatter`:

```jsx
<YAxis tickFormatter={(v) => (v / 1_000_000).toFixed(1) + " jt"} />
```

📍 Contoh: `src/pages/DashboardPage.jsx:106` — pakai helper `formatCompact`.

### 8.4 Format Data

Backend kadang return data sparse (mis. hanya bulan yang ada penjualannya). Untuk chart yang baik, **isi bulan kosong dengan 0** di frontend:

```js
const fillMonths = (rawData, valueKey) => {
    const map = new Map(rawData.map((d) => [Number(d.month), Number(d[valueKey])]));
    return MONTH_NAMES.map((name, idx) => ({
        month: name,
        value: map.get(idx + 1) ?? 0,
    }));
};
```

📍 File: `src/pages/DashboardPage.jsx:36-44`.

---

## 9. Context API & Custom Hook (Shared Service)

Pattern penting React untuk **shared service** (notification, modal, theme, auth state) yang dipakai banyak komponen tanpa harus "prop drilling".

### 9.1 Konsep

**Tanpa Context** (prop drilling — anti-pattern):
```jsx
<App user={user}>
  <Layout user={user}>
    <Sidebar user={user}>
      <UserMenu user={user} />  ← akhirnya dipakai di sini
    </Sidebar>
  </Layout>
</App>
```

**Dengan Context**:
```jsx
<UserProvider>
  <App>
    <Layout>
      <Sidebar>
        <UserMenu />  ← const user = useUser();
      </Sidebar>
    </Layout>
  </App>
</UserProvider>
```

User data "loncat" lewat Context, tidak perlu di-pass via props.

### 9.2 Anatomi (3 bagian)

```js
// 1. Buat Context (wadah)
const ToastContext = createContext(null);

// 2. Bikin Provider yang menyimpan state + expose API
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const show = (msg, type) => { /* ... */ };
    return (
        <ToastContext.Provider value={{ show }}>
            {children}
        </ToastContext.Provider>
    );
}

// 3. Bikin custom hook untuk consume
export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast harus di dalam <ToastProvider>");
    return ctx;
}
```

### 9.3 Wrap di root

```jsx
// App.jsx
<ToastProvider>
  <ConfirmProvider>
    <BrowserRouter>...</BrowserRouter>
  </ConfirmProvider>
</ToastProvider>
```

### 9.4 Pakai di komponen

```jsx
import { useToast } from "../components/ui/ToastProvider";

function MyPage() {
    const toast = useToast();
    const handleSave = async () => {
        try { ...; toast.success("Saved!"); }
        catch { toast.error("Failed!"); }
    };
}
```

### 9.5 Promise-based Modal (Pattern Confirm)

`window.confirm()` blocking & ugly. Pattern modern: modal yang return Promise.

```jsx
// di ConfirmProvider — kunci-nya useRef untuk simpan resolver
const resolverRef = useRef(null);

const confirm = useCallback((options) => {
    return new Promise((resolve) => {
        resolverRef.current = resolve;
        setState(options);  // → render modal
    });
}, []);

const handleConfirm = () => { resolverRef.current?.(true); setState(null); };
const handleCancel  = () => { resolverRef.current?.(false); setState(null); };
```

**Cara pakai:**
```jsx
const confirm = useConfirm();
const ok = await confirm({ title: "Hapus?", danger: true });
if (!ok) return;
// ... lanjut delete
```

**Why useRef bukan useState?** Resolver function tidak perlu trigger re-render — hanya dipakai sekali saat user klik. useRef = "mutable box" yang tidak menyebabkan re-render saat di-update.

📍 Implementasi: [src/components/ui/ToastProvider.jsx](src/components/ui/ToastProvider.jsx) & [src/components/ui/ConfirmProvider.jsx](src/components/ui/ConfirmProvider.jsx).

---

## 10. Generate PDF di Browser (jsPDF)

Kadang user perlu **export laporan ke PDF** untuk dicetak/dibagi. Pakai library [`jsPDF`](https://github.com/parallax/jsPDF) — generate PDF langsung di browser tanpa hit server.

### 10.1 Instalasi

```bash
npm install jspdf jspdf-autotable
```

- `jspdf` — core library untuk gambar PDF (teks, garis, gambar)
- `jspdf-autotable` — plugin tambahan untuk render tabel (lebih ringkas)

### 10.2 Konsep Koordinat

jsPDF pakai **millimeter** sebagai unit, origin `(0,0)` di **kiri-atas** halaman.
A4 portrait = **210mm × 297mm**. Margin standar = 14mm.

```
(0, 0) ●────────── 210mm ──────────●
       │  ↓ y increase to bottom  │
       │                          │
       │  margin 14mm             │
       │  ┌──────────────────┐    │  297mm
       │  │  konten          │    │
       │  └──────────────────┘    │
       │                          │
       ●──────────────────────────●
```

### 10.3 Anatomi Basic Use

```js
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const doc = new jsPDF();                // bikin doc kosong (A4 portrait default)
doc.setFontSize(16);
doc.text("Judul", 105, 18, { align: "center" });  // teks di tengah, y=18

autoTable(doc, {                        // plugin render tabel
    startY: 30,
    head: [["Col 1", "Col 2"]],
    body: [["Data 1", "Data 2"]],
});

doc.save("filename.pdf");               // trigger download
```

### 10.4 Styling autoTable

```js
autoTable(doc, {
    head: [...],
    body: [...],
    theme: "grid",                          // "grid" | "striped" | "plain"
    headStyles: {
        fillColor: [17, 24, 39],            // RGB array — gray-900
        textColor: 255,
    },
    columnStyles: {
        1: { halign: "right" },             // kolom index 1 rata kanan
    },
    styles: {
        fontSize: 10,
        cellPadding: 4,
    },
});
```

Cell juga bisa di-style individual:
```js
body: [
    [
        { content: "Total", styles: { fontStyle: "bold", fillColor: [243,244,246] } },
        "Rp 100.000",
    ],
],
```

### 10.5 Tips Pattern

- **`PAGE_WIDTH / 2`** untuk center alignment: `doc.text(..., PAGE_WIDTH / 2, y, { align: "center" })`
- **Garis pemisah** pakai `doc.line(x1, y1, x2, y2)`
- **Footer halaman** pakai `PAGE_HEIGHT - 10` (10mm dari bawah)
- **Nama file dinamis** include parameter penting (mis. rentang tanggal) supaya tidak overwrite saat user export berkali-kali

### 10.6 Tambah Logo / Image

jsPDF support `doc.addImage()`. Signature:

```js
doc.addImage(imageData, format, x, y, width, height);
//             ↑          ↑     ↑  ↑     ↑      ↑
//          dataURL    "PNG"   posisi   ukuran (mm)
//          atau base64 "JPEG"
```

**Penting:** `imageData` HARUS **data URL** (`data:image/png;base64,...`), bukan URL biasa. Kita perlu **konversi** dari URL → data URL.

#### Pattern: Helper `loadImageAsDataUrl()`

```js
async function loadImageAsDataUrl(url) {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}
```

Flow: `fetch(URL) → blob → FileReader → data URL string`.

#### Cara import & pakai

```js
// Import dari src/assets — Vite resolve jadi URL string saat build
import logoUrl from "../assets/logo.png";

const handleExportPDF = async () => {
    const doc = new jsPDF();

    // Wrap try/catch — kalau gambar gagal load, skip saja, jangan crash export
    try {
        const logoData = await loadImageAsDataUrl(logoUrl);
        doc.addImage(logoData, "PNG", 14, 10, 20, 20);
        //                          x=14  y=10  w=20  h=20  (mm)
    } catch (e) {
        console.warn("Logo skip:", e);
    }

    // ... lanjut header, table, dst
    doc.save("...");
};
```

#### Tips Sizing Logo

| Lokasi | Posisi (x, y) | Size (w × h) |
|--------|---------------|--------------|
| Kiri-atas (samping judul) | 14, 10 | 20 × 20 mm |
| Tengah-atas (di atas judul) | (PAGE_WIDTH - 30) / 2, 8 | 30 × 20 mm |
| Footer kiri | 14, PAGE_HEIGHT - 20 | 15 × 15 mm |

**Aspect ratio**: kalau logo bukan persegi, hitung manual:
- Logo asli 200 × 100 px (ratio 2:1) → kalau width 30mm, height = 15mm

#### Format yang Didukung

- ✅ PNG (recommended, transparency support)
- ✅ JPEG (compress lebih baik untuk foto, tapi tidak ada transparency)
- ❌ SVG (butuh plugin tambahan `svg2pdf.js` — extra setup)

#### Mengganti Logo Placeholder

Sekarang di FinancialReportPage pakai `../assets/hero.png` sebagai placeholder. Untuk pakai logo PT TRS aktual:

1. Taruh file `logo.png` (resolution minimal 300×300px untuk hasil tajam saat print) di `src/assets/`
2. Buka [src/pages/FinancialReportPage.jsx](src/pages/FinancialReportPage.jsx)
3. Ubah baris import:
   ```js
   import logoPlaceholder from "../assets/hero.png";
   // ↓ ganti jadi:
   import logoPlaceholder from "../assets/logo.png";
   ```
4. Done — tidak perlu sentuh logic lain

#### Pattern Alternatif: Kop Surat / Letterhead Image

Kalau Anda punya **kop surat resmi** (letterhead) sebagai satu file gambar utuh (sudah berisi logo + nama perusahaan + alamat + garis bawah), pakai pattern berbeda:

**1. Pakai gambar penuh sebagai header:**
```js
import letterheadImg from "../assets/letterhead.png";

const handleExportPDF = async () => {
    const doc = new jsPDF();
    const PAGE_WIDTH = doc.internal.pageSize.getWidth(); // 210mm

    // ─── Letterhead full-width ─────────────────────
    try {
        const data = await loadImageAsDataUrl(letterheadImg);
        // (x=10, y=0, w=190mm, h=40mm) — span hampir full page width
        doc.addImage(data, "PNG", 10, 0, 190, 40);
    } catch (e) {
        console.warn("Letterhead skip:", e);
    }

    // ─── Konten mulai di bawah letterhead ──────────
    doc.setFontSize(11);
    doc.text("Financial Report", PAGE_WIDTH / 2, 50, { align: "center" });

    doc.setFontSize(9);
    doc.text(`Periode: ${formatDate(filter.start_date)} — ...`, 14, 60);

    autoTable(doc, {
        startY: 70,  // mulai tabel di bawah header letterhead
        // ... rest
    });

    doc.save("...");
};
```

**Rekomendasi ukuran gambar source:**

| Tipe | Aspect ratio | Pixel dimension (300 DPI siap-cetak) | jsPDF size (mm) |
|------|--------------|--------------------------------------|------------------|
| Logo saja (square) | 1:1 | 600 × 600 px | 20 × 20 mm |
| Letterhead (lebar) | ~5:1 | 2250 × 450 px | 190 × 40 mm |
| Kop surat full | A4 width | 2480 × 600 px | 210 × 50 mm |

**Tips kalau pakai letterhead:**
1. **Buat di tools desain** (Canva/Figma/Photoshop) dengan aspect ratio yang konsisten — supaya tidak ke-stretch
2. **Export ke PNG dengan transparan bg** atau JPEG kalau bg putih
3. **Save di** `src/assets/letterhead.png`
4. **Hapus** kode `doc.text("PT TRISENA...")` dan `doc.text("Financial Report")` lama, karena info itu sudah ada di gambar letterhead
5. **Geser** `startY` di autoTable ke bawah letterhead (mis. 60-70mm)

**Catatan**: kalau letterhead-nya cuma berisi logo + nama perusahaan (tidak ada alamat), Anda tetap bisa pakai pattern A (logo terpisah + text) supaya alamat & tagline bisa di-edit dari code tanpa update gambar.

📍 Implementasi: [src/pages/FinancialReportPage.jsx](src/pages/FinancialReportPage.jsx) — function `handleExportPDF` & helper `loadImageAsDataUrl`.

---

## 11. State Machine — Transaction Workflow

Sales transaction punya **lifecycle** dengan status yang valid pindah hanya ke status tertentu. Pattern ini disebut **State Machine** (Finite State Machine / FSM) — standar di e-commerce, PO systems, order management.

### 11.1 Status flow

```
quotation → pre_order → processing → shipping → completed
                                              ↘
                                               cancelled (boleh dari mana saja kecuali completed)
```

### 11.2 Implementasi 2-layer (backend + frontend)

**Backend** ([SalesTransactionController::updateStatus](../../project-api-trs/app/Http/Controllers/SalesTransactionController.php)):
```php
$allowedTransitions = [
    'quotation'  => ['pre_order', 'cancelled'],
    'pre_order'  => ['processing', 'cancelled'],
    'processing' => ['shipping', 'cancelled'],
    'shipping'   => ['completed', 'cancelled'],
    'completed'  => [],  // terminal
    'cancelled'  => [],  // terminal
];

if (!in_array($newStatus, $allowedTransitions[$currentStatus])) {
    return errorResponse("Tidak bisa pindah dari $currentStatus ke $newStatus", 422);
}
```

**Frontend** ([src/utils/transactionStatus.js](src/utils/transactionStatus.js)):
```js
export const STATUS_TRANSITIONS = {
    quotation: ["pre_order", "cancelled"],
    pre_order: ["processing", "cancelled"],
    // ... mirror dengan backend
};
```

**KENAPA 2 layer (backend + frontend)?**

- **Backend** = source of truth & security. Tidak boleh trust frontend — user bisa kirim payload yang skip transisi.
- **Frontend** = UX. Tampilkan hanya tombol transisi yang valid (user friendly), DAN double-check sebelum kirim — UX jauh lebih baik daripada hanya tunggu backend reject.

Aturan transisi harus **mirror persis** di kedua tempat. Kalau frontend & backend tidak sinkron → bug subtle.

### 11.3 Edit Lock berdasarkan status

Transaksi yang sudah `pre_order` tidak boleh di-edit konten-nya (qty, price, dst). Cuma status yang bisa diubah.

Enforce di **2 tempat**:
- Backend: `SalesTransactionController::update()` reject 422 kalau `status !== 'quotation'`
- Frontend: tombol Edit di-disable + ditampilkan locked icon (UX, mencegah user kesal kena 422 saat submit)

### 11.4 Konsep penting

**Terminal state** — status yang tidak punya transisi keluar. Di kasus ini: `completed` & `cancelled`. Penting untuk UX:
- Tidak tampilkan tombol status update sama sekali
- Tampilkan badge "Transaksi sudah finalized"
- Skip tombol Edit (sudah locked sejak pre_order)

**Idempotency** — kalau user kirim `updateStatus(id, 'pre_order')` tapi status sudah pre_order, return success tanpa perubahan. Lebih ramah daripada error.

📍 Implementasi:
- Backend: [SalesTransactionController.php](../../project-api-trs/app/Http/Controllers/SalesTransactionController.php) — `updateStatus()` method
- Frontend constants: [src/utils/transactionStatus.js](src/utils/transactionStatus.js)
- Frontend badge: [src/components/transactions/StatusBadge.jsx](src/components/transactions/StatusBadge.jsx)
- Frontend workflow card: di TransactionDetailPage `StatusWorkflowCard`

---

## 12. Loading UX dengan Skeleton

Saat data lagi di-fetch, jangan biarkan layar kosong atau cuma teks "Loading...". Pakai **skeleton** — placeholder kotak abu-abu yang mimic struktur konten asli.

### 11.1 Kenapa Skeleton?

| Pendekatan | Pengalaman User |
|------------|-----------------|
| Layar kosong | "Apakah error?" — bingung |
| Spinner | "Tunggu..." — bosan, tidak ada konteks |
| Teks "Loading..." | Lebih baik tapi static |
| **Skeleton** | Hint struktur — user tahu apa yang akan muncul, terasa lebih cepat |

Riset UX: skeleton terasa **~30% lebih cepat** dibanding spinner walaupun durasinya sama (perceived performance).

### 11.2 Primitive `<Skeleton>`

```jsx
// src/components/ui/Skeleton.jsx
export function Skeleton({ className = "" }) {
    return (
        <div
            className={"bg-gray-200 rounded animate-pulse " + className}
            aria-hidden="true"
        />
    );
}
```

`animate-pulse` adalah **utility Tailwind built-in** — shimmer animation tanpa setup tambahan.

### 11.3 Compose Skeleton sesuai struktur konten

Pattern: di file page yang sama, bikin sub-component skeleton yang **mimic layout asli**.

```jsx
function DashboardSkeleton() {
    return (
        <div className="space-y-6">
            {/* 4 stat cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1,2,3,4].map(i => (
                    <div key={i} className="bg-white p-5 rounded-2xl ...">
                        <Skeleton className="h-3 w-24 mb-3" />
                        <Skeleton className="h-7 w-32" />
                    </div>
                ))}
            </div>
            {/* ... mimic semua row */}
        </div>
    );
}

// Di main component:
if (loading) return <DashboardSkeleton />;
```

📍 Contoh implementasi:
- [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx) — `DashboardSkeleton` (cards + chart + table)
- [src/pages/TransactionPage.jsx](src/pages/TransactionPage.jsx) — skeleton inline table rows
- [src/pages/TransactionDetailPage.jsx](src/pages/TransactionDetailPage.jsx) — `DetailSkeleton`
- [src/pages/TransactionEditPage.jsx](src/pages/TransactionEditPage.jsx) — `TransactionFormSkeleton`

### 11.4 Tips

- **Match ukuran**: Skeleton `h-4 w-32` untuk teks pendek, `h-7 w-32` untuk angka besar. Sesuaikan dengan content nyata.
- **Match jumlah**: kalau tabel akan tampilkan 10 row, skeleton 5 row saja cukup (user sudah dapat "feel" tabel).
- **Pakai `[1,2,3].map()`** untuk render skeleton berulang.
- **`aria-hidden="true"`** supaya screen reader skip — skeleton tidak meaningful untuk assistive tech.
- **JANGAN over-engineer**: skeleton tidak perlu 100% pixel-perfect mimic. Cukup "near-enough" supaya user dapat hint struktur.

### 11.5 Kapan TIDAK pakai Skeleton

- Loading state yang sangat singkat (<200ms) — flash skeleton lebih distracting daripada teks. Pakai loading text/spinner saja.
- Refresh data parsial (mis. refetch saat filter berubah) — pakai badge "Updating..." di header, jangan reset seluruh tampilan. Contoh: [DashboardPage filter](src/pages/DashboardPage.jsx).

---

## 13. Security & Permission

Defense-in-depth: protect dari berbagai layer supaya tidak bergantung satu titik.

### 13.1 Role-Based Access Control (RBAC)

User punya field `role` (`owner` | `finance`). Akses fitur berbeda per role.

**Permission matrix (project ini):**

| Fitur | Owner | Finance |
|-------|:-----:|:-------:|
| Dashboard, Analytics, Financial Report | ✅ | ✅ |
| CRUD Customer (kecuali delete) | ✅ | ✅ |
| Delete Customer | ✅ | ❌ |
| CRUD Transaction (kecuali delete) | ✅ | ✅ |
| Delete Transaction | ✅ | ❌ |
| Master Product/ProductType/Ekspedisi VIEW | ✅ | ✅ |
| Master Create/Edit/Delete | ✅ | ❌ |
| User Management | ✅ | ❌ |
| Activity Log | ✅ | ❌ |
| Print Invoice (Customer + Finance) | ✅ | ✅ |
| Profile self-service (change own password) | ✅ | ✅ |

### 13.2 Defense in Depth — 3 Layer

```
┌─ UI Layer ──────────────────────────────┐
│  Tombol disembunyikan jika role tidak    │
│  punya akses (UX clean, tidak ada button │
│  yang tidak bisa dipakai)                │
└──────────────────┬──────────────────────┘
                   ↓
┌─ Routing Layer ─────────────────────────┐
│  ProtectedRoute cek role sebelum render  │
│  page (cegah direct URL access via       │
│  address bar)                            │
└──────────────────┬──────────────────────┘
                   ↓
┌─ Backend Layer (authoritative) ─────────┐
│  Middleware role:owner reject 403 kalau  │
│  request dengan token finance            │
└─────────────────────────────────────────┘
```

Layer 1 & 2 **bisa di-bypass** via DevTools / direct API call dengan Postman. **Backend yang authoritative** — security paling kritis di sana. Frontend layer untuk UX cleanness.

### 13.3 Implementation Pattern

**Frontend helper** ([src/utils/auth.js](src/utils/auth.js)):
```js
export const isOwner = () => getCurrentUser()?.role === "owner";
export const canDelete = () => isOwner();
export const canManageMaster = () => isOwner();
```

**Conditional UI:**
```jsx
import { canDelete } from "../utils/auth";

{canDelete() && (
    <button onClick={handleDelete}>Delete</button>
)}
```

**Route guard** ([src/routes/ProtectedRoute.jsx](src/routes/ProtectedRoute.jsx)):
```jsx
<Route path="users" element={
    <ProtectedRoute requireRole="owner">
        <UserPage />
    </ProtectedRoute>
} />
```
Kalau finance akses URL `/dashboard/users`, auto-redirect ke `/dashboard`.

**Backend** (`routes/api.php`):
```php
Route::middleware(['auth:sanctum', 'role:owner'])->group(function () {
    Route::get('/users', ...);
    Route::delete('/customers/{id}', ...);
});
```

### 13.4 Sensitive Actions: Verify Current Password

Untuk operasi kritis (mis. ganti password), backend re-verify identitas walaupun user sudah authenticated:

```php
// ProfileController::changePassword
if (!Hash::check($request->current_password, $user->password)) {
    return $this->errorResponse('Password lama tidak sesuai.', null, 422);
}
$user->update(['password' => Hash::make($request->password)]);
```

**Why:** Cegah account takeover kalau session/token bocor. Attacker harus tahu password lama untuk ganti → significantly harder.

📍 Implementasi: backend [ProfileController.php](../../project-api-trs/app/Http/Controllers/ProfileController.php), frontend [ProfilePage.jsx](src/pages/ProfilePage.jsx)

---

## 14. Search + Filter + Pagination Pattern

Pattern reusable untuk list page yang punya banyak data.

### 14.1 Dual State Form (Input vs Active Filter)

Pisah state untuk **input form** dan **active filter** yang sedang diterapkan:

```jsx
const [filterForm, setFilterForm] = useState({
    search: "", start_date: "", end_date: ""
});
const [activeFilter, setActiveFilter] = useState({
    search: "", start_date: "", end_date: ""
});
const [page, setPage] = useState(1);

// Refetch hanya saat activeFilter atau page berubah —
// BUKAN saat filterForm berubah (user lagi ngetik)
useEffect(() => {
    fetchData();
}, [activeFilter, page]);

const handleApply = () => {
    setActiveFilter(filterForm); // commit form ke active
    setPage(1);                  // reset page ke 1
};
```

**Why split state?** Kalau setiap keystroke trigger fetch, backend di-hit berkali-kali per huruf (boros bandwidth, lambat). Dengan split, user kontrol kapan submit via tombol Apply — UX & performance dapat sama-sama bagus.

Plus indicator "Filter aktif: search='X'" baca dari `activeFilter` (yang sedang ditampilkan), bukan `filterForm` (yang masih draft) — supaya jelas mana yang dipakai vs yang lagi diedit.

### 14.2 Pagination Component Reusable

Backend Laravel `paginate(10)` return:
```json
{
    "data": [...],
    "pagination": {
        "current_page": 1,
        "last_page": 5,
        "per_page": 10,
        "total": 47
    }
}
```

**Frontend Pagination component** ([src/components/ui/Pagination.jsx](src/components/ui/Pagination.jsx)):
```jsx
<Pagination
    pagination={pagination}
    onPageChange={setPage}
/>
```

Auto-hide kalau cuma 1 page. Display "Menampilkan 1-10 dari 47" + Prev/Next button.

### 14.3 Strip Empty Params

Supaya tidak kirim `?search=&start_date=` (URL kotor):
```js
const params = { page };
if (activeFilter.search) params.search = activeFilter.search;
if (activeFilter.start_date) params.start_date = activeFilter.start_date;
if (activeFilter.end_date) params.end_date = activeFilter.end_date;

await getTransactions(params);
```

Kebiasaan baik — bersih di Network tab, axios tidak generate query string dengan key kosong.

📍 Contoh implementasi:
- [src/pages/TransactionPage.jsx](src/pages/TransactionPage.jsx) — full filter (search + date + pagination)
- [src/pages/HistoryPage.jsx](src/pages/HistoryPage.jsx) — sama + filter status (Semua/Completed/Cancelled)
- [src/pages/CustomerPage.jsx](src/pages/CustomerPage.jsx) — search saja

---

## 15. Audit Trail dengan Spatie Activity Log

Catat siapa, kapan, ubah apa di setiap model — untuk audit & compliance.

### 15.1 Setup

Backend (Laravel + Spatie):
```bash
composer require spatie/laravel-activitylog
php artisan vendor:publish --provider="Spatie\Activitylog\ActivitylogServiceProvider" --tag="activitylog-migrations"
php artisan migrate
```

Otomatis bikin table `activity_log` dengan kolom:
- `subject_type` + `subject_id` (polymorphic) — record yang berubah
- `causer_type` + `causer_id` (polymorphic) — user yang melakukan
- `event` — `created` / `updated` / `deleted`
- `properties` (JSON) — `{ old: {...}, attributes: {...} }` untuk diff

### 15.2 Trait pada Model

```php
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class Customer extends Model {
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['name', 'phone', 'email', 'address'])
            ->logOnlyDirty()         // hanya field yang berubah
            ->useLogName('customer')   // kategori log untuk filter
            ->dontSubmitEmptyLogs();   // skip kalau tidak ada perubahan
    }
}
```

Sekarang setiap `Customer::create()`, `update()`, `delete()` **otomatis** catat ke `activity_log`. **ZERO line tambahan** di controller — pure observer pattern di belakang layar.

### 15.3 Display Diff di Frontend

Properties JSON contoh untuk update:
```json
{
    "old": { "selling_price": 24000000 },
    "attributes": { "selling_price": 25000000 }
}
```

Render sebagai readable diff:
```jsx
const diff = Object.keys(newVals).map((field) => ({
    field,
    oldValue: oldVals[field],
    newValue: newVals[field],
}));
// → "selling_price: Rp 24.000.000 → Rp 25.000.000"
```

📍 Implementasi:
- Backend trait: lihat 6 model yang punya `use LogsActivity` (User, Customer, Product, ProductType, SalesTransaction, Expedition)
- Frontend: [src/pages/ActivityLogPage.jsx](src/pages/ActivityLogPage.jsx) — `LogRow` component handle render diff + price field auto-format Rupiah

### 15.4 Access Control

Audit log = sensitive. Owner-only di **semua 3 layer**:
- Backend route: `Route::get('/activity-logs', ...)` di dalam `role:owner` middleware
- Frontend route: `<ProtectedRoute requireRole="owner">`
- Sidebar menu: hidden untuk finance (`roles: ["owner"]`)

---

## 16. DB Evolution & Migration Pattern

Kumpulan teknik migration yang dipakai project ini. Berguna saat schema berubah seiring fitur baru.

### 16.1 Replacing String Column dengan FK

Saat awal, kolom `expedition` di `sales_transactions` adalah string hardcoded (`"JNT"`, `"JNE"`, `"SiCepat"`). Saat introduce master ekspedisi, replace dengan FK.

**Pattern (2 migration separate):**
```php
// Migration 1: create master table
Schema::create('expeditions', function (Blueprint $table) {
    $table->id();
    $table->string('name')->unique();
    // dst
    $table->timestamps();
});

// Migration 2: add FK kolom baru + drop kolom string lama
Schema::table('sales_transactions', function (Blueprint $table) {
    $table->foreignId('expedition_id')->nullable()
        ->after('expedition')
        ->constrained('expeditions')
        ->restrictOnDelete();
});

// Pisahkan ke Schema::table block kedua — tidak bisa add + drop dalam 1 closure
Schema::table('sales_transactions', function (Blueprint $table) {
    $table->dropColumn('expedition');
});
```

**Note:** Untuk project ini data lama dianggap dummy testing (sebelum production). Kalau data sudah real, butuh data migration step di antara — set `expedition_id` lookup by `expedition` string name, baru drop kolom lama.

### 16.2 Cascade vs Restrict on Delete

| Strategy | Behavior | Kapan dipakai |
|----------|----------|---------------|
| `cascadeOnDelete()` | Parent dihapus → child auto-deleted | Technical relations — child tidak punya makna tanpa parent. Mis. `transaction_costs.sales_transaction_id` |
| `restrictOnDelete()` | Parent tidak boleh dihapus kalau ada child | Master data berdampak akuntansi. Mis. `sales_transactions.customer_id`, `sales_transactions.expedition_id` |

**Restrict reasoning:** Owner harus secara sadar disable (`is_active = false`) atau migrasi data sebelum hapus master.

### 16.3 `is_active` Flag vs Soft Delete

Untuk Expedition, pakai `is_active` boolean (bukan SoftDelete dengan `deleted_at`).

```php
$table->boolean('is_active')->default(true);
```

Query dropdown:
```php
Expedition::where('is_active', true)->orderBy('name')->get();
```

**Why bukan Soft Delete?**
- Soft delete sembunyikan record dari SEMUA query default (perlu global scope kalau mau lihat)
- `is_active` flag transparan — record tetap muncul di list page (dengan badge Nonaktif), cuma di-filter di dropdown

**Trade-off:** kalau butuh "trash bin" feature dengan restore, SoftDelete lebih cocok. Untuk PT TRS scale, `is_active` cukup.

### 16.4 DB Indexing Strategy

Index = struktur B-tree tambahan untuk lookup cepat. Trade-off: read cepat, write sedikit slower, storage cost.

**Rule of thumb:**
- **FK columns**: auto-indexed by Laravel `foreignId()`
- **Non-FK columns** yang sering muncul di WHERE/ORDER BY → add index manual

```php
Schema::table('sales_transactions', function ($table) {
    $table->index('transaction_date', 'idx_transactions_date');
    $table->index('status', 'idx_transactions_status');
});
```

**Anti-pattern:** index semua kolom. Wasteful — index yang tidak pernah dipakai = pure overhead (write penalty + storage tanpa benefit).

📍 Implementasi: [backend migration index file](../../project-api-trs/database/migrations/2026_05_23_120000_add_indexes_for_performance.php)

📊 Untuk ERD lengkap & per-table breakdown, lihat **[Backend ERD.md](../../project-api-trs/ERD.md)**.

---

## 17. Glossary Istilah Teknis

| Istilah | Arti |
|---------|------|
| **SPA** | Single Page Application — semua halaman dirender di browser, tidak reload full page. |
| **JSX** | JavaScript XML — syntax mirip HTML di dalam JS. Di-compile oleh Vite jadi `React.createElement(...)`. |
| **Component** | Fungsi yang return JSX. Bisa di-compose (komponen besar pakai komponen kecil). |
| **Props** | Input ke komponen, dikirim sebagai atribut JSX. |
| **State** | Data internal komponen yang bisa berubah dan memicu re-render. |
| **Hook** | Fungsi React diawali `use` (useState, useEffect, useMemo) — hanya boleh dipanggil di body komponen. |
| **Re-render** | Komponen di-render ulang. Terjadi saat state berubah atau parent re-render. |
| **Mount / Unmount** | Saat komponen pertama muncul di DOM (mount) / dihapus (unmount). |
| **useEffect** | Hook untuk side effect (fetch, subscribe). |
| **Side effect** | Operasi yang mempengaruhi luar komponen (API call, manipulasi DOM, dll). |
| **Destructuring** | Syntax `const { a, b } = obj` untuk ambil property. |
| **Spread operator** | `{...obj}` — copy isi object. Dipakai di form: `setForm({...form, qty: newQty})`. |
| **Promise** | Object yang merepresentasikan operasi async yang belum/sudah selesai. |
| **async / await** | Syntax untuk handle Promise dengan style sync. |
| **Optional chaining** | `obj?.prop?.nested` — return undefined kalau jalur null/undefined. |
| **Nullish coalescing** | `value ?? default` — return default kalau value null/undefined. |
| **Interceptor** | Function yang otomatis dipanggil sebelum request / setelah response (axios). |
| **Outlet** | Placeholder di layout untuk render child route. |
| **Sanctum** | Library Laravel untuk authentication via token. |

---

## Cara Memakai Dokumen Ini

1. **Pertama kali baca** → urut dari Section 1 sampai 8 untuk dapat big picture.
2. **Saat ngoding fitur baru** → buka section yang relevan (mis. mau bikin chart? buka Section 8).
3. **Saat sidang** → buka file yang ditanya dosen, sambil rujuk balik ke section yang menjelaskan polanya di sini.

Setiap saya tambah fitur baru, dokumen ini juga di-update. Kalau ada konsep baru yang belum tercatat, kabari saya — saya tambahkan.
