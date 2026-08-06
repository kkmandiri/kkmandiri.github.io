// ============================================================
// Aplikasi Request Makan Siang Harian - Core Logic
// ============================================================

// ===== Penanganan Error Global (tampil di layar agar mudah didiagnosis) =====
function showError(msg) {
    const el = document.getElementById('appError');
    if (el) {
        el.textContent = 'âš  ' + msg;
        el.classList.remove('hidden');
    }
    console.error(msg);
}

window.addEventListener('error', (e) => {
    showError('Terjadi error JavaScript: ' + e.message);
});

// ===== Inisialisasi Supabase Client (aman jika CDN gagal dimuat) =====
// Catatan: variabel lokal dinamai 'db' karena CDN supabase-js sudah memakai
// global 'supabase' (var supabase), sehingga deklarasi ulang 'supabase' akan error.
let db = null;
try {
    if (typeof CONFIG === 'undefined' || !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) {
        throw new Error('KONFIGURASI SUPABASE BELUM DIISI. Periksa file config.js.');
    }
    db = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
} catch (err) {
    console.error('Supabase init failed:', err);
    showError('Gagal menginisialisasi Supabase client: ' + err.message);
}

// ===== Master Data Options =====
const TEAM_OPTIONS = [
    "HSE", "QC", "CONSTRUCTIONS", "WELDER", "ELECTRICAL", "PIPING/FITTER",
    "HYDROTEST", "SCAFFOLDING", "HDPE", "OPERATOR TMC", "OPERATOR EXCAVATOR",
    "MILLWRIGHT/MECANICAL", "MEKANIK", "PAINTING", "SUPERINTENDENT",
    "MANAGER CONSTRUCTIONS", "HR/GA", "ENGINEER", "SPARE"
];

const AREA_OPTIONS = ["OPS CAMP", "PAD 1", "PAD 2", "SATELLITE OFFICE", "STOCK FILE"];

const MAX_MEMBER = 500;

let currentRequestsData = [];
let editingId = null;
let deletingId = null;

// ===== Utilitas =====

// Ambil tanggal lokal hari ini (YYYY-MM-DD)
function getToday() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

// Format ISO datetime menjadi tampilan lokal (dd Mon yyyy, HH:mm)
function formatDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    const date = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    const time = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    return `${date}, ${time}`;
}

// Toast Notification (SweetAlert2) â€” dengan fallback sederhana jika library gagal dimuat
const toast = (typeof Swal !== 'undefined')
    ? Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (el) => {
            el.addEventListener('mouseenter', Swal.stopTimer);
            el.addEventListener('mouseleave', Swal.resumeTimer);
        }
    })
    : { fire: (opts) => { alert(opts.title || ''); } };

// ===== Inisialisasi Aplikasi =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('[MealRequest] App dimulai.');

    // Default filter tanggal = HARI INI
    document.getElementById('filterDate').value = getToday();

    // Navigasi tab via event listener (lebih andal daripada onclick inline)
    document.getElementById('nav-form').addEventListener('click', () => switchTab('form'));
    document.getElementById('nav-data').addEventListener('click', () => switchTab('data'));
    document.getElementById('mnav-form').addEventListener('click', () => switchTab('form'));
    document.getElementById('mnav-data').addEventListener('click', () => switchTab('data'));

    // Event Listeners
    document.getElementById('lunchForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('editForm').addEventListener('submit', handleEditSubmit);
    document.getElementById('filterDate').addEventListener('change', fetchRequestsData);

    // Auto-calculate total makan siang dari jumlah anggota
    document.getElementById('syncLunch').addEventListener('change', syncLunchToggle);
    document.getElementById('member_count').addEventListener('input', () => {
        if (document.getElementById('syncLunch').checked) {
            document.getElementById('total_lunch').value = document.getElementById('member_count').value;
        }
    });

    // Tutup modal dengan tombol ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeEditModal();
            closeDeleteModal();
        }
    });

    // Initial Fetch
    fetchRequestsData();
});

