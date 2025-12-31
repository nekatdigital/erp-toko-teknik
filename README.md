# ERP Toko Alat Teknik - MVP System

Sistem ERP sederhana untuk toko alat teknik dengan fitur pencarian produk yang cepat, manajemen inventory (offline & online), dan dual transaction system (bayar tunai & kredit).

## 🎯 Fitur Utama

### 1. **Kasir / Point of Sale (POS)**
- ✅ Pencarian produk real-time (search by SKU, nama produk)
- ✅ Keyboard shortcuts (F2 untuk fokus ke search, arrow keys untuk navigasi)
- ✅ Shopping cart dengan quantity adjustment
- ✅ Informasi stock real-time (offline & online)
- ✅ Low stock warnings
- ✅ Dual checkout mode:
  - **Bayar Tunai**: Generate nota (invoice) dengan status PAID
  - **Kredit**: Generate surat jalan (delivery note), billing bulanan
- ✅ Customer credit limit validation

### 2. **Inventory Management**
- ✅ Dashboard dengan list semua produk
- ✅ Alert untuk produk dengan stock menipis
- ✅ Stock adjustment (tambah/kurang stock manual)
- ✅ Stock transfer antara offline & online
- ✅ Movement history tracking

### 3. **Database Schema**
- ✅ PostgreSQL dengan full-text search
- ✅ Hierarchical product categories
- ✅ Separate stock tracking (offline vs online)
- ✅ Transaction types (SALE_CASH,SALE_CREDIT)
- ✅ Delivery notes untuk credit sales
- ✅ Invoice generation untuk monthly billing

## 🛠 Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Vanilla CSS (Dark Mode, Glassmorphism)
- **Backend**: Supabase (PostgreSQL + Real-time)
- **Routing**: React Router v6
- **Date Handling**: date-fns
- **Charts** (future): Recharts

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- Supabase account

### Setup Steps

1. **Clone/Navigate to project**
   ```bash
   cd C:\Users\Admin\.gemini\antigravity\scratch\erp-toko-teknik
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup Supabase**
   - Create a new Supabase project at https://supabase.com
   - Go to Project Settings → API
   - Copy your project URL and anon public key
   - Run the migration file in SQL Editor:
     ```
     supabase/migrations/001_initial_schema.sql
     ```

4. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your_supabase_url_here
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
   ```

5. **Run development server**
   ```bash
   npm run dev
   ```

   Open http://localhost:3000 in your browser

## 📁 Project Structure

```
erp-toko-teknik/
├── src/
│   ├── components/       # Reusable UI components
│   │   └── ProductSearch.tsx
│   ├── pages/           # Page components
│   │   ├── CashierPOS.tsx
│   │   └── InventoryDashboard.tsx
│   ├── services/        # Business logic layer
│   │   ├── product.service.ts
│   │   ├── inventory.service.ts
│   │   ├── transaction.service.ts
│   │   └── billing.service.ts
│   ├── config/          # Configuration
│   │   └── supabase.ts
│   ├── types/           # TypeScript types
│   │   └── index.ts
│   ├── App.tsx          # Main app component
│   ├── main.tsx         # Entry point
│   └── index.css        # Global styles
├── supabase/
│   └── migrations/      # Database migrations
│       └── 001_initial_schema.sql
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 💡 Usage Guide

### Kasir / POS Flow

1. **Select Customer**
   - Choose customer from dropdown
   - System akan detect payment type (CASH/CREDIT)

2. **Add Products**
   - Tekan F2 atau klik search box
   - Ketik SKU atau nama produk
   - Gunakan arrow keys untuk navigasi
   - Tekan Enter atau klik untuk tambah ke cart

3. **Adjust Quantity**
   - Gunakan +/- buttons atau ketik langsung
   - System akan validate stock availability

4. **Checkout**
   - **Cash Customer**: Klik "BAYAR TUNAI" → Generate nota langsung
   - **Credit Customer**: Klik "BUAT SURAT JALAN" → Generate delivery note

### Inventory Management

1. **View Stock Status**
   - Lihat semua produk dengan stock offline & online
   - Alert merah untuk stock habis
   - Alert warning untuk stock menipis

2. **Adjust Stock**
   - Klik "Kelola Stok" pada produk
   - Input jumlah (+ untuk tambah, - untuk kurang)
   - Klik "Adjust"

3. **Transfer Stock**
   - Pilih direction (Toko → Online atau sebaliknya)
   - Input jumlah transfer
   - Klik "Transfer"

## 🎨 Design Features

- **Modern Dark Mode**: Premium dark theme dengan HSL color system
- **Smooth Animations**: Fade-in, hover effects, transitions
- **Responsive**: Works on desktop and tablet
- **Keyboard Shortcuts**: F2 for search focus, arrow keys navigation
- **Real-time Updates**: Stock updates langsung terlihat
- **Visual Feedback**: Success banners, error alerts, loading states

## 🔒 Security Notes

⚠️ **IMPORTANT untuk Production:**

1. Enable Row Level Security (RLS) di Supabase
2. Setup authentication (Supabase Auth)
3. Tambahkan user roles (kasir, owner, admin)
4. Protect API keys (jangan commit .env file)
5. Implementasi audit logging

## 🚀 Future Enhancements

- [ ] Authentication & multi-user roles
- [ ] Print invoice & delivery note (PDF generation)
- [ ] Reporting & analytics dashboard
- [ ] Barcode scanner integration
- [ ] WhatsApp notification untuk credit customers
- [ ] Mobile app (React Native)
- [ ] Backup & restore system
- [ ] Integration dengan toko online API

## 📝 Database Seeding

Sample data sudah termasuk di migration file:
- 4 categories (Alat Listrik, Plambing, Mekanik, Cat)
- 2 customers (Pelanggan Umum - CASH, PT Konstruksi Jaya - CREDIT)

Untuk menambah produk, gunakan SQL atau buat UI admin di masa depan.

## 🐛 Troubleshooting

**Error: Missing Supabase environment variables**
- Pastikan file `.env` sudah dibuat dan berisi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY

**Error: Cannot find module**
- Run `npm install` untuk install dependencies

**Database connection error**
- Check Supabase project status
- Verify URL dan API key di .env
- Pastikan migration sudah di-run

**Search tidak muncul hasil**
- Pastikan ada data products di database
- Check product `is_active = true`
- Check browser console untuk error messages

## 📧 Support

Untuk pertanyaan dan issue, silakan buat ticket atau hubungi tim development.

---

**Built with ❤️ for Toko Alat Teknik**
