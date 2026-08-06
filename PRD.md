# Product Requirement Document (PRD)
## Aplikasi Form Request Makan Siang Harian

---

| Parameter | Detail |
| :--- | :--- |
| **Document Version** | v1.0.0 |
| **Status** | Approved / Ready for Implementation |
| **Target Architecture** | Web Application (Single Page Application / Multi-View) |
| **Frontend Stack** | HTML5, Tailwind CSS, JavaScript (ES6+) |
| **Backend / Database** | Supabase (PostgreSQL, Row Level Security, Realtime) |
| **Hosting & Deployment** | GitHub Pages / GitHub Repository |

---

## 1. Executive Summary & Objectives

### 1.1 Purpose
Dokumen Kebutuhan Produk (PRD) ini bertujuan untuk menentukan spesifikasi teknis, alur kerja sistem, desain basis data, dan antarmuka pengguna (UI/UX) untuk **Aplikasi Form Request Makan Siang Harian**. Sistem ini dirancang untuk mempermudah pencatatan, pengelolaan, pengarsipan otomatis, dan pelaporan kuota makan siang tim lapangan/proyek secara akurat dan efisien.

### 1.2 Problem Statement
Pencatatan konsumsi makan siang secara manual sering menyebabkan kerancuan data, keterlambatan rekapitulasi, dan ketidaksesuaian jumlah porsi. Dibutuhkan sistem input cepat responsif yang terintegrasi dengan database terpusat serta sistem pengarsipan harian otomatis.

### 1.3 Key Objectives
* **Kemudahan Input Data:** Menyediakan form input cepat yang responsif (Mobile & Desktop).
* **Manajemen Data Realtime:** Halaman pengelolaan data ("Request Makan Siang") dengan fitur Edit, Hapus, Export Excel, dan Export PDF.
* **Pengarsipan Harian Otomatis:** Filter dan pengarsipan data secara dinamis berdasarkan tanggal (default: *Hari Ini*). Data hari sebelumnya tidak memadati tampilan aktif kecuali dipilih via date picker.
* **Infrastruktur Modern & Handal:** Memanfaatkan Supabase sebagai Backend-as-a-Service (BaaS) dan GitHub Pages untuk hosting gratis, fleksibel, dan terdistribusi.

---

## 2. User Roles & Personas

| Role | Responsibility | Primary Views |
| :--- | :--- | :--- |
| **Inputter (Leader / Admin Tim)** | Mengisi form pengajuan makan siang untuk timnya. | Form Input Utama |
| **Coordinator / Admin Logistik** | Memeriksa, mengedit, menghapus, dan mengeksport data rekap harian/arsip. | Halaman Request Makan Siang & Arsip |

---

## 3. Detailed Technical Requirements

### 3.1 Form Input Specification

Formulir terdiri dari input lapang berikut dengan validasi ketat:

| Field Name | Type | Options / Constraints | Required |
| :--- | :--- | :--- | :---: |
| **Nama Tim** | Dropdown (`<select>`) | HSE, QC, CONSTRUCTIONS, WELDER, ELECTRICAL, PIPING/FITTER, HYDROTEST, SCAFFOLDING, HDPE, OPERATOR TMC, OPERATOR EXCAVATOR, MILLWRIGHT/MECANICAL, MEKANIK, PAINTING, SUPERINTENDENT, MANAGER CONSTRUCTIONS, HR/GA, ENGINEER, SPARE | Yes |
| **Supervisor** | Text Input (`string`) | Nama Supervisor Penanggung Jawab | Yes |
| **Foreman** | Text Input (`string`) | Nama Foreman Penanggung Jawab | Yes |
| **Jumlah Anggota** | Number Input (`integer`) | Min: 1, Max: 500 | Yes |
| **Area Kerja** | Dropdown (`<select>`) | OPS CAMP, PAD 1, PAD 2, SATELLITE OFFICE, STOCK FILE | Yes |
| **Total Makan Siang** | Number Input (`integer`) | Min: 1, Max: 500 (Dapat auto-calculate/default dari Jumlah Anggota) | Yes |
| **Tanggal Request** | Date (`YYYY-MM-DD`) | Default: `CURRENT_DATE` | System Auto |

---

## 4. Feature Breakdown & Functional Requirements

### 4.1 Module 1: Form Request Input View
* **Aksesibilitas Mobile First:** Layout responsif, tombol submit besar dan jelas (*thumb-friendly*).
* **Validasi Client-Side:** Memastikan seluruh field terisi dengan benar sebelum mengirimkan query ke Supabase.
* **Feedback Visual:** Toast Notification (SweetAlert2 atau Custom Toast) ketika data berhasil dikirim atau terjadi error.

