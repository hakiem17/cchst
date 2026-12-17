# Command Center Kabupaten Hulu Sungai Tengah

Portal dan dashboard pemantauan **Tujuh Program Kerja Prioritas Pemerintah Kabupaten Hulu Sungai Tengah**, dibangun dengan **Next.js (App Router, TypeScript, Tailwind CSS)**, **Three.js** (landing 3D), dan **Leaflet** (peta spasial).

> Next.js di proyek ini adalah versi dengan perubahan API. Sebelum menulis kode Next.js, baca panduan yang sesuai di `node_modules/next/dist/docs/` (lihat `AGENTS.md`).

## Menjalankan Secara Lokal

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm typecheck    # pemeriksaan tipe
pnpm lint         # ESLint
pnpm build        # build produksi
```

| Alamat | Isi |
|---|---|
| `/` | Landing page 3D (animasi otomatis, kontrol Jeda/Loop) |
| `/dashboard?tab=tab1…tab7` | Dashboard per program: capaian, sebaran 11 kecamatan, mode pratinjau simulasi |
| `/dashboard/[slug]` | Rincian program, OPD pengampu, tabel indikator |
| `/login` | Gerbang SSO pegawai (UI siap integrasi OIDC; belum mengautentikasi) |

## API

| Endpoint | Fungsi |
|---|---|
| `GET /api/programs` | 7 program, ringkasan, 11 kecamatan, ringkasan BSPS dan CKG |
| `GET /api/bsps?live=1` | 317 titik BSPS. `live=1` menarik data terbaru dari `pkp.go.id`: marker PKP hanya berisi id + koordinat, jadi progres dipulihkan lewat filter `progres_fisik` (0/30/100) dan kecamatan unit baru lewat `kecamatan_id`, lalu digabung dengan snapshot. Respons memuat `diff` (baru/hilang/bergeser). Otomatis kembali ke snapshot lokal bila PKP tidak terjangkau |
| `GET /api/bsps/{id}` | Detail satu titik dari PKP: alamat, desa, progres, dan foto per tahap. Nama, NIK, dan KK **sudah disamarkan oleh PKP**; jangan dibuka kembali |
| `GET /api/health` | Status layanan dan apakah SSO sudah dikonfigurasi |

## Struktur

```text
├── public/
│   ├── brand/hst-emblem.svg            # Placeholder lambang (ganti dengan logo resmi)
│   └── data/
│       ├── bsps-hst-2026.geojson       # Snapshot 317 titik BSPS (diunduh dari panel)
│       ├── hst-kecamatan.geojson       # Batas 11 kecamatan (dari Bidang Data dan Statistik)
│       └── hst-desa.geojson            # Batas 169 desa/kelurahan
├── src/
│   ├── config/site.ts                  # Nama, instansi, logo, tautan Dashboard & SSO
│   ├── data/
│   │   ├── programs.ts                 # Sumber data tunggal 7 program (capaian, target, OPD, indikator)
│   │   ├── kecamatan.ts                # 11 kecamatan & 169 desa/kelurahan
│   │   ├── kesehatan-ckg.ts            # Data CKG per Puskesmas (Dinkes)
│   │   ├── bsps-summary.ts             # BSPS, aman untuk klien: tipe, snapshot ringkasan, pengurai & pembangun bundel
│   │   ├── bsps-rumah.ts               # BSPS, hanya server: bundel penuh dari bsps-hst-2026.json
│   │   ├── bsps-hst-2026.json          # GeoJSON mentah BSPS dari PKP
│   │   ├── bsps-detail.ts              # Normalisasi detail titik dari PKP (hanya foto dari storage.pkp.go.id)
│   │   └── hst-boundaries.ts           # Tipe batas wilayah, HST_BOUNDS, pencari kecamatan/desa dari koordinat
│   ├── app/                            # Halaman dan route handler (lihat tabel di atas)
│   └── components/
│       ├── landing/                    # HeroScene3D, ProgramSection, DashboardCta
│       ├── dashboard/                  # DashboardClient, BspsRumahPanel, BspsMapCanvas, BspsUnitPanel, KesehatanCkgPanel, ProgressRing
│       ├── auth/                       # SsoLoginForm
│       └── …                           # AppHeader, BrandMark, ThemeToggle, ProgramProgress, SiteFooter
├── scripts/build-hst-boundaries.py     # Membangun hst-*.geojson dari berkas Diskominfo
├── docs/prototype/                     # Prototipe HTML statis awal (arsip, tidak dipakai aplikasi)
└── .env.example                        # Templat variabel lingkungan SSO & API OPD
```

## Peta BSPS

- Peta Leaflet terkunci di sekitar Kab. HST (`HST_BOUNDS`): tidak bisa digeser atau di-zoom-out keluar wilayah.
- Tombol **Kec.** dan **Desa** menampilkan batas resmi; hover menampilkan jumlah titik.
- Klik titik membuka **panel detail** (data PKP + foto per tahap).
- Titik diperiksa terhadap batas resmi. Yang berada di luar HST, berbeda kecamatan dengan catatan PKP, atau berlatitude positif ditandai cincin putih dan diberi peringatan di panel.

## Memperbarui Data

1. **Capaian & judul program** (mis. Program 7): edit `src/data/programs.ts`. Isi `capaian: 57.6` atau biarkan `null` agar tampil "Belum diisi". Perubahan tercermin di adegan 3D, landing, dashboard, detail, dan `/api/programs`.
2. **Data BSPS**: ganti `src/data/bsps-hst-2026.json` dan `public/data/bsps-hst-2026.geojson` dengan unduhan terbaru, lalu perbarui snapshot `BSPS_SUMMARY`, `BSPS_PER_KECAMATAN`, dan `BSPS_FLAGGED_UNITS` di `src/data/bsps-summary.ts`. Saat `pnpm dev`, server mencetak peringatan `[bsps] Snapshot … berbeda` bila snapshot tidak cocok dengan GeoJSON.
3. **Batas wilayah**: jalankan skrip dengan folder berkas Diskominfo.

   ```bash
   python3 scripts/build-hst-boundaries.py "<folder-geospasial>" public/data src/data/kecamatan.ts
   ```

   Kecamatan dicocokkan lewat nama (kode di `map.json` berbeda dari kode di app). Bila batas luar berubah, perbarui `HST_BOUNDS` di `src/data/hst-boundaries.ts`.
4. **Logo resmi**: ganti `public/brand/hst-emblem.svg` dan perbarui `src/components/BrandMark.tsx`.
5. **SSO / Dashboard eksternal**: salin `.env.example` menjadi `.env.local`, lalu isi `NEXT_PUBLIC_SSO_LOGIN_URL`, `SSO_OIDC_ISSUER`, `SSO_OIDC_CLIENT_ID`, atau `NEXT_PUBLIC_DASHBOARD_URL`.

## Catatan

- `public/` dapat diunduh siapa saja. Dashboard dan API **belum dilindungi login**; pertimbangkan itu sebelum dibuka untuk umum, terutama `GET /api/bsps/{id}` yang meneruskan alamat dan foto rumah penerima dari PKP.
- Server foto PKP (`storage.pkp.go.id`) kadang membatasi laju (HTTP 503). Panel menampilkan keterangan "Foto belum dapat dimuat" dan pulih sendiri.
