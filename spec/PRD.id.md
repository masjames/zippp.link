# PRD ZIPPP: Rilis Pertama (v7)

*Product Requirements Document* (PRD) untuk aplikasi keuangan pribadi ZIPPP

| Atribut | Nilai |
|---|---|
| Versi dokumen | 1.0 (bahasa Indonesia) |
| Tanggal | 2 Desember 2026 |
| Status | Draf untuk ditinjau owner |
| Milestone aktif | v7 Rilis pertama, Fase 7 *Release hardening* |
| Rencana berikutnya | 07-04: menutup celah keamanan ledger dan memverifikasi beta Web terbatas |
| Channel sasaran | Beta Web khusus undangan, lalu Android setelah lolos gate-nya sendiri. iOS ditunda. |
| Pengganti | Melengkapi `spec/PRD.html` (versi Inggris, sembilan bab naratif). Berkas lama tidak diubah. |
| Domain | Aplikasi di `/rn` pada backend Next.js. Marketing site terpisah di zippp.link. |

### Urutan source of truth

Jika ada pertentangan antardokumen, pakai urutan berikut, dan butir yang lebih atas selalu menang.

1. Keputusan owner yang tercatat di `.planning/PROJECT.md`, `.planning/ROADMAP.md`, `.planning/STATE.md`, dan `.planning/CHARTER.md`.
2. Konteks fase aktif: `.planning/phases/07-release-hardening/07-CONTEXT.md`.
3. Kontrak API dan billing yang sudah ada: `spec/themes/03-zippp-software-factory/zippp-context-for-claude.md`.
4. PRD ini.
5. Spesifikasi historis di `spec/themes/01-mvp/` dan `spec/themes/02-android-telegram-pivot/`. Bagian yang bertentangan dengan butir 1 sampai 3 sudah tidak berlaku.

Seluruh teks yang tampil ke pengguna berasal dari `spec/wording.txt`. Contoh label di dokumen ini dikutip dari berkas itu dan tidak boleh dipakai sebagai sumber product copy.

---

## 1. Ringkasan eksekutif

ZIPPP membantu orang biasa memahami uang hariannya tanpa harus menyusun anggaran. Pengguna mencatat pengeluaran dan pemasukan dari tiga sumber: jumlah yang diingat, foto struk, atau mutasi rekening dalam berkas CSV dan XLSX. Catatan yang sudah diterima disimpan di Google Sheet milik pengguna sendiri, dan foto struk disimpan di Google Drive miliknya. ZIPPP tidak menyimpan ledger keuangan kedua.

Aplikasinya dibangun dengan Expo dan React Native, dengan Tamagui sebagai sistem UI, sehingga satu codebase dapat melayani Web dan Android, sementara backend-nya tetap memakai Next.js yang sudah ada. Billing dan kredit juga tetap berada di server dan hanya tersedia di Web.

Untuk rilis pertama, sasarannya adalah **beta Web khusus undangan**, dan release candidate Web itu sudah berjalan secara lokal sejak rencana 07-03. Undangan baru boleh dikirim setelah tim membuktikan dua hal pada environment Preview HTTPS yang terisolasi: dua concurrent write tidak menghilangkan uang, dan retry tidak mengirim uang ke workbook yang salah. Android menyusul setelah signed release build lolos uji di ponsel fisik. iOS ditunda tanpa tanggal.

Pertanyaan inti yang harus dijawab produk ini setiap kali dibuka:

1. Posisi uang saya sekarang bagaimana?
2. Apa yang akan datang (tagihan, tanggal gajian)?
3. Tindakan berguna apa yang bisa saya ambil berikutnya?

---

## 2. Latar belakang dan masalah

### 2.1 Masalah pengguna

Banyak orang di Indonesia membayar dengan campuran uang tunai, rekening bank, dan e-wallet. Uangnya tersebar di beberapa tempat, sehingga sulit menjawab pertanyaan sederhana seperti "masih boleh belanja berapa sampai gajian?". Aplikasi anggaran yang ada menuntut tiga hal yang jarang mau dilakukan pengguna awam:

- menyusun kategori dan batas anggaran di awal,
- menghubungkan akun bank (bank sync) dan menyerahkan kredensial perbankan,
- mencatat setiap transaksi saat itu juga, ketika pengguna sedang terburu-buru di kasir.

Akibatnya pencatatan itu biasanya berhenti dalam beberapa minggu, sementara data keuangan yang sudah terkumpul terkunci di aplikasi pihak ketiga yang dapat tutup sewaktu-waktu.

### 2.2 Jawaban ZIPPP

| Hambatan | Cara ZIPPP menanganinya |
|---|---|
| Harus menyusun anggaran | Tidak ada anggaran wajib. Beranda langsung menampilkan pengeluaran hari ini, saldo harian, dan tagihan yang akan datang. |
| Harus menyerahkan login bank | Tidak ada bank sync. Pengguna mengimpor mutasi rekening sendiri dalam CSV atau XLSX, lalu memilih baris mana yang masuk. |
| Harus mencatat saat itu juga | Foto struk bisa diambil di kasir dan ditinjau nanti. Foto tidak mengubah saldo sampai pengguna menyetujuinya. |
| Data terkunci di aplikasi | Catatan ada di Google Sheet milik pengguna dan tetap ada walaupun ZIPPP diputus atau berhenti dipakai. |
| Takut angka dikarang mesin | Kolom yang tidak diketahui dibiarkan kosong. Tidak ada transaksi yang diterima tanpa konfirmasi pengguna. |

### 2.3 Sejarah singkat produk

| Periode | Arah | Status sekarang |
|---|---|---|
| Era awal (mill) | Web app untuk memindai struk ke Sheet dengan sistem kredit per pindaian | Kontrak kredit, top-up, dan OAuth dipakai ulang |
| Pivot Android dan Telegram | Aplikasi pendamping Android (Kotlin) dan bot Telegram | Kotlin dihapus atas keputusan owner. Host native Expo di `apps/expo-compat/android/` dipertahankan. |
| Pivot Zippp Space (1 November 2026) | Sistem operasi keuangan pribadi dengan Space bersama | Istilah Space dan *mate* dipertahankan. Tampilan yang terlalu "OS" diganti pendamping yang tenang. |
| Owner charter (20 November 2026) | GSD menjadi alur kerja utama. Satu UI 18 layar. | Berlaku |
| M1 sampai M5 | Alur lokal, Brand v3, alur aplikasi, integrasi data nyata, kemampuan native | Lulus (lihat bagian 19) |
| M7 (sekarang) | Rilis pertama | Berjalan, rencana 07-04 berikutnya |

---

## 3. Visi, nilai inti, dan prinsip produk

### 3.1 Visi

Pendamping keuangan pribadi yang tenang. Orang membuka ZIPPP untuk tahu posisinya, lalu menutupnya lagi dengan perasaan lebih tenang, tanpa merasa dihakimi atau dibebani pekerjaan pembukuan.

### 3.2 Nilai inti

Memahami uang harian tanpa beban pembukuan.

### 3.3 Prinsip produk

| Kode | Prinsip | Konsekuensi pada desain |
|---|---|---|
| P1 | **Tinjau dulu, baru terima.** | Foto, preview mutasi, dan draf tidak pernah mengubah saldo. Hanya tindakan eksplisit (Simpan, Setujui, Impor pilihan, Tandai lunas) yang menulis ke ledger. |
| P2 | **Jangan mengarang fakta keuangan.** | Nilai yang tidak terbaca tetap kosong. Mock extraction di environment lokal diberi label jelas. Tampilan gagal muat menulis "tidak tersedia", bukan nol. |
| P3 | **Data milik pengguna.** | Ledger di Sheet pengguna, foto di Drive pengguna. Penyimpanan ZIPPP hanya berisi metadata operasional dan cache yang bisa dibuang. |
| P4 | **Tepat satu kali.** | Setiap write command membawa *operation key*. Retry dengan key yang sama tidak membuat transaksi kedua. |
| P5 | **Server yang memutuskan.** | Validasi jumlah, kepemilikan akun, keanggotaan Space, entitlement, dan saldo kredit selalu di server. Route admin mengembalikan 404 untuk non-admin. |
| P6 | **Tenang dan jujur.** | Tanpa bahasa hype, tanpa tanda pisah panjang di product copy, tanpa skor kesehatan keuangan yang menghakimi. |
| P7 | **Hanya iklankan yang sudah teruji.** | Fitur hanya disebut di marketing site dan app store untuk channel yang sudah lolos gate-nya. |

---

## 4. Goals, non-goals, dan success metrics

### 4.1 Goals rilis pertama

| Kode | Goal | Bukti selesai |
|---|---|---|
| G1 | Invited tester bisa menyiapkan workbook tanpa bantuan staf. | Uji S1 lulus pada Preview dengan test account khusus. |
| G2 | Jumlah yang sama tampil di Aktivitas dan di Sheet setelah reload. | Uji rekonsiliasi pada bagian 20.2 lulus. |
| G3 | Tidak ada transaksi yang hilang, tercatat dua kali, tersimpan tanpa konfirmasi, atau tampil ke orang yang salah. | Uji dua writer, operation key sama, dan isolasi akun lulus (SHIP-02). |
| G4 | Pengguna bisa disconnect tanpa kehilangan berkas. | Uji S6 lulus: Sheet dan foto tetap ada setelah disconnect. |
| G5 | Channel Android lolos gate-nya sendiri tanpa menahan Web. | Signed build, non-*debuggable*, lulus di ponsel fisik (SHIP-03). |

### 4.2 Non-goals rilis pertama

- Anggaran wajib atau batas kategori.
- Bank sync, *open banking*, atau scraping notifikasi aplikasi bank.
- Ledger bersama (Sheet bersama untuk satu Space).
- Pembacaan struk otomatis berbayar (OCR atau model AI) di alur keuangan rilis ini.
- Backend baru, migrasi provider, atau migrasi data.
- Checkout native (pembelian dalam aplikasi Android atau iOS).
- Pembaca notifikasi Android (*notification listener*). Reminder tagihan lokal tetap ada.
- Paritas visual penuh dengan prototipe HTML 30 layar.
- Build, uji perangkat, atau tanggal rilis iOS.

### 4.3 Success metrics

Metrik di bawah ini adalah **usulan** dan belum disetujui owner. Telemetri tidak boleh memuat jumlah uang, isi mutasi, foto, kredensial, atau nomor rekening (lihat bagian 13.4).

| Metrik | Definisi | Usulan sasaran beta | Cara ukur |
|---|---|---|---|
| Aktivasi | Persentase tester yang menyelesaikan login, memilih atau membuat Sheet, dan membuat akun pertama | Perlu ditetapkan owner | Event `onboarding.complete` tanpa jumlah |
| Catatan pertama | Persentase tester aktif yang menyimpan minimal satu transaksi dalam 24 jam pertama | Perlu ditetapkan owner | Event jenis command, tanpa nilai |
| Retensi minggu ke-2 | Tester yang membuka aplikasi pada hari 8 sampai 14 | Perlu ditetapkan owner | Event sesi |
| Integritas ledger | Jumlah insiden transaksi hilang, ganda, atau salah workbook | **0** (hard requirement, bukan usulan) | Uji rekonsiliasi dan laporan insiden |
| Kebocoran lintas pengguna | Jumlah kejadian data satu pengguna tampil ke pengguna lain | **0** (hard requirement) | Uji isolasi dan laporan insiden |
| Penyelesaian tugas | Persentase tester yang menyelesaikan perjalanan utama dalam dua bahasa tanpa mouse | Perlu ditetapkan owner | Sesi usability testing |
| Pemulihan error | Persentase tester yang pulih dari jumlah tidak valid, izin ditolak, kotak masuk kosong, dan data stale | Perlu ditetapkan owner | Sesi usability testing |

---

## 5. Persona

Semua persona fiktif. Nama dan angka hanya untuk ilustrasi.

### 5.1 Rani, pembayar campuran (persona utama)

| Atribut | Isi |
|---|---|
| Usia dan pekerjaan | 27 tahun, karyawan swasta di Jakarta |
| Alat bayar | Uang tunai untuk makan siang dan parkir, e-wallet untuk transportasi daring, rekening bank untuk gaji dan tagihan |
| Perangkat | Ponsel Android kelas menengah, laptop kantor |
| Kebiasaan | Pernah mencoba dua aplikasi anggaran, berhenti setelah tiga minggu karena repot |
| Tujuan | Tahu sisa uang sampai gajian tanggal 25, tidak lupa bayar listrik dan internet |
| Ketakutan | Data bocor, harus menyerahkan login bank, angka di aplikasi berbeda dengan kenyataan |
| Kutipan | "Saya cuma mau tahu uang makan siang saya ke mana." |

### 5.2 Dimas, *mate* dalam Space (persona sekunder)

| Atribut | Isi |
|---|---|
| Hubungan | Teman serumah Rani, ikut membayar listrik dan internet |
| Kebutuhan | Melihat dan mengubah aset atau target bersama di Space yang diundang Rani |
| Batas | Tidak boleh melihat transaksi pribadi Rani, Sheet pribadi Rani, atau Drive Rani |
| Kutipan | "Saya perlu tahu bagian saya untuk tagihan rumah, bukan isi dompet Rani." |

Istilah yang dipakai di produk adalah Space dan *mate*. Jangan memberi label "keluarga" secara bawaan.

### 5.3 Operator ZIPPP (persona internal)

| Atribut | Isi |
|---|---|
| Peran | Owner atau staf yang mengelola undangan beta, grant kredit, order top-up, dan support |
| Akses | Route admin di server, hanya untuk email admin. Pengguna lain mendapat 404. |
| Batas | Tidak bisa membaca Sheet atau Drive pengguna. Hanya melihat metadata operasional. |

### 5.4 Invited tester (persona rilis)

Tester beta memakai test account khusus dan angka karangan. Mereka tidak boleh diminta membeli kredit untuk fitur yang belum tersedia.

---

## 6. Scope rilis

### 6.1 Ringkasan scope per lapisan

| Layer | Masuk beta Web | Boleh ikut jika sudah teruji di channel itu | Di luar rilis |
|---|---|---|---|
| Akses | Login dengan Google, sesi Web, logout | Pairing perangkat dan pencabutan perangkat | Magic link sebagai jalur utama |
| Workbook | Buat atau pilih Sheet milik sendiri, sambung ulang, disconnect | | Ledger bersama |
| Pencatatan | Pengeluaran dan pemasukan manual, saldo per akun | | Anggaran wajib |
| Struk | Foto ke Drive, tinjau manual, setujui, simpan untuk nanti, buang (setelah lolos uji Preview langsung) | | Ekstraksi otomatis berbayar |
| Mutasi | Impor CSV atau XLSX dengan preview dan deteksi duplikat (setelah lolos uji Preview langsung) | | PDF bank, bank sync |
| Koreksi | Ubah transaksi, batalkan (*undo*) | | Hapus baris Sheet secara langsung |
| Perencanaan | | Transfer antarakun, tagihan terjadwal, siklus gajian, target tabungan | |
| Pendampingan | | Panduan (*coaching*) opsional, cek kondisi keuangan | Skor keuangan |
| Berbagi | | Space, undangan, bergabung, aset dan target bersama | Transaksi bersama |
| Billing | | Top-up kredit di Web dengan alur order server yang ada | Checkout native, harga baru |
| Notifikasi | Penjelasan bahwa reminder tidak tersedia di Web | Reminder tagihan lokal di Android | Push server, pembaca notifikasi |

### 6.2 Scope per channel

| Channel | Status | Syarat buka |
|---|---|---|
| Lokal dan pengembangan | Lulus. M3 10/10, M4 14/14 (scope ledger pribadi), M5 lulus di emulator, 07-03 release candidate Web lokal. | Sudah |
| Beta Web undangan | Belum dibuka | Lulus 07-04 di Preview HTTPS terisolasi, *rollback drill*, approval owner |
| Web publik | Belum dibuka | Verifikasi OAuth Google untuk scope dan domain, kelayakan komersial host, durable storage terenkripsi, kuota provider, support channel dan penghapusan akun, approval terpisah owner |
| Android beta | Belum dibuka | Signed build non-*debuggable* di ponsel fisik terhadap Preview, tanpa Metro, *loopback*, ADB *reverse*, atau embedded credential. Owner memilih signing dan channel distribusi. |
| iOS | Ditunda | Bukan gate Web maupun Android |

### 6.3 Stop-ship

Rilis dihentikan jika ZIPPP:

- kehilangan satu entri,
- mencatat satu entri dua kali,
- menyimpan entri tanpa konfirmasi pengguna,
- menampilkan entri ke orang yang salah,
- menampilkan saldo contoh seolah-olah milik akun yang terhubung.

---

## 7. User journey map lengkap

Peta ini mengikuti Rani dari pertama kali mendengar ZIPPP sampai disconnect. Contoh angka yang dipakai sepanjang dokumen: Rani punya uang tunai Rp100.000, lalu membeli makan siang Rp20.000.

### 7.1 Ikhtisar tahap