// ===== Navigasi Tab =====
function switchTab(tab) {
    const sectionForm = document.getElementById('section-form');
    const sectionData = document.getElementById('section-data');
    const navForm = document.getElementById('nav-form');
    const navData = document.getElementById('nav-data');
    const mnavForm = document.getElementById('mnav-form');
    const mnavData = document.getElementById('mnav-data');

    const activeDesktop = 'px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white transition';
    const idleDesktop = 'px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 text-slate-300 transition';
    const activeMobile = 'py-3 flex flex-col items-center gap-1 text-xs font-semibold text-emerald-600 border-b-2 border-emerald-600';
    const idleMobile = 'py-3 flex flex-col items-center gap-1 text-xs font-semibold text-slate-400';

    if (tab === 'form') {
        sectionForm.classList.remove('hidden');
        sectionData.classList.add('hidden');
        navForm.className = activeDesktop;
        navData.className = idleDesktop;
        mnavForm.className = activeMobile;
        mnavData.className = idleMobile;
    } else {
        sectionForm.classList.add('hidden');
        sectionData.classList.remove('hidden');
        navData.className = activeDesktop;
        navForm.className = idleDesktop;
        mnavData.className = activeMobile;
        mnavForm.className = idleMobile;
        fetchRequestsData();
    }
}

// ===== Insert Request =====
async function handleFormSubmit(e) {
    e.preventDefault();

    const teamName = document.getElementById('team_name').value;
    const supervisor = document.getElementById('supervisor').value.trim();
    const foreman = document.getElementById('foreman').value.trim();
    const memberCount = parseInt(document.getElementById('member_count').value, 10);
    const workArea = document.getElementById('work_area').value;
    const totalLunch = parseInt(document.getElementById('total_lunch').value, 10);

    // Validasi client-side tambahan
    if (!teamName || !supervisor || !foreman || !workArea) {
        toast.fire({ icon: 'warning', title: 'Mohon lengkapi semua field yang wajib diisi!' });
        return;
    }
    if (memberCount < 1 || memberCount > MAX_MEMBER) {
        toast.fire({ icon: 'warning', title: `Jumlah anggota harus antara 1 - ${MAX_MEMBER}!` });
        return;
    }
    if (totalLunch < 1 || totalLunch > MAX_MEMBER) {
        toast.fire({ icon: 'warning', title: `Total makan siang harus antara 1 - ${MAX_MEMBER}!` });
        return;
    }

    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengirim...';

    const formData = {
        team_name: teamName,
        supervisor,
        foreman,
        member_count: memberCount,
        work_area: workArea,
        total_lunch: totalLunch,
        request_date: getToday()
    };

    const { error } = await db.from('lunch_requests').insert([formData]);

    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Request';

    if (error) {
        console.error('Insert error:', error);
        toast.fire({ icon: 'error', title: 'Gagal menyimpan request: ' + error.message });
        return;
    }

    toast.fire({ icon: 'success', title: 'Request Makan Siang Berhasil Disimpan!' });
    document.getElementById('lunchForm').reset();
    document.getElementById('syncLunch').checked = false;
    switchTab('data');
}

// ===== Auto-calculate Toggle =====
function syncLunchToggle(e) {
    const memberInput = document.getElementById('member_count');
    const lunchInput = document.getElementById('total_lunch');
    if (e.target.checked) {
        lunchInput.value = memberInput.value;
        lunchInput.disabled = true;
        lunchInput.classList.add('bg-slate-100', 'text-slate-400', 'cursor-not-allowed');
    } else {
        lunchInput.disabled = false;
        lunchInput.classList.remove('bg-slate-100', 'text-slate-400', 'cursor-not-allowed');
    }
}

// ===== Fetch Data Berdasarkan Tanggal =====
async function fetchRequestsData() {
    if (!db) {
        showError('Supabase client belum tersedia. Cek config.js dan koneksi internet Anda.');
        return;
    }

    const selectedDate = document.getElementById('filterDate').value || getToday();

    const { data, error } = await db
        .from('lunch_requests')
        .select('*')
        .eq('request_date', selectedDate)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching data:', error);
        toast.fire({ icon: 'error', title: 'Gagal mengambil data: ' + error.message });
        return;
    }

    currentRequestsData = data || [];
    renderTable(currentRequestsData);
    updateSummaryStats(currentRequestsData);
}

