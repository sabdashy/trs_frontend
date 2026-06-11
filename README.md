# PT TRS Finance System — Dashboard Frontend

Dashboard React untuk sistem informasi keuangan **PT Trisena Rekainova Sinergi**. Bagian dari project skripsi: frontend tester yang consume REST API backend untuk pencatatan transaksi finance + dashboard.

Backend (Laravel) ada di repo terpisah → [`project-api-trs`](../project-api-trs).

> 💡 **Sebelum menjalankan frontend, pastikan backend sudah jalan** di `http://127.0.0.1:8000`.

---

## 🧱 Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Framework | React 19 |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Routing | react-router-dom v7 |
| HTTP Client | axios |
| Charts | Recharts |
| PDF Generation | jspdf + jspdf-autotable |
| State | useState/useEffect (no global state library) |

---

## 📋 Prerequisites

- **Node.js 18+**
- **npm 9+** (atau pnpm/yarn)
- Backend `project-api-trs` running di port 8000 (untuk fetch API)

---

## 🚀 Quick Setup

### 1. Clone repository

```bash
git clone <url-repo> project-frontend-trs
cd project-frontend-trs
```

### 2. Install dependencies

```bash
npm install
```

### 3. Konfigurasi API base URL (opsional)

Default sudah set ke `http://127.0.0.1:8000/api`. Kalau backend Anda di port/host lain, edit:

**File:** `src/api/axios.js`
```js
const api = axios.create({
    baseURL: "http://127.0.0.1:8000/api",
    // ...
});
```

### 4. Run development server

```bash
npm run dev
```

Frontend running di: **http://localhost:5173**

---

## 🔐 Default Credentials (untuk testing)

Login pakai user yang sudah di-register via backend. Default suggested:

| Role | Email | Password |
|------|-------|----------|
| Owner | `owner@trs.local` | `password123` |
| Finance | `finance@trs.local` | `password123` |

> Belum punya? Register via backend (lihat [README backend](../project-api-trs/README.md)).

---

## 🌟 Key Features

### Untuk semua user (Owner & Finance)
- 📊 **Dashboard** — total cards, periodic snapshot (week/month/year), monthly sales/profit chart, top products + filter rentang tanggal
- 💰 **Transactions** — CRUD lengkap dengan workflow status (quotation → completed)
- 📦 **Customer master** — CRUD dengan search
- 📋 **Riwayat** — filter by status, print Customer/Finance Invoice (PDF dengan kop)
- 📈 **Financial Report** — laporan periode dengan export PDF
- 👁️ **View Master** — Product, ProductType, Ekspedisi (read-only untuk finance)
- 👤 **Profile** — update info & change password sendiri

### Owner only
- 👥 **User Management**
- ✏️ **Master CRUD** — Product, ProductType, Ekspedisi (create/edit/delete)
- 🗑️ **Delete** — semua entity (Customer, Transaction, dll)
- 🛡️ **Activity Log** — audit trail (siapa, kapan, ubah apa)

---

## 📂 Folder Structure

```
project-frontend-trs/
├── public/
├── src/
│   ├── api/
│   │   └── axios.js                 ← HTTP client + interceptors (auth token, 401 handler)
│   ├── assets/
│   │   ├── logo.png                 ← logo PT TRS untuk sidebar & PDF
│   │   └── letterHead.png           ← deprecated, sudah replace dengan logo + text
│   ├── components/
│   │   ├── products/                ← ProductForm (shared Create/Edit)
│   │   ├── transactions/            ← CostRow, StatusBadge
│   │   └── ui/                      ← Skeleton, Pagination, ToastProvider, ConfirmProvider, InputError
│   ├── layouts/
│   │   └── DashboardLayout.jsx      ← sidebar + navbar wrapper
│   ├── pages/                       ← 1 file = 1 halaman (~25 pages)
│   ├── routes/
│   │   └── ProtectedRoute.jsx       ← auth & role guard
│   ├── services/                    ← API calls per resource (axios wrapper)
│   ├── utils/
│   │   ├── auth.js                  ← getCurrentUser, isOwner, canDelete, canManageMaster
│   │   ├── format.js                ← formatRupiah, formatDate, todayISO
│   │   ├── transactionStatus.js     ← STATUSES, transitions, badge classes
│   │   ├── transactionCosts.js      ← COST_TYPE_RULES, MAX_COSTS
│   │   ├── transactionMetrics.js    ← calcMargin
│   │   ├── pdfHelpers.js            ← renderPdfHeader, COMPANY info, brand colors
│   │   ├── invoiceGenerator.js      ← generateCustomerInvoice, generateFinanceInvoice
│   │   └── loadImage.js             ← gambar URL → data URL untuk jsPDF
│   ├── App.jsx                      ← semua route + providers (Toast, Confirm, Router)
│   ├── main.jsx                     ← entry point
│   └── index.css                    ← Tailwind import
├── CARA_BACA_CODE.md                ← panduan baca code untuk skripsi
├── package.json
└── vite.config.js
```