```
 TAHAP     01 Kenal   02 Login   03 Siapkan  04 Catat   05 Tinjau  06 Pantau  07 Rencana 08 Koreksi 09 Berbagi 10 Top-up  11 Pergi
           ────────   ────────   ─────────   ───────    ────────   ────────   ───────── ───────── ───────── ────────── ────────
 TOUCH     zippp.link Google     Persiapan   Beranda    Kotak      Beranda    Arus kas  Aktivitas Space     Pengaturan Pengaturan
 POINT     /id        consent    awal        Ambil      masuk      Aktivitas  Tagihan   Detail    Gabung    Top-up Web Putus
                                             struk      Tinjau     Rincian    Tabungan  transaksi                      Keluar

 EMOSI
  senang                                       ●                     ●                    ●
                                    ●        ╱   ╲                 ╱   ╲         ●      ╱   ╲
  netral  ●──────────●            ╱   ╲    ╱       ╲     ●───────●       ╲     ╱   ╲  ╱       ╲   ●─────●          ●
                       ╲        ╱       ●●           ╲ ╱                   ╲ ╱       ●          ●╱       ╲        ╱
  cemas                  ●────●                       ●                     ●                              ●────●

 PAIN      ragu       takut      bingung     buru-buru  struk      angka      lupa       salah     takut     takut      takut
 POINT     soal data  izin       Sheet mana  di kasir   buram      beda       tagihan    akun      privasi   tertagih   data
                      Google                                       dengan                                    ganda      hilang
                                                                   bank
```

Kurva emosi di atas bersifat hipotesis dan perlu divalidasi dengan sesi usability testing beta.

### 7.2 Rincian per tahap

#### Tahap 01. Kenal

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Tahu apa itu ZIPPP dan apakah aman |
| Tindakan | Membuka zippp.link atau zippp.link/id dari invite link, membaca cara kerja, harga, dan pertanyaan umum |
| Touchpoint | Marketing site (Next.js), halaman privasi dua bahasa, invite link `/?invite=<kode>` |
| Pikiran | "Data saya disimpan di mana? Perlu login bank tidak?" |
| Emosi | Netral, sedikit curiga |
| Pain point | Takut data keuangan dibaca pihak lain |
| Peluang | Tegaskan above the fold: data di Google Sheet milik pengguna, tanpa login bank. Situs publik tidak menampilkan saldo pribadi. |
| Kebutuhan produk | Copy marketing hanya menyebut fitur yang sudah lolos gate channel (P7). Tidak ada CTA publik ke Preview. |
| Metrik | Klik "Masuk" dari halaman landing |

#### Tahap 02. Login

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Login tanpa membuat password baru |
| Tindakan | Menekan "Atur keuanganku", memilih akun Google, menyetujui scope Sheets dan Drive |
| Touchpoint | `/rn` (Expo Web), consent screen Google, `/api/auth/login`, `/api/auth/callback`. Di Android, system browser membuka alur yang sama lalu kembali ke aplikasi lewat one-time handoff yang terikat perangkat. |
| Pikiran | "Kenapa ZIPPP minta akses Drive?" |
| Emosi | Cemas |
| Pain point | Layar izin Google terlihat menakutkan. Consent bisa ditolak atau tidak lengkap. |
| Peluang | Jelaskan sebelum redirect: ZIPPP hanya memakai berkas yang dibuatnya atau dipilih pengguna (`drive.file`). |
| Kebutuhan produk | Jika consent ditolak, tetap di layar login dengan pesan jelas. Jangan pernah membuka akun contoh sebagai gantinya. |
| Metrik | Rasio consent berhasil terhadap percobaan login |

#### Tahap 03. Siapkan

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Mulai dengan saldo sendiri tanpa membangun spreadsheet |
| Tindakan | Memilih Sheet kompatibel milik sendiri atau membuat baru secara eksplisit, lalu menamai akun pertama (misalnya Tunai) dengan saldo awal Rp100.000 |
| Touchpoint | Layar Selamat datang dan Persiapan awal, `/api/ledger/setup` |
| Pikiran | "Kalau saya berhenti pakai, catatan saya masih ada?" |
| Emosi | Bingung lalu lega |
| Pain point | Tidak tahu Sheet mana yang dipilih. Takut workbook lama tertimpa. |
| Peluang | Daftar hanya workbook kompatibel milik pengguna. Tampilkan tautan untuk membuka Sheet di Google. |
| Kebutuhan produk | Menyambung tidak pernah mengganti workbook. Request create yang response-nya hilang harus menemukan workbook yang baru dibuat, tidak membuat yang kedua. |
| Metrik | Waktu dari consent sampai Beranda pertama |

#### Tahap 04. Catat

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Mencatat makan siang Rp20.000 secepat mungkin |
| Tindakan | Jalur A: Tambah pengeluaran, isi jumlah, deskripsi, akun, Simpan. Jalur B: Ambil struk, foto, simpan ponsel. Jalur C: impor mutasi nanti malam. |
| Touchpoint | Beranda, Tambah pengeluaran, Catat pemasukan, Ambil struk, `/api/ledger`, `/api/receipts/file` |
| Pikiran | "Nanti saja cek angkanya." |
| Emosi | Buru-buru, lalu puas karena cepat |
| Pain point | Antrean kasir, tangan penuh, kamera ditolak |
| Peluang | Foto langsung tersimpan di Drive tanpa mengubah saldo. Jika kamera tidak tersedia, arahkan ke catat manual. |
| Kebutuhan produk | Jumlah harus bilangan bulat rupiah lebih dari nol. Batal tidak menyentuh Sheet. |
| Metrik | Waktu dari buka aplikasi sampai Simpan |

#### Tahap 05. Tinjau

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Memastikan struk dicatat dengan benar |
| Tindakan | Membuka Kotak masuk struk, membuka struk pending, memeriksa pedagang dan tanggal, mengisi jumlah Rp20.000, memilih Tunai, menekan "Setujui sebagai pengeluaran" |
| Touchpoint | Kotak masuk struk, Tinjau struk |
| Pikiran | "Itu tadi Rp20.000, bayar tunai." |
| Emosi | Fokus |
| Pain point | Struk buram, jumlah tidak terbaca |
| Peluang | Kolom yang tidak diketahui tetap kosong. "Simpan untuk nanti" mengembalikan struk ke kotak masuk. |
| Kebutuhan produk | Satu approval menghasilkan tepat satu pengeluaran dan satu foto, termasuk saat retry. |
| Metrik | Rasio struk disetujui terhadap struk ditangkap, median waktu tunggu sebelum review |

#### Tahap 06. Pantau

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Tahu posisi uang |
| Tindakan | Melihat Beranda: pengeluaran hari ini, akun harian, aktivitas terbaru. Membuka Aktivitas dan Detail pengeluaran. Membuka Sheet di Google untuk mencocokkan. |
| Touchpoint | Beranda, Aktivitas, Detail pengeluaran, Akun & saldo |
| Pikiran | "Jadi sisa tunai saya Rp80.000?" |
| Emosi | Lega jika cocok, cemas jika beda |
| Pain point | Angka berbeda dengan kenyataan, data gagal dimuat |
| Peluang | Tampilkan waktu terakhir diperiksa. Gagal load pertama menampilkan "tidak tersedia" dan tombol coba lagi. |
| Kebutuhan produk | Setelah reload, Beranda, Aktivitas, dan Sheet harus sama. Pengguna bisa menyembunyikan angka mingguan dan saldo harian secara terpisah. |
| Metrik | Frekuensi buka Beranda per minggu |

#### Tahap 07. Rencana

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Tidak lupa tagihan, tahu sisa sampai gajian, menyisihkan tabungan |
| Tindakan | Mengatur hari mulai siklus (1 sampai 28), menambah tagihan listrik, menandai lunas dengan memilih akun, memindahkan uang ke target tabungan |
| Touchpoint | Arus kas, Detail pembayaran, Target tabungan, reminder Android |
| Pikiran | "Listrik tanggal berapa ya?" |
| Emosi | Tenang jika terencana |
| Pain point | Lupa jatuh tempo, salah akun saat bayar |
| Peluang | Reminder pukul 09.00 sehari sebelum jatuh tempo di Android, dengan izin eksplisit |
| Kebutuhan produk | Menjadwalkan tagihan hanya mengubah forecast. Tandai lunas mencatat satu pengeluaran dan menjadwalkan kemunculan berikutnya sekali untuk tagihan bulanan. |
| Metrik | Jumlah tagihan terjadwal per pengguna aktif |

#### Tahap 08. Koreksi

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Memperbaiki makan siang yang tercatat di e-wallet padahal dibayar tunai |
| Tindakan | Membuka transaksi dari Aktivitas, mengganti akun ke Tunai, Simpan perubahan. Atau membatalkan dengan konfirmasi. |
| Touchpoint | Aktivitas (cari dan saring), Detail transaksi |
| Pikiran | "Saldo e-wallet saya harus kembali." |
| Emosi | Kesal lalu lega |
| Pain point | Takut koreksi merusak total |
| Peluang | Tampilkan jumlah, tanggal, dan akun tersimpan sebelum mengubah |
| Kebutuhan produk | Saldo e-wallet dikembalikan, Tunai didebit, total pengeluaran tetap. Perubahan dari versi stale ditolak. |
| Metrik | Rasio koreksi per transaksi |

#### Tahap 09. Berbagi

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Mengelola aset dan target rumah bersama Dimas |
| Tindakan | Rani membuat Space, mengundang Dimas. Dimas login dan menerima lewat Gabung. |
| Touchpoint | Pengaturan, Space, `/join`, `/api/spaces/*` |
| Pikiran | "Dimas bisa lihat semua pengeluaran saya?" |
| Emosi | Waspada |
| Pain point | Takut privasi bocor |
| Peluang | Jelaskan sebelum mengundang: undangan tidak memberi akses ke transaksi pribadi atau Drive |
| Kebutuhan produk | Server memeriksa keanggotaan dan peran pada setiap tindakan, termasuk mengeluarkan anggota, keluar, dan mengubah aset atau target bersama |
| Metrik | Space dengan minimal dua anggota |

#### Tahap 10. Top-up kredit (khusus Web)

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Menambah kredit untuk fitur berbayar yang tersedia |
| Tindakan | Pengaturan, Top-up, memilih nominal, membayar lewat alur order server yang ada |
| Touchpoint | `/topup` (Web saja), `/api/topup/*`, `/api/billing/balance` |
| Pikiran | "Kalau gagal bayar, saya tertagih?" |
| Emosi | Cemas |
| Pain point | Pembayaran batal atau belum terkonfirmasi |
| Peluang | Status order jelas. Pembatalan atau pembayaran yang belum terkonfirmasi bukan grant kredit. |
| Kebutuhan produk | Grant idempoten, pemakaian atomik. Native tidak punya checkout. Tester beta tidak diarahkan membeli kredit untuk fitur yang belum ada. |
| Metrik | Rasio order selesai |

#### Tahap 11. Pergi

| Aspek | Isi |
|---|---|
| Tujuan pengguna | Berhenti memakai ZIPPP tanpa kehilangan catatan |
| Tindakan | Disconnect Sheet di Pengaturan, logout, atau meminta penghapusan akun |
| Touchpoint | Pengaturan, `/api/sheets/disconnect`, `/api/auth/logout`, halaman privasi |
| Pikiran | "Catatan saya tetap ada di Google?" |
| Emosi | Cemas lalu tenang |
| Pain point | Takut berkas dihapus |
| Peluang | Konfirmasi bahwa baris Sheet dan foto tetap di Drive pengguna |
| Kebutuhan produk | Cache dan preview mutasi untuk workbook itu dihapus. Pengguna berikutnya di perangkat yang sama tidak melihat total, preview, atau pending write pengguna sebelumnya. |
| Metrik | Jumlah tiket support terkait kehilangan data (sasaran 0) |

### 7.3 Moments of truth

| Momen | Kenapa penting | Syarat lulus |
|---|---|---|
| Layar izin Google | Kegagalan di sini berarti pengguna tidak pernah login | Penjelasan scope sebelum redirect, penolakan ditangani tanpa data contoh |
| Saldo pertama setelah Simpan | Membangun kepercayaan pada angka | Rp100.000 menjadi Rp80.000, sama di Sheet setelah reload |
| Response hilang saat Setujui | Risiko pengeluaran ganda | Retry dengan operation key yang sama, satu pengeluaran |
| Impor mutasi kedua kali | Risiko duplikat massal | Baris yang sudah tercatat tidak bisa dipilih lagi |
| Disconnect | Bukti kepemilikan data | Sheet dan foto tetap ada |

---

## 8. User flow lengkap

Notasi diagram:

```
 [ Layar ]        layar atau tampilan
 ( Aksi )         tindakan pengguna
 < Keputusan? >   percabangan
 {{ WRITE }}      command yang mengubah ledger di Sheet
 ── ▶             arah alur
```

### 8.1 Peta navigasi global

```
                               zippp.link  /  zippp.link/id
                                    │ (Masuk / invite link)
                                    ▼
                               /rn  Expo Web          Android: aplikasi ZIPPP
                                    │                        │
                                    └──────────┬─────────────┘
                                               ▼
                                    < Sesi valid? > ──tidak──▶ [ Masuk dengan Google ]
                                               │ya
                                               ▼
                                    < Workbook tersambung? > ──tidak──▶ [ Selamat datang ] ─▶ [ Persiapan awal ]
                                               │ya                                                   │
                                               ▼                                                     │
 ┌──────────────────────── Navigasi bawah (ponsel) / bilah samping (layar lebar) ─────────────────────┼──────┐
 │                                                                                                    ▼      │
 │   ┌─────────────── Beranda ───────────────┐   ┌──────── Ambil struk ────────┐   ┌───── Arus kas ──────┐   │
 │   │ [ Beranda ]                           │   │ [ Ambil struk ]             │   │ [ Arus kas ]        │   │
 │   │   ├─▶ [ Tambah pengeluaran ]          │   │   ├─▶ [ Kotak masuk struk ] │   │   ├─▶ [ Detail      │   │
 │   │   ├─▶ [ Catat pemasukan ]             │   │   │      └─▶ [ Tinjau struk ]│   │   │      pembayaran ]│   │
 │   │   ├─▶ [ Aktivitas ]                   │   │   └─▶ [ Tambah pengeluaran ]│   │   ├─▶ [ Target      │   │
 │   │   │      ├─▶ [ Detail transaksi ]     │   │        (jalur manual)       │   │   │      tabungan ]  │   │
 │   │   │      └─▶ ( Impor mutasi )         │   └─────────────────────────────┘   │   └─▶ [ Panduan ]   │   │
 │   │   ├─▶ [ Detail pengeluaran ]          │                                     └─────────────────────┘   │
 │   │   ├─▶ [ Akun & saldo ] ─▶ ( Transfer )│                                                               │
 │   │   └─▶ ( Kotak masuk struk )           │                                                               │
 │   └───────────────────────────────────────┘                                                               │
 │                                                                                                           │
 │   Kontrol Pengaturan (dari header): [ Pengaturan ]                                                        │
 │        ├─▶ Bahasa EN / ID      ├─▶ [ Cek kondisi keuangan ]   ├─▶ Reminder (Android)                      │
 │        ├─▶ Panduan aktif/mati  ├─▶ [ Space ] ─▶ [ Gabung ]     ├─▶ Top-up (Web saja)                       │
 │        └─▶ Putuskan Sheet      └─▶ Keluar                      └─▶ Privasi                                 │
 └───────────────────────────────────────────────────────────────────────────────────────────────────────────┘

 Kembali: tombol Kembali, Escape, atau usap kanan kembali ke tampilan sebelumnya.
 Navigasi produk tetap bisa dipakai tanpa indeks workbench, animasi, atau gestur usap.
```

### 8.2 Alur login dan persiapan (F1)

```
 [ Landing ] ─(Atur keuanganku)─▶ < Platform? >
                                      │
             ┌────────── Web ─────────┴────────── Android ──────────┐
             ▼                                                      ▼
   GET /api/auth/login                                 Buka browser sistem (Chrome)
   cookie state httpOnly                               verifier terikat perangkat
             │                                                      │
             └───────────────▶ [ Consent Google ] ◀─────────────────┘
                                      │
                       < Disetujui dan lengkap? >
                        │tidak                 │ya
                        ▼                      ▼
        [ Masuk ] + pesan error     /api/auth/callback
        (tanpa data contoh)          ├─ Web: set cookie zippp_sid terenkripsi
                                     └─ Android: one-time handoff ke aplikasi
                                               │
                                     < Sudah ada workbook tersambung? >
                                      │ya                      │tidak
                                      ▼                        ▼
                               muat snapshot           [ Selamat datang ]
                                      │                        │
                                      │              [ Persiapan awal ]
                                      │                        │
                                      │          < Pilih workbook atau buat baru? >
                                      │           │pilih                 │buat
                                      │           ▼                      ▼
                                      │   daftar workbook          ( Konfirmasi buat )
                                      │   kompatibel milik         {{ ledger.setup create }}
                                      │   pengguna                 klaim create-once
                                      │           │                      │
                                      │   {{ ledger.setup attach }}      │
                                      │           └──────────┬───────────┘
                                      │                      ▼
                                      │            < Sudah punya akun? >
                                      │             │tidak          │ya
                                      │             ▼               │
                                      │   ( Nama akun + saldo awal )│
                                      │   {{ account.create }}      │
                                      │   {{ onboarding.complete }} │
                                      │             └───────┬───────┘
                                      ▼                     ▼
                                  [ Beranda ] ◀─────────────┘

 Error: penyimpanan tidak tersedia atau ledger mati ─▶ tampilkan masalah, tombol Coba lagi.
        Jangan pernah mengganti dengan saldo contoh.
```

