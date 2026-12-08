/**
 * @file SekretariatDashboard.tsx
 * @description Dashboard Sekretariat BKPSDMD Kota Bitung (Verifikasi, Terverifikasi, Pengembalian, Penerusan Terpadu, dan Rekapitulasi)
 */

import React, { useState, useMemo, useEffect } from 'react';
import { usePersuratan } from '../../context/PersuratanContext';
import LOGO_KOTA_BITUNG_SULAWESI_UTARA from '../../assets/LOGO_KOTA_BITUNG_SULAWESI_UTARA.png';
import { SuratMasuk } from '../../types';
import { Printer } from 'lucide-react';
import { createPortal } from 'react-dom';
import { SuratKeluar } from '../../types';
import {
  FileCheck2,
  CheckCircle,
  RotateCcw,
  Send,
  ChevronRight,
  Eye,
  AlertTriangle,
  Download,
  BarChart3,
  Building,
  Building2,
  Calendar,
  Clock,
  Tag,
  UserCheck,
  FileText,
  X,
  Check,
  Image as ImageIcon,
  ExternalLink,
  ClipboardCheck,
  Archive,
  Search,

} from 'lucide-react';

import { ArsipSurat } from '../ArsipSurat';

interface SekretariatDashboardProps {
  onLihatSurat: (surat: SuratMasuk) => void;
  onLihatSuratKeluar?: (sk: any) => void;
  activeMenu?: string;
  onSelectMenu?: (menu: string) => void;
}

