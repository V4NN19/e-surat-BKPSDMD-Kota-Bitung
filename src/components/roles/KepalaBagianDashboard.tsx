/**
- @file KepalaBagianDashboard.tsx
- @description Dashboard Kepala Bagian / Bidang BKPSDMD Kota Bitung
- Menangani pengerjaan disposisi dan pembuatan konsep surat keluar internal dengan versioning
 */

import React, { useState } from 'react';
import { usePersuratan } from '../../context/PersuratanContext';
import { TemplateSuratInternal } from '../../components/roles/TemplateSuratInternal';
import { SuratMasuk, SuratKeluar, SifatSurat, SuratKeluarVersiFile } from '../../types';
import { createPortal } from 'react-dom';
import {
  CheckCircle,
  RotateCcw,
  Send,
  Eye,
  AlertTriangle,
  FileText,
  X,
  Calendar,
  Clock,
  ChevronRight,
  Tag,
  UserCheck,
  Building2,
  UploadCloud,
  FileCheck2,
  Upload,
} from 'lucide-react';

interface KepalaBagianDashboardProps {
  onLihatSuratMasuk: (surat: SuratMasuk) => void;
  onLihatSuratKeluar: (surat: SuratKeluar, versi?: SuratKeluarVersiFile) => void;
  activeMenu?: string;
  onSelectMenu?: (menu: string) => void;
  arsipkanSurat: (surat: SuratMasuk, versi?: SuratKeluarVersiFile) => void;
}