### 8.3 Alur pengeluaran dan pemasukan manual (F2)

```
 [ Beranda ] ─(Tambah pengeluaran)─▶ [ Tambah pengeluaran ]
      │                                     │
      └─(Catat pemasukan)─▶ [ Catat pemasukan ]
                                            │
                       ( isi jumlah, deskripsi, kategori opsional, akun, tanggal )
                                            │
                                   < Ada akun? > ──tidak──▶ [ Persiapan awal ]
                                            │ya
                                     < Batal? > ──ya──▶ [ Beranda ]  (Sheet tidak tersentuh)
                                            │tidak
                                        ( Simpan )
                                            │
                              < Valid di klien? >──tidak──▶ pesan "Masukkan deskripsi, tanggal yang valid,
                                            │ya                dan jumlah bilangan bulat lebih dari nol."
                                            ▼
                       POST /api/ledger  { type: transaction.create, operationKey }
                                            │
                              < Valid di server? >──tidak──▶ error code (ACCOUNT_NOT_FOUND, INVALID_REQUEST)
                                            │ya
                                 {{ tulis Transactions + Accounts + _zippp_ops }}
                                            │
                              < Response diterima? >──tidak──▶ status pending ─▶ retry, key sama
                                            │ya                                        │
                                            ▼                                          ▼
                        [ Beranda ] saldo baru, entri di Aktivitas ◀─── muat snapshot terkonfirmasi

 Efek: pengeluaran mengurangi saldo akun terpilih dan masuk pengeluaran pada tanggal entri.
       Pemasukan menambah saldo akun penerima tanpa mengubah pengeluaran.
```

### 8.4 Alur struk: tangkap sekarang, tinjau nanti (F3)

```
 [ Ambil struk ] ─▶ < Kamera tersedia? > ──tidak──▶ [ Tambah pengeluaran ] (jalur manual)
                          │ya
                          ▼
                 < Izin kamera? >
                  │ditolak permanen ──▶ pesan "Akses kamera untuk ZIPPP mati..." + ( Buka pengaturan )
                  │ditolak ──────────▶ minta lagi atau pilih dari galeri
                  │diberikan
                  ▼
        ( Potret ) atau ( Pilih foto )
                  │
                  ▼
   hapus metadata sensitif (EXIF), upload-once key
                  │
   POST /api/receipts/file ──▶ Drive pengguna (folder ZIPPP)     ◀── BUKAN approval
                  │
   {{ receipt.photo }} baris Receipts status=pending, photo=drive:<id>
                  │                                   saldo TIDAK berubah
                  ▼
        [ Kotak masuk struk ] ─(pilih)─▶ [ Tinjau struk ]
                                                │
                       ( periksa / isi jumlah, pedagang, tanggal, akun )
                       kolom yang tidak diketahui tetap kosong
                                                │
                   ┌────────────────────────────┼────────────────────────────┐
                   ▼                            ▼                            ▼
       ( Simpan untuk nanti )     ( Setujui sebagai pengeluaran )      ( Buang struk )
       {{ receipt.update }}       {{ receipt.approve }}                {{ receipt.discard }}
       tetap pending              Receipts: approved, transactionId    keluar dari tinjauan
       kembali ke kotak masuk     Transactions: 1 pengeluaran          tanpa pengeluaran
                                  Accounts: saldo turun
                                               │
                                  < Setujui & berikutnya? >──ya──▶ buka struk berikutnya
                                               │                    (tetap butuh approval sendiri)
                                               ▼
                                          [ Beranda ]

 Retry: pakai ulang upload ID dan approval key asli,
 sehingga tidak ada foto kedua atau pengeluaran kedua.
```

### 8.5 Alur impor mutasi rekening (F4)

```
 [ Aktivitas ] ─(Impor mutasi rekening)─▶ ( pilih rekening tujuan ) ─▶ ( pilih berkas CSV / XLSX )
                                                                              │
                                                       < ≤ 256 KiB dan ≤ 100 baris? >──tidak──▶ error berkas
                                                                              │ya
                                       POST /api/ledger/statement  (preview, belum menulis)
                                                                              │
                                                                              ▼
                                                 [ Preview ] tiap baris ditandai:
                                                    ✓ valid baru   ✗ tidak valid   ≡ duplikat
                                                                              │
                                                   < Ada baris baru? >──tidak──▶ "Tidak ada baris baru untuk diimpor."
                                                                              │ya
                                                     ( centang baris ) ─▶ ( Impor pilihan (n) )
                                                                              │
                                       POST /api/ledger { type: statement.import, previewId, selected }
                                                                              │
                                    < Preview kedaluwarsa? >──ya──▶ STATEMENT_REVIEW_EXPIRED ─▶ tinjau ulang
                                                                              │tidak
                                    < Duplikat berubah sejak preview? >──ya──▶ STATEMENT_DUPLICATES_CHANGED
                                                                              │tidak
                                              {{ tulis baris terpilih + Statement key }}
                                                                              │
                                                     "Transaksi pilihan berhasil diimpor." ─▶ [ Aktivitas ]

 Tutup preview tanpa konfirmasi ─▶ tidak ada transaksi ditambahkan.
 Kunci duplikat: rekening + tanggal + arah + jumlah + deskripsi ternormalisasi.
```

### 8.6 Alur cari, koreksi, dan batalkan (F5)

```
 [ Beranda ] aktivitas terbaru ──┐
 [ Detail pengeluaran ] ─────────┼──▶ [ Aktivitas ] ( cari teks / saring jenis )
                                 │            │
                                 │   < Ada hasil? >──tidak──▶ ( Hapus saringan )
                                 │            │ya
                                 └────────────▼
                                     [ Detail transaksi ]
                                      tampil: jumlah, tanggal, akun tersimpan
                                      transfer: tampil dua akun
                                              │
                         ┌────────────────────┴────────────────────┐
                         ▼                                         ▼
                ( Ubah ) ─▶ ( Simpan perubahan )          ( Batalkan ) ─▶ < Konfirmasi? >
                {{ transaction.edit, version }}                             │ya
                         │                                  {{ transaction.undo }}
              < Versi masih terbaru? >──tidak──▶ reload, lalu coba lagi     │
                         │ya                                                │
                         ▼                                                  ▼
      saldo akun lama dikembalikan, akun baru didebit,        efek entri dibalik
      total pengeluaran disesuaikan dengan jumlah baru

 Entri sudah tidak ada ─▶ tautan kembali ke Aktivitas.
```

### 8.7 Alur transfer, tagihan, dan tabungan (F6)

```
 TRANSFER
 [ Akun & saldo ] ─( Transfer )─▶ ( akun asal ≠ akun tujuan, jumlah ) ─▶ < Saldo asal cukup? >
                                                                          │tidak ──▶ INSUFFICIENT_BALANCE
                                                                          │ya
                                                              {{ account.transfer }}
                                                 asal turun, tujuan naik, total dana dan pengeluaran tetap

 TAGIHAN
 [ Arus kas ] ─( Tambah / ubah pembayaran )─▶ ( judul, jumlah, jatuh tempo, berulang, reminder )
                                                         │
                                           {{ bill.create }} / {{ bill.edit + version }}
                                           hanya forecast berubah, tidak ada transaksi
                                                         │
 [ Detail pembayaran ] ─( Tandai lunas )─▶ ( pilih akun ) ─▶ ( konfirmasi )
                                                         │
                                                 {{ bill.pay }}
                                  1 pengeluaran + (bulanan) kemunculan berikutnya dijadwalkan sekali
                                  edit dari versi stale ditolak

 SIKLUS
 [ Arus kas ] ─( hari mulai siklus 1..28 )─▶ {{ cashflow.cycle }}

 TABUNGAN
 [ Target tabungan ] ─( nama, target )─▶ {{ goal.update }}
                     ─( Pindahkan ke tabungan, akun asal, jumlah )─▶ {{ goal.contribute }}
                       saldo harian turun, progres tabungan naik, bukan pengeluaran, bukan pemasukan
```

### 8.8 Alur preferensi dan reminder (F7a)

```
 [ Pengaturan ]
    ├─( Bahasa EN / ID )─────────────▶ {{ settings.update language }}
    ├─( Panduan aktif / mati )───────▶ {{ settings.update coaching }}
    │        └─ aktif ─▶ [ Panduan ] ─( Membantu / Lewati )─▶ {{ coaching.respond }}  tanpa skor
    ├─( Cek kondisi keuangan )───────▶ [ Cek kondisi keuangan ] ─( Stabil / Khawatir )─▶ {{ wellbeing.checkin }}
    └─( Reminder )─▶ < Platform? >
                        │Web ─▶ jelaskan reminder tidak tersedia di Web
                        │Android
                        ▼
                  < Android 13+? >──ya──▶ minta izin notifikasi
                        │                    │ditolak ─▶ jelaskan
                        │                    │ditolak permanen ─▶ ( Buka pengaturan )
                        │                    │diberikan
                        ▼◀───────────────────┘
               {{ settings.update notifications=true }}
               jadwalkan reminder lokal 09.00 sehari sebelum jatuh tempo (atau hari jatuh tempo)
               sinkron dengan perubahan tagihan, batal saat dimatikan
               reminder terjadwal BUKAN bukti reminder terkirim
```

### 8.9 Alur Space dan undangan (F7b)

```
 RANI (owner)                                     SERVER                                DIMAS (mate)
 [ Pengaturan ] ─▶ [ Space ]
 ( Buat Space ) ──────────────────────▶ POST /api/spaces
                                        owner = Rani
 ( Undang ) ──────────────────────────▶ POST /api/spaces/{id}/invite
                                        undangan + kedaluwarsa
        tautan undangan ───────────────────────────────────────────────────────▶ buka /join
                                                                                     │
                                                                          < Sudah masuk? >──tidak──▶ Masuk Google
                                                                                     │ya
                                        POST /api/spaces/join ◀──────────────── ( Terima )
                                        cek undangan, tambah member
                                                │
 [ Space ] anggota bertambah ◀──────────────────┴─────────────────────────────▶ [ Space ] aset & target bersama
 ( Keluarkan anggota ) ───────────────▶ DELETE /members/{userId}  (owner saja)
                                        POST /api/spaces/{id}/leave ◀────────── ( Keluar dari Space )
 ( Ubah aset / target ) ──────────────▶ /api/spaces/{id}/assets  (cek keanggotaan dan peran)

 Undangan TIDAK memberi akses ke transaksi pribadi, Sheet pribadi, atau Drive pihak lain.
```

### 8.10 Alur top-up kredit di Web (F7c)

```
 [ Pengaturan ] ─( Top-up )─▶ < Platform? >──Android──▶ tidak ada checkout native
                                   │Web
                                   ▼
                       GET /api/topup/config  (preset, minimum, undangan khusus)
                                   │
                       ( pilih nominal ≥ minimum )
                                   │
                       POST /api/topup/orders  ─▶ order berlaku 60 menit
                                   │
                       ( bayar lewat kanal yang aktif )
                                   │
                       < Pembayaran terkonfirmasi server? >
                         │tidak / batal ─▶ tidak ada grant kredit
                         │ya
                         ▼
               grant idempoten per key, credit lot 30 hari
                         │
               GET /api/billing/balance ─▶ saldo kredit baru
```

### 8.11 Alur disconnect dan logout (F8)

```
 [ Pengaturan ]
    ├─( Putuskan Sheet )─▶ < Konfirmasi? >──ya──▶ POST /api/sheets/disconnect
    │                                               hapus metadata koneksi, cache snapshot,
    │                                               preview mutasi untuk workbook itu
    │                                               Sheet dan foto Drive TETAP ADA
    │                                                        │
    │                                                        ▼
    │                                               [ Persiapan awal ] (sambung ulang)
    │
    └─( Keluar )─▶ POST /api/auth/logout ─▶ akhiri sesi, akun dan berkas tetap ─▶ [ Masuk ]

 Pengguna berikutnya di perangkat yang sama tidak melihat total, preview mutasi,
 atau pending write milik pengguna sebelumnya.
```

### 8.12 Alur status error dan pemulihan (lintas fitur)

```
                              ( buka layar yang butuh data )
                                           │
                               < Muat pertama berhasil? >
                                │tidak                  │ya
                                ▼                       ▼
            "Google Sheet Anda tidak bisa dimuat.   tampilkan snapshot + waktu terakhir diperiksa
             Muat ulang dari Sheet untuk                        │
             mencoba lagi."                         < Muat berikutnya gagal? >──ya──▶ tandai "belum terbaru"
             (BUKAN nol)                                        │tidak                (jumlah lama tetap tampil)
                                                                ▼
                                                     ( tulis perubahan )
                                                                │
                                                  < Response hilang? >──ya──▶ tampil pending
                                                                │tidak          │
                                                                │       retry dengan operation key SAMA,
                                                                │       pengguna SAMA, workbook SAMA
                                                                │               │
                                                  < Konflik revisi? >◀──────────┘
                                                    │ya ─▶ refresh, lalu coba lagi
                                                    │tidak
                                                    ▼
                                              muat snapshot terkonfirmasi

 Writer lintas instans tidak bisa dikoordinasi dengan aman ─▶ tolak write.
 Pending write tidak pernah dikirim ke workbook lain.
```

---

## 9. Screen inventory

### 9.1 Layar aplikasi (satu UI, 18 layar plus layar pendukung)

Nama layar diambil dari `spec/wording.txt` (key `demo.<id>`). Berkas implementasi ada di `apps/expo-compat/src/demo/screens/`.

| No | ID | Nama (ID) | Nama (EN) | Berkas | Tab | Fungsi utama | Command ledger |
|---|---|---|---|---|---|---|---|
| 1 | welcome | Selamat datang | Welcome | `WelcomeScreen.tsx` | tanpa | Sambutan dan janji produk | tidak ada |
| 2 | setup | Persiapan awal | Initial setup | `SetupScreen.tsx` | tanpa | Pilih atau buat workbook, akun pertama | `account.create`, `onboarding.complete` |
| 3 | home | Beranda | Home | `HomeScreen.tsx` | Beranda | Pengeluaran hari ini, akun harian, aktivitas terbaru, kotak masuk | tidak ada |
| 4 | expense | Tambah pengeluaran | Add expense | `ExpenseScreen.tsx` | Ambil struk | Catat pengeluaran manual | `transaction.create` |
| 5 | receipt | Ambil struk | Capture receipt | `ReceiptScreen.tsx` | Ambil struk | Kamera dan galeri | `receipt.photo` |
| 6 | inbox | Kotak masuk struk | Receipt inbox | `InboxScreen.tsx` | Ambil struk | Daftar struk pending | tidak ada |
| 7 | receiptReview | Tinjau struk | Review receipt | `ReceiptReviewScreen.tsx` | Ambil struk | Koreksi dan putuskan | `receipt.update`, `receipt.approve`, `receipt.discard` |
| 8 | income | Catat pemasukan | Record income | `IncomeScreen.tsx` | Beranda | Catat pemasukan | `transaction.create` |
| 9 | activity | Aktivitas | Activity | `ActivityScreen.tsx` | Beranda | Cari, saring, impor mutasi | `statement.import` |
| 10 | transaction | Detail transaksi | Transaction details | `TransactionScreen.tsx` | Beranda | Ubah dan batalkan | `transaction.edit`, `transaction.undo` |
| 11 | spending | Detail pengeluaran | Spending details | `SpendingScreen.tsx` | Beranda | Rincian pengeluaran per periode | tidak ada |
| 12 | accounts | Akun & saldo | Accounts | `AccountsScreen.tsx` | Beranda | Saldo, tambah akun, transfer | `account.create`, `account.transfer` |
| 13 | cashflow (plans) | Arus kas | Cash flow | `PlansScreen.tsx` | Arus kas | Pemasukan, pengeluaran, tagihan mendatang, siklus | `cashflow.cycle` |
| 14 | payment (bill) | Detail pembayaran | Payment details | `BillScreen.tsx` | Arus kas | Tambah, ubah, tandai lunas | `bill.create`, `bill.edit`, `bill.pay` |
| 15 | goal | Target tabungan | Savings goal | `GoalScreen.tsx` | Arus kas | Target dan kontribusi | `goal.update`, `goal.contribute` |
| 16 | coaching | Panduan | Coaching | `CoachingScreen.tsx` | Arus kas | Saran opsional | `coaching.respond` |
| 17 | settings | Pengaturan | Settings | `SettingsScreen.tsx` | header | Bahasa, reminder, Space, top-up, disconnect, logout | `settings.update` |
| 18 | wellbeing | Cek kondisi keuangan | Well-being check-in | `WellbeingScreen.tsx` | header | Cek perasaan tanpa skor | `wellbeing.checkin` |
| + | spaces | Space | Spaces | `SpacesScreen.tsx` | header | Buat, pilih, undang, keluarkan | API Space |
| + | join | Gabung | Join | `JoinScreen.tsx`, `app/join.tsx` | tanpa | Terima undangan | API Space |
| + | topup | Top-up | Top-up | `app/topup.tsx` | tanpa | Top-up kredit (Web saja) | API top-up |
| + | statement | Impor mutasi rekening | Statement import | `StatementImport.tsx` | Beranda | Preview dan konfirmasi | `statement.import` |