---

## 🗺️ Route Map

| Path | Page | Akses |
|------|------|-------|
| `/` | Login | Public |
| `/dashboard` | Dashboard summary | Login |
| `/dashboard/transactions` | List active transactions | Login |
| `/dashboard/transactions/create` | Create transaction | Login |
| `/dashboard/transactions/edit/:id` | Edit (only if status=quotation) | Login |
| `/dashboard/transactions/:id` | Detail + workflow | Login |
| `/dashboard/history` | Completed/cancelled + Invoice | Login |
| `/dashboard/financial-report` | Laporan keuangan + Export PDF | Login |
| `/dashboard/customers` | Customer master | Login |
| `/dashboard/customers/{create,edit/:id}` | CRUD customer | Login |
| `/dashboard/products` | Product list | Login |
| `/dashboard/products/{create,edit/:id}` | Product CRUD | **Owner** |
| `/dashboard/product-types` | ProductType list | Login |
| `/dashboard/product-types/{create,edit/:id}` | ProductType CRUD | **Owner** |
| `/dashboard/expeditions` | Ekspedisi list | Login |
| `/dashboard/expeditions/{create,edit/:id}` | Ekspedisi CRUD | **Owner** |
| `/dashboard/users/...` | User management | **Owner** |
| `/dashboard/activity-log` | Audit trail | **Owner** |
| `/dashboard/profile` | My profile | Login |

---

## 🎨 UI Conventions

- **Brand colors**: hijau (`green-600`) untuk accent positif/CTA invoice, gray-900 untuk button utama, red-600 untuk destructive action
- **Card style**: `rounded-2xl shadow-sm border border-gray-100 bg-white`
- **Form input focus ring**: `focus:ring-2 focus:ring-black`
- **Loading state**: skeleton mimic struktur konten (lihat `components/ui/Skeleton.jsx`)
- **Notification**: toast pop-up kanan atas (`useToast()` dari `components/ui/ToastProvider`)
- **Confirm action**: modal Promise-based (`useConfirm()` dari `components/ui/ConfirmProvider`)

---

## 📖 Dokumentasi Tambahan

📄 **[CARA_BACA_CODE.md](./CARA_BACA_CODE.md)** — panduan lengkap untuk memahami arsitektur, pattern, dan konsep React/Tailwind/Recharts yang dipakai di project ini. Wajib dibaca sebelum modify code.

---

## 🛠️ Available Scripts

```bash
npm run dev       # development mode (Vite, HMR, port 5173)
npm run build     # production build → dist/
npm run preview   # preview production build
npm run lint      # ESLint check
```

---

## 🐛 Known Issues / Future Work

- [ ] Pagination UI baru di TransactionPage, HistoryPage, CustomerPage — belum di list page lain (Product, ProductType, User, Ekspedisi)
- [ ] Search bar baru di Transaction/History/Customer/Ekspedisi — belum di Product, ProductType, User
- [ ] Export Excel transaksi (xlsx library) — pernah dipertimbangkan
- [ ] Print Quotation document (saat status quotation) — di-defer per keputusan user
- [ ] Skeleton loader baru di sebagian page — belum konsisten di semua

---

## 📄 License

Project akademik (skripsi). Internal PT Trisena Rekainova Sinergi.