### 4.2 Module 2: Dashboard "Request Makan Siang"
* **Filter Tanggal (Date Picker):** 
  * Secara bawaan (*default*), sistem menampilkan data **Hari Ini** (`TODAY`).
  * Pengguna dapat memilih tanggal lalu untuk melihat data arsip pada tanggal tertentu.
* **Ringkasan Metrics (Summary Cards):**
  * Total Porsi Makan Siang Hari Ini (Sum `total_makan_siang`).
  * Total Tim yang Meminta.
  * Total Anggota Tercover.
* **Tabel Data Interaktif:**
  * Memuat kolom: *Waktu Submit, Nama Tim, Supervisor, Foreman, Jumlah Anggota, Area Kerja, Total Makan Siang, Akses Action*.
  * **Edit Modal:** Memungkinkan perubahan data secara langsung ke database.
  * **Delete Confirmation:** Dialog konfirmasi hapus data untuk mencegah tindakan ketidaksengajaan.
* **Exporting Capabilities:**
  * **Export Excel:** Menggunakan library `SheetJS` (xlsx) untuk menghasilkan file `.xlsx` terstruktur.
  * **Export PDF:** Menggunakan library `jspdf` & `jspdf-autotable` untuk mencetak laporan resmi siap cetak lengkap dengan header dan ringkasan total.

---

## 5. System Architecture & Database Schema

### 5.1 Technology Stack
* **Frontend:** Single HTML5 Document dengan SPA Tab Switching (atau Modular HTML Pages), Vanilla JavaScript ES6 Modules.
* **Styling:** Tailwind CSS (via CDN / PostCSS).
* **Database & BaaS:** Supabase PostgreSQL Database API & Client Libraries.
* **Libraries External:**
  * Supabase JS Client (`@supabase/supabase-js`)
  * FontAwesome / Lucide Icons (Untuk Iconography)
  * SheetJS (`xlsx.full.min.js`) (Export Excel)
  * jsPDF & AutoTable (`jspdf.umd.min.js`) (Export PDF)

### 5.2 Supabase PostgreSQL Database Schema

```sql
-- Create Table Definition
CREATE TABLE lunch_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    request_date DATE DEFAULT CURRENT_DATE NOT NULL,
    team_name VARCHAR(100) NOT NULL,
    supervisor VARCHAR(100) NOT NULL,
    foreman VARCHAR(100) NOT NULL,
    member_count INT NOT NULL CHECK (member_count > 0),
    work_area VARCHAR(100) NOT NULL,
    total_lunch INT NOT NULL CHECK (total_lunch > 0)
);

-- Index for Fast Daily Query Filtering
CREATE INDEX idx_lunch_requests_date ON lunch_requests(request_date);

-- Enable Row Level Security (RLS)
ALTER TABLE lunch_requests ENABLE ROW LEVEL SECURITY;

-- Allow Public Read/Write Policy (For Simple Setup)
CREATE POLICY "Allow public access to lunch_requests" 
ON lunch_requests 
FOR ALL 
USING (true) 
WITH CHECK (true);
```

---

## 6. UI/UX & Responsive Design Guidelines

### 6.1 Layout Strategy
* **Desktop View:** Modern Sidebar Navigation + Dual Panel (Form Panel & Realtime Table Panel) atau Tab-based Layout.
* **Mobile View:** Bottom Navigation Bar / Clean Responsive Form with Touch-Optimized Cards.

### 6.2 Visual Styling Rules
* **Color Palette:**
  * Primary: Deep Navy (`#0F172A` / Slate-900)
  * Accent / Brand: Emerald Green (`#059669` / Emerald-600) untuk aksi positif / konfirmasi.
  * Warning / Alert: Amber & Red (`#D97706` / `#DC2626`).
  * Neutral Background: Soft Light Gray (`#F8FAFC` / Slate-50).
* **Typography:** Inter / Plus Jakarta Sans.

---

## 7. Implementation Code Snippets

### 7.1 HTML & CSS Structure (`index.html`)