Bottom nav tampil di semua layar kecuali Selamat datang, Persiapan awal, dan Tinjau struk. Tab aktif: Ambil struk untuk `receipt`, `expense`, `inbox`, `receiptReview`; Arus kas untuk `plans`, `bill`, `goal`, `coaching`; sisanya Beranda.

### 9.2 Route

| Route | Owner | Isi |
|---|---|---|
| `/` dan `/id` | Next.js | Marketing site EN dan ID |
| `/rn` | Ekspor Expo Web yang disajikan Next.js dari origin yang sama | Aplikasi terhubung |
| `/demo` | Expo Router | Satu UI dalam mode preview in-memory, fixture lokal, atau terhubung |
| `/join` | Expo Router | Terima undangan Space |
| `/space` | Expo Router | Space |
| `/topup` | Expo Router (Web) | Top-up kredit |
| `/privacy` dan halaman legal | Next.js | Privacy notice dua bahasa |
| `/admin` | Next.js | Operator. Non-admin mendapat 404. |

### 9.3 State wajib per layar

Setiap layar yang memuat data harus punya state berikut. State ini sudah diuji untuk fixture lokal di APP-07 dan wajib diuji ulang pada jalur terhubung yang diiklankan.

| State | Perilaku |
|---|---|
| Loading | Skeleton atau indikator, tanpa angka nol palsu |
| Empty | Penjelasan dan aksi berikutnya, misalnya kotak masuk kosong mengarahkan ke Ambil struk |
| Error saat load pertama | "tidak tersedia" dan Coba lagi |
| Stale | Angka lama dengan penanda "belum terbaru" dan waktu terakhir diperiksa |
| Offline | Indikator offline, write ditahan sebagai pending |
| Pending | Write menunggu konfirmasi dengan operation key asli |
| Ditolak | Pesan error code yang bisa dipahami, misalnya saldo tidak cukup |
| Permission ditolak | Pesan spesifik dan Buka pengaturan jika ditolak permanen |

---

## 10. Kebutuhan fungsional

Kode F1 sampai F8 mengikuti PRD Inggris agar traceability tetap sama. Setiap butir aturan diberi kode `F<n>.<m>` supaya bisa dirujuk dari user story dan uji.

### F1. Hubungkan Sheet atau buka ulang workspace

| Kode | Aturan |
|---|---|
| F1.1 | Saldo pribadi hanya tampil di aplikasi. Situs publik zippp.link menjelaskan ZIPPP dan menautkan ke aplikasi, tanpa saldo pribadi. |
| F1.2 | Di Web, server mengautentikasi sesi lewat cookie `zippp_sid` terenkripsi AES-256-GCM dan httpOnly. Klien bertanya ke `/api/auth/me` sebelum merender workspace. |
| F1.3 | Di Android, aplikasi membuka system browser. Redirect kembali diikat ke perangkat yang memulai login lewat one-time handoff dengan *verifier*. |
| F1.4 | Scope OAuth: `spreadsheets`, `drive.file`, `userinfo.email`. Tidak ada Gmail. `access_type=offline`, *refresh token* wajib. |
| F1.5 | `state` OAuth disimpan di cookie httpOnly berumur pendek. State tidak valid, consent tidak lengkap, atau identitas tidak terverifikasi tidak menyimpan kredensial dan tidak membuat sesi. |
| F1.6 | Hanya workbook kompatibel milik pengguna yang didaftar. Pengguna memilih satu atau membuat baru secara eksplisit. |
| F1.7 | Menyambung tidak pernah mengganti atau menulis ulang workbook yang sudah ada. Sambung ulang workbook lama mempertahankan tab dan mapping yang dikenal. |
| F1.8 | Pembuatan workbook memakai klaim *create-once* yang durable. Request bersamaan, atau request yang hasilnya tidak pasti, dengan judul sama tidak membuat workbook kedua. Retry hanya mengembalikan koneksi yang cocok. |
| F1.9 | Pengguna pertama menamai akun bank, e-wallet, tunai, atau tabungan dan memasukkan saldo awal. Pengguna lama melihat catatan terkonfirmasi. |
| F1.10 | Consent ditolak, penyimpanan tidak tersedia, atau ledger mati ditampilkan sebagai masalah. Saldo contoh tidak pernah menggantikan. |

### F2. Catat manual dan pahami hasilnya

| Kode | Aturan |
|---|---|
| F2.1 | Jumlah harus bilangan bulat aman (*safe integer*) rupiah, minimal 1, maksimal 1.000.000.000.000. |
| F2.2 | Deskripsi wajib, maksimal 200 karakter setelah dipangkas. Kategori opsional. |
| F2.3 | Tanggal berformat `YYYY-MM-DD` dan harus tanggal yang valid. |
| F2.4 | Akun harus ada di ledger pengguna. Jika tidak, `ACCOUNT_NOT_FOUND` (404). |
| F2.5 | Pengeluaran mengurangi saldo akun terpilih dan dihitung sebagai pengeluaran pada tanggal entri. |
| F2.6 | Pemasukan menambah saldo akun penerima tanpa mengubah total pengeluaran. |
| F2.7 | Batal tidak menyentuh Sheet. |
| F2.8 | Setelah reload, Beranda dan Detail transaksi sama dengan Sheet. |
| F2.9 | Teks pengguna ditulis sebagai nilai RAW, sehingga deskripsi yang diawali `=` tetap teks dan tidak menjadi rumus. |
| F2.10 | Jika belum ada akun, arahkan pengguna ke Persiapan awal. |
| F2.11 | Beranda bisa menyembunyikan angka pengeluaran mingguan dan saldo harian secara terpisah. |

### F3. Tangkap sekarang, tinjau nanti

| Kode | Aturan |
|---|---|
| F3.1 | Kamera tidak tersedia: tawarkan catat manual. |
| F3.2 | Izin kamera ditolak permanen: pesan spesifik dan Buka pengaturan, jalur galeri tetap berfungsi. |
| F3.3 | Aplikasi terhubung menyimpan foto di Drive pengguna dan menyimpan referensi `drive:<fileId>` di baris Receipts. Gambar tidak disimpan di server ZIPPP. |
| F3.4 | Metadata gambar yang sensitif dihapus sebelum upload. |
| F3.5 | Pengeluaran tidak berubah saat foto tiba. Status struk `pending`. |
| F3.6 | Jumlah, pedagang, dan tanggal yang tidak diketahui dibiarkan kosong. Mock extraction di fixture lokal diberi label. |
| F3.7 | Pengguna memeriksa kolom dan akun, lalu memilih Setujui sebagai pengeluaran, Simpan untuk nanti, atau Buang struk. |
| F3.8 | Setujui & berikutnya membuka struk berikutnya, yang tetap butuh approval-nya sendiri. |
| F3.9 | Response hilang: pakai ulang Upload ID dan approval key asli. Hasil akhirnya satu foto dan satu pengeluaran. |
| F3.10 | Struk yang disetujui menyimpan `transactionId`. Transaksi menyimpan `receiptId`. |

### F4. Pilih baris mutasi yang diimpor

| Kode | Aturan |
|---|---|
| F4.1 | Terima CSV atau XLSX maksimal 256 KiB dan 100 baris. PDF bank tidak didukung. |
| F4.2 | Setiap baris butuh tanggal, deskripsi, dan jumlah bertanda dalam rupiah bulat. |
| F4.3 | Preview menandai baris tidak valid dan duplikat sebelum menulis apa pun. |
| F4.4 | Saat konfirmasi, server memeriksa ulang kecocokan rekening, tanggal, arah, jumlah, dan deskripsi ternormalisasi (`statementKey`). |
| F4.5 | Preview kedaluwarsa: `STATEMENT_REVIEW_EXPIRED` (409). Baris terpilih kini duplikat: `STATEMENT_DUPLICATES_CHANGED` (409). Pilihan tidak valid: `STATEMENT_INVALID_SELECTION` (400). |
| F4.6 | Impor mutasi yang sama dua kali tidak pernah mencatat baris yang sama dua kali. |
| F4.7 | Fitur ini dibatasi oleh entitlement tier (`canImportStatements`). |

### F5. Cari, koreksi, atau batalkan

| Kode | Aturan |
|---|---|
| F5.1 | Tampilkan jumlah, tanggal, dan akun tersimpan sebelum pengguna mengubah. |
| F5.2 | Koreksi memperbarui entri yang memenuhi syarat di tempat. |
| F5.3 | Pindah akun mengembalikan saldo akun lama dan mendebit akun baru. Total pengeluaran mengikuti jumlah baru. |
| F5.4 | Batalkan membalik efek entri setelah konfirmasi. |
| F5.5 | Transfer menampilkan dua akun. |
| F5.6 | Setiap transaksi membawa `version`. Perubahan dari versi stale ditolak, klien melakukan refresh lalu mencoba lagi. |
| F5.7 | Pencarian tanpa hasil menawarkan hapus saringan. Entri yang sudah tidak ada menautkan kembali ke Aktivitas. |

### F6. Pindahkan uang, menabung, dan bayar tagihan

| Kode | Aturan |
|---|---|
| F6.1 | Transfer butuh dua akun berbeda dan jumlah. Ditolak jika saldo asal tidak cukup (`INSUFFICIENT_BALANCE`, 409). Total dana dan pengeluaran tetap. |
| F6.2 | Target tabungan punya nama dan target. Kontribusi memindahkan uang dari akun non-tabungan ke akun tabungan target. Bukan pengeluaran, bukan pemasukan. |
| F6.3 | Tagihan menyimpan judul, jumlah, jatuh tempo, berulang, reminder. Menjadwalkan hanya mengubah forecast. |
| F6.4 | Tandai lunas meminta akun dan konfirmasi, mencatat satu pengeluaran, dan untuk tagihan bulanan menjadwalkan kemunculan berikutnya sekali (`nextBillId`). |
| F6.5 | Edit tagihan berdasarkan versi lama ditolak. |
| F6.6 | Hari mulai siklus 1 sampai 28 (`MAX_CYCLE_DAY`). |

### F7. Preferensi, berbagi, dan billing

| Kode | Aturan |
|---|---|
| F7.1 | Bahasa EN atau ID tersimpan di tab Settings. |
| F7.2 | Panduan bersifat opsional. Respons hanya `helpful` atau `skip`. Ditolak jika panduan mati (`COACHING_DISABLED`). Tidak ada skor keuangan. |
| F7.3 | Cek kondisi keuangan hanya `steady` atau `concern`, disimpan di tab Journal, tidak mengubah catatan keuangan. |
| F7.4 | Reminder Android butuh izin (Android 13+), bisa dimatikan, dijadwalkan lokal pukul 09.00 sehari sebelum jatuh tempo atau pada hari jatuh tempo. Web menjelaskan bahwa reminder tidak tersedia. Tidak ada push server. Tidak ada pengambilan isi notifikasi. |
| F7.5 | Space: owner membuat Space, mengundang *mate*. Penerima yang sudah login menerima lewat Gabung. Peran `owner` atau `member`. |
| F7.6 | Server memeriksa keanggotaan dan peran pada setiap aksi Space, termasuk mengeluarkan anggota, keluar, dan mengubah aset atau target bersama. |
| F7.7 | Undangan bukan akses ke transaksi atau Drive orang lain. Aset dan target Space disimpan sebagai catatan server terpisah, bukan Sheet bersama. |
| F7.8 | Top-up hanya di Web memakai alur order server yang ada. Pembatalan atau pembayaran belum terkonfirmasi bukan grant kredit. Native tidak punya checkout. |

### F8. Pergi dengan aman

| Kode | Aturan |
|---|---|
| F8.1 | Disconnect di Pengaturan melepas Sheet terpilih. Baris dan foto tetap di Drive pengguna. |
| F8.2 | Logout mengakhiri sesi, akun dan berkas tetap ada. |
| F8.3 | Saat kembali, minta login atau sambung ulang sesuai kebutuhan. |
| F8.4 | Sediakan instruksi terpisah untuk penghapusan akun dan support. Pencabutan izin Google diarahkan ke `myaccount.google.com/permissions`. |
| F8.5 | Pengguna berikutnya tidak pernah melihat total, preview mutasi, atau pending write milik pengguna sebelumnya. |
| F8.6 | Pencabutan perangkat (`/api/auth/device/revoke`) membuat kredensial perangkat itu ditolak, dan pemulihan perangkat tidak menampilkan workspace untuk kredensial yang ditolak. |

### F9. Admin dan operator

| Kode | Aturan |
|---|---|
| F9.1 | Semua route `/api/admin/*` dan `/admin` mengembalikan 404 untuk non-admin, termasuk pengguna yang belum login. |
| F9.2 | Grant kredit manual idempoten per key. Grant dengan alasan menulis pemberitahuan sekali tampil dan mengirim email. Email yang gagal tidak memblokir grant. |
| F9.3 | Undangan eksklusif: admin menambah email, server membuat link unik `/?invite=<kode>` yang diklaim sekali oleh akun Google yang cocok. |
| F9.4 | Operator tidak punya akses baca ke Sheet atau Drive pengguna. |

---

## 11. User stories lengkap

Format: *Sebagai <peran>, saya ingin <kemampuan>, supaya <manfaat>.* Acceptance criteria ditulis dengan pola Given, When, Then. Prioritas: **P0** wajib untuk beta Web, **P1** ikut jika sudah teruji di channel-nya, **P2** setelah rilis pertama.

Enam story utama dari PRD Inggris (S1 sampai S6) dipertahankan sebagai uji gate dan dipetakan ke ID baru.

### Epic E1. Akses dan akun

**US-01 Login dengan Google (P0)**
Sebagai pengguna baru, saya ingin login dengan akun Google, supaya tidak perlu membuat password baru.
- **Given** saya belum login, **when** saya menekan "Atur keuanganku" dan menyetujui scope, **then** saya kembali ke aplikasi dalam keadaan sudah login.
- **Given** saya menolak consent, **then** saya tetap di layar login dengan pesan jelas dan tidak melihat data contoh.
- **Given** consent tidak lengkap (tanpa *refresh token*), **then** tidak ada kredensial disimpan dan tidak ada sesi dibuat.
- Rujukan: F1.2, F1.4, F1.5, F1.10.

**US-02 Tetap login saat membuka ulang (P0)**
Sebagai pengguna lama, saya ingin aplikasi mengingat sesi saya, supaya tidak harus login setiap kali.
- **Given** saya pernah login di browser ini, **when** saya membuka `/rn`, **then** aplikasi memeriksa `/api/auth/me` dan langsung membuka Beranda.
- **Given** cookie sesi tidak ada atau tidak valid, **then** saya diarahkan ke layar login.

**US-03 Login dari Android tanpa kode pairing (P1)**
Sebagai pengguna Android, saya ingin login lewat system browser lalu kembali ke aplikasi, supaya alur login sama mudahnya dengan Web.
- **Given** saya menekan login di aplikasi, **then** Chrome terbuka ke consent screen Google.
- **When** consent selesai, **then** aplikasi menerima one-time handoff yang hanya berlaku untuk perangkat yang memulai.
- Handoff yang dipakai ulang atau dari perangkat lain ditolak.

**US-04 Logout (P0)**
Sebagai pengguna, saya ingin logout, supaya orang lain di perangkat ini tidak bisa melihat keuangan saya.
- **When** saya menekan Keluar (logout), **then** sesi berakhir, cache dan preview saya dibersihkan, dan Sheet serta foto saya tetap ada.

**US-05 Cabut perangkat (P1)**
Sebagai pengguna dengan beberapa perangkat, saya ingin mencabut perangkat yang hilang, supaya perangkat itu tidak bisa lagi membaca ledger saya.
- **Given** perangkat sudah dicabut, **when** perangkat itu mencoba memulihkan sesi, **then** ditolak dan tidak ada workspace yang tampil.

### Epic E2. Persiapan workbook

**US-06 Buat workbook baru secara eksplisit (P0, S1)**
Sebagai pengguna pertama kali, saya ingin membuat Sheet baru dengan satu tombol, supaya saya bisa mulai tanpa membangun spreadsheet.
- **Given** belum ada workbook tersambung, **when** saya mengonfirmasi Buat, **then** satu workbook dengan tab Accounts, Transactions, Bills, Receipts, Settings, Journal, dan `_zippp_ops` dibuat di Drive saya.
- **When** saya mereload, **then** workbook yang sama terbuka, tanpa workbook duplikat dan tanpa baris contoh.
- **Given** response request create hilang, **when** saya mencoba lagi, **then** sistem menemukan workbook yang baru dibuat dan tidak membuat yang kedua.

**US-07 Pilih workbook yang sudah saya punya (P0)**
Sebagai pengguna yang pernah memakai ZIPPP, saya ingin menyambung ulang Sheet lama, supaya catatan lama saya tetap dipakai.
- Daftar hanya berisi workbook kompatibel milik saya.
- Menyambung tidak mengubah baris Google yang sudah ada dan mempertahankan tab My spending serta mapping yang dikenal.

**US-08 Buat akun pertama dengan saldo awal (P0)**
Sebagai pengguna baru, saya ingin menambahkan Tunai dengan saldo Rp100.000, supaya Beranda langsung menunjukkan posisi saya.
- **Given** workbook tersambung tanpa akun, **when** saya mengisi nama, jenis (bank, e-wallet, tunai, tabungan), dan saldo, **then** akun tercatat dan saya masuk Beranda.