// ===== Render Tabel =====
function renderTable(data) {
    const tbody = document.getElementById('dataTableBody');
    tbody.innerHTML = '';

    if (data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center py-12 text-slate-400">
                    <i class="fa-solid fa-inbox text-4xl mb-3 block opacity-40"></i>
                    Tidak ada data request makan siang pada tanggal ini.
                </td>
            </tr>`;
        return;
    }

    data.forEach((item) => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-50 border-b border-slate-100 transition';
        row.innerHTML = `
            <td class="p-4 text-xs text-slate-500 whitespace-nowrap">
                <i class="fa-regular fa-clock mr-1"></i>${formatDateTime(item.created_at)}
            </td>
            <td class="p-4 font-bold text-slate-800 whitespace-nowrap">
                <span class="inline-flex items-center gap-2">
                    <span class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-black uppercase">
                        ${escapeHtml(item.team_name).charAt(0)}
                    </span>
                    ${escapeHtml(item.team_name)}
                </span>
            </td>
            <td class="p-4 whitespace-nowrap">${escapeHtml(item.supervisor)}</td>
            <td class="p-4 whitespace-nowrap">${escapeHtml(item.foreman)}</td>
            <td class="p-4 text-center whitespace-nowrap">${item.member_count} <span class="text-xs text-slate-400">Orang</span></td>
            <td class="p-4 whitespace-nowrap">
                <span class="px-2 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded text-xs font-semibold">${escapeHtml(item.work_area)}</span>
            </td>
            <td class="p-4 text-center font-bold text-emerald-600 whitespace-nowrap">${item.total_lunch} <span class="text-xs font-normal">Porsi</span></td>
            <td class="p-4 text-center whitespace-nowrap">
                <div class="inline-flex gap-1">
                    <button onclick="openEditModal('${item.id}')" class="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded-lg transition" title="Edit">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button onclick="openDeleteModal('${item.id}')" class="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition" title="Hapus">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// ===== KPI Statistics =====
function updateSummaryStats(data) {
    const totalLunch = data.reduce((sum, item) => sum + item.total_lunch, 0);
    const totalMembers = data.reduce((sum, item) => sum + item.member_count, 0);

    document.getElementById('statTotalPortions').textContent = totalLunch.toLocaleString('id-ID');
    document.getElementById('statTotalTeams').textContent = data.length.toLocaleString('id-ID');
    document.getElementById('statTotalMembers').textContent = totalMembers.toLocaleString('id-ID');
}

// ===== Edit Record =====
function openEditModal(id) {
    const item = currentRequestsData.find(r => r.id === id);
    if (!item) return;

    editingId = id;
    document.getElementById('edit_team_name').value = item.team_name;
    document.getElementById('edit_supervisor').value = item.supervisor;
    document.getElementById('edit_foreman').value = item.foreman;
    document.getElementById('edit_member_count').value = item.member_count;
    document.getElementById('edit_work_area').value = item.work_area;
    document.getElementById('edit_total_lunch').value = item.total_lunch;

    const modal = document.getElementById('editModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeEditModal() {
    document.getElementById('editModal').classList.add('hidden');
    document.getElementById('editModal').classList.remove('flex');
    editingId = null;
}

async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editingId) return;

    const updates = {
        team_name: document.getElementById('edit_team_name').value,
        supervisor: document.getElementById('edit_supervisor').value.trim(),
        foreman: document.getElementById('edit_foreman').value.trim(),
        member_count: parseInt(document.getElementById('edit_member_count').value, 10),
        work_area: document.getElementById('edit_work_area').value,
        total_lunch: parseInt(document.getElementById('edit_total_lunch').value, 10)
    };

    if (updates.member_count < 1 || updates.member_count > MAX_MEMBER ||
        updates.total_lunch < 1 || updates.total_lunch > MAX_MEMBER) {
        toast.fire({ icon: 'warning', title: `Nilai harus antara 1 - ${MAX_MEMBER}!` });
        return;
    }

    const btn = document.getElementById('editSubmitBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...';

    const { error } = await db.from('lunch_requests').update(updates).eq('id', editingId);

    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Simpan Perubahan';

    if (error) {
        console.error('Update error:', error);
        toast.fire({ icon: 'error', title: 'Gagal memperbarui data: ' + error.message });
        return;
    }

    toast.fire({ icon: 'success', title: 'Data berhasil diperbarui!' });
    closeEditModal();
    fetchRequestsData();
}

// ===== Delete Record =====
function openDeleteModal(id) {
    const item = currentRequestsData.find(r => r.id === id);
    if (!item) return;

    deletingId = id;
    document.getElementById('deleteModalText').textContent =
        `Data request tim ${item.team_name} (${item.total_lunch} porsi) akan dihapus permanen.`;

    const modal = document.getElementById('deleteModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.add('hidden');
    document.getElementById('deleteModal').classList.remove('flex');
    deletingId = null;
}

async function confirmDeleteRequest() {
    if (!deletingId) return;

    const btn = document.getElementById('deleteConfirmBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menghapus...';

    const { error } = await db.from('lunch_requests').delete().eq('id', deletingId);

    btn.disabled = false;
    btn.innerHTML = 'Hapus';

    if (error) {
        console.error('Delete error:', error);
        toast.fire({ icon: 'error', title: 'Gagal menghapus data: ' + error.message });
        return;
    }

    toast.fire({ icon: 'success', title: 'Data berhasil dihapus!' });
    closeDeleteModal();
    fetchRequestsData();
}

// ===== Export Excel (SheetJS) =====
function exportToExcel() {
    if (currentRequestsData.length === 0) {
        toast.fire({ icon: 'warning', title: 'Tidak ada data untuk diexport!' });
        return;
    }

    const selectedDate = document.getElementById('filterDate').value;
    const totalLunch = currentRequestsData.reduce((s, i) => s + i.total_lunch, 0);
    const totalMembers = currentRequestsData.reduce((s, i) => s + i.member_count, 0);

    const reportTitle = [['REKAP REQUEST MAKAN SIANG']];
    const reportDate = [[`Tanggal: ${selectedDate}`], []];
    const columns = ['No', 'Waktu Submit', 'Nama Tim', 'Supervisor', 'Foreman', 'Jumlah Anggota', 'Area Kerja', 'Total Makan Siang'];
    const rows = currentRequestsData.map((item, idx) => [
        idx + 1,
        formatDateTime(item.created_at),
        item.team_name,
        item.supervisor,
        item.foreman,
        item.member_count,
        item.work_area,
        item.total_lunch
    ]);
    const footer = [[], ['TOTAL', '', '', '', '', totalMembers, '', totalLunch]];

    const ws = XLSX.utils.aoa_to_sheet([...reportTitle, ...reportDate, columns, ...rows, ...footer]);
    ws['!cols'] = [
        { wch: 5 }, { wch: 22 }, { wch: 20 }, { wch: 20 }, { wch: 20 },
        { wch: 14 }, { wch: 16 }, { wch: 16 }
    ];
    ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Request Makan Siang');
    XLSX.writeFile(wb, `Request_Makan_Siang_${selectedDate}.xlsx`);

    toast.fire({ icon: 'success', title: 'File Excel berhasil diunduh!' });
}

// ===== Export PDF (jsPDF + AutoTable) =====
function exportToPDF() {
    if (currentRequestsData.length === 0) {
        toast.fire({ icon: 'warning', title: 'Tidak ada data untuk diexport!' });
        return;
    }

    const selectedDate = document.getElementById('filterDate').value;
    const totalLunch = currentRequestsData.reduce((s, i) => s + i.total_lunch, 0);
    const totalMembers = currentRequestsData.reduce((s, i) => s + i.member_count, 0);

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Header laporan
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('REKAP REQUEST MAKAN SIANG', 14, 14);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Tanggal: ${selectedDate}`, 14, 22);
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(9);
    doc.text(`Dicetak: ${formatDateTime(new Date().toISOString())}`, 196, 22, { align: 'right' });

    const tableColumn = ['No', 'Waktu Submit', 'Nama Tim', 'Supervisor', 'Foreman', 'Anggota', 'Area', 'Porsi'];
    const tableRows = currentRequestsData.map((item, idx) => [
        idx + 1,
        formatDateTime(item.created_at),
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
        startY: 36,
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
            0: { cellWidth: 10 },
            5: { halign: 'center' },
            7: { halign: 'center' }
        },
        theme: 'grid'
    });

    const finalY = doc.lastAutoTable.finalY + 8;

    // Footer ringkasan
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Ringkasan: Total Tim = ${currentRequestsData.length}  |  Total Anggota = ${totalMembers}  |  Total Porsi = ${totalLunch}`, 14, finalY);

    // Tanda tangan
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Mengetahui,', 160, finalY + 25);
    doc.text('(____________________)', 150, finalY + 55);

    doc.save(`Request_Makan_Siang_${selectedDate}.pdf`);

    toast.fire({ icon: 'success', title: 'File PDF berhasil diunduh!' });
}