```html
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sistem Request Makan Siang Proyek</title>
    <!-- Tailwind CSS CDN -->
    <script src="https://cdn.tailwindcss.com"></script>
    <!-- Supabase JS CDN -->
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    <!-- FontAwesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Export Libraries -->
    <script src="https://cdn.jsdelivr.net/npm/xlsx/dist/xlsx.full.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.25/jspdf.plugin.autotable.min.js"></script>
</head>
<body class="bg-slate-50 text-slate-800 font-sans min-h-screen">

    <!-- Header Navigation -->
    <header class="bg-slate-900 text-white shadow-lg sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div class="flex items-center space-x-3">
                <i class="fa-solid fa-utensils text-emerald-400 text-2xl"></i>
                <h1 class="text-xl font-bold tracking-wide">MealRequest Pro</h1>
            </div>
            <nav class="flex space-x-2">
                <button id="nav-form" onclick="switchTab('form')" class="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white transition">
                    <i class="fa-solid fa-pen-to-square mr-1"></i> Form Input
                </button>
                <button id="nav-data" onclick="switchTab('data')" class="px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 text-slate-300 transition">
                    <i class="fa-solid fa-table-list mr-1"></i> Request Makan Siang
                </button>
            </nav>
        </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 py-8">
        
        <!-- SECTION 1: FORM INPUT -->
        <section id="section-form" class="max-w-2xl mx-auto bg-white p-6 sm:p-8 rounded-2xl shadow-xl border border-slate-100">
            <h2 class="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <i class="fa-solid fa-clipboard-list text-emerald-600"></i> Form Pengajuan Makan Siang
            </h2>
            <form id="lunchForm" class="space-y-5">
                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">Nama Tim</label>
                    <select id="team_name" required class="w-full rounded-lg border-slate-300 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                        <option value="">-- Pilih Tim --</option>
                        <option value="HSE">HSE</option>
                        <option value="QC">QC</option>
                        <option value="CONSTRUCTIONS">CONSTRUCTIONS</option>
                        <option value="WELDER">WELDER</option>
                        <option value="ELECTRICAL">ELECTRICAL</option>
                        <option value="PIPING/FITTER">PIPING/FITTER</option>
                        <option value="HYDROTEST">HYDROTEST</option>
                        <option value="SCAFFOLDING">SCAFFOLDING</option>
                        <option value="HDPE">HDPE</option>
                        <option value="OPERATOR TMC">OPERATOR TMC</option>
                        <option value="OPERATOR EXCAVATOR">OPERATOR EXCAVATOR</option>
                        <option value="MILLWRIGHT/MECANICAL">MILLWRIGHT/MECANICAL</option>
                        <option value="MEKANIK">MEKANIK</option>
                        <option value="PAINTING">PAINTING</option>
                        <option value="SUPERINTENDENT">SUPERINTENDENT</option>
                        <option value="MANAGER CONSTRUCTIONS">MANAGER CONSTRUCTIONS</option>
                        <option value="HR/GA">HR/GA</option>
                        <option value="ENGINEER">ENGINEER</option>
                        <option value="SPARE">SPARE</option>
                    </select>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1">Supervisor</label>
                        <input type="text" id="supervisor" required placeholder="Nama Supervisor" class="w-full rounded-lg border-slate-300 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1">Foreman</label>
                        <input type="text" id="foreman" required placeholder="Nama Foreman" class="w-full rounded-lg border-slate-300 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1">Jumlah Anggota</label>
                        <input type="number" id="member_count" min="1" required placeholder="0" class="w-full rounded-lg border-slate-300 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1">Area Kerja</label>
                        <select id="work_area" required class="w-full rounded-lg border-slate-300 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                            <option value="">-- Pilih Area Kerja --</option>
                            <option value="OPS CAMP">OPS CAMP</option>
                            <option value="PAD 1">PAD 1</option>
                            <option value="PAD 2">PAD 2</option>
                            <option value="SATELLITE OFFICE">SATELLITE OFFICE</option>
                            <option value="STOCK FILE">STOCK FILE</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label class="block text-sm font-medium text-slate-700 mb-1">Total Makan Siang (Porsi)</label>
                    <input type="number" id="total_lunch" min="1" required placeholder="0" class="w-full rounded-lg border-slate-300 border p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                </div>

                <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition duration-200">
                    <i class="fa-solid fa-paper-plane mr-2"></i> Submit Request
                </button>
            </form>
        </section>

        <!-- SECTION 2: REQUEST MAKAN SIANG (TABLE & ARCHIVE) -->
        <section id="section-data" class="hidden space-y-6">
            <!-- Filter & Controls Toolbar -->
            <div class="bg-white p-5 rounded-2xl shadow-md border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
                <div class="flex items-center gap-3 w-full md:w-auto">
                    <i class="fa-regular fa-calendar-days text-emerald-600 text-xl"></i>
                    <label class="font-semibold text-slate-700">Pilih Tanggal Data:</label>
                    <input type="date" id="filterDate" class="border rounded-lg p-2 border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                </div>
                <div class="flex gap-2 w-full md:w-auto justify-end">
                    <button onclick="exportToExcel()" class="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition flex items-center gap-2">
                        <i class="fa-solid fa-file-excel"></i> Export Excel
                    </button>
                    <button onclick="exportToPDF()" class="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition flex items-center gap-2">
                        <i class="fa-solid fa-file-pdf"></i> Export PDF
                    </button>
                </div>
            </div>

            <!-- Summary KPI Cards -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p class="text-xs text-slate-500 font-semibold uppercase">Total Porsi Requested</p>
                        <h3 id="statTotalPortions" class="text-2xl font-black text-slate-800 mt-1">0</h3>
                    </div>
                    <div class="p-3 bg-emerald-50 rounded-lg text-emerald-600"><i class="fa-solid fa-box text-xl"></i></div>
                </div>
                <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p class="text-xs text-slate-500 font-semibold uppercase">Total Tim</p>
                        <h3 id="statTotalTeams" class="text-2xl font-black text-slate-800 mt-1">0</h3>
                    </div>
                    <div class="p-3 bg-blue-50 rounded-lg text-blue-600"><i class="fa-solid fa-users text-xl"></i></div>
                </div>
                <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p class="text-xs text-slate-500 font-semibold uppercase">Total Anggota</p>
                        <h3 id="statTotalMembers" class="text-2xl font-black text-slate-800 mt-1">0</h3>
                    </div>
                    <div class="p-3 bg-indigo-50 rounded-lg text-indigo-600"><i class="fa-solid fa-user-group text-xl"></i></div>
                </div>
            </div>

            <!-- Data Table -->
            <div class="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-slate-900 text-white text-xs font-semibold tracking-wider uppercase">
                                <th class="p-4">Tim</th>
                                <th class="p-4">Supervisor</th>
                                <th class="p-4">Foreman</th>
                                <th class="p-4">Anggota</th>
                                <th class="p-4">Area</th>
                                <th class="p-4">Makan Siang</th>
                                <th class="p-4 text-center">Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="dataTableBody" class="divide-y divide-slate-100 text-sm">
                            <!-- Data Dynamic Rows Rendered Here -->
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

    </main>

    <!-- JS Application Integration Logic Script Included separately below -->
</body>
</html>
```