**US-09 Buka Sheet saya di Google (P1)**
Sebagai pengguna, saya ingin membuka Sheet saya langsung dari aplikasi, supaya saya tahu catatan saya ada di luar ZIPPP.
- Tautan membuka workbook yang tersambung di Google Sheets.

### Epic E3. Beranda dan pemantauan

**US-10 Lihat posisi uang hari ini (P0)**
Sebagai pengguna, saya ingin melihat pengeluaran hari ini, saldo akun harian, dan aktivitas terbaru, supaya tahu posisi saya dalam sekali lihat.
- Angka di Beranda sama dengan Sheet setelah reload.
- Gagal load pertama menampilkan "tidak tersedia" dan Coba lagi, bukan nol.

**US-11 Sembunyikan angka (P1)**
Sebagai pengguna yang membuka aplikasi di tempat umum, saya ingin menyembunyikan angka mingguan dan saldo harian secara terpisah, supaya orang di sebelah tidak melihat.
- Masing-masing tombol tampil atau sembunyi bekerja sendiri dan punya accessible name yang bisa dibaca screen reader.

**US-12 Lihat rincian pengeluaran (P1)**
Sebagai pengguna, saya ingin melihat rincian pengeluaran per kategori dan periode, supaya tahu uang saya paling banyak ke mana.
- Dari Detail pengeluaran saya bisa membuka transaksi tersimpan.

**US-13 Tahu data sudah stale (P0)**
Sebagai pengguna, saya ingin tahu jika angka belum terbaru, supaya tidak mengambil keputusan dari data lama.
- **Given** load berikutnya gagal, **then** angka lama tetap tampil dengan penanda belum terbaru dan waktu terakhir diperiksa.

### Epic E4. Pencatatan manual

**US-14 Catat pengeluaran tanpa struk (P0, S2)**
Sebagai pembayar tunai, saya ingin mencatat makan siang secara manual, supaya saldo saya sesuai dengan yang saya bayar.
- **Given** Tunai Rp100.000, **when** saya menyimpan pengeluaran Rp20.000, **then** setelah reload Tunai Rp80.000 dan Aktivitas berisi satu pengeluaran.
- **When** saya membatalkan sebelum menyimpan, **then** saldo dan Aktivitas tidak berubah.
- **When** saya mencoba menyimpan Rp0, **then** formulir tetap terbuka dengan pesan validasi.

**US-15 Catat pemasukan (P0)**
Sebagai pengguna, saya ingin mencatat pemasukan Rp10.000, supaya saldo bertambah tanpa mengubah total pengeluaran.
- **Given** Tunai Rp80.000, **when** saya mencatat pemasukan Rp10.000, **then** Tunai Rp90.000 dan pengeluaran tidak berubah.

**US-16 Deskripsi aman dari rumus (P0)**
Sebagai pengguna, saya ingin deskripsi seperti "=SUM" tersimpan sebagai teks, supaya Sheet saya tidak menjalankan rumus yang tidak saya maksud.
- Nilai ditulis RAW dan tampil persis di Sheet.

**US-17 Kategori opsional (P1)**
Sebagai pengguna yang terburu-buru, saya ingin bisa melewati kategori, supaya pencatatan tetap cepat.
- Transaksi tanpa kategori tampil sebagai Tanpa kategori.

### Epic E5. Struk

**US-18 Potret struk dan simpan ponsel (P0, S3)**
Sebagai orang di kasir, saya ingin memotret struk lalu menyimpan ponsel, supaya tidak harus menyetujui jumlah yang belum saya baca.
- **When** saya memotret, **then** satu foto tersimpan di Drive saya dan struk pending muncul di Kotak masuk struk.
- Saldo tidak berubah.

**US-19 Pilih foto dari galeri (P1)**
Sebagai pengguna, saya ingin memilih foto struk yang sudah ada, supaya struk lama juga bisa dicatat.
- Jalur galeri tetap berfungsi walaupun izin kamera ditolak.

**US-20 Tinjau dan setujui struk (P0, S3)**
Sebagai pengguna, saya ingin mengoreksi jumlah, pedagang, tanggal, dan akun lalu menyetujui, supaya pengeluaran tercatat benar.
- Kolom yang tidak diketahui kosong.
- **When** saya menyetujui sekali lalu request yang sama dikirim ulang, **then** hasilnya satu foto dan satu pengeluaran.

**US-21 Simpan struk untuk nanti (P0)**
Sebagai pengguna yang tidak bisa membaca struk sekarang, saya ingin menyimpannya sebagai draf, supaya bisa dilanjutkan nanti.
- Struk kembali ke kotak masuk dengan isian yang sudah saya ketik, tanpa pengeluaran.

**US-22 Buang struk (P0)**
Sebagai pengguna, saya ingin membuang struk yang salah foto, supaya kotak masuk bersih.
- Struk keluar dari antrean review dan tidak menghasilkan pengeluaran.

**US-23 Setujui dan lanjut ke berikutnya (P1)**
Sebagai pengguna dengan banyak struk, saya ingin langsung pindah ke struk berikutnya setelah menyetujui, supaya review cepat.
- Struk berikutnya terbuka dan tetap butuh approval-nya sendiri.

**US-24 Kamera ditolak (P0)**
Sebagai pengguna yang pernah menolak izin kamera, saya ingin tahu cara menyalakannya, supaya bisa memotret struk.
- Ditolak permanen: pesan "Akses kamera untuk ZIPPP mati. Nyalakan di pengaturan ponsel untuk memotret struk." dan tombol Buka pengaturan.
- Kamera tidak tersedia: arahkan ke catat manual.

**US-25 Lihat foto struk dari transaksi (P2)**
Sebagai pengguna, saya ingin membuka foto struk dari detail transaksi, supaya punya bukti.
- Transaksi dengan `receiptId` menautkan ke file Drive.

### Epic E6. Mutasi rekening

**US-26 Impor baris yang belum tercatat (P0, S4)**
Sebagai pemegang mutasi rekening, saya ingin melihat baris mana yang sudah tercatat, supaya hanya mengimpor sisanya.
- **Given** berkas berisi satu baris yang cocok dan satu baris baru, **when** saya mengimpor baris baru, **then** satu transaksi tercatat.
- **When** saya membuka preview berkas yang sama lagi, **then** kedua baris tidak bisa diimpor ulang.

**US-27 Tahu baris yang tidak valid (P0)**
Sebagai pengguna, saya ingin baris yang salah format ditandai sebelum impor, supaya saya tahu apa yang dilewati.
- Baris tanpa tanggal, deskripsi, atau jumlah bulat ditandai tidak valid dan tidak bisa dipilih.

**US-28 Preview kedaluwarsa (P0)**
Sebagai pengguna yang meninggalkan preview terlalu lama, saya ingin diminta meninjau ulang, supaya tidak mengimpor data stale.
- Server mengembalikan `STATEMENT_REVIEW_EXPIRED` dan klien membuka ulang preview.

**US-29 Batas berkas (P0)**
Sebagai pengguna, saya ingin tahu batas ukuran berkas, supaya tidak bingung saat ditolak.
- Berkas di atas 256 KiB atau 100 baris ditolak dengan pesan. PDF tidak diterima.

### Epic E7. Aktivitas dan koreksi

**US-30 Cari dan saring aktivitas (P0)**
Sebagai pengguna, saya ingin mencari teks dan menyaring jenis transaksi, supaya cepat menemukan entri.
- Tanpa hasil: tombol Hapus saringan.

**US-31 Perbaiki akun yang salah pilih (P0, S5)**
Sebagai pengguna lama, saya ingin memindahkan makan siang dari e-wallet ke Tunai, supaya saldo keduanya masuk akal.
- Saldo e-wallet dikembalikan, Tunai didebit, total pengeluaran tetap.

**US-32 Ubah jumlah (P0)**
Sebagai pengguna, saya ingin mengubah pengeluaran Rp20.000 menjadi Rp18.000, supaya sesuai struk.
- **Given** Tunai Rp85.000 setelah transfer, **when** saya mengoreksi, **then** Tunai Rp87.000 dan pengeluaran tercatat Rp18.000.

**US-33 Batalkan transaksi (P0)**
Sebagai pengguna, saya ingin membatalkan entri yang salah dengan konfirmasi, supaya efeknya hilang.
- Efek entri dibalik setelah konfirmasi. Tanpa konfirmasi tidak ada perubahan.

**US-34 Tolak perubahan stale (P0)**
Sebagai pengguna dengan dua perangkat, saya ingin perubahan dari versi lama ditolak, supaya perubahan terbaru tidak tertimpa.
- Versi tidak cocok: klien melakukan refresh lalu menawarkan coba lagi.

### Epic E8. Akun dan transfer

**US-35 Tambah akun (P1)**
Sebagai pengguna, saya ingin menambah e-wallet baru, supaya semua tempat uang tercatat.
- Akun baru tampil di Akun & saldo dan di account picker.

**US-36 Transfer antarakun (P1)**
Sebagai pengguna, saya ingin memindahkan uang dari bank ke e-wallet, supaya saldo keduanya benar.
- Akun asal dan tujuan harus berbeda. Saldo asal tidak cukup ditolak. Total dana dan pengeluaran tetap.

### Epic E9. Arus kas dan tagihan

**US-37 Atur hari gajian (P1)**
Sebagai karyawan bergaji tanggal 25, saya ingin siklus dimulai tanggal 25, supaya arus kas mengikuti gaji saya.
- Hari 1 sampai 28 diterima, di luar itu ditolak.

**US-38 Tambah tagihan (P1)**
Sebagai pengguna, saya ingin menambah tagihan listrik bulanan, supaya tahu uang yang sudah terpakai nanti.
- Tagihan muncul di Arus kas sebagai forecast, tanpa transaksi.

**US-39 Ubah tagihan yang belum lunas (P1)**
Sebagai pengguna, saya ingin mengubah jumlah tagihan, supaya forecast tepat.
- Forecast berubah, tidak ada transaksi. Edit dari versi lama ditolak.

**US-40 Tandai tagihan lunas (P1)**
Sebagai pengguna, saya ingin menandai listrik lunas dari rekening bank, supaya pengeluaran tercatat sekali.
- Satu pengeluaran tercatat dari akun terpilih. Tagihan bulanan menjadwalkan bulan berikutnya sekali.

**US-41 Reminder tagihan di Android (P1)**
Sebagai pengguna Android, saya ingin diingatkan sehari sebelum jatuh tempo, supaya tidak telat bayar.
- Izin diminta saat saya menyalakan reminder. Ditolak dijelaskan. Reminder dijadwalkan pukul 09.00 dan batal saat dimatikan.

**US-42 Penjelasan reminder di Web (P1)**
Sebagai pengguna Web, saya ingin tahu reminder tidak tersedia, supaya tidak mengira akan diingatkan.

### Epic E10. Tabungan

**US-43 Buat target tabungan (P1)**
Sebagai pengguna, saya ingin memberi nama dan target tabungan, supaya punya tujuan.

**US-44 Sisihkan uang ke tabungan (P1)**
Sebagai pengguna, saya ingin memindahkan Rp5.000 dari Tunai ke tabungan, supaya progres naik.
- Tunai turun Rp5.000, tabungan naik Rp5.000, pengeluaran dan pemasukan tetap.

### Epic E11. Pendampingan dan preferensi

**US-45 Ganti bahasa (P0)**
Sebagai pengguna, saya ingin memilih bahasa Indonesia atau Inggris, supaya nyaman membaca.
- Semua teks berasal dari `wording.txt` dan berganti tanpa mereload data.

**US-46 Panduan opsional (P1)**
Sebagai pengguna, saya ingin menyalakan atau mematikan panduan, supaya tidak diganggu jika tidak mau.
- Panduan mati: tidak ada saran. Respons hanya Membantu atau Lewati. Tidak ada skor.

**US-47 Cek kondisi keuangan (P1)**
Sebagai pengguna, saya ingin mencatat perasaan saya soal uang minggu ini, supaya bisa melihat polanya.
- Jawaban tersimpan di Journal dan tidak mengubah catatan keuangan.

### Epic E12. Space

**US-48 Buat Space (P1)**
Sebagai Rani, saya ingin membuat Space untuk rumah, supaya punya tempat aset dan target bersama.

**US-49 Undang mate (P1)**
Sebagai owner Space, saya ingin mengundang Dimas, supaya ia bisa ikut mengelola aset bersama.
- Undangan punya masa berlaku. Undangan tidak memberi akses ke transaksi pribadi.

**US-50 Terima undangan (P1)**
Sebagai Dimas, saya ingin menerima undangan setelah login, supaya bergabung ke Space Rani.
- Belum login: diminta login dulu. Undangan kedaluwarsa ditolak.

**US-51 Keluarkan anggota atau keluar dari Space (P1)**
Sebagai owner, saya ingin mengeluarkan anggota. Sebagai anggota, saya ingin keluar dari Space.
- Hanya owner yang bisa mengeluarkan. Server memeriksa peran di setiap aksi.

**US-52 Ubah aset dan target bersama (P1)**
Sebagai anggota, saya ingin memperbarui aset bersama, supaya semua anggota melihat angka yang sama.
- Bukan anggota: ditolak.

### Epic E13. Billing Web

**US-53 Lihat saldo kredit (P1)**
Sebagai pengguna Web, saya ingin melihat sisa kredit dan tanggal kedaluwarsa terdekat.

**US-54 Top-up kredit (P1)**
Sebagai pengguna Web, saya ingin top-up kredit dengan nominal preset, supaya fitur berbayar tetap jalan.
- Nominal di bawah minimum ditolak. Order batal tidak memberi kredit. Grant idempoten.

**US-55 Top-up dengan undangan khusus (P2)**
Sebagai pengguna undangan eksklusif, saya ingin minimum top-up lebih rendah sesuai undangan saya.

### Epic E14. Pergi

**US-56 Disconnect Sheet tanpa kehilangan data (P0, S6)**
Sebagai pemilik Sheet, saya ingin disconnect tanpa kehilangan baris atau foto.
- **When** saya disconnect, logout, dan pengguna lain login, **then** berkas asli tetap ada dan pengguna berikutnya tidak melihat catatan, preview, atau pending write saya.

**US-57 Minta penghapusan akun (P0)**
Sebagai pengguna, saya ingin tahu cara menghapus akun ZIPPP dan mencabut izin Google, supaya keluar sepenuhnya.

### Epic E15. Keandalan

**US-58 Response hilang tidak menggandakan uang (P0)**
Sebagai pengguna di jaringan buruk, saya ingin retry tidak mencatat transaksi kedua, supaya saldo tidak salah.
- Pending write dikirim ulang dengan operation key yang sama, untuk pengguna dan workbook yang sama.

**US-59 Dua concurrent writer (P0)**
Sebagai pengguna yang membuka Web dan Android bersamaan, saya ingin kedua write tercatat tepat sekali.
- Uji dua instans server: setiap perubahan terkonfirmasi bertahan tepat satu kali. Jika koordinasi lintas instans tidak aman, write ditolak.

**US-60 Ganti akun tanpa salah workbook (P0)**
Sebagai pengguna yang berganti akun Google, saya ingin pending write tidak terkirim ke workbook akun lain.

**US-61 Edit langsung di Sheet (P1)**
Sebagai pengguna yang mengedit Sheet langsung, saya ingin aplikasi membaca perubahan yang didukung, atau memberi tahu baris yang tidak bisa dibaca.
- Baris tidak terbaca memunculkan `LEDGER_UNREADABLE:<tab>:<baris>` dan aplikasi tidak menebak nilainya.

### Epic E16. Aksesibilitas

**US-62 Pakai tanpa mouse (P0)**
Sebagai pengguna keyboard, saya ingin menyelesaikan perjalanan utama dengan Tab, Enter, dan Escape.
- Fokus terlihat dengan focus ring `#34728F`.

**US-63 Pembaca layar (P0)**
Sebagai pengguna screen reader, saya ingin setiap kontrol punya nama dan setiap perubahan saldo diumumkan.

**US-64 Gerak dikurangi (P1)**
Sebagai pengguna yang sensitif terhadap animasi, saya ingin animasi Lottie berhenti jika reduced motion aktif.

**US-65 Jenis transaksi tanpa bergantung warna (P0)**
Sebagai pengguna buta warna, saya ingin setiap jenis transaksi diberi label teks, supaya tidak harus membedakan warna.

### Epic E17. Operator

**US-66 Route admin tersembunyi (P0)**
Sebagai operator, saya ingin non-admin mendapat 404 di semua route admin, supaya keberadaan admin tidak terungkap.

**US-67 Kelola undangan beta (P1)**
Sebagai operator, saya ingin menambah email tester dan membuat invite link, supaya akses beta terbatas.

**US-68 Grant kredit manual (P1)**
Sebagai operator, saya ingin memberi kredit dengan alasan, supaya bisa mengganti kerugian tester.
- Grant idempoten, pemberitahuan tampil sekali, email gagal tidak memblokir.

**US-69 Kill switch write darurat (P0)**
Sebagai operator, saya ingin mematikan write dan mengembalikan build sebelumnya, supaya insiden bisa dihentikan cepat.
- *Rollback drill* dan kill switch write dicatat sebelum undangan dikirim.

