/**
 * @file LoketDashboard.tsx
 * @description Dashboard Petugas Loket Pelayanan Persuratan BKPSDMD Kota Bitung
 */

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { usePersuratan } from '../../context/PersuratanContext';
import { SifatSurat, SuratMasuk } from '../../types';
import { createPortal } from 'react-dom';
import {
  Inbox,
  FilePlus,
  ListFilter,
  UploadCloud,
  FileText,
  Clock,
  UserCheck,
  Send,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  Eye,
  Calendar,
  Search,
  X,
  Filter,
  Sparkles,
  ChevronRight,
  Building2,
  Tag,
} from 'lucide-react';


interface LoketDashboardProps {
  onLihatSurat: (surat: SuratMasuk) => void;
  activeMenu?: string;
  onSelectMenu?: (menu: string) => void;
}

export const LoketDashboard: React.FC<LoketDashboardProps> = ({
  onLihatSurat,
  activeMenu,
  onSelectMenu
}) => {
  const {
    currentUser,
    kategoriList,
    suratMasukList,
    fetchLiveData
  } = usePersuratan();

  const [activeTab, setActiveTab] = useState<'input' | 'daftar'>('input');
  useEffect(() => {
    if (activeMenu === 'input' || activeMenu === 'daftar') {
      setActiveTab(activeMenu);
    }
  }, [activeMenu]);

  const [detailDrawerSurat, setDetailDrawerSurat] = useState<SuratMasuk | null>(null);

  // State Form Input
  const [idKategori, setIdKategori] = useState<number | 'LAINNYA'>(kategoriList[0]?.id || 1);
  const [kategoriLainnya, setKategoriLainnya] = useState('');
  const [asalSurat, setAsalSurat] = useState('');
  const [noSurat, setNoSurat] = useState('');
  const [tglSurat, setTglSurat] = useState(new Date().toISOString().split('T')[0]);
  const [perihal, setPerihal] = useState('');
  const [sifat, setSifat] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedFileUrl, setSelectedFileUrl] = useState<string>('');
  const [fileError, setFileError] = useState('');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [suratBuatUlang, setSuratBuatUlang] = useState<SuratMasuk | null>(null);

  const [fieldErrors, setFieldErrors] = useState<{
    kategori?: string;
    kategoriLainnya?: string;
    noSurat?: string;
    asalSurat?: string;
    tglSurat?: string;
    sifat?: string;
    perihal?: string;
    file?: string;
  }>({});

  const handleBuatUlang = (sm: SuratMasuk) => {
    setSuratBuatUlang(sm);

    // Isi otomatis seluruh field form dari data surat yang dikembalikan
    setIdKategori((sm as any).id_kategori || (sm as any).kategori_id || kategoriList[0]?.id || 1);
    setAsalSurat(sm.asal_surat || '');
    setNoSurat(sm.no_surat || '');
    setTglSurat(sm.tgl_surat ? String(sm.tgl_surat).split('T')[0] : new Date().toISOString().split('T')[0]);
    setPerihal(sm.perihal || '');
    setSifat(sm.sifat || 'Biasa');

    // Kosongkan file lama agar petugas mengunggah ulang scan PDF yang diperbaiki
    setSelectedFile(null);
    setSelectedFileName('');
    setSelectedFileUrl('');
    setFileError('');

    // Pindah otomatis ke tab Form Registrasi Surat Masuk ('input')
    setActiveTab('input');
    if (onSelectMenu) {
      onSelectMenu('input');
    }
  };

  const handleBatalBuatUlang = () => {
    setSuratBuatUlang(null);
    setAsalSurat('');
    setNoSurat('');
    setTglSurat(new Date().toISOString().split('T')[0]);
    setPerihal('');
    setSifat('');
    setSelectedFile(null);
    setSelectedFileName('');
    setSelectedFileUrl('');
    setFileError('');
  };

  // Filter Daftar Surat
  const [filterMinggu, setFilterMinggu] = useState<'semua' | 'minggu_ini' | 'bulan_ini'>('semua');
  const [filterStatus, setFilterStatus] = useState<string>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestionRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const hasil = new Set<string>();
    suratMasukList.forEach((s) => {
      if (s.no_agenda?.toLowerCase().includes(q)) hasil.add(s.no_agenda);
      if (s.no_surat?.toLowerCase().includes(q)) hasil.add(s.no_surat);
      if (s.asal_surat?.toLowerCase().includes(q)) hasil.add(s.asal_surat);
      if (s.perihal?.toLowerCase().includes(q)) hasil.add(s.perihal);
    });

    return Array.from(hasil).slice(0, 6);
  }, [searchQuery, suratMasukList]);





  // Real-time Indonesian Clock
  const [realtimeClock, setRealtimeClock] = useState('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      };
      setRealtimeClock(now.toLocaleDateString('id-ID', options) + ' WITA');
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sinkronisasi dengan menu Sidebar
  useEffect(() => {
    if (!activeMenu) return;
    if (activeMenu === 'input') {
      setActiveTab('input');
    } else if (activeMenu === 'menunggu_verifikasi') {
      setActiveTab('daftar');
      setFilterStatus('MENUNGGU_VERIFIKASI_SEKRETARIAT');
    } else if (activeMenu === 'terverifikasi') {
      setActiveTab('daftar');
      setFilterStatus('TERVERIFIKASI');
    } else if (activeMenu === 'dikembalikan') {
      setActiveTab('daftar');
      setFilterStatus('DIKEMBALIKAN_KE_LOKET');
    } else if (activeMenu === 'semua') {
      setActiveTab('daftar');
      setFilterStatus('semua');
    }
  }, [activeMenu]);

  // Penanganan File Upload Strictly PDF
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    setFieldErrors((prev) => ({ ...prev, file: undefined }));
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setFileError('Format berkas tidak valid! Sistem strictly hanya menerima dokumen berekstensi .pdf.');
      setSelectedFile(null);
      setSelectedFileName('');
      setSelectedFileUrl('');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setFileError('Ukuran file terlalu besar. Maksimum 15 MB.');
      setSelectedFile(null);
      setSelectedFileName('');
      setSelectedFileUrl('');
      return;
    }

    setSelectedFile(file);
    setSelectedFileName(file.name);
    try {
      const url = URL.createObjectURL(file);
      setSelectedFileUrl(url);
    } catch {
      setSelectedFileUrl('');
    }
  };

  const handleResetForm = () => {
    setAsalSurat('');
    setNoSurat('');
    setTglSurat(new Date().toISOString().split('T')[0]);
    setPerihal('');
    setSifat('');
    setSelectedFile(null);
    setSelectedFileName('');
    setSelectedFileUrl('');
    setFileError('');
    setFieldErrors({});
    setIdKategori(kategoriList[0]?.id || 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFileError('');

    const errors: typeof fieldErrors = {};

    if (!idKategori) errors.kategori = 'Kategori surat wajib dipilih.';
    if (idKategori === 'LAINNYA' && !kategoriLainnya.trim()) {
      errors.kategoriLainnya = 'Nama kategori lainnya wajib diisi.';
    }
    if (!noSurat.trim()) errors.noSurat = 'Nomor surat resmi pengirim wajib diisi.';
    if (!asalSurat.trim()) errors.asalSurat = 'Asal surat / instansi pengirim wajib diisi.';
    if (!tglSurat) errors.tglSurat = 'Tanggal surat wajib diisi.';
    if (!sifat) errors.sifat = 'Silakan pilih salah satu sifat dokumen surat.';
    if (!perihal.trim()) errors.perihal = 'Perihal / ringkasan pokok surat wajib diisi.';
    if (!selectedFile || !selectedFileName) {
      errors.file = 'Wajib melampirkan berkas scan surat fisik dalam format PDF sebelum menyimpan!';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});

    const namaKategoriFinal =
      idKategori === 'LAINNYA'
        ? kategoriLainnya.trim()
        : kategoriList.find((k) => k.id === Number(idKategori))?.nama_kategori || 'Umum';

    try {
      const formData = new FormData();
      formData.append('asal_surat', asalSurat.trim());
      formData.append('no_surat', noSurat.trim());
      formData.append('tgl_surat', tglSurat);
      formData.append('perihal', perihal.trim());
      formData.append('sifat', sifat);
      formData.append('id_kategori', idKategori === 'LAINNYA' ? '' : String(idKategori));
      formData.append('nama_kategori', namaKategoriFinal);
      formData.append('file_pdf', selectedFile!);

      const token = localStorage.getItem('token');

      const res = await fetch('http://localhost:5001/api/surat_masuk', {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      });

      const result = await res.json();

      if (res.ok) {
        const noAgendaBaru =
          result.no_agenda || result.data?.no_agenda || 'Tersimpan di Database';

        setSuccessBanner(
          `Surat masuk berhasil disimpan dengan No. Agenda: ${noAgendaBaru}`
        );

        handleResetForm();
        await fetchLiveData();

        setTimeout(() => {
          setSuccessBanner(null);
        }, 7000);
      } else {
        alert(`Gagal menyimpan ke database: ${result.message || 'Terjadi kesalahan pada server.'}`);
      }
    } catch (err) {
      console.error('Error POST surat masuk:', err);
      alert('Gagal terhubung ke server backend port 5001.');
    }
  };

  const [isLeaving, setIsLeaving] = useState(false);

  // Fungsi penutup dengan animasi hilang (exit animation)
  const handleClose = () => {
    setIsLeaving(true);
    setTimeout(() => {
      setSuccessBanner(null);
      setIsLeaving(false); // reset state
    }, 350); // durasi sesuai transition (300ms)
  };

  // Auto dismiss setelah 4 detik dengan animasi smooth
  useEffect(() => {
    if (successBanner) {
      setIsLeaving(false);
      const timer = setTimeout(() => {
        handleClose();
      }, 6000);

      return () => clearTimeout(timer);
    }
  }, [successBanner]);

  // Hitung status persuratan untuk filter daftar surat
  const countMenunggu = suratMasukList.filter(
    (s) => s.status_surat === 'MENUNGGU_VERIFIKASI_SEKRETARIAT'
  ).length;
  const countTerverifikasi = suratMasukList.filter(
    (s) =>
      s.status_surat !== 'MENUNGGU_VERIFIKASI_SEKRETARIAT' &&
      s.status_surat !== 'DIKEMBALIKAN_KE_LOKET'
  ).length;
  const countDikembalikan = suratMasukList.filter(
    (s) => s.status_surat === 'DIKEMBALIKAN_KE_LOKET'
  ).length;

  const [expandedSuratId, setExpandedSuratId] = useState<number | null>(null);

  const toggleExpandSurat = (id: number) => {
    setExpandedSuratId((prev) => (prev === id ? null : id));
  };

  const [popoverSuratId, setPopoverSuratId] = useState<number | null>(null);

  // Filter data surat yang diinput loket
  const filteredSurat = suratMasukList.filter((s) => {
    const matchesSearch =
      s.no_agenda.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.no_surat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.asal_surat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.perihal.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      filterStatus === 'semua'
        ? true
        : filterStatus === 'TERVERIFIKASI'
          ? s.status_surat !== 'MENUNGGU_VERIFIKASI_SEKRETARIAT' && s.status_surat !== 'DIKEMBALIKAN_KE_LOKET'
          : s.status_surat === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, activeTab, activeMenu]);

  const totalPages = Math.ceil(filteredSurat.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedSurat = filteredSurat.slice(indexOfFirstItem, indexOfLastItem);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'MENUNGGU_VERIFIKASI_SEKRETARIAT':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'DIKEMBALIKAN_KE_LOKET':
        return 'bg-red-100 text-red-800 border-red-300 font-bold animate-pulse';
      case 'MENUNGGU_DISPOSISI_KEPALA_KANTOR':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'DISPOSISI_DIBUAT':
      case 'DITERUSKAN_KE_BAGIAN':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'SEDANG_DIPROSES':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'SELESAI':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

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

  const formatTanggalSurat = (tanggal?: string) => {
    if (!tanggal) return '-';
    const date = new Date(tanggal);
    if (Number.isNaN(date.getTime())) return tanggal;

    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short', // gunakan 'long' jika ingin nama bulan lengkap (mis. Desember)
      year: 'numeric',
      timeZone: 'Asia/Makassar',
    }).format(date);
  };

  return (
    <div className="space-y-6">
      {/* Success Notification Pop-up Toast (Smooth Animation) */}
      {successBanner && (
        <div
          className={`fixed top-30 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg mx-auto p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl flex items-center justify-between gap-3 shadow-xl transition-all duration-300 ease-out ${isLeaving
            ? 'opacity-0 -translate-y-4 scale-95 pointer-events-none'
            : 'opacity-100 translate-y-0 scale-100'
            }`}
        >
          {/* Bagian Kiri: Ikon & Teks Pesan */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-xs font-medium leading-normal text-emerald-900 break-words">
              {successBanner}
            </span>
          </div>

          {/* Bagian Kanan: Tombol Aksi & Close */}
          <div className="flex items-center gap-2 shrink-0 border-l border-emerald-200 pl-3">
            <button
              onClick={() => {
                setActiveTab('daftar');
                handleClose();
              }}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:bg-emerald-100/60 px-2 py-1 rounded-md transition-colors whitespace-nowrap bg-transparent"
            >
              Lihat di Daftar Surat →
            </button>

            <button
              onClick={handleClose}
              className="text-emerald-500 hover:text-emerald-800 p-0.5 rounded-md hover:bg-emerald-100 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: FORM INPUT SURAT MASUK */}
      {
        activeTab === 'input' && (
          <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">

            {/* Main Form (2 cols) */}
            <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-2xl shadow-xs border border-slate-200">
              <h3 className="text-[25px] font-extrabold text-slate-900 mb-5 pb-3 border-b border-slate-100 flex items-center justify-between">
                <span>Input Surat Masuk</span>
                <span className="text-xs font-normal text-slate-500">* Wajib diisi lengkap</span>
              </h3>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Row 1: Kategori & Nomor Surat */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Kategori Surat :
                    </label>
                    <select
                      value={idKategori}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'LAINNYA') {
                          setIdKategori('LAINNYA');
                        } else {
                          setIdKategori(Number(val));
                          setKategoriLainnya('');
                        }
                        if (fieldErrors.kategori || fieldErrors.kategoriLainnya) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            kategori: undefined,
                            kategoriLainnya: undefined,
                          }));
                        }
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-900 border focus:outline-hidden transition ${fieldErrors.kategori
                        ? 'border-red-500 bg-red-50/40 focus:ring-2 focus:ring-red-500/20'
                        : 'bg-slate-50 border-slate-300 focus:ring-2 focus:ring-blue-500'
                        }`}
                    >
                      {kategoriList.map((kat) => (
                        <option key={kat.id} value={kat.id}>
                          {kat.nama_kategori}
                        </option>
                      ))}
                      <option value="LAINNYA">+ Lainnya (Input Manual)</option>
                    </select>
                    {fieldErrors.kategori && (
                      <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.kategori}</span>
                      </p>
                    )}

                    {/* Input Manual Muncul Jika Memilih "Lainnya" */}
                    {idKategori === 'LAINNYA' && (
                      <div className="mt-2">
                        <input
                          type="text"
                          value={kategoriLainnya}
                          onChange={(e) => {
                            setKategoriLainnya(e.target.value);
                            if (fieldErrors.kategoriLainnya) {
                              setFieldErrors((prev) => ({ ...prev, kategoriLainnya: undefined }));
                            }
                          }}
                          placeholder="Ketik nama kategori surat baru..."
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs text-slate-900 placeholder-slate-400 border focus:outline-hidden transition ${fieldErrors.kategoriLainnya
                            ? 'border-red-500 bg-red-50/40 focus:ring-2 focus:ring-red-500/20'
                            : 'bg-white border-blue-400 focus:ring-2 focus:ring-blue-500'
                            }`}
                        />
                        {fieldErrors.kategoriLainnya && (
                          <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{fieldErrors.kategoriLainnya}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Nomor Surat Resmi Pengirim:
                    </label>
                    <input
                      type="text"
                      value={noSurat}
                      onChange={(e) => {
                        setNoSurat(e.target.value);
                        if (fieldErrors.noSurat) {
                          setFieldErrors((prev) => ({ ...prev, noSurat: undefined }));
                        }
                      }}
                      placeholder="Contoh: 104/KR.XI/BKN/XI/2026"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono text-slate-900 border focus:outline-hidden transition ${fieldErrors.noSurat
                        ? 'border-red-500 bg-red-50/40 focus:ring-2 focus:ring-red-500/20'
                        : 'bg-white border-slate-300 focus:ring-2 focus:ring-blue-500'
                        }`}
                    />
                    {fieldErrors.noSurat && (
                      <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.noSurat}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Row 2: Asal Surat & Tanggal Surat */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Asal Surat :
                    </label>
                    <input
                      type="text"
                      value={asalSurat}
                      onChange={(e) => {
                        setAsalSurat(e.target.value);
                        if (fieldErrors.asalSurat) {
                          setFieldErrors((prev) => ({ ...prev, asalSurat: undefined }));
                        }
                      }}
                      placeholder="Contoh: BKN Regional XI / Dinas Pendidikan"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs text-slate-900 border focus:outline-hidden transition ${fieldErrors.asalSurat
                        ? 'border-red-500 bg-red-50/40 focus:ring-2 focus:ring-red-500/20'
                        : 'bg-white border-slate-300 focus:ring-2 focus:ring-blue-500'
                        }`}
                    />
                    {fieldErrors.asalSurat && (
                      <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.asalSurat}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Tanggal Surat (DD/MM/YYYY):
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={tglSurat}
                        onChange={(e) => {
                          setTglSurat(e.target.value);
                          if (fieldErrors.tglSurat) {
                            setFieldErrors((prev) => ({ ...prev, tglSurat: undefined }));
                          }
                        }}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-900 border focus:outline-hidden transition ${fieldErrors.tglSurat
                          ? 'border-red-500 bg-red-50/40 focus:ring-2 focus:ring-red-500/20'
                          : 'bg-white border-slate-300 focus:ring-2 focus:ring-blue-500'
                          }`}
                      />
                    </div>
                    {fieldErrors.tglSurat && (
                      <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.tglSurat}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Row 3: Sifat Dokumen Surat */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                    Sifat Dokumen Surat:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(['Segera', 'Sangat Segera'] as SifatSurat[]).map((opt) => (
                      <label
                        key={opt}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition text-xs font-semibold ${sifat === opt
                          ? 'bg-blue-50 border-blue-500 text-blue-900 ring-2 ring-blue-500/20'
                          : fieldErrors.sifat
                            ? 'bg-red-50/40 border-red-500 text-red-900 hover:bg-red-50'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                      >
                        <input
                          type="radio"
                          name="sifat"
                          value={opt}
                          checked={sifat === opt}
                          onChange={() => {
                            setSifat(opt);
                            if (fieldErrors.sifat) {
                              setFieldErrors((prev) => ({ ...prev, sifat: undefined }));
                            }
                          }}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  {fieldErrors.sifat && (
                    <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.sifat}</span>
                    </p>
                  )}
                </div>

                {/* Row 4: Perihal */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Perihal / Ringkasan Pokok Surat:
                  </label>
                  <textarea
                    rows={3}
                    value={perihal}
                    onChange={(e) => {
                      setPerihal(e.target.value);
                      if (fieldErrors.perihal) {
                        setFieldErrors((prev) => ({ ...prev, perihal: undefined }));
                      }
                    }}
                    placeholder="Tuliskan pokok perihal atau ringkasan maksud isi surat..."
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs text-slate-900 border focus:outline-hidden resize-none transition ${fieldErrors.perihal
                      ? 'border-red-500 bg-red-50/40 focus:ring-2 focus:ring-red-500/20'
                      : 'bg-white border-slate-300 focus:ring-2 focus:ring-blue-500'
                      }`}
                  />
                  {fieldErrors.perihal && (
                    <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.perihal}</span>
                    </p>
                  )}
                </div>

                {/* Row 5: File Upload Strictly PDF */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Unggah Dokumen Berkas (Strictly .PDF):
                  </label>
                  <div
                    className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-xl transition group cursor-pointer relative ${fieldErrors.file || fileError
                      ? 'border-red-500 bg-red-50/40 hover:border-red-600'
                      : 'border-slate-300 bg-slate-50/60 hover:border-blue-400'
                      }`}
                  >
                    <div className="space-y-1 text-center">
                      <UploadCloud
                        className={`mx-auto h-10 w-10 transition ${fieldErrors.file || fileError
                          ? 'text-red-500'
                          : 'text-slate-400 group-hover:text-blue-500'
                          }`}
                      />
                      <div className="flex text-xs text-slate-600 justify-center">
                        <label
                          htmlFor="file-upload"
                          className="relative cursor-pointer rounded-md font-bold text-blue-600 hover:text-blue-500 focus-within:outline-hidden"
                        >
                          <span>Pilih berkas PDF</span>
                          <input
                            id="file-upload"
                            name="file-upload"
                            type="file"
                            accept=".pdf,application/pdf"
                            className="sr-only"
                            onChange={handleFileChange}
                          />
                        </label>
                        <p className="pl-1">atau seret ke area ini</p>
                      </div>
                      <p className="text-[10px] text-slate-500">Maksimum ukuran 15 MB (Strictly PDF)</p>
                    </div>
                  </div>

                  {selectedFileName && (
                    <div className="mt-2.5 p-3 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center justify-between text-xs text-emerald-900">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span className="font-semibold font-mono">{selectedFileName}</span>
                      </div>
                      <span className="text-[10px] bg-emerald-200/80 px-2 py-0.5 rounded-full font-bold">
                        SIAP UNGGAH
                      </span>
                    </div>
                  )}

                  {(fieldErrors.file || fileError) && (
                    <p className="mt-1.5 text-[11px] text-red-600 flex items-center gap-1 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.file || fileError}</span>
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Form</span>
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-600/30 transition cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Simpan &amp; Kirim ke Sekretariat</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )
      }

      {/* TAB 2: DAFTAR SURAT DIINPUT */}
      {
        activeTab === 'daftar' && (
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 space-y-5">

            {/* Baris Pencarian + Dropdown (w-full max-w-md di wadah luar) */}
            <div className="relative w-full max-w-md">
              <div className="relative flex items-center">
                <Search className="absolute left-3.5 w-3.5 h-3.5 text-slate-400 shrink-0 pointer-events-none" />
                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Cari: No. Agenda, Asal, No. Surat, Kategori."
                  className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-slate-300 rounded-xl text-[13px] text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-teal-500 focus:outline-none focus:bg-white transition"
                  autoComplete="off"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setShowSuggestions(false); }}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* ─── DROPDOWN AUTOCOMPLETE ─── */}
              {showSuggestions && suggestions.length > 0 && (
                <div
                  ref={suggestionRef}
                  className="absolute z-30 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
                >
                  <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-teal-500" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Saran Pencarian</span>
                  </div>
                  {suggestions.map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchQuery(sug);
                        setShowSuggestions(false);
                        searchRef.current?.focus();
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-900 transition flex items-center gap-2 border-b border-slate-50 last:border-0"
                    >
                      <Search className="w-3 h-3 text-slate-300 shrink-0" />
                      <span>
                        {sug.toLowerCase().startsWith(searchQuery.toLowerCase()) ? (
                          <>
                            <strong className="text-teal-700">{sug.slice(0, searchQuery.length)}</strong>
                            {sug.slice(searchQuery.length)}
                          </>
                        ) : (
                          sug
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Status Persuratan di Dalam Daftar Surat */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 mr-1 hidden sm:inline">Status Berkas:</span>

              <button
                type="button"
                onClick={() => setFilterStatus('semua')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${filterStatus === 'semua'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                <span>Semua Surat</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${filterStatus === 'semua' ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {suratMasukList.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterStatus('MENUNGGU_VERIFIKASI_SEKRETARIAT')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${filterStatus === 'MENUNGGU_VERIFIKASI_SEKRETARIAT'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                  }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Menunggu Verifikasi</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200 text-amber-950 font-mono font-bold">
                  {countMenunggu}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterStatus('TERVERIFIKASI')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${filterStatus === 'TERVERIFIKASI'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                  }`}
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Terverifikasi / Proses</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-200 text-emerald-950 font-mono font-bold">
                  {countTerverifikasi}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterStatus('DIKEMBALIKAN_KE_LOKET')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${filterStatus === 'DIKEMBALIKAN_KE_LOKET'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                  }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tolak / Dikembalikan</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-200 text-rose-950 font-mono font-bold">
                  {countDikembalikan}
                </span>
              </button>
            </div>

            {/* Table (Responsif dengan Horizontal Scroll di Ponsel & Tablet) */}
            <div className="overflow-x-auto overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50">
                  <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                    <th className="w-[10%] py-2 px-3 text-center border-l border-r border-slate-200">No. Agenda</th>
                    <th className="w-[15%] py-2 px-3 text-center border-r border-slate-200">Asal Surat</th>
                    <th className="w-[18%] py-2 px-3 text-center border-r border-slate-200">Kategori</th>
                    <th className="w-[20%] py-2 px-3 text-center border-r border-slate-200">Sifat</th>
                    <th className="w-[12%] py-2 px-3 text-center border-r border-slate-200">Petugas</th>
                    <th className="w-[25%] py-2 px-3 text-center border-r border-slate-200">Status</th>
                    <th className="w-[10%] py-2 px-3 text-center border-r border-slate-200">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredSurat.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400">
                        Tidak ada data surat masuk yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedSurat.map((surat) => (
                      <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                        {/* 1. No Agenda */}
                        <td className="py-3 px-3 font-mono font-bold text-blue-900 whitespace-nowrap text-center border-l border-r border-slate-200">
                          <div className="font-bold text-blue-900 text-xs">{surat.no_agenda}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {formatWaktuInput(surat.tgl_input)}
                          </div>
                        </td>

                        {/* 2. Nomor & Asal Surat (Klik untuk buka Slide-Over Drawer) */}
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

                        {/* 3. Kategori */}
                        <td className="text-center border-r border-slate-200 py-3 px-3 whitespace-normal break-words leading-tight">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                            {surat.nama_kategori || 'Umum'}
                          </span>
                        </td>

                        {/* 4. Sifat */}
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

                        {/* 5. Petugas Input */}
                        <td className="py-3 px-3 whitespace-nowrap text-center border-r border-slate-200">
                          <span className="font-semibold text-slate-800">{surat.nama_petugas_loket}</span>
                        </td>

                        {/* 6. Status Surat Badge */}
                        <td className="py-3 px-3 whitespace-normal items-center break-words leading-tight text-center border-r border-slate-200">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${getStatusBadge(
                              surat.status_surat
                            )}`}
                          >
                            {surat.status_surat.replace(/_/g, ' ')}
                          </span>
                          {surat.status_surat === 'DIKEMBALIKAN_KE_LOKET' && (() => {
                            const s = surat as any;
                            const alasanTerbaru =
                              s.alasan_pengembalian ||
                              s.riwayat_pengembalian
                                ?.filter((r: any) => r.ke_role === 'LOKET')
                                .slice(-1)[0]?.alasan ||
                              'Butuh Perbaikan Scan';

                            return (
                              <div
                                className="text-[10px] text-red-600 mt-1 font-semibold gap-1 flex justify-center items-start whitespace-normal max-w-[200px] mx-auto"
                                title={alasanTerbaru}
                              >
                                <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                                <span className="line-clamp-2 text-left">{alasanTerbaru}</span>
                              </div>
                            );
                          })()}
                        </td>

                        {/* 7. Aksi */}
                        <td className="py-3 px-3 text-center flex flex-col items-center gap-1.5 border-r border-slate-200">
                          <button
                            onClick={() => onLihatSurat(surat)}
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg transition inline-flex items-center gap-1 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {surat.status_surat === 'DIKEMBALIKAN_KE_LOKET' && (
                            <button
                              type="button"
                              onClick={() => handleBuatUlang(surat)}
                              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-xs inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                              title="Isi ulang form berdasarkan surat ini"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {filteredSurat.length > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
                  <div>
                    Menampilkan <span className="font-bold text-slate-800">{indexOfFirstItem + 1}</span> –{' '}
                    <span className="font-bold text-slate-800">
                      {Math.min(indexOfLastItem, filteredSurat.length)}
                    </span>{' '}
                    dari <span className="font-bold text-slate-800">{filteredSurat.length}</span> surat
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

            {/* SLIDE-OVER DRAWER METADATA SURAT (DESAIN MODERN) */}
            {detailDrawerSurat &&
              createPortal(
                <div className="fixed inset-0 z-[999] flex justify-end bg-slate-950/45 backdrop-blur-[2px] transition-opacity">
                  {/* Area Klik Luar untuk Menutup */}
                  <div className="flex-1" onClick={() => setDetailDrawerSurat(null)} />

                  {/* Panel Laci Kanan */}
                  <div className="w-full max-w-md bg-slate-50 h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden">
                    {/* 1. AREA TOMBOL TUTUP DI SUDUT KANAN ATAS */}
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

                    {/* 2. KONTEN UTAMA (SCROLLABLE) */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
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
                              No. Surat:{' '}
                              <span className="text-slate-800">{detailDrawerSurat.no_surat}</span>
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

                      {/* Kartu Linimasa Tanggal (Timeline) */}
                      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-3">
                          Tanggal Surat
                        </span>

                        <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                          {/* Titik 1: Tanggal Surat Dibuat */}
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

                          {/* Titik 2: Tanggal Diinput Loket */}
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
          </div>
        )
      }
    </div >
  );
};