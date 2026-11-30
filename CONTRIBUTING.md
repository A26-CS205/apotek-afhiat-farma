# Panduan Kontribusi (Contribution Guidelines)

## 1. Tujuan

Panduan ini dibuat untuk mengatur proses kontribusi kode pada repository agar setiap perubahan dapat ditinjau sebelum digabungkan ke branch utama (`main`).

## 2. Aturan Kontribusi

Setiap anggota tim wajib mengikuti aturan berikut:

1. Dilarang melakukan direct push ke branch `main`.
2. Setiap perubahan kode harus dilakukan melalui branch baru.
3. Gunakan Pull Request (PR) untuk mengajukan perubahan ke branch `main`.
4. Setiap PR wajib mendapatkan minimal satu persetujuan (approval) dari Maintainer.
5. Developer wajib memperbaiki perubahan apabila terdapat masukan dari reviewer.
6. PR hanya dapat di-merge setelah mendapatkan approval dari Maintainer.

## 3. Aturan Branching

Proyek ini menggunakan strategi branching **GitHub Flow**. Setiap anggota tim wajib menggunakan branch terpisah untuk mengembangkan fitur, memperbaiki bug, maupun melakukan perubahan lainnya.

### 3.1. Jenis Branch

Branch yang digunakan dalam repository adalah:

| Branch | Fungsi |
|---|---|
| `main` | Branch utama yang berisi kode stabil dan telah melalui proses review. |
| `feature/*` | Digunakan untuk mengembangkan fitur baru. |
| `fix/*` | Digunakan untuk memperbaiki bug atau kesalahan pada aplikasi. |
| `hotfix/*` | Digunakan untuk memperbaiki masalah kritis yang membutuhkan penanganan segera. |
| `docs/*` | Digunakan untuk perubahan atau penambahan dokumentasi. |
| `refactor/*` | Digunakan untuk melakukan perbaikan atau perubahan struktur kode tanpa mengubah fungsionalitas. |
| `test/*` | Digunakan untuk menambahkan atau memperbaiki pengujian aplikasi. |

### 3.2. Aturan Penamaan Branch

Setiap branch wajib menggunakan format penamaan berikut:

`<jenis-branch>/<nama-perubahan>`

Contoh:

- `feature/user-login`
- `feature/admin-dashboard`
- `feature/payment-integration`
- `fix/login-validation`
- `fix/invalid-token`
- `hotfix/database-connection`
- `docs/api-documentation`
- `refactor/user-service`
- `test/authentication`

Ketentuan penamaan:

1. Gunakan huruf kecil (lowercase).
2. Gunakan tanda hubung (`-`) untuk memisahkan kata.
3. Nama branch harus menggambarkan perubahan yang dikerjakan.
4. Hindari penggunaan nama yang terlalu umum seperti `branch1`, `testing`, atau `coba-coba`.
5. Gunakan jenis branch sesuai dengan tujuan perubahan.

### 3.3. Ketentuan Penggunaan Branch

1. Branch `main` merupakan branch utama dan tidak boleh digunakan untuk pengembangan langsung.
2. Setiap pekerjaan harus menggunakan branch baru yang dibuat dari branch `main`.
3. Satu branch sebaiknya hanya digunakan untuk satu fitur, perbaikan, atau pekerjaan tertentu.
4. Setiap branch hanya digunakan oleh anggota yang mengerjakan perubahan terkait.
5. Jika terdapat pekerjaan baru yang tidak berkaitan, buat branch baru.
6. Perubahan dari branch lain tidak boleh langsung digabungkan ke `main` tanpa melalui Pull Request.

### 3.4. Sinkronisasi Branch

Sebelum membuat branch baru, developer wajib mengambil perubahan terbaru dari `main`.

Jika terdapat perubahan baru pada `main` ketika developer masih mengerjakan branch-nya, developer disarankan memperbarui branch tersebut sebelum mengajukan Pull Request.

Hal ini bertujuan untuk mengurangi kemungkinan konflik saat proses merge.

## 4. Alur Kontribusi

Ikuti langkah berikut untuk melakukan perubahan kode:

### Langkah 1. Ambil perubahan terbaru

```bash
git checkout main
git pull origin main
```

### Langkah 2. Buat branch baru

Buat branch sesuai dengan jenis perubahan yang dikerjakan.

```bash
git checkout -b feature/nama-fitur
```

Contoh nama branch:

- `feature/login`
- `feature/dashboard`
- `fix/validation`
- `docs/readme`

### Langkah 3. Lakukan perubahan dan push branch

Setelah selesai melakukan perubahan, simpan dan kirim branch ke repository GitHub.

```bash
git add .
git commit -m "feat: menambahkan fitur login"
git push -u origin feature/nama-fitur
```

### Langkah 4. Buat Pull Request

Buka repository di GitHub, kemudian buat Pull Request dengan ketentuan:

- Base branch: `main`
- Compare branch: branch yang telah dibuat.
- Pastikan perubahan sudah sesuai dengan kebutuhan.
- Berikan deskripsi yang jelas mengenai perubahan yang dilakukan.

### Langkah 5. Review dan Merge

- Maintainer melakukan pemeriksaan terhadap perubahan.
- Developer lain dapat memberikan masukan atau melakukan review.
- Developer melakukan revisi jika diperlukan.
- Setelah mendapatkan minimal satu approval dari Maintainer, PR dapat di-merge ke `main`.

## 5. Ketentuan Tambahan

- Jangan melakukan direct push ke branch `main`.
- Jangan melakukan force push ke branch `main`.
- Jangan menggabungkan perubahan tanpa melalui Pull Request.
- Pastikan branch sudah diperbarui sebelum mengajukan Pull Request.
- Pastikan tidak terdapat konflik sebelum proses merge.
- Hapus branch setelah Pull Request berhasil di-merge.

**Seluruh anggota tim wajib mengikuti panduan ini untuk menjaga keamanan, konsistensi, dan keteraturan proses pengembangan kode pada branch utama (`main`).**