### 7.2 Core Application JavaScript (`app.js`)

```javascript
// Configuration Supabase
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentRequestsData = [];

document.addEventListener("DOMContentLoaded", () => {
    // Set default filter date to TODAY
    const today = new Date().toISOString().split('T')[0];
    document.getElementById("filterDate").value = today;

    // Attach Event Listeners
    document.getElementById("lunchForm").addEventListener("submit", handleFormSubmit);
    document.getElementById("filterDate").addEventListener("change", fetchRequestsData);

    // Initial Fetch
    fetchRequestsData();
});

// UI Navigation Switcher
function switchTab(tab) {
    const sectionForm = document.getElementById("section-form");
    const sectionData = document.getElementById("section-data");
    const navForm = document.getElementById("nav-form");
    const navData = document.getElementById("nav-data");

    if (tab === 'form') {
        sectionForm.classList.remove("hidden");
        sectionData.classList.add("hidden");
        navForm.className = "px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white transition";
        navData.className = "px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 text-slate-300 transition";
    } else {
        sectionForm.classList.add("hidden");
        sectionData.classList.remove("hidden");
        navData.className = "px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white transition";
        navForm.className = "px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 text-slate-300 transition";
        fetchRequestsData();
    }
}

// Insert Request
async function handleFormSubmit(e) {
    e.preventDefault();

    const formData = {
        team_name: document.getElementById("team_name").value,
        supervisor: document.getElementById("supervisor").value,
        foreman: document.getElementById("foreman").value,
        member_count: parseInt(document.getElementById("member_count").value),
        work_area: document.getElementById("work_area").value,
        total_lunch: parseInt(document.getElementById("total_lunch").value),
        request_date: new Date().toISOString().split('T')[0]
    };

    const { data, error } = await supabase.from('lunch_requests').insert([formData]);

    if (error) {
        alert("Gagal menambahkan request: " + error.message);
    } else {
        alert("Request Makan Siang Berhasil Disimpan!");
        document.getElementById("lunchForm").reset();
        switchTab('data');
    }
}

// Fetch Request Data filtered by Date
async function fetchRequestsData() {
    const selectedDate = document.getElementById("filterDate").value;

    const { data, error } = await supabase
        .from('lunch_requests')
        .select('*')
        .eq('request_date', selectedDate)
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Error fetching data:", error);
        return;
    }

    currentRequestsData = data;
    renderTable(data);
    updateSummaryStats(data);
}

// Render Data to Table
function renderTable(data) {
    const tbody = document.getElementById("dataTableBody");
    tbody.innerHTML = "";

    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-slate-400">Tidak ada data request makan siang pada tanggal ini.</td></tr>`;
        return;
    }

    data.forEach((item) => {
        const row = document.createElement("tr");
        row.className = "hover:bg-slate-50 border-b border-slate-100";
        row.innerHTML = `
            <td class="p-4 font-bold text-slate-800">${item.team_name}</td>
            <td class="p-4">${item.supervisor}</td>
            <td class="p-4">${item.foreman}</td>
            <td class="p-4">${item.member_count} Orang</td>
            <td class="p-4"><span class="px-2 py-1 bg-slate-100 border text-slate-700 rounded text-xs font-semibold">${item.work_area}</span></td>
            <td class="p-4 font-bold text-emerald-600">${item.total_lunch} Porsi</td>
            <td class="p-4 text-center">
                <button onclick="deleteRequest('${item.id}')" class="text-red-500 hover:text-red-700 p-2"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// KPI Statistics
function updateSummaryStats(data) {
    const totalLunch = data.reduce((sum, item) => sum + item.total_lunch, 0);
    const totalMembers = data.reduce((sum, item) => sum + item.member_count, 0);

    document.getElementById("statTotalPortions").textContent = totalLunch;
    document.getElementById("statTotalTeams").textContent = data.length;
    document.getElementById("statTotalMembers").textContent = totalMembers;
}

// Delete Record
async function deleteRequest(id) {
    if (!confirm("Apakah Anda yakin ingin menghapus data request ini?")) return;

    const { error } = await supabase.from('lunch_requests').delete().eq('id', id);

    if (error) {
        alert("Gagal menghapus data: " + error.message);
    } else {
        fetchRequestsData();
    }
}

// Export Excel Functionality
function exportToExcel() {
    if (currentRequestsData.length === 0) {
        alert("Tidak ada data untuk diexport!");
        return;
    }
    const selectedDate = document.getElementById("filterDate").value;
    const worksheet = XLSX.utils.json_to_sheet(currentRequestsData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Request Makan Siang");
    XLSX.writeFile(workbook, `Request_Makan_Siang_${selectedDate}.xlsx`);
}

// Export PDF Functionality
function exportToPDF() {
    if (currentRequestsData.length === 0) {
        alert("Tidak ada data untuk diexport!");
        return;
    }
    const selectedDate = document.getElementById("filterDate").value;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.text(`Rekap Request Makan Siang - Tanggal: ${selectedDate}`, 14, 15);

    const tableColumn = ["Tim", "Supervisor", "Foreman", "Anggota", "Area", "Porsi"];
    const tableRows = currentRequestsData.map(item => [
        item.team_name,
        item.supervisor,
        item.foreman,
        item.member_count,
        item.work_area,
        item.total_lunch
    ]);

    doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 20
    });

    doc.save(`Request_Makan_Siang_${selectedDate}.pdf`);
}
```

---

## 8. Deployment & GitHub Integration Guide

1. **Buat Repository GitHub:**
   * Buat repository baru, contohnya `lunch-request-app`.
   * Simpan file `index.html`, `app.js`, dan file asset pendukung di root folder.
2. **Setup Supabase:**
   * Buat Project Baru di Dashboard Supabase.
   * Masuk ke menu **SQL Editor** dan jalankan script SQL Schema yang ada pada Bab 5.2.
   * Ambil `SUPABASE_URL` dan `SUPABASE_ANON_KEY` dari *Project Settings -> API* dan tempelkan ke `app.js`.
3. **Publish ke GitHub Pages:**
   * Buka Repository di GitHub -> *Settings* -> *Pages*.
   * Pilih branch `main` / `master` dan folder `/root`, lalu klik **Save**.
   * Aplikasi Anda siap diakses secara publik dalam kurun waktu 1-2 menit.

---