export const KepalaBagianDashboard: React.FC<KepalaBagianDashboardProps> = ({
  onLihatSuratMasuk,
  onLihatSuratKeluar,
  activeMenu,
  onSelectMenu,
}) => {
  const {
    currentUser,
    bagianList,
    suratMasukList,
    suratKeluarList,
    updateStatusPengerjaan,
    kembalikanKeSekretariat,
    buatSuratKeluar,
    revisiKonsepSuratKeluar,
    tandaiNaskahDiterima,
  } = usePersuratan();

  const [activeBagianId, setActiveBagianId] = useState<number>(
    currentUser?.id_bagian || 3
  );

  const activeBagian = bagianList.find((b) => b.id === Number(activeBagianId));

  const [activeTab, setActiveTab] = useState<'masuk_bagian' | 'input_keluar' | 'daftar_keluar'>('masuk_bagian');

  const [statusFilterMasuk, setStatusFilterMasuk] = useState<
    'SEMUA' | 'DITERUSKAN_KE_BAGIAN' | 'SEDANG_DIPROSES' | 'SELESAI' | 'DIKEMBALIKAN_KE_SEKRETARIAT'
  >('SEMUA');

  // Modal Kembalikan ke Sekretariat (salah sasaran)
  const [modalKembalikanOpen, setModalKembalikanOpen] = useState(false);
  const [targetSuratKembalikan, setTargetSuratKembalikan] = useState<SuratMasuk | null>(null);
  const [alasanSalahSasaran, setAlasanSalahSasaran] = useState('');

  // Mode Revisi Konsep Surat Keluar (Kembali ke Form Buat Konsep)
  const [revisiTargetSurat, setRevisiTargetSurat] = useState<SuratKeluar | null>(null);
  const [catatanPerbaikan, setCatatanPerbaikan] = useState('');

  const [tabMasukBagian, setTabMasukBagian] = useState<'surat_masuk' | 'surat_masuk_internal'>('surat_masuk');
  const [pageMasukBagian, setPageMasukBagian] = useState<number>(1);
  const [pageInternalBagian, setPageInternalBagian] = useState<number>(1);
  const ITEMS_PER_PAGE_BAGIAN = 8;

  const [detailDrawerSurat, setDetailDrawerSurat] = useState<any | null>(null);

  const formatTanggalDrawer = (val?: string) => {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val).slice(0, 10);
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatWaktuDrawer = (val?: string) => {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    const tgl = d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const jam = d
      .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      .replace('.', ':');
    return `${tgl} • ${jam} WITA`;
  };

  // State Form Input Konsep Surat Keluar
  const generateNomorDraft = () => {
    const kode = activeBagian?.kode_bagian || 'MUTASI';
    const tahun = new Date().getFullYear();
    const urut = String(suratKeluarList.length + 1).padStart(3, '0');
    return `ND/BKPSDMD-${kode}/${tahun}/${urut}`;
  };

  const [noDraft, setNoDraft] = useState<string>(() => generateNomorDraft());
  const [jenisNaskah, setJenisNaskah] = useState<'Nota Dinas' | 'Surat Edaran Internal' | 'Memo' | 'Surat Tugas'>('Nota Dinas');
  const [lampiran, setLampiran] = useState('1 (Satu) Berkas');
  const [perihalKeluar, setPerihalKeluar] = useState('');
  const [idBagianTujuan, setIdBagianTujuan] = useState<number | ''>('');
  const [isiRingkas, setIsiRingkas] = useState('');
  const [showPreviewTemplate, setShowPreviewTemplate] = useState(false);
  const [fileDraftName, setFileDraftName] = useState('');
  const [fileDraftUrl, setFileDraftUrl] = useState('');
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [sifatSurat, setSifatSurat] = useState<string>('');

  // Filter Surat Masuk untuk Bagian ini
  const suratMasukBagian = suratMasukList.filter(
    (s) =>
      s.disposisi &&
      s.disposisi.id_bagian_tujuan === Number(activeBagianId) &&
      (s.status_surat === 'DITERUSKAN_KE_BAGIAN' ||
        s.status_surat === 'SEDANG_DIPROSES' ||
        s.status_surat === 'SELESAI' ||
        s.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT')
  );

  const [laporanModalSurat, setLaporanModalSurat] = useState<any | null>(null);
  const [catatanLaporan, setCatatanLaporan] = useState('');
  const [fileLaporan, setFileLaporan] = useState<File | null>(null);
  const [isSubmittingLaporan, setIsSubmittingLaporan] = useState(false);

  const handleSubmitLaporanBidang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!laporanModalSurat) return;
    if (!fileLaporan && !catatanLaporan.trim()) {
      alert('Harap lampirkan foto/file laporan atau isi catatan pengerjaan.');
      return;
    }

    try {
      setIsSubmittingLaporan(true);
      const formData = new FormData();
      formData.append('catatan_tindak_lanjut', catatanLaporan);
      if (fileLaporan) {
        formData.append('file_laporan', fileLaporan);
      }

      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:5001/api/surat_masuk/${laporanModalSurat.id}/laporan-bidang`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) throw new Error('Gagal mengirim laporan.');
      alert('Laporan pengerjaan berhasil dikirim ke Sekretariat!');
      setLaporanModalSurat(null);
      setCatatanLaporan('');
      setFileLaporan(null);
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan saat mengunggah laporan.');
    } finally {
      setIsSubmittingLaporan(false);
    }
  };

  const countMenunggu = suratMasukBagian.filter((s) => s.status_surat === 'DITERUSKAN_KE_BAGIAN').length;
  const countSedangDiproses = suratMasukBagian.filter((s) => s.status_surat === 'SEDANG_DIPROSES').length;
  const countSelesai = suratMasukBagian.filter((s) => s.status_surat === 'SELESAI').length;
  const countKembalikan = suratMasukBagian.filter((s) => s.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT').length;

  React.useEffect(() => {
    if (!activeMenu) return;
    if (activeMenu === 'input_keluar') {
      setActiveTab('input_keluar');
    } else if (activeMenu === 'daftar_keluar') {
      setActiveTab('daftar_keluar');
    } else if (activeMenu === 'masuk_bagian') {
      setActiveTab('masuk_bagian');
    }
  }, [activeMenu]);

  const filteredSuratMasukBagian = suratMasukBagian.filter((s) => {
    if (statusFilterMasuk === 'SEMUA') return true;
    return s.status_surat === statusFilterMasuk;
  });

  const suratKeluarBagian = suratKeluarList.filter(
    (sk) => sk.id_bagian_pengirim === Number(activeBagianId)
  );

  const suratKeluarMasukBagian = suratKeluarList.filter(
    (sk) =>
      Number(sk.id_bagian_tujuan) === Number(activeBagianId) &&
      (sk.status_persetujuan === 'DITERUSKAN_KE_BAGIAN_TUJUAN' ||
        sk.status_persetujuan === 'DITERIMA_BAGIAN_TUJUAN')
  );

  const handleOpenKembalikan = (surat: SuratMasuk) => {
    setTargetSuratKembalikan(surat);
    setAlasanSalahSasaran('');
    setModalKembalikanOpen(true);
  };

  const handleConfirmKembalikan = () => {
    if (!targetSuratKembalikan) return;
    if (!alasanSalahSasaran.trim()) {
      alert('Mohon cantumkan alasan mengapa surat ini bukan tupoksi bagian Anda.');
      return;
    }
    kembalikanKeSekretariat(targetSuratKembalikan.id, alasanSalahSasaran.trim());
    setModalKembalikanOpen(false);
    alert(`Surat ${targetSuratKembalikan.no_agenda} berhasil dikembalikan ke Sekretariat untuk disposisi ulang.`);
  };

  // Buka Form Buat Konsep dalam Mode Revisi dengan Data Lama Terisi Otomatis
  const handleOpenRevisiKonsep = (surat: SuratKeluar) => {
    setRevisiTargetSurat(surat);
    setNoDraft(surat.no_draft || '');
    setJenisNaskah((surat.jenis_naskah as any) || 'Nota Dinas');
    setLampiran(surat.lampiran || '-');
    setPerihalKeluar(surat.perihal || '');
    setIdBagianTujuan(Number(surat.id_bagian_tujuan) || '');
    setIsiRingkas(surat.isi_ringkas || '');
    setSifatSurat(surat.sifat || 'Biasa');
    setCatatanPerbaikan('');
    setFormSuccess(null);

    setActiveTab('input_keluar');
    onSelectMenu?.('input_keluar');
  };

  const handleBatalRevisiKonsep = () => {
    setRevisiTargetSurat(null);
    setNoDraft(generateNomorDraft());
    setJenisNaskah('Nota Dinas');
    setLampiran('1 (Satu) Berkas');
    setPerihalKeluar('');
    setIdBagianTujuan('');
    setIsiRingkas('');
    setSifatSurat('');
    setCatatanPerbaikan('');
  };

  // Submit Form Konsep Baru ATAU Ajukan Ulang Revisi Konsep
  const handleSubmitKonsepKeluar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noDraft.trim() || !perihalKeluar.trim() || !isiRingkas.trim()) {
      alert('Mohon lengkapi semua kolom konsep naskah dinas.');
      return;
    }
    if (!sifatSurat) {
      alert('Harap pilih Sifat Dokumen Surat terlebih dahulu!');
      return;
    }
    if (!idBagianTujuan) {
      alert('Harap pilih tujuan surat!');
      return;
    }

    if (revisiTargetSurat) {
      if (!catatanPerbaikan.trim()) {
        alert('Mohon isi catatan poin perbaikan yang telah dilakukan sebelum mengajukan ulang.');
        return;
      }

      const sukses = await revisiKonsepSuratKeluar(revisiTargetSurat.id, {
        no_draft: noDraft.trim(),
        jenis_naskah: jenisNaskah,
        sifat: sifatSurat as SifatSurat,
        lampiran,
        perihal: perihalKeluar.trim(),
        id_bagian_tujuan: Number(idBagianTujuan),
        isi_ringkas: isiRingkas.trim(),
        catatan_perbaikan: catatanPerbaikan.trim(),
      });

      if (!sukses) return;

      const draftSelesai = noDraft;
      handleBatalRevisiKonsep();
      setFormSuccess(
        `Revisi konsep naskah ${draftSelesai} berhasil diperbarui dan diajukan ulang ke Kepala Badan!`
      );
      setTimeout(() => setFormSuccess(null), 6000);
      return;
    }

    const namaFileOtomatis =
      fileDraftName || `${noDraft.trim().replace(/[^a-zA-Z0-9]/g, '_')}_v1.pdf`;

    const hasil = await buatSuratKeluar({
      no_draft: noDraft.trim(),
      jenis_naskah: jenisNaskah,
      sifat: sifatSurat as SifatSurat,
      lampiran,
      perihal: perihalKeluar.trim(),
      id_bagian_tujuan: Number(idBagianTujuan),
      isi_ringkas: isiRingkas.trim(),
      file_name: namaFileOtomatis,
      file_url: fileDraftUrl || '',
    });

    if (!hasil) return;

    setFormSuccess(
      `Konsep naskah ${noDraft} (Versi 1) berhasil diajukan ke Kepala Badan untuk diverifikasi.`
    );
    setNoDraft(generateNomorDraft());
    setPerihalKeluar('');
    setIsiRingkas('');
    setSifatSurat('');
    setFileDraftName('');
    setFileDraftUrl('');
    setShowPreviewTemplate(false);
    setTimeout(() => setFormSuccess(null), 6000);
  };
  return (
    <div className="space-y-6">
      {/* Subheader & Bagian Switcher — Hanya tampil di menu Surat Masuk */}
      {activeTab === 'masuk_bagian' && (
        <div className="rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[30px] font-extrabold text-slate-900 tracking-tight">
                  DASHBOARD KEPALA BAGIAN
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-bold">
                  {activeBagian?.kode_bagian}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                <strong>{activeBagian?.nama_bagian}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 1. TAB SURAT MASUK BAGIAN (1 CARD DENGAN 2 TAB: SURAT MASUK & SURAT MASUK INTERNAL) */}
      {activeTab === 'masuk_bagian' && (() => {
        // Pagination Tab 1: Surat Masuk (Disposisi)
        const totalPagesMasukBagian = Math.max(
          1,
          Math.ceil(filteredSuratMasukBagian.length / ITEMS_PER_PAGE_BAGIAN)
        );
        const currentPageMasukBagian = Math.min(pageMasukBagian, totalPagesMasukBagian);
        const paginatedSuratMasukBagian = filteredSuratMasukBagian.slice(
          (currentPageMasukBagian - 1) * ITEMS_PER_PAGE_BAGIAN,
          currentPageMasukBagian * ITEMS_PER_PAGE_BAGIAN
        );

        // Pagination Tab 2: Surat Masuk Internal
        const totalPagesInternalBagian = Math.max(
          1,
          Math.ceil(suratKeluarMasukBagian.length / ITEMS_PER_PAGE_BAGIAN)
        );
        const currentPageInternalBagian = Math.min(pageInternalBagian, totalPagesInternalBagian);
        const paginatedSuratKeluarMasukBagian = suratKeluarMasukBagian.slice(
          (currentPageInternalBagian - 1) * ITEMS_PER_PAGE_BAGIAN,
          currentPageInternalBagian * ITEMS_PER_PAGE_BAGIAN
        );

        return (
          <div className="space-y-4">
            {/* Switcher 2 Tab Utama: Surat Masuk & Surat Masuk Internal */}
            <div className="inline-flex flex-wrap items-center bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1">
              <button
                type="button"
                onClick={() => setTabMasukBagian('surat_masuk')}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabMasukBagian === 'surat_masuk'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Surat Masuk</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabMasukBagian === 'surat_masuk'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-200 text-slate-700'
                    }`}
                >
                  {filteredSuratMasukBagian.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTabMasukBagian('surat_masuk_internal')}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${tabMasukBagian === 'surat_masuk_internal'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Surat Masuk Internal</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${tabMasukBagian === 'surat_masuk_internal'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-200 text-slate-700'
                    }`}
                >
                  {suratKeluarMasukBagian.length}
                </span>
              </button>
            </div>

            {/* 1 CARD TABEL TERPADU BERDASARKAN TAB AKTIF */}
            {tabMasukBagian === 'surat_masuk' ? (
              <div className="bg-white p-3 sm:p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Daftar Disposisi Masuk ke {activeBagian?.nama_bagian}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Perbarui status pengerjaan, simpan ke arsip sebagai proses akhir, atau kembalikan jika keliru sasaran.
                    </p>
                  </div>
                </div>

                {/* Filter Status Persuratan di dalam Daftar Surat */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold no-scrollbar">
                  <button
                    onClick={() => {
                      setStatusFilterMasuk('SEMUA');
                      setPageMasukBagian(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${statusFilterMasuk === 'SEMUA'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-xs font-bold'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                  >
                    <span>Semua</span>
                    {countMenunggu + countSedangDiproses > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilterMasuk === 'SEMUA'
                          ? 'bg-purple-700 text-white'
                          : 'bg-slate-200 text-slate-700'
                          }`}
                      >
                        {countMenunggu + countSedangDiproses}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setStatusFilterMasuk('DITERUSKAN_KE_BAGIAN');
                      setPageMasukBagian(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${statusFilterMasuk === 'DITERUSKAN_KE_BAGIAN'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs font-bold'
                      : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                      }`}
                  >
                    <span>Menunggu Tindak Lanjut</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilterMasuk === 'DITERUSKAN_KE_BAGIAN'
                        ? 'bg-blue-700 text-white'
                        : 'bg-blue-200 text-blue-800'
                        }`}
                    >
                      {countMenunggu}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setStatusFilterMasuk('SEDANG_DIPROSES');
                      setPageMasukBagian(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${statusFilterMasuk === 'SEDANG_DIPROSES'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs font-bold'
                      : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                      }`}
                  >
                    <span>Sedang Diproses</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilterMasuk === 'SEDANG_DIPROSES'
                        ? 'bg-amber-700 text-white'
                        : 'bg-amber-200 text-amber-800'
                        }`}
                    >
                      {countSedangDiproses}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setStatusFilterMasuk('SELESAI');
                      setPageMasukBagian(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${statusFilterMasuk === 'SELESAI'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs font-bold'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      }`}
                  >
                    <span>Selesai</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilterMasuk === 'SELESAI'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-emerald-200 text-emerald-800'
                        }`}
                    >
                      {countSelesai}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setStatusFilterMasuk('DIKEMBALIKAN_KE_SEKRETARIAT');
                      setPageMasukBagian(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg border transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${statusFilterMasuk === 'DIKEMBALIKAN_KE_SEKRETARIAT'
                      ? 'bg-red-600 text-white border-red-600 shadow-xs font-bold'
                      : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                      }`}
                  >
                    <span>Dikembalikan</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${statusFilterMasuk === 'DIKEMBALIKAN_KE_SEKRETARIAT'
                        ? 'bg-red-700 text-white'
                        : 'bg-red-200 text-red-800'
                        }`}
                    >
                      {countKembalikan}
                    </span>
                  </button>
                </div>

                <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                  <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                        <th className="py-3 px-3 text-center border-r border-l border-slate-200">No. Agenda</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Asal Surat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Instruksi Disposisi Kepala Badan</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Sifat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Status Pengerjaan</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Aksi Tindak Lanjut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginatedSuratMasukBagian.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-slate-400 border-r border-l border-slate-200">
                            Tidak ada surat masuk dengan filter ini untuk {activeBagian?.nama_bagian}.
                          </td>
                        </tr>
                      ) : (
                        paginatedSuratMasukBagian.map((surat) => (
                          <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3 px-3 font-mono font-bold text-slate-900 whitespace-nowrap border-r border-l border-slate-200 text-center">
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

                            <td className="py-3 px-3 max-w-sm border-r border-slate-200">
                              <div className="p-2 bg-emerald-50/80 rounded-lg border border-emerald-200 text-[11px] text-emerald-950 font-medium">
                                {surat.disposisi?.instruksi.map((ins, i) => (
                                  <p key={i}>✓ {ins}</p>
                                ))}
                                {surat.disposisi?.catatan_kepala && (
                                  <p className="mt-1 text-slate-700 italic border-t border-emerald-200/60 pt-1">
                                    Catatan: "{surat.disposisi.catatan_kepala}"
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3 border-r border-slate-200 text-center">
                              <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-slate-100 text-slate-700">
                                {surat.sifat}
                              </span>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap border-r border-slate-200 text-center">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${surat.status_surat === 'SELESAI'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : surat.status_surat === 'SEDANG_DIPROSES'
                                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                                    : surat.status_surat === 'ARSIP'
                                      ? 'bg-slate-100 text-slate-800 border-slate-400 font-extrabold'
                                      : surat.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT'
                                        ? 'bg-red-100 text-red-800 border-red-300'
                                        : 'bg-blue-100 text-blue-800 border-blue-300'
                                  }`}
                              >
                                {surat.status_surat.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap space-x-1.5 border-r border-slate-200 text-center">
                              <button
                                onClick={() => onLihatSuratMasuk(surat)}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-center cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 inline mr-1" />
                                <span>Lihat</span>
                              </button>

                              {/* Tombol Kembalikan ke Sekretariat jika salah sasaran */}
                              {surat.status_surat !== 'SELESAI' &&
                                surat.status_surat !== 'ARSIP' &&
                                surat.status_surat !== 'DIKEMBALIKAN_KE_SEKRETARIAT' && (
                                  <button
                                    onClick={() => handleOpenKembalikan(surat)}
                                    className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg font-semibold text-xs text-center cursor-pointer"
                                    title="Kembalikan jika materi surat bukan tupoksi bagian Anda"
                                  >
                                    Kembalikan
                                  </button>
                                )}

                              {/* Action update status pengerjaan */}
                              {surat.status_surat === 'DITERUSKAN_KE_BAGIAN' && (
                                <button
                                  onClick={() => updateStatusPengerjaan(surat.id, 'SEDANG_DIPROSES')}
                                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold cursor-pointer"
                                >
                                  Mulai Proses
                                </button>
                              )}

                              {surat.status_surat === 'SEDANG_DIPROSES' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLaporanModalSurat(surat);
                                    setCatatanLaporan('');
                                    setFileLaporan(null);
                                  }}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold shadow-xs inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>Selesaikan &amp; Upload Laporan</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Tab 1: Surat Masuk */}
                {filteredSuratMasukBagian.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 font-medium">
                      Menampilkan{' '}
                      <strong className="text-slate-800">
                        {(currentPageMasukBagian - 1) * ITEMS_PER_PAGE_BAGIAN + 1}
                      </strong>{' '}
                      –{' '}
                      <strong className="text-slate-800">
                        {Math.min(
                          currentPageMasukBagian * ITEMS_PER_PAGE_BAGIAN,
                          filteredSuratMasukBagian.length
                        )}
                      </strong>{' '}
                      dari <strong className="text-slate-800">{filteredSuratMasukBagian.length}</strong> surat
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPageMasukBagian((p) => Math.max(1, p - 1))}
                        disabled={currentPageMasukBagian === 1}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        ← Sebelumnya
                      </button>

                      {Array.from({ length: totalPagesMasukBagian }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setPageMasukBagian(pageNum)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageMasukBagian === pageNum
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setPageMasukBagian((p) => Math.min(totalPagesMasukBagian, p + 1))
                        }
                        disabled={currentPageMasukBagian === totalPagesMasukBagian}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        Selanjutnya →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* TAB 2: SURAT MASUK INTERNAL */
              <div className="bg-white p-3 sm:p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-indigo-950">
                      Naskah Dinas Internal Masuk ke {activeBagian?.nama_bagian}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Nota dinas, memo, atau surat internal dari bidang lain yang telah disetujui Kepala Badan dan diteruskan oleh Sekretariat.
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 bg-indigo-50 text-indigo-800 rounded-full border border-indigo-200 self-start sm:self-auto">
                    {suratKeluarMasukBagian.length} Naskah Diterima
                  </span>
                </div>

                <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                  <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                        <th className="py-3 px-3 text-center border-r border-l border-slate-200">No. Naskah / Draft</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Asal Surat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Isi Ringkas</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Sifat</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Status</th>
                        <th className="py-3 px-3 text-center border-r border-slate-200">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginatedSuratKeluarMasukBagian.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-slate-400 border-r border-l border-slate-200">
                            Belum ada naskah dinas internal dari bagian lain yang diteruskan ke {activeBagian?.nama_bagian}.
                          </td>
                        </tr>
                      ) : (
                        paginatedSuratKeluarMasukBagian.map((sk) => (
                          <tr key={`sk-masuk-${sk.id}`} className="hover:bg-indigo-50/40 transition">
                            <td className="py-3 px-3 font-mono font-bold text-slate-900 whitespace-nowrap border-r border-l border-slate-200 text-center">
                              <div>{sk.no_draft}</div>
                              <span className="mt-1 inline-block px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-100 text-indigo-800">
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
                                  })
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

                            <td className="py-3 px-3 max-w-sm border-r border-slate-200">
                              <p className="text-[11px] text-slate-700 line-clamp-2 text-center">{sk.isi_ringkas}</p>
                            </td>
                            <td className="py-3 px-3 border-r border-slate-200 text-center">
                              <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-slate-100 text-slate-700">
                                {sk.sifat}
                              </span>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap border-r border-slate-200 text-center">
                              {sk.status_persetujuan === 'DITERIMA_BAGIAN_TUJUAN' ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold border bg-blue-100 text-blue-800 border-blue-300 inline-flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" />
                                  <span>Sudah diterima Bagian {activeBagian?.nama_bagian}</span>
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold border bg-emerald-100 text-emerald-800 border-emerald-300 inline-flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" />
                                  <span>DISETUJUI &amp; DITERUSKAN</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center whitespace-nowrap border-r border-slate-200">
                              <button
                                onClick={() => {
                                  if (sk.status_persetujuan === 'DITERUSKAN_KE_BAGIAN_TUJUAN') {
                                    tandaiNaskahDiterima(sk.id);
                                  }
                                  onLihatSuratKeluar(sk);
                                }}
                                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold shadow-xs inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Lihat Naskah</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Tab 2: Surat Masuk Internal */}
                {suratKeluarMasukBagian.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 font-medium">
                      Menampilkan{' '}
                      <strong className="text-slate-800">
                        {(currentPageInternalBagian - 1) * ITEMS_PER_PAGE_BAGIAN + 1}
                      </strong>{' '}
                      –{' '}
                      <strong className="text-slate-800">
                        {Math.min(
                          currentPageInternalBagian * ITEMS_PER_PAGE_BAGIAN,
                          suratKeluarMasukBagian.length
                        )}
                      </strong>{' '}
                      dari <strong className="text-slate-800">{suratKeluarMasukBagian.length}</strong> naskah
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPageInternalBagian((p) => Math.max(1, p - 1))}
                        disabled={currentPageInternalBagian === 1}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        ← Sebelumnya
                      </button>

                      {Array.from({ length: totalPagesInternalBagian }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setPageInternalBagian(pageNum)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPageInternalBagian === pageNum
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setPageInternalBagian((p) => Math.min(totalPagesInternalBagian, p + 1))
                        }
                        disabled={currentPageInternalBagian === totalPagesInternalBagian}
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

      {/* 2. TAB BUAT KONSEP SURAT KELUAR INTERNAL */}
      {activeTab === 'input_keluar' && (
        <div className="space-y-4">
          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200 flex flex-col justify-between">
            <div className="mb-3 pb-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {revisiTargetSurat
                  ? `Perbaikan Konsep Surat Keluar — ${revisiTargetSurat.no_draft}`
                  : 'Formulir Konsep Surat Keluar Internal'}
              </h3>
              <span className="text-[11px] font-medium text-slate-500">* Wajib diisi lengkap</span>
            </div>

            {revisiTargetSurat && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-xs space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 text-red-900">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold">
                        Mode Revisi Konsep Surat — {revisiTargetSurat.no_draft}
                      </p>
                      <p className="mt-0.5 text-red-800">
                        Catatan Kepala Badan:{' '}
                        <strong>"{revisiTargetSurat.catatan_revisi_terakhir || '-'}"</strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleBatalRevisiKonsep}
                    className="px-2.5 py-1 bg-white hover:bg-red-100 text-red-700 border border-red-300 rounded-lg font-bold text-[11px] shrink-0 cursor-pointer"
                  >
                    Batal Revisi
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-red-900 mb-1">
                    Catatan Poin Perbaikan yang Dilakukan *
                  </label>
                  <input
                    type="text"
                    required
                    value={catatanPerbaikan}
                    onChange={(e) => setCatatanPerbaikan(e.target.value)}
                    placeholder="Contoh: Telah memperbaiki redaksi perihal dan isi surat sesuai arahan Kepala Badan"
                    className="w-full px-3 py-2 bg-white border border-red-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-red-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            {formSuccess && (
              <div className="mb-3 p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmitKonsepKeluar} className="space-y-3.5">
              {/* Row 1: Kategori Surat & Nomor Draft Konsep */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Kategori Surat :
                  </label>
                  <select
                    value={jenisNaskah}
                    onChange={(e: any) => setJenisNaskah(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  >
                    <option value="Nota Dinas">Nota Dinas</option>
                    <option value="Surat Edaran Internal">Surat Edaran Internal</option>
                    <option value="Memo">Memo Dinas</option>
                    <option value="Surat Tugas">Surat Tugas Internal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Nomor Draft Konsep :
                  </label>
                  <input
                    type="text"
                    required
                    value={noDraft}
                    onChange={(e) => setNoDraft(e.target.value)}
                    placeholder="Contoh: ND/BKPSDMD-MUTASI/2026/099"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Row 2: Kepada Yth & Lampiran Berkas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Kepada Yth (Bagian Tujuan) :
                  </label>
                  <select
                    required
                    value={idBagianTujuan}
                    onChange={(e) => setIdBagianTujuan(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  >
                    <option value="" disabled className="text-slate-400">
                      -- Pilih Bagian Tujuan --
                    </option>
                    {bagianList
                      .filter((b) => b.id !== Number(activeBagianId))
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.nama_bagian} ({b.kode_bagian})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Lampiran Berkas :
                  </label>
                  <input
                    type="text"
                    value={lampiran}
                    onChange={(e) => setLampiran(e.target.value)}
                    placeholder="Contoh: 1 (Satu) Berkas / -"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Row 3: Sifat Dokumen Surat */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Sifat Surat :
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'Segera', value: 'Segera' },
                    { label: 'Sangat Segera', value: 'Sangat Segera' },
                  ].map((item) => (
                    <label
                      key={item.value}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition text-xs font-semibold ${sifatSurat === item.value
                        ? 'bg-purple-50 border-purple-500 text-purple-900 ring-2 ring-purple-500/20'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                      <input
                        type="radio"
                        name="sifatSurat"
                        value={item.value}
                        checked={sifatSurat === item.value}
                        onChange={(e) => setSifatSurat(e.target.value)}
                        className="text-purple-600 focus:ring-purple-500"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Row 4: Perihal */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Perihal Surat :
                </label>
                <input
                  type="text"
                  required
                  value={perihalKeluar}
                  onChange={(e) => setPerihalKeluar(e.target.value)}
                  placeholder="Contoh: Permohonan Data Formasi Kebutuhan Jabatan Fungsional..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              {/* Row 5: Ketik Isi Surat Lengkap */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Isi Naskah Surat Resmi :
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Otomatis dicetak ke dalam kop surat resmi BKPSDMD Kota Bitung
                  </span>
                </div>
                <textarea
                  required
                  rows={5}
                  value={isiRingkas}
                  onChange={(e) => setIsiRingkas(e.target.value)}
                  placeholder={`Dengan hormat,\n\nSehubungan dengan..., bersama ini kami sampaikan bahwa...\n\nDemikian disampaikan, atas perhatian dan kerja samanya diucapkan terima kasih.`}
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs leading-relaxed text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden resize-y min-h-[110px] max-h-[240px]"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setShowPreviewTemplate(true)}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Lihat Pratinjau Kop Surat BKPSDMD</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (revisiTargetSurat) {
                        handleBatalRevisiKonsep();
                      } else {
                        setPerihalKeluar('');
                        setIsiRingkas('');
                        setLampiran('');
                        setSifatSurat('');
                        setShowPreviewTemplate(false);
                      }
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{revisiTargetSurat ? 'Batal Revisi' : 'Reset Form'}</span>
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-purple-600/30 transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {revisiTargetSurat
                        ? 'Simpan & Ajukan Ulang Revisi'
                        : 'Ajukan ke Kepala Kantor'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* MODAL POPUP PRATINJAU KOP SURAT */}
          {showPreviewTemplate &&
            createPortal(
              <div
                onClick={() => setShowPreviewTemplate(false)}
                className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white w-full max-w-4xl h-[94vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
                >
                  <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-emerald-400" />
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider">
                          Pratinjau Dokumen Resmi BKPSDMD Kota Bitung
                        </h4>
                        <p className="text-[11px] text-slate-300 font-mono">
                          {noDraft || 'Draft Konsep Surat Keluar'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                      >
                        Cetak / Simpan PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPreviewTemplate(false)}
                        className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition cursor-pointer"
                        title="Tutup Pratinjau"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto bg-slate-200/85 p-3 sm:p-4 flex items-start justify-center">
                    <div
                      className="w-full max-w-[780px] origin-top shadow-xl bg-white"
                      style={{
                        zoom: 0.82,
                      }}
                    >
                      <TemplateSuratInternal
                        jenisNaskah={jenisNaskah}
                        noDraft={noDraft}
                        sifat={sifatSurat || 'Biasa'}
                        lampiran={lampiran}
                        perihal={perihalKeluar}
                        namaBagianPengirim={activeBagian?.nama_bagian || 'Bagian Pengirim'}
                        namaBagianTujuan={
                          bagianList.find((b) => b.id === Number(idBagianTujuan))?.nama_bagian ||
                          'Bagian Tujuan'
                        }
                        isiSurat={isiRingkas}
                      />
                    </div>
                  </div>
                </div>
              </div>,
              document.body
            )}
        </div>
      )}

      {/* 3. TAB RIWAYAT / DAFTAR SURAT KELUAR BAGIAN */}
      {activeTab === 'daftar_keluar' && (
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Riwayat Konsep Surat Keluar dari {activeBagian?.nama_bagian}
              </h3>
              <p className="text-xs text-slate-500">
                Lacak status persetujuan, catatan koreksi Kepala Kantor, dan riwayat versi konsep surat
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-purple-50 text-purple-800 rounded-full border border-purple-200">
              {suratKeluarBagian.length} Konsep
            </span>
          </div>

          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <th className="py-3 px-3 border-r border-slate-200">No. Draft</th>
                  <th className="py-3 px-3 border-r border-slate-200">Hal / Pokok Surat</th>
                  <th className="py-3 px-3 border-r border-slate-200">Jenis Naskah</th>
                  <th className="py-3 px-3 border-r border-slate-200">Bagian Tujuan</th>
                  <th className="py-3 px-3 border-r border-slate-200">Riwayat Versi</th>
                  <th className="py-3 px-3 border-r border-slate-200">Status Surat</th>
                  <th className="py-3 px-3 text-right border-r border-slate-200">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {suratKeluarBagian.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-400">
                      Belum ada surat keluar yang dibuat oleh {activeBagian?.nama_bagian}.
                    </td>
                  </tr>
                ) : (
                  suratKeluarBagian.map((sk) => {
                    const isRevisi = sk.status_persetujuan === 'REVISI';
                    const highestVer = sk.versi_file[sk.versi_file.length - 1];

                    return (
                      <tr key={sk.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-3 font-mono font-bold text-slate-900 whitespace-nowrap border-r border-slate-200">
                          {sk.no_draft}
                        </td>
                        <td className="py-3 px-3 max-w-xs break-words whitespace-normal align-top border-r border-slate-200">
                          <p className="font-bold text-slate-900">{sk.perihal}</p>

                          {isRevisi && sk.catatan_revisi_terakhir && (
                            <div className="mt-1.5 p-2 bg-red-50 border border-red-200 rounded-lg text-red-900 text-[11px]">
                              <p className="font-bold flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                                Catatan Kepala Badan:
                              </p>
                              <p>{sk.catatan_revisi_terakhir}</p>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap border-r border-slate-200">
                          <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-slate-100 text-slate-700">
                            {sk.jenis_naskah}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-800 whitespace-normal border-r border-slate-200">
                          {sk.nama_bagian_tujuan}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap border-r border-slate-200">
                          <div className="flex items-center gap-1">
                            <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold text-[11px]">
                              Versi {highestVer?.versi_ke || 1}
                            </span>
                            <span className="text-[10px] text-slate-400">({sk.versi_file.length} versi)</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap border-r border-slate-200">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${sk.status_persetujuan === 'DISETUJUI_KEPALA_BADAN'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : sk.status_persetujuan === 'REVISI'
                                ? 'bg-red-100 text-red-800 border-red-300 font-extrabold animate-pulse'
                                : 'bg-amber-100 text-amber-800 border-amber-300'
                              }`}
                          >
                            {sk.status_persetujuan.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap space-x-1.5 border-r border-slate-200">
                          <button
                            onClick={() => onLihatSuratKeluar(sk)}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat Versi</span>
                          </button>

                          {isRevisi && (
                            <button
                              onClick={() => handleOpenRevisiKonsep(sk)}
                              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold shadow-xs inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Revisi Konsep Surat</span>
                            </button>
                          )}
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

      {/* MODAL KEMBALIKAN KE SEKRETARIAT (SALAH SASARAN DISPOSISI) */}
      {modalKembalikanOpen && targetSuratKembalikan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="p-2 bg-red-100 rounded-xl">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900">
                Kembalikan ke Sekretariat (Salah Sasaran)
              </h3>
            </div>

            <div className="mb-4 p-3 bg-slate-50 rounded-xl text-xs border border-slate-200">
              <p className="font-semibold text-slate-800">
                No. Agenda: <span className="font-mono text-purple-900">{targetSuratKembalikan.no_agenda}</span>
              </p>
              <p className="text-slate-600 mt-0.5 line-clamp-1">Perihal: {targetSuratKembalikan.perihal}</p>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Alasan Pengembalian / Rekomendasi Bagian yang Tepat:
              </label>
              <textarea
                rows={3}
                required
                value={alasanSalahSasaran}
                onChange={(e) => setAlasanSalahSasaran(e.target.value)}
                placeholder="Contoh: Berkas ini terkait urusan Mutasi Pegawai, seharusnya ke Bagian Mutasi dan Promosi, bukan Bagian PPI..."
                className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-red-500 focus:outline-hidden resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setModalKembalikanOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmKembalikan}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold shadow-md shadow-red-600/30"
              >
                Kembalikan ke Sekretariat
              </button>
            </div>
          </div>
        </div>
      )}


      {/* MODAL LAPORAN TINDAK LANJUT BIDANG */}
      {laporanModalSurat &&
        createPortal(
          <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                    Laporan Tindak Lanjut Bidang
                  </span>
                  <h3 className="text-sm font-black font-mono mt-0.5">
                    {laporanModalSurat.no_agenda}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLaporanModalSurat(null)}
                  className="p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitLaporanBidang} className="p-6 space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Perihal Surat</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{laporanModalSurat.perihal}</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Catatan Hasil Pengerjaan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={catatanLaporan}
                    onChange={(e) => setCatatanLaporan(e.target.value)}
                    placeholder="Tuliskan ringkasan tindak lanjut atau hasil pelaksanaan tugas..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Lampiran Foto Dokumentasi / File Laporan (PDF/JPG/PNG)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => setFileLaporan(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 border border-slate-300 rounded-xl p-1.5 cursor-pointer"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setLaporanModalSurat(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingLaporan}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm disabled:opacity-50 transition cursor-pointer"
                  >
                    {isSubmittingLaporan ? 'Mengirim...' : 'Kirim Laporan & Selesaikan'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ─── SLIDE-OVER DRAWER METADATA SURAT ─── */}
      {detailDrawerSurat &&
        createPortal(
          <div className="fixed inset-0 z-[999] flex justify-end bg-slate-950/45 backdrop-blur-[2px] transition-opacity">
            <div className="flex-1" onClick={() => setDetailDrawerSurat(null)} />

            <div className="w-full max-w-md bg-slate-50 h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden">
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

              <div className="flex-1 overflow-y-auto px-6 pb-6 pt-2 space-y-4 text-xs">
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
                          {formatTanggalDrawer(
                            detailDrawerSurat.tgl_surat || detailDrawerSurat.tanggal_surat
                          )}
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
                          {formatWaktuDrawer(detailDrawerSurat.tgl_input)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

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
    </div>
  );
};