### 11.1 Matriks traceability story ke fitur

| Fitur | Story |
|---|---|
| F1 | US-01 sampai US-09 |
| F2 | US-10, US-11, US-13 sampai US-17 |
| F3 | US-18 sampai US-25 |
| F4 | US-26 sampai US-29 |
| F5 | US-12, US-30 sampai US-34 |
| F6 | US-35 sampai US-41, US-43, US-44 |
| F7 | US-42, US-45 sampai US-55 |
| F8 | US-04, US-05, US-56, US-57 |
| F9 | US-66 sampai US-69 |
| Lintas fitur | US-58 sampai US-65 |

---

## 12. Kebutuhan non-fungsional

### 12.1 Keamanan

| Kode | Kebutuhan |
|---|---|
| NF-SEC-01 | Autorisasi, isolasi pengguna dan Space, entitlement, dan pemeriksaan admin dilakukan di server. |
| NF-SEC-02 | Token Google (*access* dan *refresh*) dienkripsi saat disimpan dengan AES-256-GCM memakai `TOKEN_ENCRYPTION_KEY`. |
| NF-SEC-03 | Tidak ada rahasia di bundel klien, log, atau variabel `NEXT_PUBLIC_*`. |
| NF-SEC-04 | API mobile tetap gelap (`MOBILE_API_ENABLED`) sampai ada otorisasi terpisah. `MOBILE_JWT_SECRET` minimal 32 byte, production fail closed. |
| NF-SEC-05 | Build Android rilis tanpa origin *loopback*, tanpa jalur handoff lokal, tanpa *debug signing*. Penjaga ini tidak boleh dimatikan agar Preview lulus. |
| NF-SEC-06 | Kesalahan remote storage dicatat dan request langsung gagal (*fail loudly*), tanpa silent fallback ke `/tmp`. |
| NF-SEC-07 | Izin Android hanya yang dipakai di rilis: tanpa mikrofon, *overlay* hanya di debug. |

### 12.2 Privasi

| Kode | Kebutuhan |
|---|---|
| NF-PRV-01 | ZIPPP tidak menyimpan ledger keuangan pribadi kedua. |
| NF-PRV-02 | Telemetri tidak memuat foto, isi mutasi, jumlah uang, kredensial, atau nomor rekening. |
| NF-PRV-03 | Cache finansial dibatasi per pengguna, Space, dan workbook, punya TTL, waktu terakhir diperiksa, dan dihapus saat koneksi berubah. |
| NF-PRV-04 | Privacy notice dua bahasa menjelaskan akses baris Sheet, cache sementara, dan penyimpanan struk sesuai perilaku nyata. |
| NF-PRV-05 | Tidak ada pengambilan data dari layanan aksesibilitas Android. |

### 12.3 Keandalan dan integritas data

| Kode | Kebutuhan |
|---|---|
| NF-REL-01 | Setiap write command membawa operation key. Tab `_zippp_ops` menyimpan key, fingerprint, entitas, dan waktu. |
| NF-REL-02 | Key sama dengan fingerprint berbeda ditolak. Key sama dengan fingerprint sama mengembalikan hasil sebelumnya (*replay*). |
| NF-REL-03 | Writer saat ini hanya memakai lock dalam satu proses, dan pemeriksaan versi Drive bukan *compare-and-swap* atomik. Skenario dua instans wajib diverifikasi sebelum write dikirim ke beta. |
| NF-REL-04 | Grant kredit idempoten per key, pemakaian kredit atomik (Lua `EVAL` di Redis). |
| NF-REL-05 | Data Sheet yang tidak bisa dibaca memunculkan error terstruktur, tidak ditebak. |

### 12.4 Kinerja dan kuota

| Kode | Kebutuhan |
|---|---|
| NF-PRF-01 | Panggilan Sheets dibatch dan dibatasi sesuai kuota Google Sheets API. Angka kuota harus dicek di dokumentasi resmi saat eksekusi, tidak diasumsikan. |
| NF-PRF-02 | Snapshot terakhir terkonfirmasi dipakai ulang untuk tampilan cepat, dengan freshness indicator. |
| NF-PRF-03 | Sasaran waktu muat Beranda dan waktu simpan belum ditetapkan. Perlu diputuskan owner setelah pengukuran di Preview. |

### 12.5 Aksesibilitas

| Kode | Kebutuhan |
|---|---|
| NF-A11Y-01 | Kontras kontrol utama memenuhi WCAG AA (diperiksa di M2). |
| NF-A11Y-02 | Fokus keyboard terlihat, accessible name lengkap, teks bisa membungkus, pengumuman screen reader. |
| NF-A11Y-03 | Gerak dikurangi dihormati. |
| NF-A11Y-04 | Jenis transaksi diberi label teks, tidak hanya warna. |
| NF-A11Y-05 | Tata letak diuji di 360 × 715 dan 390 × 844, serta browser sempit dan lebar. |

### 12.6 Internasionalisasi

| Kode | Kebutuhan |
|---|---|
| NF-I18N-01 | Semua string di `spec/wording.txt` dengan key `.en` dan `.id`, lalu dibangkitkan ulang ke `apps/expo-compat/src/generated/wording.ts`. |
| NF-I18N-02 | Copy Indonesia memakai IDR, copy internasional memakai USD. `/` berbahasa Inggris, `/id` berbahasa Indonesia. |
| NF-I18N-03 | Tanpa tanda pisah panjang dan tanpa kata hype di product copy. |

### 12.7 Kompatibilitas

| Kode | Kebutuhan |
|---|---|
| NF-CMP-01 | Web: browser modern desktop dan ponsel. |
| NF-CMP-02 | Android: host native Expo di `apps/expo-compat/android/`. Target API mengikuti syarat Play jika distribusi lewat Play. |
| NF-CMP-03 | iOS: tidak didukung di rilis pertama. |

---

## 13. System design

### 13.1 Context diagram

```
                        ┌──────────────────────────┐
                        │   Pengguna (Rani, Dimas) │
                        └────────────┬─────────────┘
                 browser / aplikasi Android
                                     │
      ┌──────────────────────────────▼───────────────────────────────┐
      │                           ZIPPP                               │
      │   Situs pemasaran  ·  Aplikasi Expo (/rn, Android)  ·  API    │
      └──┬─────────────┬───────────────┬──────────────┬───────────┬──┘
         │             │               │              │           │
         ▼             ▼               ▼              ▼           ▼
   ┌──────────┐  ┌───────────┐  ┌─────────────┐  ┌─────────┐ ┌──────────────┐
   │ Google   │  │ Google    │  │ Google      │  │ Upstash │ │ Provider     │
   │ OAuth    │  │ Sheets    │  │ Drive       │  │ Redis   │ │ pembayaran   │
   │ identitas│  │ ledger    │  │ foto struk  │  │ sesi,   │ │ (Web saja)   │
   │          │  │ pengguna  │  │ pengguna    │  │ kredit  │ │ GoPay manual,│
   └──────────┘  └───────────┘  └─────────────┘  └─────────┘ │ Kasera QRIS, │
                                                             │ Paddle intl  │
                                                             └──────────────┘
   Pendukung: Vercel (hosting, log runtime), PostHog dan Vercel Analytics
   (telemetri tanpa data keuangan), Mailtrap (email grant), Telegram (notifikasi admin).
```

### 13.2 Container diagram

```
 ┌─────────────────────────────────── Klien ──────────────────────────────────────┐
 │                                                                                │
 │  ┌──────────────────────────────┐        ┌──────────────────────────────────┐  │
 │  │ Expo Web (react-native-web)  │        │ Android (Expo native host)       │  │
 │  │ diekspor ke /rn, origin sama │        │ expo-camera, expo-notifications, │  │
 │  │ cookie zippp_sid             │        │ expo-secure-store (token bearer) │  │
 │  └──────────────┬───────────────┘        └────────────────┬─────────────────┘  │
 │                 │  satu UI: src/demo (18 layar, store tunggal)                  │
 │                 │  komponen: src/ui (RN native + UI SDK web)                    │
 └─────────────────┼──────────────────────────────────────────┼────────────────────┘
                   │ HTTPS JSON                               │ HTTPS JSON + bearer
 ┌─────────────────▼──────────────────────────────────────────▼────────────────────┐
 │                         Next.js 16 App Router (Vercel)                           │
 │                                                                                  │
 │  /api/auth/*        sesi Web, OAuth callback, native handoff, pairing, revoke     │
 │  /api/ledger        command ledger (shared reducer)   ─┐                          │
 │  /api/ledger/setup  buat / pilih workbook              ├─ src/lib/ledger/*        │
 │  /api/ledger/statement  preview mutasi                 ┘                          │
 │  /api/receipts/file upload foto ke Drive                 src/lib/google/*         │
 │  /api/sheets/*      koneksi, disconnect, workspace                                │
 │  /api/spaces/*      Space, undangan, anggota, aset       src/lib/space/*          │
 │  /api/billing/*, /api/topup/*, webhook pembayaran        src/lib/billing/*        │
 │  /api/admin/*       operator (404 untuk non-admin)       src/lib/admin            │
 │  Situs pemasaran /, /id, legal                           wording.txt              │
 └───────┬───────────────────┬──────────────────────┬───────────────────┬────────────┘
         │                   │                      │                   │
         ▼                   ▼                      ▼                   ▼
  ┌─────────────┐   ┌────────────────┐   ┌───────────────────┐  ┌─────────────────┐
  │ Google      │   │ Google Drive   │   │ Upstash Redis     │  │ Payment provider│
  │ Sheets API  │   │ API drive.file │   │ token terenkripsi │  │ + webhook       │
  │ workbook    │   │ folder ZIPPP   │   │ koneksi, cache,   │  │                 │
  │ pengguna    │   │ pengguna       │   │ klaim create-once │  │                 │
  └─────────────┘   └────────────────┘   │ kredit, Space     │  └─────────────────┘
                                         └───────────────────┘
```

### 13.3 Komponen backend ledger

```
 POST /api/ledger
       │
       ▼
 route-context.ts ── autentikasi (cookie / bearer) ── 401 jika tidak masuk
       │
       ▼
 connection-store.ts ── workbook tersambung milik pengguna ── 409 jika tidak ada
       │
       ▼
 connected.ts ── lock per proses ── cek _zippp_ops (operation key + fingerprint)
       │                                   │ sudah ada ─▶ putar ulang hasil
       ▼                                   │
 google-io.ts ── baca tab ── sheet-format.ts parse ── LedgerFormatError jika tidak terbaca
       │
       ▼
 commands.ts applyLedgerCommand(state, command)  ◀── reducer murni, dipakai juga oleh
       │                                              layanan lokal (local-finance)
       ▼
 sheet-format.ts serialize ── google-io.ts tulis RAW ── tambah baris _zippp_ops
       │
       ▼
 ledger-cache.ts ── perbarui snapshot (TTL, per pengguna + workbook)
       │
       ▼
 respons: snapshot terkonfirmasi + entityId
```

### 13.4 Sequence diagram: login Web

```
 Browser            Next /api/auth           Google OAuth          Upstash
   │ GET /login          │                        │                   │
   │────────────────────▶│ set cookie state       │                   │
   │◀── 302 ─────────────│                        │                   │
   │ consent screen ────────────────────────────▶ │                   │
   │◀──────────────── 302 ?code&state ─────────── │                   │
   │ GET /callback ─────▶│ cek state cookie       │                   │
   │                     │ tukar code ──────────▶ │                   │
   │                     │◀── token + email ───── │                   │
   │                     │ verifikasi identitas, refresh token ada?   │
   │                     │ simpan token terenkripsi ────────────────▶ │
   │◀── set zippp_sid ── │                                            │
   │ GET /api/auth/me ──▶│ baca sesi ───────────────────────────────▶ │
   │◀── profil ───────── │                                            │
```

### 13.5 Sequence diagram: login Android

```
 Aplikasi           Chrome             Next /api/auth/native        Google
   │ buat verifier       │                     │                       │
   │ buka URL ──────────▶│ /native/start ─────▶│ simpan challenge      │
   │                     │◀─ 302 ──────────────│                       │
   │                     │ consent ───────────────────────────────────▶│
   │                     │◀──────────────────── code ──────────────────│
   │                     │ /callback ─────────▶│ tukar code, buat      │
   │                     │                     │ handoff satu kali     │
   │◀── deep link + handoff ───────────────────│                       │
   │ tukar handoff + verifier ────────────────▶│ cocokkan, terbitkan   │
   │◀── token bearer (SecureStore) ────────────│ sesi mobile           │
```

### 13.6 Sequence diagram: buat workbook sekali

```
 Klien                 /api/ledger/setup            Redis (klaim)          Sheets / Drive
   │ create, opKey ──────────▶│                         │                        │
   │                          │ klaim create-once ─────▶│                        │
   │                          │◀── klaim baru ──────────│                        │
   │                          │ buat spreadsheet ───────────────────────────────▶│
   │                          │ tulis header tab ───────────────────────────────▶│
   │                          │ simpan koneksi ────────▶│                        │
   │  (response hilang)       │                         │                        │
   │ create, opKey sama ─────▶│ klaim sudah ada ───────▶│                        │
   │                          │◀── fileId tercatat ─────│                        │
   │◀── koneksi yang sama ────│   (tidak membuat lagi)  │                        │
```

### 13.7 Sequence diagram: struk dari foto sampai disetujui

```
 Aplikasi            /api/receipts/file        Drive         /api/ledger            Sheet
   │ foto, uploadKey ──────▶│                    │                 │                   │
   │                        │ upload ───────────▶│                 │                   │
   │                        │◀── fileId ─────────│                 │                   │
   │◀── drive:fileId ───────│                    │                 │                   │
   │ receipt.photo, opKey1 ─────────────────────────────────────▶ │ Receipts pending ▶│
   │                                                    (saldo tetap)                  │
   │ ... nanti ...                                                                     │
   │ receipt.approve {jumlah, akun}, opKey2 ────────────────────▶ │ Transactions +1  ▶│
   │                                                              │ Accounts -20.000 ▶│
   │                                                              │ Receipts approved▶│
   │                                                              │ _zippp_ops opKey2▶│
   │ (ulang opKey2) ────────────────────────────────────────────▶ │ putar ulang, tanpa│
   │◀── snapshot sama ─────────────────────────────────────────── │ tulis baru        │
```

### 13.8 Sequence diagram: impor mutasi

```
 Aplikasi           /api/ledger/statement           /api/ledger                 Sheet
   │ berkas, akun ──────────▶│ parse CSV/XLSX              │                        │
   │                         │ validasi, tandai duplikat   │                        │
   │◀── previewId + baris ───│ simpan preview (TTL)        │                        │
   │ statement.import {previewId, selected} ──────────────▶│ ambil preview          │
   │                                                       │ cek ulang statementKey │
   │                                                       │ tulis baris terpilih ─▶│
   │◀── snapshot ──────────────────────────────────────────│ hapus preview          │
```

### 13.9 Sequence diagram: top-up Web

```
 Browser          /api/topup/orders       Payment provider     Webhook          Redis kredit
   │ nominal ─────────▶│ buat order 60 mnt     │                  │                  │
   │◀── instruksi ─────│                       │                  │                  │
   │ bayar ────────────────────────────────────▶│                  │                  │
   │                                            │ notifikasi ─────▶│ verifikasi       │
   │                                            │                  │ grant idempoten ▶│
   │ GET /api/billing/balance ───────────────────────────────────────────────────────▶│
   │◀── kredit baru ─────────────────────────────────────────────────────────────────│
```

### 13.10 Model data ledger di Google Sheet

Workbook pengguna adalah catatan resmi. Header harus persis sama, karena parser menolak header yang berbeda.

| Tab | Kolom | Catatan |
|---|---|---|
| `Accounts` | ID, Name, Kind, Balance | Kind: `bank`, `wallet`, `cash`, `savings` |
| `Transactions` | ID, Date, Kind, Title, Category, Amount, Account ID, To account ID, Bill ID, Next bill ID, Receipt ID, Statement key, Version | Kind: `expense`, `income`, `transfer`. Date `YYYY-MM-DD`. |
| `Bills` | ID, Title, Amount, Due, Recurring, Reminder, Paid, Recurring day, Version | Forecast, bukan transaksi |
| `Receipts` | ID, Status, Title, Amount, Date, Account ID, Source, Photo, Transaction ID | Status `pending` atau `approved`. Source `manual`, `photo`, `mock`. Photo `drive:<fileId>`. |
| `Settings` | Key, Value | Bahasa, notifikasi, panduan, hari siklus, target tabungan |
| `Journal` | Kind, Value | `checkin` dan `coaching` |
| `_zippp_ops` | Key, Fingerprint, Entity, At | Idempotensi, menyimpan sejumlah operasi terakhir (`MAX_OPS`) |

### 13.11 Entity relationship diagram (ERD)

