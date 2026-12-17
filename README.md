# Dashboard Agenda Kegiatan DPMPTSP Kota Tegal

Paket berisi:
- `Code.gs` — API Google Apps Script, hanya membaca dan mengirim kolom agenda.
- `index.html` — dashboard publik untuk GitHub/Vercel.
- `README.md` — panduan pemasangan.

## 1. Periksa nama tab spreadsheet
Spreadsheet sumber:
https://docs.google.com/spreadsheets/d/1sXcJ2Bjk2L2xlP1BQAWN_Acp0jBuTz_r6aMW9_jNV5s/edit?gid=1314054053#gid=1314054053

Di Google Sheets, pastikan nama tab benar-benar `JADWAL KEGIATAN`.
Jika berbeda, ubah konstanta `SHEET_NAME` di bagian atas `Code.gs`.

Kode mendeteksi baris header dalam 20 baris pertama. Pemetaan utama mengikuti kolom:
A Hari/Tanggal, B Kegiatan/Acara, C Asal Surat, D Catatan,
E Waktu, F Tempat, G Keterangan yang Hadir, H Dress Code.
Jika nama header berbeda, kode menggunakan fallback posisi A-H.

## 2. Pasang API Apps Script
1. Buka spreadsheet.
2. Pilih **Ekstensi > Apps Script**.
3. Ganti isi file `Code.gs` dengan isi `Code.gs` dari paket ini.
4. Simpan.
5. Klik **Deploy > New deployment**.
6. Pilih jenis **Web app**.
7. **Execute as:** Me.
8. **Who has access:** Anyone.
9. Klik Deploy dan berikan izin yang diminta oleh Google.
10. Salin URL Web App yang berakhiran `/exec`.

Catatan: pengaturan `Anyone` membuat endpoint API dapat diakses publik tanpa login. Spreadsheet sumber tidak harus dibagikan publik. Namun, semua data agenda yang diproyeksikan API dapat dibaca siapa pun yang memiliki URL endpoint. Jangan letakkan data rahasia pada kolom yang dipublikasikan.

## 3. Hubungkan dashboard
1. Buka `index.html`.
2. Cari baris `const API_URL = ...`.
3. Ganti `PASTE_URL_WEB_APP_APPS_SCRIPT_DI_SINI` dengan URL Web App `/exec`.
4. Simpan file.

## 4. Deploy ke GitHub dan Vercel
1. Buat repository GitHub baru, misalnya `dashboard-agenda-dpmptsp`.
2. Unggah `index.html` ke root repository.
3. Impor repository tersebut di Vercel.
4. Gunakan pengaturan default untuk static site; tidak perlu framework/build command.
5. Deploy. Dashboard akan tersedia melalui domain Vercel.

## 5. Uji
- Buka URL `/exec` Apps Script di browser. Respons seharusnya JSON dengan `ok: true` dan daftar `events`.
- Buka dashboard Vercel. Pastikan status berubah menjadi **Data terhubung**.
- Coba pilih tanggal, tombol Hari Ini/Besok, pencarian, dan tunggu refresh otomatis 60 detik.

## Catatan teknis tanggal
API menangani nilai tanggal Google Sheets bertipe Date, tanggal numerik `dd/mm/yyyy` atau `dd-mm-yyyy`, tanggal berformat Indonesia seperti `14 Desember 2026`, dan rentang seperti `14-16 Desember 2026` atau `14 s.d. 16 Desember 2026`.
Untuk teks tanggal yang tidak dikenali, baris tersebut dilewati. Periksa format tanggal pada kolom A bila ada agenda yang tidak muncul.

## Pembaruan struktur
Jika kolom spreadsheet berubah, sesuaikan pemetaan di fungsi `readAgenda_()` pada `Code.gs`.


## Pembaruan tampilan
- Logo Kota Tegal dan DPMPTSP berada pada header dashboard.
- Agenda diberi nomor urut.
- Agenda tanpa informasi jam ditampilkan paling atas; agenda dengan jam diurutkan dari waktu paling awal.
- Tombol **Bagikan JPG** membuat poster agenda untuk tanggal yang sedang dipilih. Pada perangkat yang mendukung Web Share API, pilih WhatsApp dari menu berbagi. Jika tidak, JPG diunduh dan dapat dilampirkan manual ke WhatsApp.
- Unggah juga `logo-kota-tegal.webp` dan `logo-dpmptsp.webp` ke root repository GitHub, sejajar dengan `index.html`.