export const SekretariatDashboard: React.FC<SekretariatDashboardProps> = ({
  onLihatSurat,
  onLihatSuratKeluar,
  activeMenu: externalActiveMenu,
  onSelectMenu
}) => {
  const {
    currentUser,
    suratMasukList,
    suratKeluarList,
    bagianList,
    verifikasiSuratMasuk,
    kembalikanKeLoket,
    teruskanKeBagian,
    teruskanSuratKeluar,
    arsipkanSuratKeluar,
    updateStatusPengerjaan
  } = usePersuratan();


  const [pagePenerusanKepala, setPagePenerusanKepala] = useState(1);
  const [pagePenerusanBagian, setPagePenerusanBagian] = useState(1);
  const ITEMS_PER_PAGE_PENERUSAN = 4;

  const [searchPenerusan, setSearchPenerusan] = useState('');
  const [showAutoCompletePenerusan, setShowAutoCompletePenerusan] = useState(false);
  const [tabPenerusan, setTabPenerusan] = useState<'kepala_badan' | 'kepala_bagian'>('kepala_badan');

  const [internalMenu, setInternalMenu] = useState<string>('verifikasi');
  const rawMenu = externalActiveMenu || internalMenu;


  //filter rekapitulasi 
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth(); // 0 = Jan, 11 = Des

  const [jenisRekap, setJenisRekap] = useState<'mingguan' | 'bulanan' | 'tahunan'>('bulanan');
  const [tahunRekap, setTahunRekap] = useState<number>(currentYear);
  const [bulanRekap, setBulanRekap] = useState<number>(currentMonth);

  const [offset5Tahun, setOffset5Tahun] = useState<number>(0); // 0 = 5 tahun terbaru, 1 = 5 tahun sebelumnya, dst.

  const [tabTampilanRekap, setTabTampilanRekap] = useState<'grafik' | 'tabel'>('grafik');
  const [halamanTabelRekap, setHalamanTabelRekap] = useState<number>(1);
  const ITEMS_PER_PAGE_REKAP = 6; // Menampilkan 6 baris per halaman (misal Jan–Jun di hal 1, Jul–Des di hal 2)


  const [tabPengembalian, setTabPengembalian] = useState<'dari_bagian' | 'ke_loket'>('dari_bagian');
  const [pagePengembalianBagian, setPagePengembalianBagian] = useState(1);
  const [pagePengembalianLoket, setPagePengembalianLoket] = useState(1);
  const [searchPengembalian, setSearchPengembalian] = useState('');
  const [showAutoCompletePengembalian, setShowAutoCompletePengembalian] = useState(false);
  const ITEMS_PER_PAGE_PENGEMBALIAN = 5;


  const [tabStatusPenerusan, setTabStatusPenerusan] = useState<'surat_masuk' | 'naskah_internal'>('surat_masuk');
  const [pageStatusMasuk, setPageStatusMasuk] = useState(1);
  const [pageStatusInternal, setPageStatusInternal] = useState(1);
  const [searchStatusPenerusan, setSearchStatusPenerusan] = useState('');
  const [showAutoCompleteStatusPenerusan, setShowAutoCompleteStatusPenerusan] = useState(false);
  const ITEMS_PER_PAGE_STATUS = 5;



  // Memetakan menu penerusan (baik penerusan_kaban maupun penerusan_bagian) menjadi 1 menu terpadu 'penerusan'
  const activeMenu =
    rawMenu === 'menunggu_verifikasi'
      ? 'verifikasi'
      : rawMenu === 'dikembalikan'
        ? 'pengembalian'
        : rawMenu === 'penerusan_kaban' || rawMenu === 'penerusan_bagian' || rawMenu === 'penerusan'
          ? 'penerusan'
          : rawMenu === 'rekapitulasiBulanan' || rawMenu === 'rekapitulasi'
            ? 'rekapitulasi'
            : rawMenu;

  const handleMenuChange = (m: string) => {
    setInternalMenu(m);
    if (onSelectMenu) {
      if (m === 'verifikasi') onSelectMenu('menunggu_verifikasi');
      else if (m === 'pengembalian') onSelectMenu('dikembalikan');
      else onSelectMenu(m);
    }
  };

  const isRoleSekretaris =
    currentUser?.role === 'SEK' ||
    currentUser?.role === 'SEKRETARIS' ||
    currentUser?.role?.toUpperCase().includes('SEKRETARIS');

  // Otomatis arahkan Sekretaris langsung ke tampilan Disposisi Sekretaris
  React.useEffect(() => {
    if (isRoleSekretaris && activeMenu === 'verifikasi') {
      handleMenuChange('disposisi_sekretaris');
    }
  }, [isRoleSekretaris, activeMenu]);

  // Modal Kembalikan ke Loket
  const [modalKembalikanOpen, setModalKembalikanOpen] = useState(false);
  const [targetSuratKembalikan, setTargetSuratKembalikan] = useState<SuratMasuk | null>(null);
  const [alasanKembalikan, setAlasanKembalikan] = useState('');

  // Menghitung data statistik
  const menungguVerifikasi = suratMasukList.filter(
    (s) => s.status_surat === 'MENUNGGU_VERIFIKASI_SEKRETARIAT'
  );
  const terverifikasi = suratMasukList.filter(
    (s) =>
      s.status_surat === 'MENUNGGU_DISPOSISI_KEPALA_BADAN' ||
      s.status_surat === 'DISPOSISI_DIBUAT' ||
      s.status_surat === 'DITERUSKAN_KE_BAGIAN' ||
      s.status_surat === 'SEDANG_DIPROSES' ||
      s.status_surat === 'SELESAI'
  );
  const dikembalikanKeLoketCount = suratMasukList.filter(
    (s) => s.status_surat === 'DIKEMBALIKAN_KE_LOKET'
  );
  const dikembalikanDariBagianCount = suratMasukList.filter(
    (s) => s.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT'
  );

  // Surat siap diteruskan ke Kepala Bagian (status: DISPOSISI_DIBUAT)
  // Identifikasi unit Sekretariat (kode_bagian: 'SEKR')
  const idSekretariat = (bagianList || []).find(
    (b: any) =>
      b.kode_bagian?.toUpperCase() === 'SEKR' ||
      b.nama_bagian?.toLowerCase().includes('sekretar')
  )?.id;

  const isTujuanSekretaris = (s: SuratMasuk) => {
    if (!s.disposisi) return false;
    const namaTujuan = (s.disposisi.nama_bagian_tujuan || '').toLowerCase();
    return (
      (idSekretariat !== undefined && s.disposisi.id_bagian_tujuan === idSekretariat) ||
      namaTujuan.includes('sekretaris') ||
      namaTujuan.includes('sekretariat')
    );
  };

  // Surat siap diteruskan ke Kepala Bidang (selain tujuan Sekretaris)
  const siapDiteruskanKeBagian = suratMasukList.filter(
    (s) => s.status_surat === 'DISPOSISI_DIBUAT' && !isTujuanSekretaris(s)
  );

  // Disposisi Kepala Badan yang diarahkan ke Sekretaris (langsung ditangani Sekretariat)
  const disposisiSekretaris = suratMasukList.filter(
    (s) =>
      isTujuanSekretaris(s) &&
      ['DISPOSISI_DIBUAT', 'DITERUSKAN_KE_BAGIAN', 'SEDANG_DIPROSES', 'SELESAI'].includes(
        s.status_surat
      )
  );

  const disposisiSekretarisAktifCount = disposisiSekretaris.filter(
    (s) => s.status_surat !== 'SELESAI'
  ).length;

  // Surat siap/sedang diajukan ke Kepala Kantor (status: MENUNGGU_DISPOSISI_KEPALA_KANTOR)
  const antreanKepalaKantor = suratMasukList.filter(
    (s) => s.status_surat === 'MENUNGGU_DISPOSISI_KEPALA_BADAN'
  );

  // Ambil daftar surat keluar internal yang sudah disetujui Kepala Badan
  // Ambil daftar surat keluar internal yang sudah disetujui Kepala Badan
  const suratKeluarSiapDiteruskan = (suratKeluarList || []).filter((sk) =>
    [
      'DISETUJUI_KEPALA_BADAN',
      'DISETUJUI_KEPALA_KANTOR',
      'DISETUJUI',
    ].includes(sk.status_persetujuan)
  );

  // Gabungan total berkas siap diteruskan (Surat Masuk Disposisi + Surat Keluar Disetujui)
  const totalSiapDiteruskan = siapDiteruskanKeBagian.length + suratKeluarSiapDiteruskan.length;

  const handleOpenModalKembalikan = (surat: SuratMasuk) => {
    setTargetSuratKembalikan(surat);
    setAlasanKembalikan('');
    setModalKembalikanOpen(true);
  };

  const handleConfirmKembalikan = () => {
    if (!targetSuratKembalikan) return;
    if (!alasanKembalikan.trim()) {
      alert('Mohon cantumkan alasan pengembalian berkas ke Loket.');
      return;
    }
    kembalikanKeLoket(targetSuratKembalikan.id, alasanKembalikan.trim());
    setModalKembalikanOpen(false);
    setTargetSuratKembalikan(null);
  };
  // Helper membaca indeks bulan (0 = Jan ... 11 = Des) dari tanggal database
  const getBulanIndex = (rawDate?: string): number | null => {
    if (!rawDate) return null;
    const str = String(rawDate).trim();
    const tahunSekarang = new Date().getFullYear();

    // 1. Format ISO / SQL: "2026-11-18..."
    const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      const tahun = Number(isoMatch[1]);
      const bulan = Number(isoMatch[2]) - 1;
      return tahun === tahunSekarang && bulan >= 0 && bulan <= 11 ? bulan : null;
    }

    // 2. Format teks Indonesia: "17 Nov 2026 • 19:07 WITA"
    const namaBulan = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
    const lower = str.toLowerCase();
    if (!lower.includes(String(tahunSekarang))) return null;

    for (let i = 0; i < namaBulan.length; i++) {
      if (lower.includes(namaBulan[i])) return i;
    }
    return null;
  };

  // Hitung rekap 12 bulan otomatis dari database (mulai dari 0)
  const rekapBulananDb = useMemo(() => {
    const daftarBulan = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];

    const hasil = daftarBulan.map((nama) => ({
      bulan: nama,
      masuk: 0,
      keluar: 0,
      disposisi: 0,
      selesai: 0,
    }));

    (suratMasukList || []).forEach((sm: any) => {
      const idx = getBulanIndex(sm.tgl_input || sm.created_at || sm.tgl_surat);
      if (idx !== null) {
        hasil[idx].masuk += 1;
        if (sm.disposisi) hasil[idx].disposisi += 1;
        if (sm.status_surat === 'ARSIP' || sm.status_surat === 'SELESAI' || sm.disposisi) {
          hasil[idx].selesai += 1;
        }
      }
    });

    (suratKeluarList || []).forEach((sk: any) => {
      const idx = getBulanIndex(sk.tgl_dibuat || sk.created_at);
      if (idx !== null) {
        hasil[idx].keluar += 1;
        if (sk.status_persetujuan === 'DISETUJUI_KEPALA_BADAN') {
          hasil[idx].selesai += 1;
        }
      }
    });

    return hasil.map((item) => {
      const total = item.masuk + item.keluar;
      return {
        bulan: item.bulan,
        masuk: item.masuk,
        keluar: item.keluar,
        disposisi: item.disposisi,
        rasio: total > 0 ? Math.round((item.selesai / total) * 100) : 0,
      };
    });
  }, [suratMasukList, suratKeluarList]);


  const rekapitulasiBulanan = rekapBulananDb;

  const maxChartValue = Math.max(...rekapitulasiBulanan.map((r) => Math.max(r.masuk, r.keluar, r.disposisi))) || 50;

  const formatWaktuInput = (tanggal?: string) => {
    if (!tanggal) return '-';
    const date = new Date(tanggal);
    if (isNaN(date.getTime())) return tanggal;

    const tgl = date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const jam = date
      .toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
      .replace('.', ':');

    return `${tgl} • ${jam} WITA`;
  };

  const handleExportPDF = () => {
    const tahun = new Date().getFullYear();
    const totalMasuk = rekapitulasiBulanan.reduce((sum: number, r: any) => sum + (r.masuk || 0), 0);
    const totalKeluar = rekapitulasiBulanan.reduce((sum: number, r: any) => sum + (r.keluar || 0), 0);
    const totalDisposisi = rekapitulasiBulanan.reduce((sum: number, r: any) => sum + (r.disposisi || 0), 0);
    const totalRasio = totalMasuk > 0 ? Math.round((totalDisposisi / totalMasuk) * 100) : 0;

    const rowsHtml = rekapitulasiBulanan
      .map((r: any, idx: number) => {
        const rasio = r.masuk > 0 ? Math.round((r.disposisi / r.masuk) * 100) : 0;
        return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>${r.bulan}</td>
          <td style="text-align:center;">${r.masuk}</td>
          <td style="text-align:center;">${r.keluar}</td>
          <td style="text-align:center;">${r.disposisi}</td>
          <td style="text-align:center;">${rasio}%</td>
        </tr>
      `;
      })
      .join('');
    const logoUrl = new URL(LOGO_KOTA_BITUNG_SULAWESI_UTARA, window.location.origin).href;
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;

    printWindow.document.write(`
    <html>
      <head>
        <title>Laporan Rekapitulasi Persuratan BKPSDMD ${tahun}</title>
        <style>
          @page { size: A4; margin: 16mm; }
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; }
          .kop { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 18px; }
          .kop h2 { margin: 0; font-size: 14pt; }
          .kop h3 { margin: 2px 0; font-size: 12pt; }
          .kop p { margin: 4px 0 0; font-size: 10pt; color: #475569; }
          table { width: 100%; border-collapse: collapse; font-size: 10pt; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; }
          th { background-color: #047857; color: #ffffff; }
          tfoot td { background-color: #f1f5f9; font-weight: bold; }
          .ttd { margin-top: 36px; float: right; width: 240px; text-align: left; font-size: 10pt; }
        </style>
      </head>
      <body>
        <div class="kop">
        <img
    src="${logoUrl}"
    alt="Logo Kota Bitung"
    style="height: 64px; width: auto; display: block; margin: 0 auto 8px auto;"
  />
          <h3>
          PEMERINTAH KOTA BITUNG
          </h3>
          <h2>BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA DAERAH</h2>
          <p>Laporan Rekapitulasi Aktivitas Persuratan Digital — Tahun ${tahun}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>Bulan Pelaporan</th>
              <th>Surat Masuk</th>
              <th>Surat Keluar</th>
              <th>Disposisi</th>
              <th>Rasio Selesai</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="text-align:center;">TOTAL</td>
              <td style="text-align:center;">${totalMasuk}</td>
              <td style="text-align:center;">${totalKeluar}</td>
              <td style="text-align:center;">${totalDisposisi}</td>
              <td style="text-align:center;">${totalRasio}%</td>
            </tr>
          </tfoot>
        </table>
        <div class="ttd">
          <p>Bitung, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/>Kepala BKPSDMD Kota Bitung,</p>
          <br/><br/><br/>
          <p><strong>______________________________</strong></p>
        </div>
      </body>
    </html >
  `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 300);
  };


  // Fungsi Ekspor Excel (.xls)
  const handleExportExcel = () => {
    const tahun = new Date().getFullYear();
    const totalMasuk = rekapitulasiBulanan.reduce((sum: number, r: any) => sum + (r.masuk || 0), 0);
    const totalKeluar = rekapitulasiBulanan.reduce((sum: number, r: any) => sum + (r.keluar || 0), 0);
    const totalDisposisi = rekapitulasiBulanan.reduce((sum: number, r: any) => sum + (r.disposisi || 0), 0);
    const totalRasio = totalMasuk > 0 ? Math.round((totalDisposisi / totalMasuk) * 100) : 0;

    const rowsHtml = rekapitulasiBulanan
      .map((r: any, idx: number) => {
        const rasio = r.masuk > 0 ? Math.round((r.disposisi / r.masuk) * 100) : 0;
        return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>${r.bulan}</td>
          <td style="text-align:center;">${r.masuk || 0}</td>
          <td style="text-align:center;">${r.keluar || 0}</td>
          <td style="text-align:center;">${r.disposisi || 0}</td>
          <td style="text-align:center;">${rasio}%</td>
        </tr>
      `;
      })
      .join('');

    const htmlTable = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8" /></head>
      <body>
        <h3>REKAPITULASI PERSURATAN BKPSDMD KOTA BITUNG — TAHUN ${tahun}</h3>
        <table border="1">
          <thead>
            <tr style="background-color:#047857; color:#ffffff; font-weight:bold;">
              <th>No</th>
              <th>Bulan Pelaporan</th>
              <th>Surat Masuk</th>
              <th>Surat Keluar Internal</th>
              <th>Disposisi Diterbitkan</th>
              <th>Rasio Penyelesaian</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot>
            <tr style="background-color:#f1f5f9; font-weight:bold;">
              <td colspan="2" style="text-align:center;">TOTAL</td>
              <td style="text-align:center;">${totalMasuk}</td>
              <td style="text-align:center;">${totalKeluar}</td>
              <td style="text-align:center;">${totalDisposisi}</td>
              <td style="text-align:center;">${totalRasio}%</td>
            </tr>
          </tfoot>
        </table>
      </body>
    </html>
  `;

    const blob = new Blob([htmlTable], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekapitulasi_Persuratan_BKPSDMD_${tahun}.xls`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [menungguVerifikasi.length, activeMenu]);

  const totalPages = Math.ceil(menungguVerifikasi.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedSurat = menungguVerifikasi.slice(indexOfFirstItem, indexOfLastItem);

  // Pastikan currentPage & totalPages sudah dideklarasikan di atas baris ini
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(Math.max(1, totalPages));
    }
  }, [currentPage, totalPages]);

  const [detailDrawerSurat, setDetailDrawerSurat] = useState<SuratMasuk | null>(null);

  const formatTanggalSurat = (tanggal?: string) => {
    if (!tanggal) return '-';
    const date = new Date(tanggal);
    if (Number.isNaN(date.getTime())) return tanggal;

    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Makassar',
    }).format(date);
  };

  const [trackingSurat, setTrackingSurat] = useState<any | null>(null);
  const [trackingNaskahInternal, setTrackingNaskahInternal] = useState<SuratKeluar | null>(null);

  const [kartuStatistikAktif, setKartuStatistikAktif] = useState<'masuk' | 'keluar' | 'disposisi' | null>(null);
  const [searchKartuStatistik, setSearchKartuStatistik] = useState<string>('');
  const [halamanKartuStatistik, setHalamanKartuStatistik] = useState<number>(1);


  // Menentukan urutan progres (1 s/d 6) berdasarkan status_surat
  const getTrackingStepIndex = (status: string): number => {
    switch (status) {
      case 'MENUNGGU_VERIFIKASI_SEKRETARIAT':
      case 'DIKEMBALIKAN_KE_LOKET':
        return 1;
      case 'MENUNGGU_DISPOSISI_KEPALA_BADAN':
      case 'MENUNGGU_DISPOSISI':
        return 2;
      case 'DISPOSISI_DIBUAT':
        return 3;
      case 'DITERUSKAN_KE_BAGIAN':
      case 'SEDANG_DIPROSES':
        return 4;
      case 'SELESAI':
        return 5;
      case 'ARSIP':
        return 6;
      default:
        return 4;
    }
  };

  const [previewLampiranUrl, setPreviewLampiranUrl] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Subheader Dashboard */}
      {/* Subheader Dashboard */}
      {(activeMenu === 'verifikasi' ||
        activeMenu === 'terverifikasi' ||
        activeMenu === 'disposisi_sekretaris') && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div>
                <h1 className="text-[30px] font-black text-slate-900 tracking-tight">
                  {isRoleSekretaris ? 'DISPOSISI MASUK SEKRETARIS' : 'VERIFIKASI SURAT MASUK'}
                </h1>
                <p className="text-xs text-slate-500">
                  {isRoleSekretaris
                    ? 'Tindak lanjut surat masuk yang didisposisikan oleh Kepala Badan kepada Sekretaris'
                    : 'Verifikasi keabsahan surat masuk, dan tata kelola pengembalian berkas'}
                </p>
              </div>
            </div>

            {/* Menu Navigation Pills */}
            {!isRoleSekretaris ? (
              <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1 text-xs font-bold">
                <button
                  onClick={() => handleMenuChange('verifikasi')}
                  className={`px-3 py-1.5 rounded-lg transition flex items-center gap-2 ${activeMenu === 'verifikasi'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <span>Verifikasi</span>

                  {menungguVerifikasi.length > 0 && (
                    <span className="w-5 h-5 text-[10px] font-bold rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                      {menungguVerifikasi.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => handleMenuChange('terverifikasi')}
                  className={`px-3 py-1.5 rounded-lg transition ${activeMenu === 'terverifikasi' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Terverifikasi ({terverifikasi.length})
                </button>
              </div>
            ) : (
              <div className="flex items-center bg-amber-50 px-3.5 py-2 rounded-xl border border-amber-200 gap-2 text-xs font-bold text-amber-800">
                <span>Disposisi Aktif Sekretaris:</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white font-mono text-[11px]">
                  {disposisiSekretarisAktifCount} Berkas
                </span>
              </div>
            )}
          </div>
        )}

      {/* 1. MENU: VERIFIKASI SURAT MASUK */}
      {activeMenu === 'verifikasi' && (
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4 min-h-[550px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h1 className="text-lg font-black text-slate-900">
                Daftar Surat Masuk Menunggu Verifikasi Sekretariat
              </h1>
              <p className="text-xs text-slate-500">
                Periksa kelengkapan fisik, keterbacaan scan PDF, dan perihal sebelum diajukan ke Kepala Badan.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-amber-50 text-amber-800 rounded-full border border-amber-200">
              {menungguVerifikasi.length} Berkas Perlu Ditinjau
            </span>
          </div>

          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <th className="py-3 px-3 text-center border-r border-l border-slate-200">No. Agenda</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Asal Surat</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Kategori</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Sifat</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Petugas Loket</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {menungguVerifikasi.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-50 text-slate-400">
                      ✓ Tidak ada antrean surat masuk yang menunggu verifikasi saat ini.
                    </td>
                  </tr>
                ) : (
                  menungguVerifikasi.slice(indexOfFirstItem, indexOfLastItem).map((surat) => (
                    <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-3 font-mono font-bold text-emerald-950 whitespace-nowrap text-center border-r border-l border-slate-200">
                        {surat.no_agenda}
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {formatWaktuInput(surat.tgl_input)}
                        </div>
                      </td>

                      {/* Kolom Asal Surat (Klik untuk buka Slide-Over Drawer) */}
                      <td className="py-3 px-3 max-w-xs text-center border-r border-slate-200">
                        <button
                          type="button"
                          onClick={() => setDetailDrawerSurat(surat)}
                          className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                          title="Klik untuk melihat detail metadata surat"
                        >
                          <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                            {surat.asal_surat}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                        </button>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">{surat.no_surat}</p>
                      </td>

                      <td className="py-3 px-3 text-center border-r border-slate-200">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-medium whitespace-normal break-words leading-tight inline-block">
                          {surat.nama_kategori}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center border-r border-slate-200">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full font-semibold text-[11px] ${surat.sifat === 'Sangat Segera'
                            ? 'bg-red-100 text-red-800'
                            : surat.sifat === 'Segera'
                              ? 'bg-amber-100 text-amber-800'
                              : surat.sifat === 'Rahasia'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                        >
                          {surat.sifat}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-medium whitespace-nowrap text-center border-r border-slate-200">
                        {surat.nama_petugas_loket}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap space-x-1.5 text-center border-r border-slate-200">
                        <button
                          onClick={() => onLihatSurat(surat)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                          title="Lihat Berkas Dokumen"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleOpenModalKembalikan(surat)}
                          className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                          title="Kembalikan ke Loket jika berkas tidak lengkap/tidak sesuai"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => {
                            verifikasiSuratMasuk(surat.id);
                            alert(`Surat ${surat.no_agenda} berhasil diverifikasi dan diajukan ke Kepala Kantor!`);
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition inline-flex items-center gap-1 shadow-xs cursor-pointer"
                          title="Verifikasi & Teruskan ke Kepala Badan"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Verifikasi</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {menungguVerifikasi.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
                <div>
                  Menampilkan <span className="font-bold text-slate-800">{indexOfFirstItem + 1}</span> –{' '}
                  <span className="font-bold text-slate-800">
                    {Math.min(indexOfLastItem, menungguVerifikasi.length)}
                  </span>{' '}
                  dari <span className="font-bold text-slate-800">{menungguVerifikasi.length}</span> surat
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    ← Sebelumnya
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded-lg font-bold transition ${currentPage === page
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    Selanjutnya →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SLIDE-OVER DRAWER METADATA SURAT */}
      {detailDrawerSurat &&
        createPortal(
          <div className="fixed inset-0 z-[999] flex justify-end bg-slate-950/45 backdrop-blur-[2px] transition-opacity">
            <div className="flex-1" onClick={() => setDetailDrawerSurat(null)} />

            <div className="w-full max-w-md bg-slate-50 h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden">
              {/* Tombol Tutup Merah di Sudut Kanan Atas */}
              <div className="flex justify-end px-6 pt-5 pb-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailDrawerSurat(null)}
                  className="p-2 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm hover:shadow-md hover:shadow-red-600/25 active:scale-95 transition-all duration-150 cursor-pointer"
                  title="Tutup panel"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>

              {/* Konten Utama */}
              <div className="flex-1 overflow-y-auto px-6 pb-6 pt-2 space-y-4 text-xs">
                {/* Kartu Identitas Pengirim & Perihal */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Asal Surat / Instansi Pengirim
                      </span>
                      <p className="text-sm font-extrabold text-slate-900 mt-0.5 leading-snug">
                        {detailDrawerSurat.asal_surat}
                      </p>
                      <p className="text-[11px] font-mono font-semibold text-slate-500 mt-1">
                        No. Surat: <span className="text-slate-800">{detailDrawerSurat.no_surat}</span>
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      Perihal Surat
                    </span>
                    <p className="text-xs font-medium text-slate-800 mt-1.5 leading-relaxed bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                      {detailDrawerSurat.perihal || '-'}
                    </p>
                  </div>
                </div>

                {/* Kartu Linimasa Tanggal */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-3">
                    Tanggal Surat
                  </span>

                  <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    <div className="relative">
                      <span className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-emerald-100 border-2 border-emerald-600 flex items-center justify-center" />
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          Tanggal Surat Dibuat
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          {formatTanggalSurat(detailDrawerSurat.tgl_surat)}
                        </span>
                      </div>
                    </div>

                    <div className="relative">
                      <span className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-blue-100 border-2 border-blue-600 flex items-center justify-center" />
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          Diinput di Loket
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          {formatWaktuInput(detailDrawerSurat.tgl_input)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Kartu Klasifikasi & Petugas */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-slate-400" />
                      Kategori
                    </span>
                    <p className="font-bold text-slate-800 mt-1">
                      {detailDrawerSurat.nama_kategori || 'Umum'}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-slate-400" />
                      Petugas Input
                    </span>
                    <p className="font-bold text-slate-800 mt-1 truncate">
                      {detailDrawerSurat.nama_petugas_loket || '-'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 2. MENU: TERVERIFIKASI / PROSES */}
      {activeMenu === 'terverifikasi' && (
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4 animate-fade-in min-h-[550px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <span>Daftar Surat Terverifikasi &amp; Dalam Proses</span>
              </h3>
              <p className="text-xs text-slate-500">
                Surat yang telah berhasil lolos verifikasi Sekretariat dan sedang berjalan dalam alur disposisi/pengerjaan dinas.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full border border-emerald-200">
              {terverifikasi.length} Surat Terverifikasi
            </span>
          </div>

          <div className="overflow-y-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <th className="py-3 px-3 text-center border-r border-l border-slate-200">No. Agenda</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Asal Pengirim &amp; Perihal</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Status Saat Ini</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Posisi Terakhir</th>
                  <th className="py-3 px-3 text-center border-r border-slate-200">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {terverifikasi.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-50 text-slate-400">
                      Belum ada surat yang terverifikasi saat ini.
                    </td>
                  </tr>
                ) : (
                  terverifikasi.map((surat) => (
                    <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-3 font-mono font-bold text-emerald-950 whitespace-nowrap text-center border-r border-l border-slate-200">
                        {surat.no_agenda}
                        <div className="text-[10px] text-slate-400 font-sans font-normal">
                          {surat.tgl_input.split(' ')[0]}
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-sm text-center border-r border-slate-200">
                        <p className="font-bold text-slate-900">{surat.asal_surat}</p>
                        <p className="text-[11px] text-slate-600 line-clamp-1 italic">"{surat.perihal}"</p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-center border-r border-slate-200">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 
                         border border-emerald-200 whitespace-normal break-words leading-tight">
                          {surat.status_surat.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700 text-center border-r border-slate-200">
                        {surat.disposisi?.nama_bagian_tujuan || 'Meja Kepala Badan'}
                      </td>
                      <td className="py-3 px-3 text-right text-center border-r border-slate-200">
                        <button
                          onClick={() => onLihatSurat(surat)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-600" />
                          <span>Lihat Berkas</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. MENU: MANAJEMEN PENGEMBALIAN SURAT (1 CARD DENGAN 2 TAB + PENCARIAN AUTOCOMPLETE) */}
      {activeMenu === 'pengembalian' && (() => {
        const keyword = searchPengembalian.trim().toLowerCase();

        // Data mentah masing-masing tab
        const listDariBagian = dikembalikanDariBagianCount;
        const listKeLoket = suratMasukList.filter((s) => s.status_surat === 'DIKEMBALIKAN_KE_LOKET');

        // Filter Tab 1: Dikembalikan oleh Bagian
        const filteredDariBagian = listDariBagian.filter((surat) => {
          if (!keyword) return true;
          const latestReturn = surat.pengembalian?.[surat.pengembalian.length - 1];
          return (
            surat.no_agenda?.toLowerCase().includes(keyword) ||
            surat.asal_surat?.toLowerCase().includes(keyword) ||
            surat.perihal?.toLowerCase().includes(keyword) ||
            surat.disposisi?.nama_bagian_tujuan?.toLowerCase().includes(keyword) ||
            latestReturn?.alasan?.toLowerCase().includes(keyword)
          );
        });

        // Filter Tab 2: Dikembalikan ke Petugas Loket
        const filteredKeLoket = listKeLoket.filter((surat) => {
          if (!keyword) return true;
          const latestReturn = surat.pengembalian?.[surat.pengembalian.length - 1];
          return (
            surat.no_agenda?.toLowerCase().includes(keyword) ||
            surat.asal_surat?.toLowerCase().includes(keyword) ||
            surat.perihal?.toLowerCase().includes(keyword) ||
            surat.nama_petugas_loket?.toLowerCase().includes(keyword) ||
            latestReturn?.alasan?.toLowerCase().includes(keyword)
          );
        });

        // Saran Autocomplete dari tab yang sedang aktif
        const saranAutocomplete =
          tabPengembalian === 'dari_bagian'
            ? filteredDariBagian.slice(0, 5).map((s) => ({
              id: `bagian-${s.id}`,
              kode: s.no_agenda,
              judul: s.asal_surat,
              subjudul: s.perihal,
              nilaiPilih: s.no_agenda,
            }))
            : filteredKeLoket.slice(0, 5).map((s) => ({
              id: `loket-${s.id}`,
              kode: s.no_agenda,
              judul: s.asal_surat,
              subjudul: s.perihal,
              nilaiPilih: s.no_agenda,
            }));

        // Pagination Tab 1
        const totalPagesBagian = Math.max(1, Math.ceil(filteredDariBagian.length / ITEMS_PER_PAGE_PENGEMBALIAN));
        const currentPageBagian = Math.min(pagePengembalianBagian, totalPagesBagian);
        const paginatedDariBagian = filteredDariBagian.slice(
          (currentPageBagian - 1) * ITEMS_PER_PAGE_PENGEMBALIAN,
          currentPageBagian * ITEMS_PER_PAGE_PENGEMBALIAN
        );

        // Pagination Tab 2
        const totalPagesLoket = Math.max(1, Math.ceil(filteredKeLoket.length / ITEMS_PER_PAGE_PENGEMBALIAN));
        const currentPageLoket = Math.min(pagePengembalianLoket, totalPagesLoket);
        const paginatedKeLoket = filteredKeLoket.slice(
          (currentPageLoket - 1) * ITEMS_PER_PAGE_PENGEMBALIAN,
          currentPageLoket * ITEMS_PER_PAGE_PENGEMBALIAN
        );

        return (
          <div className="space-y-4">
            {/* Header Judul & Tab Switcher (Rata Kiri di Bawah Subjudul) */}
            <div className="space-y-3">
              <div>
                <h3 className="text-[30px] font-black text-slate-900 tracking-tight">PENGEMBALIAN SURAT</h3>
                <p className="text-slate-500 text-[15px]">
                  Kelola surat yang dikembalikan oleh Kepala Bagian maupun berkas yang dikembalikan ke Petugas Loket
                </p>
              </div>

              {/* Tombol Tab Pemindah */}
              <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setTabPengembalian('dari_bagian');
                    setShowAutoCompletePengembalian(false);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabPengembalian === 'dari_bagian'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Dari Kepala Bagian</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabPengembalian === 'dari_bagian'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {filteredDariBagian.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTabPengembalian('ke_loket');
                    setShowAutoCompletePengembalian(false);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabPengembalian === 'ke_loket'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ke Petugas Loket</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabPengembalian === 'ke_loket'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {filteredKeLoket.length}
                  </span>
                </button>
              </div>
            </div>

            {/* BAR PENCARIAN + AUTOCOMPLETE */}
            <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchPengembalian}
                  onFocus={() => setShowAutoCompletePengembalian(true)}
                  onBlur={() => setTimeout(() => setShowAutoCompletePengembalian(false), 180)}
                  onChange={(e) => {
                    setSearchPengembalian(e.target.value);
                    setShowAutoCompletePengembalian(true);
                    setPagePengembalianBagian(1);
                    setPagePengembalianLoket(1);
                  }}
                  placeholder="Cari no. agenda, asal surat, perihal, bagian pengembali, petugas loket, atau alasan..."
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white transition"
                />
                {searchPengembalian && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchPengembalian('');
                      setPagePengembalianBagian(1);
                      setPagePengembalianLoket(1);
                    }}
                    title="Hapus pencarian"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Dropdown Autocomplete */}
                {showAutoCompletePengembalian && searchPengembalian.trim().length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden">
                    <div className="px-3.5 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Saran Pencarian ({saranAutocomplete.length})
                    </div>
                    {saranAutocomplete.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-400 italic">
                        Tidak ditemukan berkas yang cocok dengan "{searchPengembalian}".
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                        {saranAutocomplete.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onMouseDown={() => {
                                setSearchPengembalian(item.nilaiPilih);
                                setShowAutoCompletePengembalian(false);
                                setPagePengembalianBagian(1);
                                setPagePengembalianLoket(1);
                              }}
                              className="w-full text-left px-4 py-2.5 hover:bg-emerald-50/70 transition flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">{item.judul}</p>
                                <p className="text-[11px] text-slate-500 italic truncate">"{item.subjudul}"</p>
                              </div>
                              <span className="shrink-0 font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                                {item.kode}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 1 CARD TABEL TERPADU */}
            {tabPengembalian === 'dari_bagian' ? (
              <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-[20px] font-extrabold text-slate-900 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                      <span>Surat Dikembalikan oleh Bagian</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Kepala Bagian mengembalikan surat karena tidak sesuai. Sekretariat dapat mengkonfirmasi atau memproses disposisi ulang.
                    </p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full">
                    {filteredDariBagian.length} Berkas
                  </span>
                </div>

                <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                  <table className="w-full text-left text-xs border-collapse min-w-[600px] whitespace-normal">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-amber-50 text-amber-900 uppercase font-bold border-b border-amber-200">
                        <th className="py-3 px-3 text-center border-r border-l border-slate-200">No. Agenda</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Asal Surat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Bagian Pengembali</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Alasan Pengembalian Bagian</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Waktu Dikembalikan</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginatedDariBagian.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-slate-400">
                            {searchPengembalian
                              ? `Tidak ada surat yang cocok dengan pencarian "${searchPengembalian}".`
                              : 'Tidak ada surat yang dikembalikan oleh Kepala Bagian.'}
                          </td>
                        </tr>
                      ) : (
                        paginatedDariBagian.map((surat) => {
                          const latestReturn = surat.pengembalian?.[surat.pengembalian.length - 1];
                          return (
                            <tr key={surat.id} className="hover:bg-amber-50/40 transition">
                              <td className="py-3 px-3 font-mono font-bold text-slate-900 text-center border-r border-l border-slate-200">
                                {surat.no_agenda}
                              </td>
                              {/* Kolom Asal Surat (Klik untuk buka Slide-Over Drawer) */}
                              <td className="py-3 px-3 max-w-xs text-center border-r border-slate-200">
                                <button
                                  type="button"
                                  onClick={() => setDetailDrawerSurat(surat)}
                                  className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                                  title="Klik untuk melihat detail metadata surat"
                                >
                                  <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                                    {surat.asal_surat}
                                  </span>
                                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                                </button>
                                <p className="text-[11px] font-mono text-slate-500 mt-0.5">{surat.no_surat}</p>
                              </td>
                              <td className="py-3 px-3 font-semibold text-purple-900 text-center border-r border-slate-200">
                                {surat.disposisi?.nama_bagian_tujuan || 'Kepala Bagian'}
                              </td>
                              <td className="py-3 px-3 max-w-sm text-center border-r border-slate-200">
                                <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-950 font-medium">
                                  {latestReturn?.alasan || 'Tidak ada alasan tertulis'}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-slate-500 whitespace-nowrap text-center border-r border-slate-200">
                                {latestReturn?.tgl_kembali || '-'}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap space-x-2 text-center border-r border-slate-200">
                                <button
                                  onClick={() => onLihatSurat(surat)}
                                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                                >
                                  Lihat Surat
                                </button>
                                <button
                                  onClick={() => {
                                    verifikasiSuratMasuk(surat.id);
                                    alert(`Surat ${surat.no_agenda} diajukan kembali ke Kepala Kantor untuk disposisi ulang.`);
                                  }}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold shadow-xs inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Disposisi Ulang / Ajukan ke Kaban</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Tab 1 */}
                {filteredDariBagian.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">
                      Menampilkan{' '}
                      <strong className="text-slate-800">
                        {(currentPageBagian - 1) * ITEMS_PER_PAGE_PENGEMBALIAN + 1}
                      </strong>{' '}
                      –{' '}
                      <strong className="text-slate-800">
                        {Math.min(currentPageBagian * ITEMS_PER_PAGE_PENGEMBALIAN, filteredDariBagian.length)}
                      </strong>{' '}
                      dari <strong className="text-slate-800">{filteredDariBagian.length}</strong> surat
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPagePengembalianBagian((p) => Math.max(1, p - 1))}
                        disabled={currentPageBagian === 1}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        ← Sebelumnya
                      </button>

                      {Array.from({ length: totalPagesBagian }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setPagePengembalianBagian(pageNum)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageBagian === pageNum
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setPagePengembalianBagian((p) => Math.min(totalPagesBagian, p + 1))}
                        disabled={currentPageBagian === totalPagesBagian}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        Selanjutnya →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-[20px] font-extrabold text-slate-900 flex items-center gap-2">
                      <RotateCcw className="w-5 h-5 text-red-600" />
                      <span>Surat Dikembalikan ke Petugas Loket</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Berkas surat masuk yang ditolak saat verifikasi Sekretariat karena scan buram atau data belum lengkap.
                    </p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full">
                    {filteredKeLoket.length} Berkas
                  </span>
                </div>

                <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                  <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-red-50 text-red-900 uppercase font-bold border-b border-red-200">
                        <th className="py-3 px-3 text-center border-r border-l border-slate-200">No. Agenda</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Asal Surat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Petugas Loket</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Catatan Perbaikan</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginatedKeLoket.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-12 text-slate-400">
                            {searchPengembalian
                              ? `Tidak ada surat yang cocok dengan pencarian "${searchPengembalian}".`
                              : 'Tidak ada surat yang sedang dikembalikan ke Loket.'}
                          </td>
                        </tr>
                      ) : (
                        paginatedKeLoket.map((surat) => {
                          const latestReturn = surat.pengembalian?.[surat.pengembalian.length - 1];
                          return (
                            <tr key={surat.id} className="hover:bg-red-50/40 transition">
                              <td className="py-3 px-3 font-mono font-bold text-slate-900 text-center border-r border-l border-slate-200">
                                {surat.no_agenda}
                              </td>
                              {/* Kolom Asal Surat (Klik untuk buka Slide-Over Drawer) */}
                              <td className="py-3 px-3 max-w-xs text-center border-r border-slate-200">
                                <button
                                  type="button"
                                  onClick={() => setDetailDrawerSurat(surat)}
                                  className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                                  title="Klik untuk melihat detail metadata surat"
                                >
                                  <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                                    {surat.asal_surat}
                                  </span>
                                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                                </button>
                                <p className="text-[11px] font-mono text-slate-500 mt-0.5">{surat.no_surat}</p>
                              </td>
                              <td className="py-3 px-3 text-center font-medium border-r border-slate-200">
                                {surat.nama_petugas_loket}
                              </td>
                              <td className="py-3 px-3 max-w-sm text-center border-r border-slate-200">
                                <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-red-900 font-medium">
                                  {latestReturn?.alasan || 'Berkas perlu diperbaiki oleh Loket'}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                <button
                                  onClick={() => onLihatSurat(surat)}
                                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                                  title="Lihat Berkas Dokumen"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Tab 2 */}
                {filteredKeLoket.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">
                      Menampilkan{' '}
                      <strong className="text-slate-800">
                        {(currentPageLoket - 1) * ITEMS_PER_PAGE_PENGEMBALIAN + 1}
                      </strong>{' '}
                      –{' '}
                      <strong className="text-slate-800">
                        {Math.min(currentPageLoket * ITEMS_PER_PAGE_PENGEMBALIAN, filteredKeLoket.length)}
                      </strong>{' '}
                      dari <strong className="text-slate-800">{filteredKeLoket.length}</strong> surat
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPagePengembalianLoket((p) => Math.max(1, p - 1))}
                        disabled={currentPageLoket === 1}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        ← Sebelumnya
                      </button>

                      {Array.from({ length: totalPagesLoket }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setPagePengembalianLoket(pageNum)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageLoket === pageNum
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setPagePengembalianLoket((p) => Math.min(totalPagesLoket, p + 1))}
                        disabled={currentPageLoket === totalPagesLoket}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        Selanjutnya →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3B. MENU: DISPOSISI MASUK UNTUK SEKRETARIS / SEKRETARIAT */}
      {activeMenu === 'disposisi_sekretaris' && (
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
          <div className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">

            <div>
              <h1 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-amber-600" />
                <span>Disposisi Masuk untuk Sekretaris / Sekretariat</span>
              </h1>
              <p className="text-xs text-slate-500">
                Surat masuk yang didisposisikan Kepala Badan kepada Sekretaris dan jajaran Sekretariat untuk ditindaklanjuti langsung.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-amber-50 text-amber-800 rounded-full border border-amber-200 self-start sm:self-auto">
              {disposisiSekretaris.length} Berkas Disposisi
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead className="bg-slate-50">
                <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <th className="w-[15%] py-3 px-3 text-center border-r border-l border-slate-200">No. Agenda</th>
                  <th className="w-[27%] py-3 px-3 text-center border-r border-slate-200">Asal, No, &amp; Perihal Surat</th>
                  <th className="w-[24%] py-3 px-3 text-center border-r border-slate-200">Instruksi Kepala Badan</th>
                  <th className="w-[16%] py-3 px-3 text-center border-r border-slate-200">Status</th>
                  <th className="w-[18%] py-3 px-3 text-center border-r border-slate-200">Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {disposisiSekretaris.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-slate-400">
                      Belum ada surat disposisi yang diarahkan ke Sekretaris saat ini.
                    </td>
                  </tr>
                ) : (
                  disposisiSekretaris.map((surat) => {
                    const isSelesai = surat.status_surat === 'SELESAI';
                    const isDiproses = surat.status_surat === 'SEDANG_DIPROSES';
                    const catatanDisp =
                      (surat.disposisi as any)?.catatan ||
                      (surat.disposisi as any)?.catatan_pimpinan;

                    return (
                      <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-3 font-mono font-bold text-slate-900 text-center border-r border-l border-slate-200">
                          {surat.no_agenda}
                        </td>
                        <td className="py-3 px-3 text-center border-r border-slate-200">
                          <p className="font-bold text-slate-900">{surat.asal_surat}</p>
                          <p className="text-[11px] font-bold italic text-slate-700 mt-0.5">
                            {surat.no_surat}
                          </p>
                          <p className="text-[10px] text-slate-600 italic mt-0.5">
                            "{surat.perihal}"
                          </p>
                        </td>
                        <td className="py-3 px-3 border-r border-slate-200">
                          <div className="space-y-1">
                            {(surat.disposisi?.instruksi || []).map((ins, i) => (
                              <p key={i} className="text-[11px] text-slate-800 font-medium">
                                - {ins}
                              </p>
                            ))}
                            {catatanDisp && (
                              <p className="text-[10px] text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200 italic mt-1">
                                Catatan: "{catatanDisp}"
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center border-r border-slate-200">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-block ${isSelesai
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : isDiproses
                                ? 'bg-blue-100 text-blue-800 border-blue-300'
                                : 'bg-amber-100 text-amber-800 border-amber-300'
                              }`}
                          >
                            {isSelesai
                              ? 'SELESAI'
                              : isDiproses
                                ? 'SEDANG DIPROSES'
                                : 'MENUNGGU TINDAK LANJUT'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center border-r border-slate-200">
                          <div className="flex flex-col items-center gap-1.5">
                            <button
                              onClick={() => onLihatSurat(surat)}
                              className="w-full justify-center px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Lihat Disposisi</span>
                            </button>

                            {!isDiproses && !isSelesai && (
                              <button
                                onClick={() => updateStatusPengerjaan(surat.id, 'SEDANG_DIPROSES')}
                                className="w-full justify-center px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg shadow-xs cursor-pointer transition"
                              >
                                Mulai Proses
                              </button>
                            )}

                            {!isSelesai && (
                              <button
                                onClick={() => {
                                  updateStatusPengerjaan(surat.id, 'SELESAI');
                                  alert(`Disposisi surat ${surat.no_agenda} telah diselesaikan oleh Sekretariat.`);
                                }}
                                className="w-full justify-center px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-xs inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>Tandai Selesai</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. MENU HALAMAN PENERUSAN SURAT (1 CARD DENGAN 2 TAB + PENCARIAN AUTOCOMPLETE) */}
      {activeMenu === 'penerusan' && (() => {
        const keyword = searchPenerusan.trim().toLowerCase();

        // Filter Tab 1: Antrean ke Kepala Badan berdasarkan pencarian
        const filteredAntreanKepala = antreanKepalaKantor.filter((surat) => {
          if (!keyword) return true;
          return (
            surat.no_agenda?.toLowerCase().includes(keyword) ||
            surat.asal_surat?.toLowerCase().includes(keyword) ||
            surat.no_surat?.toLowerCase().includes(keyword) ||
            surat.perihal?.toLowerCase().includes(keyword)
          );
        });

        // Gabungkan & Filter Tab 2: Siap Diteruskan ke Kepala Bagian
        const gabunganSiapDiteruskan = [
          ...siapDiteruskanKeBagian
            .filter((surat) => {
              if (!keyword) return true;
              return (
                surat.no_agenda?.toLowerCase().includes(keyword) ||
                surat.asal_surat?.toLowerCase().includes(keyword) ||
                surat.no_surat?.toLowerCase().includes(keyword) ||
                surat.perihal?.toLowerCase().includes(keyword) ||
                surat.disposisi?.nama_bagian_tujuan?.toLowerCase().includes(keyword)
              );
            })
            .map((surat) => ({ tipe: 'SM' as const, data: surat })),
          ...suratKeluarSiapDiteruskan
            .filter((sk) => {
              if (!keyword) return true;
              return (
                sk.no_draft?.toLowerCase().includes(keyword) ||
                sk.nama_bagian_pengirim?.toLowerCase().includes(keyword) ||
                sk.nama_bagian_tujuan?.toLowerCase().includes(keyword) ||
                sk.perihal?.toLowerCase().includes(keyword)
              );
            })
            .map((sk) => ({ tipe: 'SK' as const, data: sk })),
        ];

        // Daftar Saran Autocomplete dari tab yang sedang aktif
        const saranAutocomplete =
          tabPenerusan === 'kepala_badan'
            ? filteredAntreanKepala.slice(0, 5).map((s) => ({
              id: `sm-${s.id}`,
              kode: s.no_agenda,
              judul: s.asal_surat,
              subjudul: s.perihal,
              nilaiPilih: s.no_agenda,
            }))
            : gabunganSiapDiteruskan.slice(0, 5).map((item) =>
              item.tipe === 'SM'
                ? {
                  id: `sm-${item.data.id}`,
                  kode: item.data.no_agenda,
                  judul: item.data.asal_surat,
                  subjudul: item.data.perihal,
                  nilaiPilih: item.data.no_agenda,
                }
                : {
                  id: `sk-${item.data.id}`,
                  kode: item.data.no_draft,
                  judul: `Dari: ${item.data.nama_bagian_pengirim}`,
                  subjudul: item.data.perihal,
                  nilaiPilih: item.data.no_draft,
                }
            );

        // Pagination Tab 1
        const totalPagesKepala = Math.max(1, Math.ceil(filteredAntreanKepala.length / ITEMS_PER_PAGE_PENERUSAN));
        const currentPageKepala = Math.min(pagePenerusanKepala, totalPagesKepala);
        const paginatedAntreanKepala = filteredAntreanKepala.slice(
          (currentPageKepala - 1) * ITEMS_PER_PAGE_PENERUSAN,
          currentPageKepala * ITEMS_PER_PAGE_PENERUSAN
        );

        // Pagination Tab 2
        const totalPagesBagian = Math.max(1, Math.ceil(gabunganSiapDiteruskan.length / ITEMS_PER_PAGE_PENERUSAN));
        const currentPageBagian = Math.min(pagePenerusanBagian, totalPagesBagian);
        const paginatedSiapDiteruskan = gabunganSiapDiteruskan.slice(
          (currentPageBagian - 1) * ITEMS_PER_PAGE_PENERUSAN,
          currentPageBagian * ITEMS_PER_PAGE_PENERUSAN
        );

        return (
          <div className="space-y-4">
            {/* Header Judul & Tab Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-[30px] font-black text-slate-900 tracking-tight">PENERUSAN SURAT</h3>
                <p className="text-slate-500 text-[15px]">
                  Teruskan surat ke kepala badan untuk di disposisikan, dan teruskan surat yang sudah di disposisi ke bagian
                </p>
              </div>

              {/* Tombol Tab Pemindah */}
              <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setTabPenerusan('kepala_badan');
                    setShowAutoCompletePenerusan(false);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabPenerusan === 'kepala_badan'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Ke Kepala Badan</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabPenerusan === 'kepala_badan'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {filteredAntreanKepala.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTabPenerusan('kepala_bagian');
                    setShowAutoCompletePenerusan(false);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabPenerusan === 'kepala_bagian'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <Building className="w-3.5 h-3.5" />
                  <span>Ke Kepala Bagian</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabPenerusan === 'kepala_bagian'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {gabunganSiapDiteruskan.length}
                  </span>
                </button>
              </div>
            </div>

            {/* BAR PENCARIAN + AUTOCOMPLETE */}
            <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchPenerusan}
                  onFocus={() => setShowAutoCompletePenerusan(true)}
                  onBlur={() => setTimeout(() => setShowAutoCompletePenerusan(false), 180)}
                  onChange={(e) => {
                    setSearchPenerusan(e.target.value);
                    setShowAutoCompletePenerusan(true);
                    setPagePenerusanKepala(1);
                    setPagePenerusanBagian(1);
                  }}
                  placeholder="Cari no. agenda, no. draft, asal surat, bagian tujuan, atau perihal..."
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white transition"
                />
                {searchPenerusan && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchPenerusan('');
                      setPagePenerusanKepala(1);
                      setPagePenerusanBagian(1);
                    }}
                    title="Hapus pencarian"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Dropdown Autocomplete */}
                {showAutoCompletePenerusan && searchPenerusan.trim().length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden">
                    <div className="px-3.5 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Saran Pencarian ({saranAutocomplete.length})
                    </div>
                    {saranAutocomplete.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-400 italic">
                        Tidak ditemukan berkas yang cocok dengan "{searchPenerusan}".
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                        {saranAutocomplete.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onMouseDown={() => {
                                setSearchPenerusan(item.nilaiPilih);
                                setShowAutoCompletePenerusan(false);
                                setPagePenerusanKepala(1);
                                setPagePenerusanBagian(1);
                              }}
                              className="w-full text-left px-4 py-2.5 hover:bg-emerald-50/70 transition flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">{item.judul}</p>
                                <p className="text-[11px] text-slate-500 italic truncate">"{item.subjudul}"</p>
                              </div>
                              <span className="shrink-0 font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                                {item.kode}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 1 CARD TABEL TERPADU */}
            {tabPenerusan === 'kepala_badan' ? (
              <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h1 className="text-lg font-black text-blue-900 flex items-center gap-2">
                      <Send className="w-5 h-5 text-blue-600" />
                      <span>Penerusan Surat ke Kepala Badan</span>
                    </h1>
                    <p className="text-xs text-slate-500">
                      Surat yang telah selesai diverifikasi oleh Sekretariat dan kini berada di meja kerja Kepala Badan untuk diterbitkan Lembar Disposisi.
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 bg-blue-50 text-blue-800 rounded-full border border-blue-200">
                    {filteredAntreanKepala.length} Berkas Menunggu
                  </span>
                </div>

                <div className="overflow-x-auto -mx-4 rounded-xl sm:mx-0 px-4 sm:px-0">
                  <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                        <th className="py-3 px-3 text-center border-r border-l border-slate-200">No. Agenda</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Asal Surat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Sifat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Status Saat Ini</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginatedAntreanKepala.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-12 text-slate-400">
                            {searchPenerusan
                              ? `Tidak ada surat yang cocok dengan pencarian "${searchPenerusan}".`
                              : '✓ Tidak ada surat yang sedang menunggu disposisi Kepala Badan saat ini.'}
                          </td>
                        </tr>
                      ) : (
                        paginatedAntreanKepala.map((surat) => (
                          <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3 px-3 font-mono font-bold text-blue-900 text-center border-r border-l border-slate-200">
                              <div className="w-full overflow-hidden breakwords whitespace-normal">
                                {surat.no_agenda}
                              </div>
                            </td>

                            {/* Kolom Asal Surat (Klik untuk buka Slide-Over Drawer) */}
                            <td className="py-3 px-3 max-w-xs text-center border-r border-slate-200">
                              <button
                                type="button"
                                onClick={() => setDetailDrawerSurat(surat)}
                                className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                                title="Klik untuk melihat detail metadata surat"
                              >
                                <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                                  {surat.asal_surat}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                              </button>
                              <p className="text-[11px] font-mono text-slate-500 mt-0.5">{surat.no_surat}</p>
                            </td>

                            <td className="py-3 px-3 text-center border-r border-slate-200">
                              <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-slate-100 text-slate-700">
                                {surat.sifat}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center border-r border-slate-200">
                              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold whitespace-normal break-words leading-tight">
                                MENUNGGU DISPOSISI KEPALA KANTOR
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center border-r border-slate-200">
                              <button
                                onClick={() => onLihatSurat(surat)}
                                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                                title="Lihat Berkas Dokumen"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Tab 1 */}
                {filteredAntreanKepala.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">
                      Menampilkan{' '}
                      <strong className="text-slate-800">
                        {(currentPageKepala - 1) * ITEMS_PER_PAGE_PENERUSAN + 1}
                      </strong>{' '}
                      –{' '}
                      <strong className="text-slate-800">
                        {Math.min(currentPageKepala * ITEMS_PER_PAGE_PENERUSAN, filteredAntreanKepala.length)}
                      </strong>{' '}
                      dari <strong className="text-slate-800">{filteredAntreanKepala.length}</strong> surat
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPagePenerusanKepala((p) => Math.max(1, p - 1))}
                        disabled={currentPageKepala === 1}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        ← Sebelumnya
                      </button>

                      {Array.from({ length: totalPagesKepala }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setPagePenerusanKepala(pageNum)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageKepala === pageNum
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setPagePenerusanKepala((p) => Math.min(totalPagesKepala, p + 1))}
                        disabled={currentPageKepala === totalPagesKepala}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        Selanjutnya →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h1 className="text-lg font-extrabold text-indigo-950 flex items-center gap-2">
                      <Building className="w-5 h-5 text-indigo-600" />
                      <span>Penerusan Surat ke Kepala Bagian</span>
                    </h1>
                    <p className="text-xs text-slate-500">
                      Surat masuk berdisposisi maupun naskah dinas antar-bagian yang telah disetujui Kepala Badan dan siap diteruskan ke Bagian tujuan.
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 bg-indigo-50 text-indigo-800 rounded-full border border-indigo-200">
                    {gabunganSiapDiteruskan.length} Siap Diteruskan
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl">
                  <table className="w-full text-left text-xs border-collapse table-fixed min-w-[760px]">
                    <thead className="sticky top-0 z-10 bg-slate-50">
                      <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                        <th className="w-[17%] py-3 px-3 text-center border-r border-l border-slate-200">
                          No. Agenda / Draft
                        </th>
                        <th className="w-[25%] py-3 px-3 text-center border-r border-slate-200">
                          Asal Surat
                        </th>
                        <th className="w-[20%] py-3 px-3 text-center border-r border-slate-200">
                          Bagian Tujuan Disposisi
                        </th>
                        <th className="w-[18%] py-3 px-3 text-center border-r border-slate-200">
                          Instruksi / Persetujuan
                        </th>
                        <th className="w-[20%] py-3 px-3 text-center border-r border-slate-200">
                          Aksi Penerusan
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginatedSiapDiteruskan.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-12 text-slate-400">
                            {searchPenerusan
                              ? `Tidak ada berkas yang cocok dengan pencarian "${searchPenerusan}".`
                              : '✓ Semua surat yang telah didisposisi / disetujui sudah berhasil diteruskan ke masing-masing Bagian tujuan.'}
                          </td>
                        </tr>
                      ) : (
                        paginatedSiapDiteruskan.map((item) => {
                          if (item.tipe === 'SM') {
                            const surat = item.data;
                            return (
                              <tr key={`sm-${surat.id}`} className="hover:bg-slate-50/80 transition">
                                <td className="py-3 px-3 font-mono font-bold text-slate-900 text-center border-r border-l border-slate-200 break-words">
                                  <div>{surat.no_agenda}</div>
                                  <span className="mt-1 inline-block px-1.5 py-0.5 text-[9px] font-bold rounded bg-blue-100 text-blue-800">
                                    Surat Masuk
                                  </span>
                                </td>

                                {/* Kolom Asal Surat (Klik untuk buka Slide-Over Drawer) */}
                                <td className="py-3 px-3 text-center border-r border-slate-200 break-words">
                                  <button
                                    type="button"
                                    onClick={() => setDetailDrawerSurat(surat)}
                                    className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                                    title="Klik untuk melihat detail metadata surat"
                                  >
                                    <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                                      {surat.asal_surat}
                                    </span>
                                    <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                                  </button>
                                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                                    {surat.no_surat}
                                  </p>
                                </td>

                                <td className="py-3 px-3 text-center border-r border-slate-200">
                                  <div className="inline-flex items-center justify-center gap-1.5 font-bold text-purple-900 bg-purple-50 px-2.5 py-1.5 rounded-lg border border-purple-200 whitespace-normal leading-snug">
                                    <Building className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                                    <span>{surat.disposisi?.nama_bagian_tujuan}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-center border-r border-slate-200">
                                  <div className="text-[11px] text-slate-700 space-y-0.5">
                                    {surat.disposisi?.instruksi.slice(0, 2).map((ins, i) => (
                                      <p key={i} className="whitespace-normal">
                                        - {ins}
                                      </p>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-center border-r border-slate-200">
                                  <div className="flex flex-col items-center gap-1.5">
                                    <button
                                      onClick={() => onLihatSurat(surat)}
                                      className="w-full justify-center px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Lihat Disposisi</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        teruskanKeBagian(surat.id);
                                        alert(`Surat ${surat.no_agenda} dan lembar disposisi berhasil diteruskan ke ${surat.disposisi?.nama_bagian_tujuan}!`);
                                      }}
                                      className="w-full justify-center px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-xs inline-flex items-center gap-1 cursor-pointer transition"
                                    >
                                      <Send className="w-3.5 h-3.5" />
                                      <span>Teruskan ke Bagian</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          }

                          const sk = item.data;
                          return (
                            <tr key={`sk-${sk.id}`} className="hover:bg-emerald-50/30 transition">
                              <td className="py-3 px-3 font-mono font-bold text-slate-900 text-center border-r border-l border-slate-200 break-words">
                                <div>{sk.no_draft}</div>
                                <span className="mt-1 inline-block px-1.5 py-0.5 text-[9px] font-bold rounded bg-indigo-100 text-indigo-800">
                                  {sk.jenis_naskah || 'Nota Dinas'}
                                </span>
                              </td>

                              {/* Kolom Asal Surat untuk Naskah Internal (Klik untuk buka Slide-Over Drawer) */}
                              <td className="py-3 px-3 text-center border-r border-slate-200 break-words">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetailDrawerSurat({
                                      asal_surat: `Bagian ${sk.nama_bagian_pengirim}`,
                                      no_surat: sk.no_draft,
                                      perihal: sk.perihal,
                                      tgl_surat: sk.tgl_dibuat || '',
                                      tgl_input: sk.tgl_dibuat || '',
                                      nama_kategori: sk.jenis_naskah || 'Nota Dinas Internal',
                                      nama_petugas_loket: sk.nama_bagian_pengirim || '-',
                                    } as any)
                                  }
                                  className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                                  title="Klik untuk melihat detail metadata naskah"
                                >
                                  <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                                    Dari: {sk.nama_bagian_pengirim}
                                  </span>
                                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                                </button>
                                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                                  {sk.no_draft}
                                </p>
                              </td>

                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                <div className="inline-flex items-center justify-center gap-1.5 font-bold text-purple-900 bg-purple-50 px-2.5 py-1.5 rounded-lg border border-purple-200 whitespace-normal leading-snug">
                                  <Building className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                                  <span>{sk.nama_bagian_tujuan}</span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-normal leading-tight inline-block">
                                  DISETUJUI KEPALA BADAN
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                <div className="flex flex-col items-center gap-1.5">
                                  {onLihatSuratKeluar && (
                                    <button
                                      onClick={() => onLihatSuratKeluar(sk)}
                                      className="w-full justify-center px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Lihat Naskah</span>
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {
                                      teruskanSuratKeluar(sk.id);
                                      alert(`Naskah internal ${sk.no_draft} berhasil diteruskan ke ${sk.nama_bagian_tujuan}!`);
                                    }}
                                    className="w-full justify-center px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-xs inline-flex items-center gap-1 cursor-pointer transition"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Teruskan ke Bagian</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Tab 2 */}
                {gabunganSiapDiteruskan.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">
                      Menampilkan{' '}
                      <strong className="text-slate-800">
                        {(currentPageBagian - 1) * ITEMS_PER_PAGE_PENERUSAN + 1}
                      </strong>{' '}
                      –{' '}
                      <strong className="text-slate-800">
                        {Math.min(currentPageBagian * ITEMS_PER_PAGE_PENERUSAN, gabunganSiapDiteruskan.length)}
                      </strong>{' '}
                      dari <strong className="text-slate-800">{gabunganSiapDiteruskan.length}</strong> surat
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPagePenerusanBagian((p) => Math.max(1, p - 1))}
                        disabled={currentPageBagian === 1}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        ← Sebelumnya
                      </button>

                      {Array.from({ length: totalPagesBagian }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setPagePenerusanBagian(pageNum)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageBagian === pageNum
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setPagePenerusanBagian((p) => Math.min(totalPagesBagian, p + 1))}
                        disabled={currentPageBagian === totalPagesBagian}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        Selanjutnya →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* 4B. MENU: STATUS PENERUSAN SURAT (1 CARD DENGAN 2 TAB + PENCARIAN AUTOCOMPLETE) */}
      {(activeMenu === 'status_penerusan' ||
        activeMenu === 'status-penerusan' ||
        activeMenu === 'status') && (() => {
          const keyword = searchStatusPenerusan.trim().toLowerCase();

          // Data dasar Tab 1: Surat Masuk yang sudah diteruskan ke Bagian
          const baseStatusMasuk = suratMasukList.filter((s) =>
            [
              'DITERUSKAN_KE_BAGIAN',
              'SEDANG_DIPROSES',
              'SELESAI',
              'DIARSIPKAN',
              'DIKEMBALIKAN_KE_SEKRETARIAT',
            ].includes(s.status_surat)
          );

          // Data dasar Tab 2: Naskah Dinas Internal yang sudah diteruskan
          const baseStatusInternal = suratKeluarList.filter((sk) =>
            [
              'DITERUSKAN_KE_BAGIAN_TUJUAN',
              'DITERIMA_BAGIAN_TUJUAN',
              'DIARSIPKAN',
            ].includes(sk.status_persetujuan)
          );

          // Filter Tab 1
          const filteredStatusMasuk = baseStatusMasuk.filter((surat) => {
            if (!keyword) return true;
            return (
              surat.no_agenda?.toLowerCase().includes(keyword) ||
              surat.asal_surat?.toLowerCase().includes(keyword) ||
              surat.perihal?.toLowerCase().includes(keyword) ||
              surat.disposisi?.nama_bagian_tujuan?.toLowerCase().includes(keyword) ||
              surat.status_surat?.replace(/_/g, ' ').toLowerCase().includes(keyword)
            );
          });

          // Filter Tab 2
          const filteredStatusInternal = baseStatusInternal.filter((sk) => {
            if (!keyword) return true;
            return (
              sk.no_draft?.toLowerCase().includes(keyword) ||
              sk.nama_bagian_pengirim?.toLowerCase().includes(keyword) ||
              sk.nama_bagian_tujuan?.toLowerCase().includes(keyword) ||
              sk.perihal?.toLowerCase().includes(keyword) ||
              (sk.jenis_naskah || 'Nota Dinas').toLowerCase().includes(keyword)
            );
          });

          // Saran Autocomplete dari tab aktif
          const saranAutocomplete =
            tabStatusPenerusan === 'surat_masuk'
              ? filteredStatusMasuk.slice(0, 5).map((s) => ({
                id: `sm-${s.id}`,
                kode: s.no_agenda,
                judul: s.asal_surat,
                subjudul: s.perihal,
                nilaiPilih: s.no_agenda,
              }))
              : filteredStatusInternal.slice(0, 5).map((sk) => ({
                id: `sk-${sk.id}`,
                kode: sk.no_draft,
                judul: `Dari: ${sk.nama_bagian_pengirim}`,
                subjudul: sk.perihal,
                nilaiPilih: sk.no_draft,
              }));

          // Pagination Tab 1
          const totalPagesMasuk = Math.max(1, Math.ceil(filteredStatusMasuk.length / ITEMS_PER_PAGE_STATUS));
          const currentPageMasuk = Math.min(pageStatusMasuk, totalPagesMasuk);
          const paginatedStatusMasuk = filteredStatusMasuk.slice(
            (currentPageMasuk - 1) * ITEMS_PER_PAGE_STATUS,
            currentPageMasuk * ITEMS_PER_PAGE_STATUS
          );

          // Pagination Tab 2
          const totalPagesInternal = Math.max(1, Math.ceil(filteredStatusInternal.length / ITEMS_PER_PAGE_STATUS));
          const currentPageInternal = Math.min(pageStatusInternal, totalPagesInternal);
          const paginatedStatusInternal = filteredStatusInternal.slice(
            (currentPageInternal - 1) * ITEMS_PER_PAGE_STATUS,
            currentPageInternal * ITEMS_PER_PAGE_STATUS
          );

          return (
            <div className="space-y-4">
              {/* Header Judul & Tab Switcher (Rata Kiri di Bawah Subjudul) */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-[30px] font-black text-slate-900 tracking-tight">STATUS PENERUSAN SURAT</h3>
                  <p className="text-slate-500 text-[15px]">
                    Status penerusan surat dapat dipantau pada tabel di bawah ini
                  </p>
                </div>

                {/* Tombol Tab Pemindah */}
                <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setTabStatusPenerusan('surat_masuk');
                      setShowAutoCompleteStatusPenerusan(false);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabStatusPenerusan === 'surat_masuk'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Surat Masuk</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabStatusPenerusan === 'surat_masuk'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-200 text-slate-700'
                        }`}
                    >
                      {filteredStatusMasuk.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTabStatusPenerusan('naskah_internal');
                      setShowAutoCompleteStatusPenerusan(false);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabStatusPenerusan === 'naskah_internal'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Naskah Dinas Internal</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabStatusPenerusan === 'naskah_internal'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-200 text-slate-700'
                        }`}
                    >
                      {filteredStatusInternal.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* BAR PENCARIAN + AUTOCOMPLETE */}
              <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchStatusPenerusan}
                    onFocus={() => setShowAutoCompleteStatusPenerusan(true)}
                    onBlur={() => setTimeout(() => setShowAutoCompleteStatusPenerusan(false), 180)}
                    onChange={(e) => {
                      setSearchStatusPenerusan(e.target.value);
                      setShowAutoCompleteStatusPenerusan(true);
                      setPageStatusMasuk(1);
                      setPageStatusInternal(1);
                    }}
                    placeholder="Cari no. agenda, no. draft, asal surat, bagian pengirim/tujuan, status, atau perihal..."
                    className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white transition"
                  />
                  {searchStatusPenerusan && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchStatusPenerusan('');
                        setPageStatusMasuk(1);
                        setPageStatusInternal(1);
                      }}
                      title="Hapus pencarian"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Dropdown Autocomplete */}
                  {showAutoCompleteStatusPenerusan && searchStatusPenerusan.trim().length > 0 && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden">
                      <div className="px-3.5 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Saran Pencarian ({saranAutocomplete.length})
                      </div>
                      {saranAutocomplete.length === 0 ? (
                        <div className="px-4 py-3 text-xs text-slate-400 italic">
                          Tidak ditemukan berkas yang cocok dengan "{searchStatusPenerusan}".
                        </div>
                      ) : (
                        <ul className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                          {saranAutocomplete.map((item) => (
                            <li key={item.id}>
                              <button
                                type="button"
                                onMouseDown={() => {
                                  setSearchStatusPenerusan(item.nilaiPilih);
                                  setShowAutoCompleteStatusPenerusan(false);
                                  setPageStatusMasuk(1);
                                  setPageStatusInternal(1);
                                }}
                                className="w-full text-left px-4 py-2.5 hover:bg-emerald-50/70 transition flex items-center justify-between gap-3 cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800 truncate">{item.judul}</p>
                                  <p className="text-[11px] text-slate-500 italic truncate">"{item.subjudul}"</p>
                                </div>
                                <span className="shrink-0 font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                                  {item.kode}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 1 CARD TABEL TERPADU */}
              {tabStatusPenerusan === 'surat_masuk' ? (
                <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                  <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h1 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                        <FileCheck2 className="w-5 h-5 text-emerald-600" />
                        <span>Status Penerusan &amp; Tindak Lanjut Surat Masuk</span>
                      </h1>
                      <p className="text-xs text-slate-500">
                        Pantau progres pengerjaan surat masuk yang telah diteruskan Sekretariat ke masing-masing Kepala Bagian.
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full border border-emerald-200">
                      {filteredStatusMasuk.length} Surat Diteruskan
                    </span>
                  </div>

                  <div className="w-full overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse table-fixed min-w-[700px]">
                      <thead className="sticky top-0 z-10 bg-slate-50">
                        <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                          <th className="w-[14%] py-2.5 px-2 text-center border-r border-l border-slate-200">No. Agenda</th>
                          <th className="w-[32%] py-2.5 px-2 text-center border-r border-slate-200">Asal Surat</th>
                          <th className="w-[18%] py-2.5 px-2 text-center border-r border-slate-200">Bagian Tujuan</th>
                          <th className="w-[20%] py-2.5 px-2 text-center border-r border-slate-200">Status Pengerjaan</th>
                          <th className="w-[16%] py-2.5 px-2 text-center border-r border-slate-200">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {paginatedStatusMasuk.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center py-12 text-slate-400 whitespace-normal break-words leading-tight">
                              {searchStatusPenerusan
                                ? `Tidak ada surat masuk yang cocok dengan pencarian "${searchStatusPenerusan}".`
                                : 'Belum ada surat masuk yang diteruskan ke bagian tujuan.'}
                            </td>
                          </tr>
                        ) : (
                          paginatedStatusMasuk.map((surat) => (
                            <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                              <td className="py-3 px-3 font-mono font-bold text-slate-900 text-center border-r border-l border-slate-200">
                                {surat.no_agenda}
                              </td>

                              {/* Kolom Asal Surat (Klik untuk buka Slide-Over Drawer) */}
                              <td className="py-3 px-3 max-w-xs text-center border-r border-slate-200">
                                <button
                                  type="button"
                                  onClick={() => setDetailDrawerSurat(surat)}
                                  className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                                  title="Klik untuk melihat detail metadata surat"
                                >
                                  <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                                    {surat.asal_surat}
                                  </span>
                                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                                </button>
                                <p className="text-[11px] font-mono text-slate-500 mt-0.5">{surat.no_surat}</p>
                              </td>

                              <td className="py-3 px-3 text-center font-bold text-purple-900 border-r border-slate-200">
                                {surat.disposisi?.nama_bagian_tujuan || '-'}
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200 whitespace-normal break-words leading-tight">
                                <button
                                  type="button"
                                  onClick={() => setTrackingSurat(surat)}
                                  className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer hover:shadow-xs active:scale-95 ${surat.status_surat === 'SELESAI' || surat.status_surat === 'ARSIP'
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200/70'
                                    : surat.status_surat === 'SEDANG_DIPROSES'
                                      ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200/70'
                                      : surat.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT'
                                        ? 'bg-red-100 text-red-800 border-red-300 hover:bg-red-200/70'
                                        : 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200/70'
                                    }`}
                                  title="Klik untuk melacak riwayat pengerjaan surat"
                                >
                                  <span>{surat.status_surat.replace(/_/g, ' ')}</span>
                                  <ChevronRight className="w-3 h-3 shrink-0 opacity-75" />
                                </button>
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                <button
                                  onClick={() => onLihatSurat(surat)}
                                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Lihat Detail</span>
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Tab 1 */}
                  {filteredStatusMasuk.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">
                        Menampilkan{' '}
                        <strong className="text-slate-800">
                          {(currentPageMasuk - 1) * ITEMS_PER_PAGE_STATUS + 1}
                        </strong>{' '}
                        –{' '}
                        <strong className="text-slate-800">
                          {Math.min(currentPageMasuk * ITEMS_PER_PAGE_STATUS, filteredStatusMasuk.length)}
                        </strong>{' '}
                        dari <strong className="text-slate-800">{filteredStatusMasuk.length}</strong> surat
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPageStatusMasuk((p) => Math.max(1, p - 1))}
                          disabled={currentPageMasuk === 1}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          ← Sebelumnya
                        </button>

                        {Array.from({ length: totalPagesMasuk }, (_, i) => i + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setPageStatusMasuk(pageNum)}
                            className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageMasuk === pageNum
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                          >
                            {pageNum}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => setPageStatusMasuk((p) => Math.min(totalPagesMasuk, p + 1))}
                          disabled={currentPageMasuk === totalPagesMasuk}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          Selanjutnya →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                  <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-indigo-950 flex items-center gap-2">
                        <Send className="w-5 h-5 text-indigo-600" />
                        <span>Status Penerusan Naskah Dinas Internal Antar-Bagian</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Riwayat nota dinas / surat internal yang telah disetujui Kepala Badan dan diteruskan Sekretariat ke Bagian tujuan.
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 bg-indigo-50 text-indigo-800 rounded-full border border-indigo-200">
                      {filteredStatusInternal.length} Naskah Diteruskan
                    </span>
                  </div>

                  <div className="w-full overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse table-fixed min-w-[700px]">
                      <thead className="sticky top-0 z-10 bg-slate-50">
                        <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                          <th className="w-[14%] py-2.5 px-2 text-center border-r border-l border-slate-200">No. Draft</th>
                          <th className="w-[32%] py-2.5 px-2 text-center border-r border-slate-200">Asal Surat</th>
                          <th className="w-[18%] py-2.5 px-2 text-center border-r border-slate-200">Bagian Tujuan</th>
                          <th className="w-[20%] py-2.5 px-2 text-center border-r border-slate-200">Status Penerusan</th>
                          <th className="w-[16%] py-2.5 px-2 text-center border-r border-slate-200">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {paginatedStatusInternal.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center py-12 text-slate-400">
                              {searchStatusPenerusan
                                ? `Tidak ada naskah internal yang cocok dengan pencarian "${searchStatusPenerusan}".`
                                : 'Belum ada naskah dinas internal yang diteruskan ke bagian tujuan.'}
                            </td>
                          </tr>
                        ) : (
                          paginatedStatusInternal.map((sk) => (
                            <tr key={sk.id} className="hover:bg-indigo-50/40 transition">
                              <td className="py-3 px-3 font-mono font-bold text-slate-900 text-center border-r border-l border-slate-200">
                                <div>{sk.no_draft}</div>
                                <span className="mt-1 inline-block px-1.5 py-0.5 text-[9px] font-bold rounded bg-indigo-100 text-indigo-800">
                                  {sk.jenis_naskah || 'Nota Dinas'}
                                </span>
                              </td>

                              {/* Kolom Asal Surat untuk Naskah Internal (Klik untuk buka Slide-Over Drawer) */}
                              <td className="py-3 px-3 max-w-xs text-center border-r border-slate-200">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetailDrawerSurat({
                                      asal_surat: `Bagian ${sk.nama_bagian_pengirim}`,
                                      no_surat: sk.no_draft,
                                      perihal: sk.perihal,
                                      tgl_surat: sk.tgl_dibuat || '',
                                      tgl_input: sk.tgl_dibuat || '',
                                      nama_kategori: sk.jenis_naskah || 'Nota Dinas Internal',
                                      nama_petugas_loket: sk.nama_bagian_pengirim || '-',
                                    } as any)
                                  }
                                  className="inline-flex items-center justify-center gap-1 max-w-full font-bold text-slate-900 hover:text-emerald-700 transition cursor-pointer group"
                                  title="Klik untuk melihat detail metadata naskah"
                                >
                                  <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover:decoration-emerald-500 underline-offset-4">
                                    Dari: {sk.nama_bagian_pengirim}
                                  </span>
                                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                                </button>
                                <p className="text-[11px] font-mono text-slate-500 mt-0.5">{sk.no_draft}</p>
                              </td>

                              <td className="py-3 px-3 text-center font-bold text-purple-900 border-r border-slate-200">
                                {sk.nama_bagian_tujuan}
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200 whitespace-normal break-words leading-tight">
                                <button
                                  type="button"
                                  onClick={() => setTrackingNaskahInternal(sk)}
                                  className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer hover:shadow-xs active:scale-95
                                     ${sk.status_persetujuan === 'DIARSIPKAN'
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200/70'
                                      : sk.status_persetujuan === 'DITERIMA_BAGIAN_TUJUAN'
                                        ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200/70'
                                        : 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200/70'
                                    }`}
                                  title="Klik untuk melacak riwayat penerusan naskah dinas internal"
                                >
                                  <span>{sk.status_persetujuan.replace(/_/g, ' ')}</span>
                                  <ChevronRight className="w-3 h-3 shrink-0 opacity-75" />
                                </button>
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                {onLihatSuratKeluar && (
                                  <button
                                    onClick={() => onLihatSuratKeluar(sk)}
                                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Lihat Naskah</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Tab 2 */}
                  {filteredStatusInternal.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">
                        Menampilkan{' '}
                        <strong className="text-slate-800">
                          {(currentPageInternal - 1) * ITEMS_PER_PAGE_STATUS + 1}
                        </strong>{' '}
                        –{' '}
                        <strong className="text-slate-800">
                          {Math.min(currentPageInternal * ITEMS_PER_PAGE_STATUS, filteredStatusInternal.length)}
                        </strong>{' '}
                        dari <strong className="text-slate-800">{filteredStatusInternal.length}</strong> naskah
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPageStatusInternal((p) => Math.max(1, p - 1))}
                          disabled={currentPageInternal === 1}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          ← Sebelumnya
                        </button>

                        {Array.from({ length: totalPagesInternal }, (_, i) => i + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setPageStatusInternal(pageNum)}
                            className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageInternal === pageNum
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                          >
                            {pageNum}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => setPageStatusInternal((p) => Math.min(totalPagesInternal, p + 1))}
                          disabled={currentPageInternal === totalPagesInternal}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          Selanjutnya →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

      {/* 5. MENU: LAPORAN REKAPITULASI (FILTER MINGGUAN, BULANAN, TAHUNAN PER 5 TAHUN + KARTU KLIKABLE + TAB GRAFIK/TABEL & PAGINATION) */}
      {(activeMenu === 'rekapitulasi' || activeMenu === 'rekapitulasiBulanan') && (() => {
        const NAMA_BULAN = [
          'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
          'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        ];

        const BULAN_MAP: Record<string, number> = {
          jan: 0, januari: 0,
          feb: 1, februari: 1,
          mar: 2, maret: 2,
          apr: 3, april: 3,
          mei: 4, may: 4,
          jun: 5, juni: 5,
          jul: 6, juli: 6,
          agu: 7, agt: 7, agustus: 7, aug: 7,
          sep: 8, sept: 8, september: 8,
          okt: 9, oktober: 9, oct: 9,
          nov: 10, november: 10,
          des: 11, desember: 11, dec: 11,
        };

        // Helper parsing tanggal fleksibel (ISO string maupun format Indonesia "03 Des 2026")
        const parseTanggal = (raw?: string | null): Date | null => {
          if (!raw) return null;
          const direct = new Date(raw);
          if (!isNaN(direct.getTime())) return direct;

          const parts = raw.trim().split(/[\s\-/]+/);
          if (parts.length >= 3) {
            const day = parseInt(parts[0], 10);
            const monthKey = parts[1].toLowerCase();
            const year = parseInt(parts[2], 10);
            if (!isNaN(day) && monthKey in BULAN_MAP && !isNaN(year)) {
              return new Date(year, BULAN_MAP[monthKey], day);
            }
          }
          return null;
        };

        // Helper ambil tanggal surat keluar dari semua kemungkinan nama kolom DB (termasuk tgl_dibuat)
        const getTanggalSuratKeluar = (sk: any): Date | null => {
          const rawDate =
            sk.tgl_dibuat ||
            sk.tgl_buat ||
            sk.tgl_disetujui ||
            sk.tgl_surat ||
            sk.tgl_input ||
            sk.created_at ||
            sk.versi_file?.[0]?.uploaded_at;
          if (!rawDate) return null;
          if (rawDate instanceof Date && !isNaN(rawDate.getTime())) return rawDate;
          return parseTanggal(String(rawDate));
        };

        // Kumpulkan daftar tahun tersedia (tahun ini + 4 tahun sebelumnya + tahun dari data surat)
        const yearSet = new Set<number>([
          currentYear,
          currentYear - 1,
          currentYear - 2,
          currentYear - 3,
          currentYear - 4,
        ]);
        suratMasukList.forEach((s) => {
          const d = parseTanggal(s.tgl_input || s.tgl_surat);
          if (d) yearSet.add(d.getFullYear());
        });
        suratKeluarList.forEach((sk) => {
          const d = getTanggalSuratKeluar(sk);
          if (d) yearSet.add(d.getFullYear());
        });
        const daftarTahun = Array.from(yearSet).sort((a, b) => b - a);

        // Rentang 5 tahun aktif untuk mode Tahunan (dibatasi sampai tahun paling awal di data)
        const tahunMaksimal = daftarTahun[0] || currentYear;
        const tahunMinimal = daftarTahun[daftarTahun.length - 1] || currentYear - 4;
        const maxOffset5Tahun = Math.max(0, Math.floor((tahunMaksimal - tahunMinimal) / 5));
        const offsetAman = Math.min(offset5Tahun, maxOffset5Tahun);

        const tahunAkhirBlok = tahunMaksimal - offsetAman * 5;
        const tahunAwalBlok = tahunAkhirBlok - 4;
        const limaTahunAktif = Array.from({ length: 5 }, (_, idx) => tahunAwalBlok + idx);

        // Hitung data rekapan sesuai filter yang dipilih
        let dataRekap: { label: string; shortLabel: string; masuk: number; keluar: number; disposisi: number }[] = [];

        if (jenisRekap === 'mingguan') {
          const mingguRanges = [
            { label: `Minggu 1 (1–7 ${NAMA_BULAN[bulanRekap].substring(0, 3)})`, shortLabel: 'Mgg 1', start: 1, end: 7 },
            { label: `Minggu 2 (8–14 ${NAMA_BULAN[bulanRekap].substring(0, 3)})`, shortLabel: 'Mgg 2', start: 8, end: 14 },
            { label: `Minggu 3 (15–21 ${NAMA_BULAN[bulanRekap].substring(0, 3)})`, shortLabel: 'Mgg 3', start: 15, end: 21 },
            { label: `Minggu 4 (22–28 ${NAMA_BULAN[bulanRekap].substring(0, 3)})`, shortLabel: 'Mgg 4', start: 22, end: 28 },
            { label: `Minggu 5 (29–31 ${NAMA_BULAN[bulanRekap].substring(0, 3)})`, shortLabel: 'Mgg 5', start: 29, end: 31 },
          ];

          dataRekap = mingguRanges.map((m) => {
            const smMinggu = suratMasukList.filter((s) => {
              const d = parseTanggal(s.tgl_input || s.tgl_surat);
              return (
                d &&
                d.getFullYear() === tahunRekap &&
                d.getMonth() === bulanRekap &&
                d.getDate() >= m.start &&
                d.getDate() <= m.end
              );
            });
            const skMinggu = suratKeluarList.filter((sk) => {
              const d = getTanggalSuratKeluar(sk);
              return (
                d &&
                d.getFullYear() === tahunRekap &&
                d.getMonth() === bulanRekap &&
                d.getDate() >= m.start &&
                d.getDate() <= m.end
              );
            });
            const dispMinggu = smMinggu.filter((s) => Boolean(s.disposisi)).length;

            return {
              label: m.label,
              shortLabel: m.shortLabel,
              masuk: smMinggu.length,
              keluar: skMinggu.length,
              disposisi: dispMinggu,
            };
          });
        } else if (jenisRekap === 'bulanan') {
          dataRekap = NAMA_BULAN.map((namaBln, idxBln) => {
            const smBulan = suratMasukList.filter((s) => {
              const d = parseTanggal(s.tgl_input || s.tgl_surat);
              return d && d.getFullYear() === tahunRekap && d.getMonth() === idxBln;
            });
            const skBulan = suratKeluarList.filter((sk) => {
              const d = getTanggalSuratKeluar(sk);
              return d && d.getFullYear() === tahunRekap && d.getMonth() === idxBln;
            });
            const dispBulan = smBulan.filter((s) => Boolean(s.disposisi)).length;

            return {
              label: namaBln,
              shortLabel: namaBln.substring(0, 3),
              masuk: smBulan.length,
              keluar: skBulan.length,
              disposisi: dispBulan,
            };
          });
        } else {
          // Tahunan: selalu tepat 5 tahun per tampilan agar batang grafik lega dan tidak berdempetan
          dataRekap = limaTahunAktif.map((thn) => {
            const smTahun = suratMasukList.filter((s) => {
              const d = parseTanggal(s.tgl_input || s.tgl_surat);
              return d && d.getFullYear() === thn;
            });
            const skTahun = suratKeluarList.filter((sk) => {
              const d = getTanggalSuratKeluar(sk);
              return d && d.getFullYear() === thn;
            });
            const dispTahun = smTahun.filter((s) => Boolean(s.disposisi)).length;

            return {
              label: `Tahun Anggaran ${thn}`,
              shortLabel: String(thn),
              masuk: smTahun.length,
              keluar: skTahun.length,
              disposisi: dispTahun,
            };
          });
        }

        const maxVal = Math.max(
          1,
          ...dataRekap.flatMap((d) => [d.masuk, d.keluar, d.disposisi])
        );

        const totalMasuk = dataRekap.reduce((acc, r) => acc + r.masuk, 0);
        const totalKeluar = dataRekap.reduce((acc, r) => acc + r.keluar, 0);
        const totalDisposisi = dataRekap.reduce((acc, r) => acc + r.disposisi, 0);

        const judulPeriode =
          jenisRekap === 'mingguan'
            ? `Rekapitulasi Mingguan Persuratan (${NAMA_BULAN[bulanRekap]} ${tahunRekap})`
            : jenisRekap === 'bulanan'
              ? `Rekapitulasi Bulanan Persuratan BKPSDMD Kota Bitung (Tahun Anggaran ${tahunRekap})`
              : `Rekapitulasi Tahunan Persuratan BKPSDMD Kota Bitung (${tahunAwalBlok}–${tahunAkhirBlok})`;

        const labelKolomPeriode =
          jenisRekap === 'mingguan'
            ? 'Minggu Pelaporan'
            : jenisRekap === 'bulanan'
              ? 'Bulan Pelaporan'
              : 'Tahun Pelaporan';

        // Konfigurasi Pagination Tabel Rincian (6 baris per halaman)
        const ITEMS_PER_PAGE_REKAP = 6;
        const totalHalaman = Math.max(1, Math.ceil(dataRekap.length / ITEMS_PER_PAGE_REKAP));
        const halamanAman = Math.min(halamanTabelRekap, totalHalaman);
        const startIndex = (halamanAman - 1) * ITEMS_PER_PAGE_REKAP;
        const endIndex = startIndex + ITEMS_PER_PAGE_REKAP;
        const dataRekapPaginated = dataRekap.slice(startIndex, endIndex);

        return (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-6">
              {/* Header + Tombol Ekspor */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-emerald-600" />
                    <span>{judulPeriode}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Grafik komparasi 3 metrik tata kelola: Surat Masuk, Surat Keluar Internal, dan Lembar Disposisi Kepala Badan
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportPDF}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Ekspor PDF</span>
                  </button>
                  <button
                    onClick={handleExportExcel}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor Excel</span>
                  </button>
                </div>
              </div>

              {/* BAR FILTER PERIODE (MINGGUAN / BULANAN / TAHUNAN PER 5 TAHUN) */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                {/* Switcher Mode Periode */}
                <div className="inline-flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => {
                      setJenisRekap('mingguan');
                      setHalamanTabelRekap(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${jenisRekap === 'mingguan'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    Mingguan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJenisRekap('bulanan');
                      setHalamanTabelRekap(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${jenisRekap === 'bulanan'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    Bulanan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJenisRekap('tahunan');
                      setOffset5Tahun(0);
                      setHalamanTabelRekap(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${jenisRekap === 'tahunan'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    Tahunan
                  </button>
                </div>

                {/* Dropdown Filter Bulan & Tahun / Navigasi Per 5 Tahun */}
                <div className="flex flex-wrap items-center gap-2">
                  {jenisRekap === 'mingguan' && (
                    <select
                      value={bulanRekap}
                      onChange={(e) => {
                        setBulanRekap(Number(e.target.value));
                        setHalamanTabelRekap(1);
                      }}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 cursor-pointer"
                    >
                      {NAMA_BULAN.map((bln, idx) => (
                        <option key={idx} value={idx}>
                          Bulan: {bln}
                        </option>
                      ))}
                    </select>
                  )}

                  {jenisRekap !== 'tahunan' && (
                    <select
                      value={tahunRekap}
                      onChange={(e) => {
                        setTahunRekap(Number(e.target.value));
                        setHalamanTabelRekap(1);
                      }}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 cursor-pointer"
                    >
                      {daftarTahun.map((thn) => (
                        <option key={thn} value={thn}>
                          Tahun {thn} {thn === currentYear ? '(Tahun Ini)' : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  {jenisRekap === 'tahunan' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={offsetAman >= maxOffset5Tahun}
                        onClick={() => {
                          setOffset5Tahun((prev) => Math.min(maxOffset5Tahun, prev + 1));
                          setHalamanTabelRekap(1);
                        }}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        &larr; 5 Tahun Sebelumnya
                      </button>
                      <span className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-extrabold text-emerald-800 font-mono">
                        {tahunAwalBlok} – {tahunAkhirBlok}
                      </span>
                      <button
                        type="button"
                        disabled={offsetAman <= 0}
                        onClick={() => {
                          setOffset5Tahun((prev) => Math.max(0, prev - 1));
                          setHalamanTabelRekap(1);
                        }}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        5 Tahun Berikutnya &rarr;
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* RINGKASAN TOTAL PERIODE TERPILIH (KLIK UNTUK RINCIAN SURAT) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setKartuStatistikAktif((prev) => (prev === 'masuk' ? null : 'masuk'));
                    setSearchKartuStatistik('');
                    setHalamanKartuStatistik(1);
                  }}
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${kartuStatistikAktif === 'masuk'
                    ? 'bg-blue-600 border-blue-700 text-white shadow-sm ring-2 ring-blue-300'
                    : 'bg-blue-50/70 hover:bg-blue-100/80 border-blue-200/80 text-blue-900'
                    }`}
                >
                  <div>
                    <span className="text-xs font-bold block">Total Surat Masuk</span>
                    <span
                      className={`text-[10px] font-medium ${kartuStatistikAktif === 'masuk' ? 'text-blue-100' : 'text-blue-600'
                        }`}
                    >
                      {kartuStatistikAktif === 'masuk' ? 'Tutup daftar ▲' : 'Klik lihat daftar ▼'}
                    </span>
                  </div>
                  <span
                    className={`text-lg font-black font-mono ${kartuStatistikAktif === 'masuk' ? 'text-white' : 'text-blue-700'
                      }`}
                  >
                    {totalMasuk}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setKartuStatistikAktif((prev) => (prev === 'keluar' ? null : 'keluar'));
                    setSearchKartuStatistik('');
                    setHalamanKartuStatistik(1);
                  }}
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${kartuStatistikAktif === 'keluar'
                    ? 'bg-purple-600 border-purple-700 text-white shadow-sm ring-2 ring-purple-300'
                    : 'bg-purple-50/70 hover:bg-purple-100/80 border-purple-200/80 text-purple-900'
                    }`}
                >
                  <div>
                    <span className="text-xs font-bold block">Total Surat Keluar</span>
                    <span
                      className={`text-[10px] font-medium ${kartuStatistikAktif === 'keluar' ? 'text-purple-100' : 'text-purple-600'
                        }`}
                    >
                      {kartuStatistikAktif === 'keluar' ? 'Tutup daftar ▲' : 'Klik lihat daftar ▼'}
                    </span>
                  </div>
                  <span
                    className={`text-lg font-black font-mono ${kartuStatistikAktif === 'keluar' ? 'text-white' : 'text-purple-700'
                      }`}
                  >
                    {totalKeluar}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setKartuStatistikAktif((prev) => (prev === 'disposisi' ? null : 'disposisi'));
                    setSearchKartuStatistik('');
                    setHalamanKartuStatistik(1);
                  }}
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${kartuStatistikAktif === 'disposisi'
                    ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm ring-2 ring-emerald-300'
                    : 'bg-emerald-50/70 hover:bg-emerald-100/80 border-emerald-200/80 text-emerald-900'
                    }`}
                >
                  <div>
                    <span className="text-xs font-bold block">Total Disposisi</span>
                    <span
                      className={`text-[10px] font-medium ${kartuStatistikAktif === 'disposisi' ? 'text-emerald-100' : 'text-emerald-600'
                        }`}
                    >
                      {kartuStatistikAktif === 'disposisi' ? 'Tutup daftar ▲' : 'Klik lihat daftar ▼'}
                    </span>
                  </div>
                  <span
                    className={`text-lg font-black font-mono ${kartuStatistikAktif === 'disposisi' ? 'text-white' : 'text-emerald-700'
                      }`}
                  >
                    {totalDisposisi}
                  </span>
                </button>
              </div>

              {/* PANEL RINCIAN DAFTAR SURAT + SEARCH AUTOCOMPLETE + PAGINATION PREV/NEXT */}
              {kartuStatistikAktif && (() => {
                const ITEMS_PER_PAGE_KARTU = 5;

                const cocokPeriode = (d: Date | null) => {
                  if (!d) return false;
                  const thn = d.getFullYear();
                  const bln = d.getMonth();

                  if (jenisRekap === 'mingguan') return thn === tahunRekap && bln === bulanRekap;
                  if (jenisRekap === 'bulanan') return thn === tahunRekap;
                  return thn >= tahunAwalBlok && thn <= tahunAkhirBlok;
                };

                const daftarMasukPeriode = suratMasukList.filter((s) =>
                  cocokPeriode(parseTanggal(s.tgl_input || s.tgl_surat))
                );
                const daftarKeluarPeriode = suratKeluarList.filter((sk) =>
                  cocokPeriode(getTanggalSuratKeluar(sk))
                );
                const daftarDisposisiPeriode = suratMasukList.filter(
                  (s) =>
                    Boolean(s.disposisi) &&
                    cocokPeriode(parseTanggal(s.disposisi?.tgl_disposisi || s.tgl_input || s.tgl_surat))
                );

                const q = searchKartuStatistik.trim().toLowerCase();

                const filteredMasuk = (
                  kartuStatistikAktif === 'masuk' ? daftarMasukPeriode : daftarDisposisiPeriode
                ).filter(
                  (s) =>
                    !q ||
                    s.no_agenda?.toLowerCase().includes(q) ||
                    s.no_surat?.toLowerCase().includes(q) ||
                    s.asal_surat?.toLowerCase().includes(q) ||
                    s.perihal?.toLowerCase().includes(q)
                );

                const filteredKeluar = daftarKeluarPeriode.filter(
                  (sk) =>
                    !q ||
                    sk.no_draft?.toLowerCase().includes(q) ||
                    sk.nama_bagian_pengirim?.toLowerCase().includes(q) ||
                    sk.nama_bagian_tujuan?.toLowerCase().includes(q) ||
                    sk.perihal?.toLowerCase().includes(q)
                );

                const totalItemAktif =
                  kartuStatistikAktif === 'keluar' ? filteredKeluar.length : filteredMasuk.length;
                const totalHalKartu = Math.max(1, Math.ceil(totalItemAktif / ITEMS_PER_PAGE_KARTU));
                const halKartuAman = Math.min(halamanKartuStatistik, totalHalKartu);
                const idxAwal = (halKartuAman - 1) * ITEMS_PER_PAGE_KARTU;
                const idxAkhir = idxAwal + ITEMS_PER_PAGE_KARTU;

                const paginatedMasuk = filteredMasuk.slice(idxAwal, idxAkhir);
                const paginatedKeluar = filteredKeluar.slice(idxAwal, idxAkhir);

                const saranAutocomplete = Array.from(
                  new Set(
                    kartuStatistikAktif === 'keluar'
                      ? daftarKeluarPeriode.flatMap((sk) => [
                        sk.no_draft,
                        sk.nama_bagian_pengirim || '',
                        sk.nama_bagian_tujuan || '',
                        sk.perihal,
                      ])
                      : (kartuStatistikAktif === 'masuk'
                        ? daftarMasukPeriode
                        : daftarDisposisiPeriode
                      ).flatMap((s) => [s.no_agenda, s.no_surat, s.asal_surat, s.perihal])
                  )
                ).filter(Boolean);

                const labelFilterAktif =
                  jenisRekap === 'mingguan'
                    ? `Bulan ${NAMA_BULAN[bulanRekap]} ${tahunRekap}`
                    : jenisRekap === 'bulanan'
                      ? `Tahun ${tahunRekap}`
                      : `Tahun ${tahunAwalBlok} – ${tahunAkhirBlok}`;

                return (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    {/* Header + Search Bar Autocomplete + Tombol Tutup */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-200 pb-3">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                          {kartuStatistikAktif === 'masuk'
                            ? `Daftar Surat Masuk — ${labelFilterAktif} (${totalItemAktif} Berkas)`
                            : kartuStatistikAktif === 'keluar'
                              ? `Daftar Surat Keluar — ${labelFilterAktif} (${totalItemAktif} Berkas)`
                              : `Daftar Surat Terdisposisi — ${labelFilterAktif} (${totalItemAktif} Berkas)`}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Menampilkan maksimal 5 berkas per halaman sesuai periode aktif
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="relative w-full sm:w-64">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                          <input
                            type="text"
                            list="autocomplete-kartu-statistik-sekretariat"
                            value={searchKartuStatistik}
                            onChange={(e) => {
                              setSearchKartuStatistik(e.target.value);
                              setHalamanKartuStatistik(1);
                            }}
                            placeholder="Cari agenda, pengirim, perihal..."
                            className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:outline-hidden transition"
                          />
                          <datalist id="autocomplete-kartu-statistik-sekretariat">
                            {saranAutocomplete.slice(0, 30).map((item, idx) => (
                              <option key={idx} value={item} />
                            ))}
                          </datalist>
                          {searchKartuStatistik && (
                            <button
                              type="button"
                              onClick={() => {
                                setSearchKartuStatistik('');
                                setHalamanKartuStatistik(1);
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setKartuStatistikAktif(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold shrink-0 cursor-pointer"
                        >
                          ✕ Tutup
                        </button>
                      </div>
                    </div>

                    {/* TABEL SURAT MASUK & DISPOSISI */}
                    {kartuStatistikAktif !== 'keluar' ? (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                              <th className="py-2 px-3 text-center border-r border-slate-200">No. Agenda</th>
                              <th className="py-2 px-3 text-center border-r border-slate-200">Asal Surat</th>
                              <th className="py-2 px-3 border-r border-slate-200">Perihal</th>
                              <th className="py-2 px-3 text-center border-r border-slate-200">
                                {kartuStatistikAktif === 'disposisi' ? 'Tujuan Disposisi' : 'Status'}
                              </th>
                              <th className="py-2 px-3 text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paginatedMasuk.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="text-center py-6 text-slate-400">
                                  Tidak ada data surat yang sesuai.
                                </td>
                              </tr>
                            ) : (
                              paginatedMasuk.map((s) => (
                                <tr key={s.id} className="hover:bg-slate-50 transition">
                                  <td className="py-2 px-3 font-mono font-bold text-slate-900 text-center whitespace-nowrap border-r border-slate-200">
                                    {s.no_agenda}
                                  </td>
                                  <td className="py-2 px-3 text-center border-r border-slate-200">
                                    <div className="font-bold text-slate-900">{s.asal_surat}</div>
                                    <div className="text-[10px] font-mono text-slate-500">{s.no_surat}</div>
                                  </td>
                                  <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                                    {s.perihal}
                                  </td>
                                  <td className="py-2 px-3 text-center border-r border-slate-200">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                                      {kartuStatistikAktif === 'disposisi'
                                        ? s.disposisi?.nama_bagian_tujuan || 'Terdisposisi'
                                        : s.status_surat.replace(/_/g, ' ')}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-center whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => onLihatSurat(s)}
                                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Lihat</span>
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      /* TABEL SURAT KELUAR INTERNAL */
                      <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                              <th className="py-2 px-3 text-center border-r border-slate-200">No. Draft</th>
                              <th className="py-2 px-3 text-center border-r border-slate-200">Bagian Pengirim &rarr; Tujuan</th>
                              <th className="py-2 px-3 border-r border-slate-200">Perihal</th>
                              <th className="py-2 px-3 text-center border-r border-slate-200">Status</th>
                              <th className="py-2 px-3 text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paginatedKeluar.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="text-center py-6 text-slate-400">
                                  Tidak ada data surat keluar yang sesuai.
                                </td>
                              </tr>
                            ) : (
                              paginatedKeluar.map((sk) => (
                                <tr key={sk.id} className="hover:bg-slate-50 transition">
                                  <td className="py-2 px-3 font-mono font-bold text-slate-900 text-center whitespace-nowrap border-r border-slate-200">
                                    {sk.no_draft}
                                  </td>
                                  <td className="py-2 px-3 text-center border-r border-slate-200">
                                    <span className="font-bold text-slate-900">
                                      {sk.nama_bagian_pengirim || '-'}
                                    </span>
                                    <span className="text-slate-400 mx-1">&rarr;</span>
                                    <span className="font-semibold text-purple-700">
                                      {sk.nama_bagian_tujuan || '-'}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-slate-700 border-r border-slate-200">
                                    {sk.perihal}
                                  </td>
                                  <td className="py-2 px-3 text-center border-r border-slate-200">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                                      {sk.status_persetujuan.replace(/_/g, ' ')}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-center whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => onLihatSuratKeluar(sk)}
                                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Lihat</span>
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* NAVIGASI RINGKAS: TOMBOL SEBELUMNYA & SELANJUTNYA */}
                    {totalItemAktif > 0 && (
                      <div className="flex items-center justify-between pt-1 text-xs text-slate-600">
                        <span>
                          Menampilkan{' '}
                          <strong className="text-slate-900">
                            {idxAwal + 1} – {Math.min(idxAkhir, totalItemAktif)}
                          </strong>{' '}
                          dari <strong className="text-slate-900">{totalItemAktif}</strong> berkas
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={halKartuAman <= 1}
                            onClick={() => setHalamanKartuStatistik((p) => Math.max(1, p - 1))}
                            className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                          >
                            &larr; Sebelumnya
                          </button>
                          <button
                            type="button"
                            disabled={halKartuAman >= totalHalKartu}
                            onClick={() =>
                              setHalamanKartuStatistik((p) => Math.min(totalHalKartu, p + 1))
                            }
                            className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                          >
                            Selanjutnya &rarr;
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* TAB SWITCHER: GRAFIK VISUALISASI VS TABEL RINCIAN DATA */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setTabTampilanRekap('grafik')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${tabTampilanRekap === 'grafik'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Grafik Visualisasi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTabTampilanRekap('tabel');
                      setHalamanTabelRekap(1);
                    }}
                    className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${tabTampilanRekap === 'tabel'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <span>Tabel Rincian Data</span>
                    <span className="px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded-full text-[10px]">
                      {dataRekap.length}
                    </span>
                  </button>
                </div>

                {tabTampilanRekap === 'grafik' && (
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-blue-700">
                      <span className="w-3 h-3 rounded-xs bg-blue-500 inline-block"></span> Surat Masuk
                    </span>
                    <span className="flex items-center gap-1.5 text-purple-700">
                      <span className="w-3 h-3 rounded-xs bg-purple-500 inline-block"></span> Surat Keluar
                    </span>
                    <span className="flex items-center gap-1.5 text-emerald-700">
                      <span className="w-3 h-3 rounded-xs bg-emerald-500 inline-block"></span> Disposisi
                    </span>
                  </div>
                )}
              </div>

              {/* TAB 1: VISUALISASI GRAFIK BATANG */}
              {tabTampilanRekap === 'grafik' && (
                <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200">
                  <div className="mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {jenisRekap === 'mingguan'
                        ? `Visualisasi Aktivitas Per Minggu (${NAMA_BULAN[bulanRekap]} ${tahunRekap})`
                        : jenisRekap === 'bulanan'
                          ? `Visualisasi Aktivitas Per Bulan (${tahunRekap})`
                          : `Visualisasi Perbandingan Aktivitas Per 5 Tahun (${tahunAwalBlok}–${tahunAkhirBlok})`}
                    </span>
                  </div>

                  {/* Bar Chart Container */}
                  <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 px-2 border-b border-slate-300">
                    {dataRekap.map((item, idx) => {
                      const pctMasuk = (item.masuk / maxVal) * 100;
                      const pctKeluar = (item.keluar / maxVal) * 100;
                      const pctDisposisi = (item.disposisi / maxVal) * 100;

                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                          <div className="w-full flex items-end justify-center gap-1 sm:gap-2 h-full">
                            <div
                              style={{ height: `${pctMasuk}%` }}
                              className="w-2.5 sm:w-4 bg-blue-500 rounded-t-xs hover:bg-blue-600 transition"
                              title={`${item.label} — Surat Masuk: ${item.masuk}`}
                            />
                            <div
                              style={{ height: `${pctKeluar}%` }}
                              className="w-2.5 sm:w-4 bg-purple-500 rounded-t-xs hover:bg-purple-600 transition"
                              title={`${item.label} — Surat Keluar: ${item.keluar}`}
                            />
                            <div
                              style={{ height: `${pctDisposisi}%` }}
                              className="w-2.5 sm:w-4 bg-emerald-500 rounded-t-xs hover:bg-emerald-600 transition"
                              title={`${item.label} — Disposisi: ${item.disposisi}`}
                            />
                          </div>
                          <span className="text-[10px] text-slate-600 font-mono font-semibold mt-2 truncate w-full text-center">
                            {item.shortLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: TABEL RINCIAN DATA + PAGINATION SEBELUMNYA & SELANJUTNYA */}
              {tabTampilanRekap === 'tabel' && (
                <div className="space-y-3">
                  <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-100">
                        <tr className="bg-slate-100 text-slate-700 uppercase tracking-wider font-bold border-b border-slate-200">
                          <th className="py-2.5 px-3 border-r border-slate-200">{labelKolomPeriode}</th>
                          <th className="py-2.5 px-3 text-center border-r border-slate-200">Surat Masuk</th>
                          <th className="py-2.5 px-3 text-center border-r border-slate-200">Surat Keluar</th>
                          <th className="py-2.5 px-3 text-center border-r border-slate-200">Disposisi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {dataRekapPaginated.map((row, i) => (
                          <tr key={startIndex + i} className="hover:bg-slate-50 transition">
                            <td className="py-2.5 px-3 font-semibold text-slate-900 border-r border-slate-200">
                              {row.label}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono border-r border-slate-200">
                              {row.masuk}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono border-r border-slate-200">
                              {row.keluar}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono border-r border-slate-200">
                              {row.disposisi}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tombol Pagination Sebelumnya & Selanjutnya */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 px-1 text-xs text-slate-600">
                    <span>
                      Menampilkan{' '}
                      <strong className="text-slate-900">
                        {dataRekap.length === 0 ? 0 : startIndex + 1}–{Math.min(endIndex, dataRekap.length)}
                      </strong>{' '}
                      dari <strong className="text-slate-900">{dataRekap.length}</strong> periode
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={halamanAman <= 1}
                        onClick={() => setHalamanTabelRekap((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        Sebelumnya
                      </button>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-800">
                        Halaman {halamanAman} / {totalHalaman}
                      </span>
                      <button
                        type="button"
                        disabled={halamanAman >= totalHalaman}
                        onClick={() => setHalamanTabelRekap((p) => Math.min(totalHalaman, p + 1))}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        Selanjutnya
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* MODAL KEMBALIKAN BERKAS KE LOKET */}
      {
        modalKembalikanOpen && targetSuratKembalikan && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-start justify-between pb-2 border-b border-slate-100">
                <div className="flex items-start gap-3">
                  <div className="p-3 bg-red-100 text-red-600 rounded-xl">
                    <RotateCcw className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Kembalikan Berkas Surat ke Loket Pelayanan
                    </h3>
                    <p className="text-xs text-slate-500">
                      Surat akan berstatus <strong>DIKEMBALIKAN_KE_LOKET</strong> untuk diperbaiki fisik/scan PDF-nya.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalKembalikanOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <p><strong>No. Agenda:</strong> {targetSuratKembalikan.no_agenda}</p>
                <p><strong>Pengirim:</strong> {targetSuratKembalikan.asal_surat}</p>
                <p><strong>Perihal:</strong> {targetSuratKembalikan.perihal}</p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Alasan Pengembalian Berkas (Wajib):
                </label>
                <textarea
                  rows={3}
                  required
                  value={alasanKembalikan}
                  onChange={(e) => setAlasanKembalikan(e.target.value)}
                  placeholder="Contoh: Lampiran halaman 3 buram / scan terpotong / stempel tanda tangan tidak jelas..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalKembalikanOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmKembalikan}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  Konfirmasi Kembalikan
                </button>
              </div>
            </div>
          </div>
        )
      }
      {
        activeMenu === 'arsip' && (
          <ArsipSurat onLihatSurat={onLihatSurat}
            onLihatSuratKeluar={onLihatSuratKeluar}
          />
        )
      }
      {/* SLIDE-OVER DRAWER TRACKING PERJALANAN SURAT */}
      {trackingSurat &&
        createPortal(
          (() => {
            const currentStep = getTrackingStepIndex(trackingSurat.status_surat);
            const isArsip = trackingSurat.status_surat === 'ARSIP';

            // Ambil URL file/foto laporan pengerjaan dari bidang (menyesuaikan field backend Anda)
            const lampiranLaporan =
              trackingSurat.file_laporan ||
              trackingSurat.laporan_pengerjaan ||
              trackingSurat.bukti_tindak_lanjut ||
              trackingSurat.foto_laporan ||
              null;

            const catatanBidang =
              trackingSurat.catatan_tindak_lanjut ||
              trackingSurat.keterangan_selesai ||
              trackingSurat.laporan_keterangan ||
              null;

            const isImageFile =
              typeof lampiranLaporan === 'string' &&
              /\.(jpg|jpeg|png|webp|gif)$/i.test(lampiranLaporan);

            const steps = [
              {
                step: 1,
                title: 'Diterima & Diinput Loket',
                desc: `Diregistrasi oleh ${trackingSurat.nama_petugas_loket || 'Petugas Loket'}`,
                time: formatWaktuInput(trackingSurat.tgl_input),
              },
              {
                step: 2,
                title: 'Verifikasi Sekretariat',
                desc: 'Berkas fisik & scan PDF telah diverifikasi kelengkapannya',
                time: currentStep >= 2 ? 'Terverifikasi' : 'Menunggu',
              },
              {
                step: 3,
                title: 'Disposisi Kepala Badan',
                desc: trackingSurat.isi_disposisi
                  ? `Disposisi: "${trackingSurat.isi_disposisi}"`
                  : 'Telah ditelaah dan didisposisikan pimpinan',
                time: currentStep >= 3 ? 'Selesai Disposisi' : 'Menunggu',
              },
              {
                step: 4,
                title: 'Diteruskan ke Bidang Tujuan',
                desc: `Diteruskan ke ${trackingSurat.disposisi?.nama_bagian_tujuan || 'Bidang Terkait'}`,
                time: currentStep >= 4 ? 'Diterima Bidang' : 'Menunggu',
              },
              {
                step: 5,
                title: 'Dikerjakan Bidang',
                desc: 'Tindak lanjut lapangan / administrasi beserta bukti laporan',
                time: currentStep >= 5 ? 'Laporan Terlampir' : 'Dalam Proses',
                hasReport: true,
              },
              {
                step: 6,
                title: 'Selesai & Diarsipkan',
                desc: 'Seluruh proses tuntas dan berkas tersimpan di Arsip Digital',
                time: isArsip ? 'Tersimpan di Arsip' : 'Belum Diarsipkan',
              },
            ];

            return (
              <div className="fixed inset-0 z-[999] flex justify-end bg-slate-950/45 backdrop-blur-[2px] transition-opacity">
                {/* Klik area luar untuk menutup */}
                <div className="flex-1" onClick={() => setTrackingSurat(null)} />

                {/* Panel Tracking Kanan */}
                <div className="w-full max-w-md bg-slate-50 h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden">
                  {/* Header Gelap Elegan */}
                  <div className="bg-slate-900 text-white px-6 py-5 relative overflow-hidden shrink-0">
                    <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-emerald-500/15 blur-2xl" />

                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                            Tracking Status Pengerjaan
                          </span>
                        </div>
                        <h3 className="text-lg font-black font-mono tracking-tight text-white mt-1">
                          {trackingSurat.no_agenda}
                        </h3>
                        <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                          {trackingSurat.asal_surat} — {trackingSurat.perihal}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTrackingSurat(null)}
                        className="p-2 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm active:scale-95 transition cursor-pointer shrink-0"
                        title="Tutup tracking"
                      >
                        <X className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  {/* Daftar Checklist Timeline */}
                  <div className="flex-1 overflow-y-auto p-6">
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
                      <div className="space-y-0">
                        {steps.map((item, idx) => {
                          const isCompleted = currentStep >= item.step;
                          const isCurrent = currentStep === item.step && !isArsip;
                          const isLast = idx === steps.length - 1;

                          return (
                            <div key={item.step} className="relative flex gap-3.5">
                              {/* Garis Vertikal Penghubung */}
                              {!isLast && (
                                <div
                                  className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${currentStep > item.step ? 'bg-emerald-500' : 'bg-slate-200'
                                    }`}
                                />
                              )}

                              {/* Lingkaran Indikator Checklist */}
                              <div className="relative z-10 shrink-0 mt-0.5">
                                {isCompleted ? (
                                  <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs ring-4 ring-emerald-50">
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </div>
                                ) : isCurrent ? (
                                  <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs ring-4 ring-amber-50">
                                    <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
                                  </div>
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-slate-100 border-2 border-slate-300 text-slate-400 flex items-center justify-center text-[10px] font-bold">
                                    {item.step}
                                  </div>
                                )}
                              </div>

                              {/* Konten Tahapan */}
                              <div className={`flex-1 ${isLast ? 'pb-1' : 'pb-6'}`}>
                                <div className="flex items-start justify-between gap-2">
                                  <h4
                                    className={`text-xs font-bold leading-snug ${isCompleted
                                      ? 'text-slate-900'
                                      : isCurrent
                                        ? 'text-amber-700'
                                        : 'text-slate-400'
                                      }`}
                                  >
                                    {item.title}
                                  </h4>
                                  <span
                                    className={`text-[10px] font-semibold shrink-0 px-2 py-0.5 rounded-md ${isCompleted
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : isCurrent
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-slate-100 text-slate-400'
                                      }`}
                                  >
                                    {item.time}
                                  </span>
                                </div>

                                <p
                                  className={`text-[11px] mt-1 leading-relaxed ${isCompleted || isCurrent ? 'text-slate-600' : 'text-slate-400'
                                    }`}
                                >
                                  {item.desc}
                                </p>

                                {/* KARTU BUKTI LAPORAN PENGERJAAN BIDANG (TAHAP 5) */}
                                {item.hasReport && isCompleted && (
                                  <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                      Bukti Laporan Pengerjaan Bidang
                                    </span>

                                    {catatanBidang && (
                                      <p className="text-[11px] text-slate-700 italic bg-white p-2 rounded-lg border border-slate-100">
                                        "{catatanBidang}"
                                      </p>
                                    )}

                                    {lampiranLaporan ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewLampiranUrl(
                                            lampiranLaporan.startsWith('http')
                                              ? lampiranLaporan
                                              : `http://localhost:5001/${lampiranLaporan.replace(/^\/+/, '')}`
                                          )
                                        }
                                        className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 transition group cursor-pointer"
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                            {isImageFile ? (
                                              <ImageIcon className="w-4 h-4" />
                                            ) : (
                                              <FileText className="w-4 h-4" />
                                            )}
                                          </div>
                                          <div className="min-w-0">
                                            <p className="text-[11px] font-bold text-slate-800 truncate group-hover:text-emerald-700">
                                              {isImageFile
                                                ? 'Foto Dokumentasi Pengerjaan'
                                                : 'File Laporan Pengerjaan'}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                              Klik untuk melihat / unduh lampiran
                                            </p>
                                          </div>
                                        </div>
                                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                                      </button>
                                    ) : (
                                      <p className="text-[11px] text-slate-400 italic">
                                        Tidak ada file/foto laporan yang dilampirkan.
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Footer Aksi */}
                  <div className="bg-white px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const target = trackingSurat;
                        setTrackingSurat(null);
                        onLihatSurat(target);
                      }}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Lihat Berkas Surat Asli</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTrackingSurat(null)}
                      className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}
      {previewLampiranUrl &&
        createPortal(
          <div
            onClick={() => setPreviewLampiranUrl(null)}
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header Modal Pratinjau */}
              <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide">
                  Pratinjau Laporan Tindak Lanjut Bidang
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewLampiranUrl(null)}
                  className="p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Area Tampilan Foto atau PDF */}
              <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-4">
                {previewLampiranUrl.toLowerCase().endsWith('.pdf') ? (
                  <iframe
                    src={previewLampiranUrl}
                    title="Pratinjau PDF Laporan"
                    className="w-full h-[75vh] rounded-xl border border-slate-300 bg-white"
                  />
                ) : (
                  <img
                    src={previewLampiranUrl}
                    alt="Bukti Laporan Bidang"
                    className="max-h-[75vh] w-auto object-contain rounded-xl shadow-md"
                  />
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* SLIDE-OVER DRAWER TRACKING STATUS NASKAH DINAS INTERNAL */}
      {trackingNaskahInternal &&
        createPortal(
          (() => {
            const statusSk = String(trackingNaskahInternal.status_persetujuan);
            const isDiterima =
              statusSk === 'DITERIMA_BAGIAN_TUJUAN' || statusSk === 'DIARSIPKAN';
            const isArsip = statusSk === 'DIARSIPKAN';
            const currentStep = isArsip ? 5 : isDiterima ? 4 : 3;

            const steps = [
              {
                step: 1,
                title: 'Konsep Dibuat Bidang Pengirim',
                time: trackingNaskahInternal.tgl_dibuat
                  ? formatWaktuInput(trackingNaskahInternal.tgl_dibuat)
                  : 'Selesai Dibuat',
                desc: `Disusun oleh Bagian ${trackingNaskahInternal.nama_bagian_pengirim}`,
              },
              {
                step: 2,
                title: 'Persetujuan Kepala Badan',
                time: 'Disetujui',
                desc: 'Naskah dinas internal telah ditelaah dan disetujui Kepala Badan',
              },
              {
                step: 3,
                title: 'Diteruskan Sekretariat ke Bidang Tujuan',
                time: 'Diteruskan',
                desc: `Diteruskan ke Bagian ${trackingNaskahInternal.nama_bagian_tujuan}`,
              },
              {
                step: 4,
                title: 'Diterima & Ditindaklanjuti Bidang Tujuan',
                time: isDiterima ? 'Diterima Bidang' : 'Dalam Proses',
                desc: `Konfirmasi penerimaan & tindak lanjut oleh Bagian ${trackingNaskahInternal.nama_bagian_tujuan}`,
              },
              {
                step: 5,
                title: 'Selesai & Diarsipkan',
                time: isArsip ? 'Sudah Diarsipkan' : 'Belum Diarsipkan',
                desc: 'Seluruh proses tuntas dan berkas tersimpan di Arsip Digital',
              },
            ];

            return (
              <div className="fixed inset-0 z-[999] flex justify-end bg-slate-950/45 backdrop-blur-[2px] transition-opacity">
                <div className="flex-1" onClick={() => setTrackingNaskahInternal(null)} />

                <div className="w-full max-w-md bg-slate-50 h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden">
                  {/* Header Drawer */}
                  <div className="bg-slate-900 text-white px-6 py-5 flex items-start justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Tracking Status Pengerjaan</span>
                      </div>
                      <h3 className="text-lg font-mono font-black tracking-tight mt-1 truncate">
                        {trackingNaskahInternal.no_draft}
                      </h3>
                      <p className="text-xs text-slate-300 truncate mt-0.5">
                        {trackingNaskahInternal.nama_bagian_pengirim} — {trackingNaskahInternal.perihal}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setTrackingNaskahInternal(null)}
                      className="p-2 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm active:scale-95 transition cursor-pointer shrink-0"
                      title="Tutup panel"
                    >
                      <X className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>

                  {/* Daftar Checklist Timeline */}
                  <div className="flex-1 overflow-y-auto p-6">
                    <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
                      <div className="space-y-0">
                        {steps.map((item, idx) => {
                          const isCompleted = currentStep >= item.step;
                          const isCurrent = currentStep === item.step && !isArsip;
                          const isLast = idx === steps.length - 1;

                          return (
                            <div key={item.step} className="relative flex gap-3.5">
                              {!isLast && (
                                <div
                                  className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${currentStep > item.step ? 'bg-emerald-500' : 'bg-slate-200'
                                    }`}
                                />
                              )}

                              <div className="relative z-10 shrink-0 mt-0.5">
                                {isCompleted ? (
                                  <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs ring-4 ring-emerald-50">
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </div>
                                ) : isCurrent ? (
                                  <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs ring-4 ring-amber-50">
                                    <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
                                  </div>
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-slate-100 border-2 border-slate-300 text-slate-400 flex items-center justify-center text-[10px] font-bold">
                                    {item.step}
                                  </div>
                                )}
                              </div>

                              <div className={`flex-1 ${isLast ? 'pb-1' : 'pb-6'}`}>
                                <div className="flex items-start justify-between gap-2">
                                  <h4
                                    className={`text-xs font-bold leading-snug ${isCompleted
                                      ? 'text-slate-900'
                                      : isCurrent
                                        ? 'text-amber-700'
                                        : 'text-slate-400'
                                      }`}
                                  >
                                    {item.title}
                                  </h4>
                                  <span
                                    className={`text-[10px] font-semibold shrink-0 px-2 py-0.5 rounded-md ${isCompleted
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : isCurrent
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-slate-100 text-slate-400'
                                      }`}
                                  >
                                    {item.time}
                                  </span>
                                </div>

                                <p
                                  className={`text-[11px] mt-1 leading-relaxed ${isCompleted || isCurrent ? 'text-slate-600' : 'text-slate-400'
                                    }`}
                                >
                                  {item.desc}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Footer Aksi */}
                  <div className="bg-white px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                    {onLihatSuratKeluar && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = trackingNaskahInternal;
                          setTrackingNaskahInternal(null);
                          onLihatSuratKeluar(target);
                        }}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Lihat Berkas Naskah Asli</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setTrackingNaskahInternal(null)}
                      className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </div >

  );
};