```
 ┌──────────────┐ 1      n ┌────────────────────┐ n      1 ┌──────────────┐
 │   Account    │◀─────────│    Transaction     │─────────▶│   Account    │
 │ id, name,    │ accountId│ id, date, kind,    │toAccount │ (tujuan      │
 │ kind,balance │          │ title, category,   │   Id     │  transfer)   │
 └──────────────┘          │ amount, version,   │          └──────────────┘
                           │ statementKey       │
                           └───┬──────────┬─────┘
                     receiptId │ 0..1     │ 0..1 billId / nextBillId
                               ▼          ▼
                 ┌──────────────────┐   ┌──────────────────┐
                 │     Receipt      │   │       Bill       │
                 │ id, status,      │   │ id, title,amount,│
                 │ title, amount,   │   │ due, recurring,  │
                 │ date, source,    │   │ reminder, paid,  │
                 │ transactionId    │   │ version          │
                 └────────┬─────────┘   └──────────────────┘
                    photo │ 0..1
                          ▼
                 ┌──────────────────┐
                 │  Drive file      │   di Drive pengguna, bukan di Sheet
                 └──────────────────┘

 Terpisah dari Sheet (catatan server):
 SpaceRecord(space_id, display_name, owner_user_id, members[], sheet_source_user_id)
   └─ SpaceMember(user_id, email, role: owner|member, joined_at)
   └─ SpaceInvite(space_id, created_by, email, expires_at)
   └─ Space ledger item(kind: asset|goal)
```

### 13.12 Object diagram: satu struk setelah disetujui

```
 Snapshot setelah Rani menyetujui · ID ilustratif

 ┌──────────────────────┐   tertaut ke pengeluaran   ┌──────────────────────┐
 │ r1 : Receipt         │───────────────────────────▶│ t1 : Transaction     │
 │ status = approved    │                            │ kind = expense       │
 │ transactionId = t1   │                            │ title = Lunch        │
 │ photo = drive:p1     │                            │ amount = 20000       │
 └──────────┬───────────┘                            │ receiptId = r1       │
            │ merujuk foto                           │ accountId = cash1    │
            ▼                                        └──────────┬───────────┘
 ┌──────────────────────┐                                       │ mendebit akun
 │ p1 : Drive file      │                                       ▼
 │ gambar struk Rani    │                            ┌──────────────────────┐
 │ sudah ada sejak      │                            │ cash1 : Account      │
 │ status pending       │                            │ name = Cash          │
 └──────────────────────┘                            │ kind = cash          │
                                                     │ balance = 80000      │
                                                     └──────────────────────┘

 Sebelum approval: r1 pending, t1 belum ada, Cash 100000.
 Retry approval merujuk t1 yang sama.
 Pengeluaran manual tidak butuh Receipt sama sekali.
```

### 13.13 State diagram struk

```
            receipt.photo / receipt.mock
                     │
                     ▼
              ┌─────────────┐   receipt.update (Simpan untuk nanti)
              │   pending   │◀───────────────┐
              │ (tanpa efek │────────────────┘
              │  ke saldo)  │
              └──┬───────┬──┘
   receipt.approve│       │receipt.discard
                  ▼       ▼
          ┌──────────┐  ┌──────────────┐
          │ approved │  │ dihapus dari │
          │ + 1 tx   │  │ tinjauan     │
          └──────────┘  └──────────────┘
```

### 13.14 Operational storage

| Data | Lokasi | Catatan |
|---|---|---|
| Token Google | Upstash Redis (`google-tokens/{id}`) | Terenkripsi AES-256-GCM |
| Konfigurasi workspace dan koneksi ledger | Upstash Redis (`workspace/{id}`) | Metadata saja |
| Klaim create-once | Upstash Redis | Mencegah workbook ganda |
| Cache snapshot ledger | `ledger-cache.ts` | Per pengguna dan workbook, TTL, dihapus saat disconnect |
| Preview mutasi | Server, berumur pendek | Dihapus setelah impor atau disconnect |
| Kredit dan order | Upstash Redis (`bill:*`) | Terpisah dari penyimpanan sesi |
| Space | Upstash Redis | Catatan server, bukan Sheet |
| Token bearer Android | `expo-secure-store` | Di perangkat |
| Draf struk Android | `expo-sqlite` (native) | Lokal perangkat |

Urutan penyimpanan JSON: Upstash Redis REST, lalu Vercel Blob (lama), lalu sistem berkas lokal (`ZIPPP_DATA_DIR`, khusus pengembangan).

### 13.15 Katalog API yang dipakai rilis pertama

| Method dan route | Fungsi | Autentikasi |
|---|---|---|
| `GET /api/auth/login` | Mulai OAuth Web | Publik |
| `GET /api/auth/callback` | Selesaikan OAuth, set sesi | State cookie |
| `GET /api/auth/me` | Profil sesi | Sesi |
| `POST /api/auth/logout` | Logout | Sesi |
| `GET/POST /api/auth/native/[step]` | Login Android lewat system browser | Verifier |
| `POST /api/auth/device/revoke`, `GET /api/auth/devices` | Kelola perangkat | Sesi |
| `POST /api/ledger/setup` | Buat atau pilih workbook | Sesi atau bearer |
| `GET/POST /api/ledger` | Baca snapshot, jalankan command | Sesi atau bearer |
| `POST /api/ledger/statement` | Preview mutasi | Sesi atau bearer |
| `POST /api/receipts/file` | Upload foto ke Drive | Sesi atau bearer |
| `POST /api/sheets/disconnect` | Disconnect | Sesi |
| `GET/POST /api/spaces`, `/api/spaces/[spaceId]/*`, `POST /api/spaces/join` | Space | Sesi, cek anggota |
| `GET /api/billing/balance`, `GET /api/billing/plan` | Kredit dan paket | Sesi |
| `GET /api/topup/config`, `POST /api/topup/orders`, `/api/topup/orders/[id]/*` | Top-up Web | Sesi |
| `POST /api/paddle/webhook`, `/api/kasera/webhook`, `/api/doku/notify` | Notifikasi pembayaran | Tanda tangan provider |
| `/api/admin/*` | Operator | Admin, selain itu 404 |
| `GET /api/app-version` | Manifest versi Android | Publik |

### 13.16 Katalog command ledger

| Command | Efek | Error khas |
|---|---|---|
| `account.create` | Tambah akun | `INVALID_REQUEST` |
| `account.transfer` | Pindah saldo antarakun | `INSUFFICIENT_BALANCE` |
| `transaction.create` | Pengeluaran atau pemasukan | `ACCOUNT_NOT_FOUND` |
| `transaction.edit` | Koreksi | versi stale |
| `transaction.undo` | Balik efek | |
| `receipt.photo` | Struk pending dengan foto | |
| `receipt.mock` | Struk mock (lokal saja) | |
| `receipt.update` | Simpan draf | |
| `receipt.approve` | Setujui jadi pengeluaran | |
| `receipt.discard` | Buang | |
| `statement.import` | Impor baris terpilih | `STATEMENT_REVIEW_EXPIRED`, `STATEMENT_DUPLICATES_CHANGED`, `STATEMENT_INVALID_SELECTION` |
| `bill.create`, `bill.edit` | Forecast tagihan | versi stale |
| `bill.pay` | Bayar tagihan | `INSUFFICIENT_BALANCE` |
| `cashflow.cycle` | Hari mulai siklus | `INVALID_CYCLE_DAY` |
| `goal.update`, `goal.contribute` | Target dan kontribusi | `INVALID_GOAL_ACCOUNT`, `INSUFFICIENT_BALANCE` |
| `settings.update` | Bahasa, notifikasi, panduan | `INVALID_SETTING` |
| `coaching.respond` | Respons panduan | `COACHING_DISABLED`, `INVALID_COACHING_CHOICE` |
| `wellbeing.checkin` | Cek kondisi | `INVALID_CHECKIN` |
| `onboarding.complete` | Selesai persiapan | |
| `fixtures.reset` | Reset fixture (lokal saja) | |

### 13.17 Topologi environment

```
 ┌───────────────────┐    ┌────────────────────────┐    ┌──────────────────────┐    ┌───────────────┐
 │ Lokal             │    │ Pengembangan terhubung │    │ Preview HTTPS        │    │ Produksi      │
 │ fixture sintetis, │──▶ │ akun uji khusus,       │──▶ │ terisolasi, akun uji,│──▶ │ belum         │
 │ mock ekstraksi,   │    │ localhost, dev client  │    │ penyimpanan tahan    │    │ diotorisasi   │
 │ tanpa Google      │    │ Android                │    │ lama, butuh izin     │    │               │
 │ (M1, M3)          │    │ (M4)                   │    │ owner (07-04)        │    │               │
 └───────────────────┘    └────────────────────────┘    └──────────────────────┘    └───────────────┘
 Mobile produksi tetap mati di semua tahap.
```

### 13.18 Failure handling

| Kegagalan | Perilaku |
|---|---|
| Sheets 401 atau token dicabut | Kembali ke layar login dengan pesan |
| Load pertama gagal | "tidak tersedia" dan Coba lagi |
| Load berikutnya gagal | Snapshot lama ditandai belum terbaru |
| Response tulis hilang | Tertunda, retry dengan key sama |
| Konflik versi | Refresh, lalu coba lagi |
| Baris Sheet tidak terbaca | `LEDGER_UNREADABLE:<tab>:<baris>`, tidak ditebak |
| Remote storage gagal | Dicatat, request langsung gagal (*fail loudly*) |
| Koordinasi lintas instans tidak aman | Tolak write |
| Pembayaran belum terkonfirmasi | Tidak ada grant kredit |

---

## 14. Design system

### 14.1 Prinsip visual

- Tenang dan hangat: latar kertas krem, aksen terakota, teks hijau hutan tua.
- Angka harus terbaca jelas. Saldo dan pengeluaran punya surface warna sendiri.
- Warna tidak pernah menjadi satu-satunya pembeda. Setiap jenis transaksi diberi label.
- Tema terang dulu. Token tema gelap (`darkSemantics`) sudah ada tetapi belum dipakai.
- Brand v3 JSON (`apps/expo-compat/src/design/brand-v3.colors.json`) adalah source of truth warna. Logo dan alias token lama dipertahankan.

### 14.2 Semantic color token (tema terang)

| Peran | Hex | Pemakaian |
|---|---|---|
| `background` | `#FFFBF7` | Background aplikasi |
| `surface` | `#F6F1E9` | Card dan panel |
| `borderDecorative` | `#E8DFD5` | Divider |
| `borderControl` | `#777B70` | Border input dan kontrol |
| `textPrimary` | `#1F3529` | Teks utama |
| `textSecondary` | `#62665B` | Secondary text |
| `brandAccent` | `#CE714A` | Brand accent |
| `actionBackground` | `#A64E2E` | Primary button |
| `actionForeground` | `#FFFBF7` | Teks primary button |
| `actionPressed` | `#783721` | Button pressed |
| `focusRing` | `#34728F` | Focus ring |
| `captureBackground` | `#1C3427` | Layar kamera |
| `captureForeground` | `#FFFBF7` | Teks di layar kamera |
| `balanceSurface` | `#DCE3D2` | Card saldo |
| `expenseSurface` | `#FAE9DF` | Card pengeluaran |
| `successBackground` / `successText` | `#E1EEE4` / `#2F5E43` | Success |
| `warningBackground` / `warningText` | `#FEF3D1` / `#92600E` | Warning, data stale |
| `errorBackground` / `errorText` | `#FDE4E2` / `#962C2A` | Error |
| `infoBackground` / `infoText` | `#E0EEF5` / `#285B74` | Info |

### 14.3 Color family (palet dasar)

| Keluarga | 50 | 100 | 300 | 500 | 700 | 900 | 950 |
|---|---|---|---|---|---|---|---|
| paper | `#FFFBF7` | `#F6F1E9` | `#DED5CB` | `#A89D90` | `#665F55` | `#312D27` | `#25211D` |
| oliveGray | `#F5F6F1` | `#ECEDE6` | `#C4C7BB` | `#9B9D91` | `#62665B` | `#2C332A` | `#20271F` |
| forest | `#F1F8F2` | `#E1EEE4` | `#9FC8AE` | `#4A8865` | `#2F5E43` | `#1F3529` | `#1C3427` |
| sage | `#F5F7F0` | `#E9EDE2` | `#C3CCB6` | `#8D9E7B` | `#506545` | `#203120` | `#192819` |
| terracotta | `#FFF5EF` | `#F7E5D9` | `#F2B79B` | `#CE714A` | `#A64E2E` | `#4D2115` | `#39170F` |
| peach | `#FFF9F5` | `#FAE9DF` | `#ECBEAA` | `#DF937A` | `#AA513C` | `#50271E` | `#3C1D17` |
| cream | `#FCFBF5` | `#F5F4EA` | `#E1D9BE` | `#B4A67F` | `#786B49` | `#393221` | `#2B2518` |
| amber | `#FFFAE9` | `#FEF3D1` | `#EFCE7D` | `#D7A225` | `#92600E` | `#432907` | `#311D05` |
| crimson | `#FFF2F1` | `#FDE4E2` | `#EFA39C` | `#D6534E` | `#962C2A` | `#451616` | `#331011` |

Skala lengkap 50 sampai 950 ada di berkas JSON. Berkas yang sama juga memuat `chartColors` dan `textPairs` untuk contrast pair.

### 14.4 Tipografi

| Konteks | Font | Catatan |
|---|---|---|
| Aplikasi Expo | System font (San Francisco, Roboto, atau sans-serif browser) | Dibedakan lewat size dan weight |
| Marketing site, judul | Archivo, cadangan Arial Narrow dan sans-serif | Variabel `--font-head` |
| Marketing site, isi | Inter, cadangan system-ui | Variabel `--font-body` |

Type scale aplikasi (dari `src/demo/styles.ts`):

| Style | Size / line height | Weight | Pemakaian |
|---|---|---|---|
| hero | 27 / 34 | 700 | Angka besar Beranda |
| screen title | 18 sampai 21 | 600 sampai 700 | Header layar |
| appTitle | 15 / 21 | 600 | Judul aplikasi |
| input | 15 | 400 | Input form |
| button | 14 | 600 | Button label |
| body | 13 | 400 sampai 600 | Teks umum, konfirmasi |
| label | 12 | 600 | Label kontrol, pilihan |
| eyebrow | 11 / 16, letter spacing 0,8, uppercase | 600 | Section label |
| small | 10 sampai 11 | 400 | Footnote |

### 14.5 Size, radius, dan layout

| Token | Nilai |
|---|---|
| Control radius | 7 |
| Large radius (card) | 12 |
| Sheet radius (bottom sheet) | 18 |
| Button height | 43 |
| Button height (large) | 48 |
| Input height | 42 |
| Select height | 37 |
| Option height | 50 |
| Reference frame ponsel | 360 × 715 dan 390 × 844 |
| Wide layout | Sidebar menggantikan bottom nav |

Semua ukuran ini ada di `apps/expo-compat/src/ui/tokens.ts` supaya komponen native dan web sama.

### 14.6 Komponen

Layer komponen di `apps/expo-compat/src/ui/`. Setiap komponen punya varian native (`.tsx`) dan varian web (`.web.tsx`). Perilaku React DOM hanya boleh ada di berkas platform web.

| Komponen | Fungsi | Varian dan status |
|---|---|---|
| `Button` | Primary dan secondary action | primary, secondary, large; default, pressed, disabled, loading |
| `Tap` | Touch target generik dengan label dan `testID` | selected atau tidak |
| `TextField` | Input teks dan jumlah | default, compact, amount; error |
| `SelectField` | Pilihan dari daftar | |
| `ChipGroup` | Quick choice (kategori, jenis) | single select |
| `Choice` | Pilihan dengan deskripsi | |
| `CheckRow` | Checkbox row (baris mutasi) | checked, disabled |
| `AccountSelect` | Account picker | native dan web (UI SDK, diuji di M2) |
| `ZipppBrand`, `ZipppIcon` | Logo dan ikon merek | |
| `ZipppLottie` | Ilustrasi animasi | berhenti saat reduced motion |
| `agent` | Bridge snapshot kontrol untuk test agent (dev saja) | |

Ikon memakai `lucide-react-native` di aplikasi dan `lucide-react` di situs.

### 14.7 Ilustrasi dan motion

Animasi Lottie di `src/design/lottie/`, satu per layar: `welcome-ledger`, `setup-sheet`, `ready-folder`, `home-morning-landscape`, `amount-pencil`, `income-envelope`, `capture-focus`, `capture-guide`, `receipts-inbox`, `review-magnifier`, `activity-ribbon`, `transaction-tag`, `spending-basket`, `accounts-wallet`, `cashflow-bridge`, `bill-calendar`, `savings-sprout`, `settings-dials`, `wellbeing-stones`.

Aturan motion:
- Animasi bersifat dekoratif dan tidak membawa informasi.
- Hormati pengaturan reduced motion.
- Navigasi tetap bisa dipakai tanpa animasi atau swipe gesture.

### 14.8 Voice dan copy

| Aturan | Contoh benar |
|---|---|
| Tenang, langsung, tanpa hype | "Lihat kondisi uangmu dengan jelas, tanpa repot membuat anggaran." |
| Aplikasi memakai "Anda", pemasaran memakai "-mu" | "Google Sheet Anda tidak bisa dimuat." / "tersimpan di Google Sheet milikmu" |
| Error menjelaskan tindakan berikutnya | "Muat ulang dari Sheet untuk mencoba lagi." |
| Tanpa tanda pisah panjang | |
| Tanpa skor atau penilaian keuangan | Cek kondisi keuangan hanya Stabil atau Khawatir |
| Semua teks di `wording.txt` | Toast demo tidak disalin ke produksi |

