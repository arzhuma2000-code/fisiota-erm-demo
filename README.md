# Panduan Hosting Aplikasi ERM FISIOTA

Aplikasi ini adalah **Static Web App**, artinya bisa di-hosting secara GRATIS di layanan seperti GitHub Pages atau Netlify.

## Langkah 1: Persiapan Konfigurasi

1.  Buka file `config.js` di folder ini.
2.  Isi `LICENSE_API_URL` dengan URL Google Apps Script Web App Anda (yang diakhiri dengan `/exec`).
3.  Isi `DEFAULT_SCRIPT_URL` dengan URL Google Sheet database Anda.
4.  Simpan file.

## Langkah 2: Hosting di GitHub Pages (Gratis)

1.  **Buat Repository Baru** di GitHub (misal: `erm-fisiota`).
2.  **Upload Semua File** dari folder ini ke repository tersebut.
    *   Pastikan `index.html`, `app.js`, `config.js`, `style.css`, dll semuanya ter-upload.
3.  Masuk ke **Settings** repository Anda.
4.  Pilih menu **Pages** di sidebar kiri.
5.  Pada bagian **Build and deployment** > **Source**, pilih `Deploy from a branch`.
6.  Pilih branch `main` (atau `master`) dan folder `/ (root)`, lalu klik **Save**.
7.  Tunggu beberapa menit. GitHub akan memberikan link website Anda (misal: `https://username.github.io/erm-fisiota/`).

## Langkah 3: Hosting di Netlify (Alternatif)

1.  Buka [Netlify Drop](https://app.netlify.com/drop).
2.  **Drag & Drop** folder aplikasi ini ke area upload.
3.  Tunggu proses selesai.
4.  Website Anda langsung online! Anda bisa mengubah nama domain di pengaturan "Site settings".

## Catatan Penting

*   Pastikan Google Apps Script Anda (Backend) sudah di-deploy dengan akses **"Anyone"** (atau "Siapa saja") agar bisa diakses oleh aplikasi dari domain yang berbeda (CORS).
*   Jika ada update kode, cukup upload ulang file yang berubah ke hosting.
