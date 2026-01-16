# 📘 PANDUAN PENGGUNA - FISIOTA ERM SYSTEM (Cloud Edition)

Selamat datang di **FISIOTA ERM**, Aplikasi Rekam Medis Elektronik modern yang didesain khusus untuk Fisioterapi.
Dokumen ini akan memandu Anda (Klien/Klinik) untuk melakukan instalasi awal hingga siap digunakan.

---

## ✅ TAHAP 1: Persiapan Awal
Sebelum memulai, pastikan Anda memiliki:
1.  **Laptop/PC** (Windows/Mac) dengan browser **Google Chrome** (Direkomendasikan).
2.  **Akun Google (Gmail)** aktif (Untuk menyimpan Database Pasien).
3.  **Koneksi Internet** yang stabil.
4.  **Kode Lisensi (License Key)** yang Anda dapatkan saat pembelian.

---

## 🔑 TAHAP 2: Aktivasi Aplikasi
1.  Buka File Aplikasi (**FISIOTA Web App**) di browser.
2.  Anda akan disambut oleh layar **License Lock**.
3.  Masukkan **Kode Lisensi** Anda pada kolom yang tersedia.
4.  Klik tombol **VALIDASI**.
5.  *Jika sukses*: Status akan berubah menjadi **ACTIVE** dan Anda akan diarahkan ke Dashboard.
6.  *Info*: Lisensi ini akan tersimpan di browser, jadi Anda tidak perlu memasukannya berulang kali selama tidak menghapus cache.

---

## ☁️ TAHAP 3: Menyiapkan Database (Google Sheet)
Aplikasi ini menggunakan teknologi **"Bring Your Own Database"**.
Data pasien tersimpan AMAN di Google Sheet milik Anda sendiri (Private), bukan di server kami.

**Langkah-langkah:**
1.  **Buat/Salin Template Sheet**:
    *   Minta Link "Master Template Sheet" kepada Admin.
    *   Buka Link tersebut -> Klik **File** -> **Make a copy** (Buat salinan).
    *   Simpan di Google Drive Anda dengan nama Klinik Anda (Contoh: *"DB Klinik Sehat Selalu"*).

2.  **Berikan Akses ke Sistem (Bridging)**:
    *   Buka Sheet milik Anda tadi.
    *   Klik tombol **Share (Bagikan)** di pojok kanan atas.
    *   Tambahkan Email Sistem berikut sebagai **Editor**:
    *   👉 `[MASUKKAN_EMAIL_DEPLOYMENT_GAS_DISINI@gmail.com]` (Tanyakan pada Admin Emailnya)
    *   *(Penting: Tanpa langkah ini, aplikasi tidak bisa menyimpan data ke Sheet Anda)*.

3.  **Hubungkan ke Aplikasi**:
    *   Salin **URL (Link)** Spreadsheet dari address bar browser.
    *   Kembali ke Aplikasi FISIOTA.
    *   Klik menu **Pengaturan (Icon Gear ⚙️)** di pojok kanan atas.
    *   Paste link tadi ke kolom **URL Google Sheet Cloud**.
    *   Klik **Simpan Konfigurasi**.

---

## 📲 TAHAP 4: Setting Notifikasi (WA & Email)
Fitur ini memungkinkan Anda mendapat rekap jadwal harian otomatis.

### A. Telegram (Untuk Mendapat Notifikasi WA Link)
Sistem mengirim notifikasi ke Telegram Admin Klinik, yang berisi Link tombol **[Chat WA]** ke pasien.
1.  Buka Telegram.
2.  Cari Bot ID: 👉 `[MASUKKAN_USERNAME_BOT_DISINI]` (Contoh: @FisiotaBot).
3.  Klik **Start**.
4.  Ketik perintah `/myid` (atau tanyakan pada bot cara cek ID).
5.  Salin angka **Chat ID** Anda (Contoh: `123456789`).
6.  Masuk Aplikasi FISIOTA -> Menu **Config**.
7.  Paste di kolom **Telegram Chat ID**.

### B. Email (Laporan Harian)
1.  Di menu **Config** Aplikasi FISIOTA.
2.  Isi **Email Penerima**: Alamat email klinik Anda.
3.  Isi **Nama Pengirim**: Nama klinik Anda (akan muncul di inbox pasien/admin).
4.  Klik **Simpan Perubahan**.

---

## 📝 TAHAP 5: Cara Penggunaan Rutin

### 1. Menambah Pasien
*   Menu **Pasien** -> tombol **+ Pasien Baru**.
*   Isi data diri lengkap (Nama, HP, Tgl Lahir, Kategori).
*   Klik **Simpan**.

### 2. Mencatat Asesmen (SOAP)
*   Klik nama pasien di daftar.
*   Pilih Tab **Assessment**.
*   Klik **+ Asesmen Baru** / SOAP.
*   **Body Chart**: Klik area tubuh yang sakit untuk memberi tanda merah 🔴.
*   Isi Subjective, Objective, Analysis, Plan.
*   Klik **Simpan**.

### 3. Membuat Jadwal (Appointment)
*   Menu **Appointment**.
*   Pilih Tanggal & Jam.
*   Pilih Pasien.
*   Klik **Buat Jadwal**.

### 4. Sinkronisasi (PENTING!)
Aplikasi bekerja "Local First" (Cepat & Offline-ready). Agar data aman ter-backup ke Cloud:
*   Klik tombol **Kirim Data (Push)** di pojok kanan atas secara berkala (misal: setiap selesai sesi atau sore hari).
*   *Indikator*: Jika sukses, data di Google Sheet Anda akan bertambah/terupdate.

---

## ❓ Troubleshooting (Bantuan)

**Q: Muncul pesan "Failed to Fetch" saat simpan Config?**
A: Pastikan internet lancar, lalu refresh browser. Coba simpan lagi. Jika masih gagal, pastikan URL Sheet sudah benar.

**Q: Notifikasi tidak masuk?**
A: Pastikan Anda sudah `Start` bot Telegram dan Chat ID benar. Pastikan email tidak masuk folder Spam.

**Q: Lisensi Expired / Habis?**
A: Hubungi Admin untuk perpanjangan. Data pasien Anda TETAP AMAN di Google Sheet Anda, hanya akses aplikasi yang terkunci.

---
*Terima kasih telah mempercayakan sistem klinik Anda pada FISIOTA ERM.*