---

## 15. Tech stack lengkap

### 15.1 Aplikasi klien (`apps/expo-compat`)

| Layer | Teknologi | Versi |
|---|---|---|
| Framework | Expo SDK | ~58.0.25 |
| Runtime UI | React Native | 0.88.1 |
| React | React dan React DOM | 19.3.0 |
| Web | react-native-web | ^0.21.4 |
| Navigasi | expo-router | ~58.0.31 |
| Sistem UI | Tamagui dan @tamagui/config | ^3.3.3 |
| Komponen web eksperimental | @ui-sdk/react, @ui-sdk/core (Vercel Labs) | 0.1.0-beta.13 |
| Kamera dan galeri | expo-camera, expo-image-picker | ~58 |
| Penyimpanan aman | expo-secure-store | ~58.0.3 |
| Penyimpanan lokal | expo-sqlite, expo-file-system | ~58 |
| Notifikasi lokal | expo-notifications | ~58.1.9 |
| Tautan dan kripto | expo-linking, expo-crypto, expo-constants | ~58 |
| Grafis | react-native-svg, lottie-react-native, @lottiefiles/dotlottie-react | |
| Ikon | lucide-react-native | ^1.75.0 |
| Tata letak aman | react-native-safe-area-context, react-native-screens | |
| Bahasa | TypeScript | ~6.0.3 |
| Host native | `apps/expo-compat/android/` (wajib dipertahankan) | |

### 15.2 Backend dan situs (root)

| Layer | Teknologi | Versi |
|---|---|---|
| Framework | Next.js App Router | ^16.3.5 |
| React | React 19 | ^19.3.0 |
| Bahasa | TypeScript | ^7.0.2 |
| Styling situs | Tailwind CSS, @tailwindcss/forms, PostCSS, Autoprefixer | ^3.4.19 |
| Google | google-auth-library (OAuth, Sheets, Drive) | ^10.9.1 |
| Impor mutasi | csv-parse, read-excel-file | 7.0.3, 9.3.14 |
| Penyimpanan | Upstash Redis REST, @vercel/blob (lama) | |
| Email | mailtrap | ^5.0.0 |
| Analitik | posthog-js, @posthog/react, @vercel/analytics | |
| Ikon situs | lucide-react | |
| Kode QR | qrcode.react | |
| Extraction lama (tidak dipakai di alur rilis ini) | @google/genai, PaddleOCR, DeepSeek, pdfjs-dist | |
| Browser testing | Playwright | ^1.49.1 |

### 15.3 Infrastruktur dan layanan

| Layanan | Peran | Status |
|---|---|---|
| Vercel | Hosting Next.js, log runtime | Dipakai |
| Upstash Redis | Sesi, token terenkripsi, koneksi, kredit, Space | Siap (owner, 25 November 2026) |
| Google Cloud OAuth | Klien Web | Siap. Verifikasi scope untuk Web publik belum. |
| Google Sheets dan Drive API | Ledger dan foto pengguna | Dipakai |
| GoPay manual, Kasera QRIS | Top-up IDR | Alur lama dipertahankan |
| DOKU Checkout | Top-up IDR | Dihentikan (`DOKU_PAYMENT_METHODS` kosong) |
| Paddle | Paket kredit internasional | Alur lama dipertahankan |
| Telegram | Notifikasi admin | Dipakai |
| PostHog | Analitik produk | Tanpa data keuangan |

### 15.4 Testing dan tooling

| Alat | Pemakaian |
|---|---|
| `npm test`, `npx tsc --noEmit`, `npm run build` | Uji, tipe, dan build backend |
| `npm test --prefix apps/expo-compat`, `npm run typecheck --prefix apps/expo-compat` | Uji dan tipe aplikasi |
| `npm run export:web --prefix apps/expo-compat`, `npm run build:connected-web` | Ekspor Web ke `/rn` |
| `npm run android:preview --prefix apps/expo-compat` | Build Android |
| Playwright | Browser testing dan screenshot |
| Maestro | Device testing Android |
| GSD Core 1.22.0 | Alur kerja: diskusi, rencana, eksekusi, verifikasi |
| pi (`openai-codex/gpt-6.2-sol`, *thinking* tinggi) | Eksekutor GSD |

---

## 16. Billing dan kredit

Billing tetap di server dan khusus Web. Konstanta hanya boleh ada di `src/lib/billing/config.ts`.

| Konstanta | Nilai | Arti |
|---|---|---|
| `IDR_PER_CREDIT` | 150 | Rupiah per kredit |
| `MIN_TOPUP_IDR` | 15.000 | Top-up minimum |
| `INVITE_MIN_TOPUP_IDR` | 10.000 | Minimum untuk undangan eksklusif |
| `MAX_TOPUP_IDR` | 10.000.000 | Maksimum per pembayaran QRIS |
| `CREDIT_TTL_DAYS` | 30 | Masa berlaku credit lot |
| `REFERRER_PCT` | 20 | Bagian referrer |
| `REFERRED_BONUS_CREDITS` | 20 | Bonus referred user |
| `LOW_CREDITS_WARN` | 10 | Threshold peringatan low credit |
| `ORDER_TTL_MIN` | 60 | Masa berlaku order GoPay manual |
| `IDR_TOPUP_PRESETS` | 15.000, 30.000, 50.000, 100.000 | Preset nominal |
| `PLAN_STANDARD_UNITS` / `PLAN_PRO_UNITS` | 300 / 1.000 (bawaan env) | Fair-use quota, **ditetapkan owner** |
| Harga paket standar dan pro | 0 (bawaan env) | **Ditetapkan owner**, tidak boleh dikarang |

Aturan: entitlement dicek sebelum dipakai, grant idempoten, pemakaian atomik, tanpa harga atau paket baru, tanpa pembelian langsung di beta, tanpa checkout native.

---

## 17. Analitik dan telemetri

| Boleh dicatat | Tidak boleh dicatat |
|---|---|
| Jenis command (`transaction.create`) | Jumlah uang |
| Hasil (berhasil, ditolak, error code) | Deskripsi transaksi, nama pedagang |
| Layar yang dibuka | Isi mutasi, foto |
| Durasi tugas, titik gagal, hasil pemulihan | Nomor rekening, token, email di URL |
| Platform dan versi aplikasi | Kredensial Google |

Log verifikasi tidak boleh memuat payload keuangan.

---

## 18. Rilis, gate, dan rencana peluncuran

### 18.1 Gate per channel

| Gate | Bukti atau approval | Status |
|---|---|---|
| Release candidate lokal | Paket Web bersih, smoke test `/rn`, copy privasi EN/ID akurat, langkah build tepat | Lulus (07-03) |
| Beta Web undangan | Preview HTTPS dengan test account terisolasi dan durable storage, journey login nyata, bukti ulang dan isolasi, *rollback drill*, owner memeriksa pembatasan akses | Belum (07-04) |
| Web publik | Gate pilot lulus, verifikasi Google untuk scope dan domain, kelayakan komersial host, enkripsi dan kuota, support channel dan penghapusan, *rollback* siap, approval terpisah | Belum |
| Android | Signed release binary di ponsel fisik terhadap Preview, consent dan redirect kembali ke aplikasi secara nyata, tanpa dev bypass, syarat Play jika lewat Play, owner memilih package name, signing, dan distribusi | Belum (07-05) |

### 18.2 Urutan rencana

```
 07-03 RC Web lokal ────────▶ 07-04 Keamanan ledger + beta Web ──▶ keputusan Web
          (selesai)                │                                    │
                                   │ test double dua instans,           │ owner
                                   │ retry setelah ganti akun,          │ menyetujui
                                   │ hapus cache saat disconnect,       ▼
                                   │ lalu Preview langsung       undangan penguji
                                   ▼
                           07-05 Android rilis di ponsel fisik ──▶ keputusan Android
```

### 18.3 Acceptance checklist release candidate Web

Jalankan dengan test account sekali pakai dan angka karangan. Untuk setiap perubahan terkonfirmasi, bandingkan hasil baca server dengan nilai di Sheet.

| Kelompok | Langkah dan hasil yang diharapkan |
|---|---|
| Aktivasi (F1) | Pengguna yang belum login dan di luar cohort tidak bisa membaca uang. Dengan akses uji, buat atau sambung eksplisit. Reload kembali ke workbook yang sama tanpa duplikat atau baris contoh. |
| Rekonsiliasi (F2, F5, F6) | Tunai Rp100.000. Simpan pengeluaran Rp20.000: Tunai Rp80.000, pengeluaran +Rp20.000. Pemasukan Rp10.000: Tunai Rp90.000, pengeluaran tetap. Transfer Rp5.000 ke tabungan: Tunai Rp85.000, tabungan +Rp5.000, pengeluaran tetap. Koreksi pengeluaran ke Rp18.000: Tunai Rp87.000, pengeluaran +Rp18.000. Reload dan cocokkan tiap efek. |
| Approval (F3, F4) | Struk pending, draf, dibuang, dan preview saja menghasilkan nol transaksi. Foto yang ditinjau menghasilkan satu lampiran Drive dan satu pengeluaran saat setuju dan saat diulang. Konfirmasi satu baris mutasi, impor ulang, baris tampil sebagai duplikat. |
| Pemulihan dan isolasi (F1 sampai F8) | Dua writer memperbarui Sheet yang sama. Uji response hilang, penyimpanan tidak tersedia, dan edit langsung di Sheet. Logout, ganti pengguna, ganti workbook. Setiap perubahan terkonfirmasi bertahan tepat sekali. Disconnect menghapus snapshot dan preview terkait sambil mempertahankan Sheet dan foto. |
| Kegunaan | Dalam dua bahasa dan tanpa mouse, selesaikan perjalanan utama dan pulih dari jumlah tidak valid, izin ditolak, kotak masuk kosong, dan data stale. |

### 18.4 Rollback dan kill switch

- Matikan write ledger di server tanpa mematikan baca.
- Kembalikan build Vercel sebelumnya.
- Drill keduanya dicatat sebelum undangan pertama.
- Support channel dan permintaan penghapusan tersedia sebelum Web publik.

---

## 19. Riwayat evidence milestone

| Milestone | Hasil | Scope bukti |
|---|---|---|
| M1 Alur lokal | Lulus LOCAL-01 sampai 06 | Fixture sintetis, emulator Android |
| M2 Brand v3 | Lulus BRAND-01, 02, UI-01 | Palet, dua ukuran layar, account picker web |
| M3 Alur aplikasi | Lulus 10/10 (APP-01 sampai 10) | 18 layar lokal, impor mutasi lokal |
| M4 Data nyata | Lulus 14/14 (DATA-01 sampai 14), scope ledger pribadi | Akun uji khusus, Web dan Android dev. Approval foto langsung dan impor mutasi langsung belum dicakup. |
| M5 Native | NATIVE-01 sampai 04 lulus, NATIVE-05 (iOS) ditunda | Emulator Android |
| M6 Pemasaran | Audit, draf posisi, tulis ulang landing | Situs |
| M7 Rilis pertama | 07-03 lulus, 07-04 dan 07-05 belum | Release candidate Web lokal |

Kompilasi, keberhasilan mock, bukti perangkat, integrasi terautentikasi, dan kesiapan produksi adalah lima hal berbeda. Lulus satu tidak berarti lulus yang lain.

---

## 20. Risiko dan mitigasi

| Risiko | Dampak | Kemungkinan | Mitigasi |
|---|---|---|---|
| Writer dua instans saling menimpa | Uang hilang atau ganda | Sedang (lock hanya per proses) | Uji dua instans di 07-04. Tolak write jika koordinasi tidak aman. |
| Retry ke workbook salah setelah ganti akun | Kebocoran data | Rendah sampai sedang | Operation key terikat pengguna dan workbook, uji ganti akun |
| Verifikasi OAuth Google pending | Web publik tertahan | Tinggi | Beta undangan dengan test user. Waktu approval tidak diasumsikan. |
| Kuota Sheets API | Write ditolak saat ramai | Sedang | Batch, cache snapshot, cek kuota resmi |
| Pengguna mengedit Sheet secara manual | Baris tidak terbaca | Sedang | Error terstruktur per baris, tidak menebak |
| Tester salah paham soal kredit | Keluhan biaya | Rendah | Jangan arahkan beta membeli kredit untuk fitur yang belum ada |
| Paritas visual dengan prototipe | Ekspektasi desain tidak terpenuhi | Sedang | Paritas penuh di luar scope. Bandingkan 18 layar terhadap acuannya sendiri. |
| Channel Android tertahan signing | Android pending | Sedang | Web tidak menunggu Android |

---

## 21. Open questions dan poin konfirmasi

Butir di bawah perlu diputuskan owner. PRD ini tidak mengarang jawabannya.

1. Sasaran angka untuk metrik aktivasi, catatan pertama, retensi, dan penyelesaian tugas (bagian 4.3).
2. Sasaran waktu muat Beranda dan waktu simpan (NF-PRF-03).
3. Harga dan kuota paket standar dan pro (`OWNER TO SET` di `config.ts`).
4. Apakah top-up kredit ditampilkan sama sekali kepada tester beta, mengingat ekstraksi otomatis tidak termasuk rilis ini.
5. Jumlah invited tester dan cara memilihnya.
6. Channel distribusi Android: APK terkendali atau jalur uji Play.
7. Fitur sekunder mana (transfer, tagihan, tabungan, panduan, Space, top-up) yang diiklankan di beta setelah teruji di Preview.
8. Teks dan alur permintaan penghapusan akun yang final.
9. Persona Dimas dan operator ditambahkan oleh PRD ini dari kontrak Space dan admin yang ada. Owner perlu mengonfirmasi apakah keduanya sesuai.
10. Kurva emosi di user journey map adalah hipotesis dan perlu divalidasi dengan sesi uji beta.

---

## 22. Glosarium

| Istilah | Arti |
|---|---|
| Akun | Tempat uang: bank, e-wallet, tunai, atau tabungan |
| Workbook | Berkas Google Sheet yang menjadi ledger pengguna |
| Ledger | Catatan transaksi yang sudah diterima |
| Snapshot | Keadaan ledger terakhir yang dikonfirmasi server |
| Operation key | Pengenal unik setiap write untuk mencegah duplikat |
| Struk pending | Struk yang sudah ditangkap tetapi belum disetujui |
| Mutasi rekening | Daftar transaksi dari bank dalam CSV atau XLSX |
| Space | Ruang bersama untuk aset dan target, bukan ledger bersama |
| *Mate* | Anggota yang diundang ke Space |
| Preview | Environment HTTPS terisolasi untuk uji langsung sebelum rilis |
| Fixture lokal | Data sintetis untuk pengembangan, tanpa layanan nyata |
| GSD | Alur kerja proyek: diskusi, rencana, eksekusi, verifikasi, lanjut |
| Entitlement | Hak pakai fitur menurut paket dan kredit |
| *Rollback* | Mengembalikan build sebelumnya saat insiden |
| Pain point | Hal yang membuat pengguna kesal, ragu, atau berhenti |
| Touchpoint | Layar, halaman, atau layanan yang disentuh pengguna di satu tahap |
| Consent | Izin akses yang diberikan pengguna di layar Google OAuth |
| Approval | Tindakan eksplisit pengguna atau owner yang menyetujui sesuatu, misalnya struk atau rilis |
| Retry | Mengirim ulang request yang response-nya tidak sampai |
| Pending write | Perubahan yang sudah dikirim tetapi belum dikonfirmasi server |
| Preview | Tampilan sebelum disimpan, misalnya baris mutasi sebelum diimpor. Juga nama environment uji. |
| Release gate | Syarat bukti yang harus lulus sebelum satu channel dibuka |
| Release candidate (RC) | Build yang diajukan untuk lolos release gate |
| Concurrent write | Dua write ke ledger yang sama pada waktu bersamaan |
| Stale | Data lama yang belum dikonfirmasi ulang oleh server |
| Grant | Penambahan kredit ke akun pengguna |
| Kill switch | Saklar server untuk mematikan write saat insiden |

---

## 23. Lampiran: rujukan berkas

| Topik | Berkas |
|---|---|
| Keputusan owner dan milestone | `.planning/PROJECT.md`, `ROADMAP.md`, `STATE.md`, `REQUIREMENTS.md`, `CHARTER.md` |
| Release gate | `.planning/phases/07-release-hardening/07-CONTEXT.md` |
| Kontrak API dan billing | `spec/themes/03-zippp-software-factory/zippp-context-for-claude.md` |
| PRD Inggris dan prototipe | `spec/PRD.html`, `ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html` |
| Salinan produk | `spec/wording.txt` |
| Layar aplikasi | `apps/expo-compat/src/demo/screens/` |
| Komponen dan token | `apps/expo-compat/src/ui/`, `apps/expo-compat/src/design/brand-v3.colors.json` |
| Command ledger | `src/lib/ledger/commands.ts` |
| Format Sheet | `src/lib/ledger/sheet-format.ts` |
| Writer terhubung | `src/lib/ledger/connected.ts`, `google-io.ts`, `src/lib/google/ledger-cache.ts` |
| Space | `src/lib/space/` |
| Billing | `src/lib/billing/config.ts` |
| Arsitektur lama | `spec/themes/01-mvp/ARCHITECTURE.md` |

*Semua orang dan angka contoh dalam dokumen ini fiktif.*
