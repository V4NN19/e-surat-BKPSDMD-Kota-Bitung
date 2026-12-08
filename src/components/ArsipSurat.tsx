/**
- @file ArsipSurat.tsx
- @description Halaman Pengarsipan Surat Masuk & Naskah Dinas Internal BKPSDMD Kota Bitung
- Fitur: Arsipkan surat masuk & naskah internal, cari arsip, filter kategori & sifat, autocomplete pencarian, pagination tabel responsif
- Responsif: iOS, Android, Windows, Mac — semua browser
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { usePersuratan } from '../context/PersuratanContext';
import { SuratMasuk } from '../types';
import { createPortal } from 'react-dom';
import {
  Archive,
  Search,
  X,
  Tag,
  Filter,
  Eye,
  FolderOpen,
  CheckCircle,
  Calendar,
  FileText,
  ChevronDown,
  Sparkles,
  ArchiveRestore,
  Info,
  Send,
  ChevronRight,
  Building2,
  Clock,
  UserCheck,
  Image as ImageIcon,
  ExternalLink

} from 'lucide-react';

interface ArsipSuratProps {
  onLihatSurat: (surat: SuratMasuk) => void;
  onLihatSuratKeluar?: (surat: any) => void;
}

export const ArsipSurat: React.FC<ArsipSuratProps> = ({
  onLihatSurat,
  onLihatSuratKeluar
}) => {
  const {
    suratMasukList,
    suratKeluarList,
    kategoriList,
    arsipkanSurat,
    arsipkanSuratKeluar,
    batalArsip,
    currentUser
  } = usePersuratan();

  /* ─── State Pencarian & Filter ─── */
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filterKategori, setFilterKategori] = useState<number | 'semua'>('semua');
  const [filterSifat, setFilterSifat] = useState<string>('semua');
  const [filterTab, setFilterTab] = useState<'arsip' | 'belum_arsip'>('arsip');
  const [modalArsipOpen, setModalArsipOpen] = useState(false);
  const [targetSurat, setTargetSurat] = useState<SuratMasuk | null>(null);
  const [keteranganArsip, setKeteranganArsip] = useState('');
  const [activeJenisArsip, setActiveJenisArsip] = useState<'surat_masuk' | 'naskah_internal'>('surat_masuk');

  /* ─── State Pagination Tabel Arsip (4 item/halaman agar pas 1 layar) ─── */
  const [halamanMasuk, setHalamanMasuk] = useState<number>(1);
  const [halamanInternal, setHalamanInternal] = useState<number>(1);
  const ITEMS_PER_PAGE = 4;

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

  const searchRef = useRef<HTMLInputElement>(null);
  const suggestionRef = useRef<HTMLDivElement>(null);

  /* ─── Surat Masuk: arsip vs belum diarsip ─── */
  const suratArsip = suratMasukList.filter(
    (s) => s.status_surat === 'ARSIP' || Boolean(s.is_arsip)
  );
  const suratBisaDiarsip = suratMasukList.filter(
    (s) => s.status_surat === 'SELESAI' && !s.is_arsip
  );

  const tampilkanDaftar = filterTab === 'arsip' ? suratArsip : suratBisaDiarsip;

  /* ─── Naskah Dinas Internal: arsip vs siap diarsip ─── */
  const internalArsip = suratKeluarList.filter(
    (sk) => sk.status_persetujuan === 'DIARSIPKAN' || sk.status_persetujuan === 'DITERIMA_BAGIAN_TUJUAN'
  );
  const internalBisaDiarsip = suratKeluarList.filter(
    (sk) => sk.status_persetujuan === 'DITERIMA_BAGIAN_TUJUAN'
  );

  const tampilkanInternal = filterTab === 'arsip' ? internalArsip : internalBisaDiarsip;

  /* ─── Filter & Search Surat Masuk ─── */
  const filtered = tampilkanDaftar.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      s.no_agenda.toLowerCase().includes(q) ||
      s.asal_surat.toLowerCase().includes(q) ||
      s.perihal.toLowerCase().includes(q) ||
      s.no_surat.toLowerCase().includes(q) ||
      (s.nama_kategori || '').toLowerCase().includes(q);

    const matchKategori =
      filterKategori === 'semua' || s.id_kategori === filterKategori;

    const matchSifat =
      filterSifat === 'semua' || s.sifat === filterSifat;

    return matchSearch && matchKategori && matchSifat;
  });

  /* ─── Filter & Search Naskah Dinas Internal ─── */
  const filteredInternal = tampilkanInternal.filter((sk) => {
    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      (sk.no_draft || '').toLowerCase().includes(q) ||
      (sk.nama_bagian_pengirim || '').toLowerCase().includes(q) ||
      (sk.nama_bagian_tujuan || '').toLowerCase().includes(q) ||
      (sk.perihal || '').toLowerCase().includes(q) ||
      (sk.jenis_naskah || '').toLowerCase().includes(q);

    const matchSifat =
      filterSifat === 'semua' || sk.sifat === filterSifat;

    return matchSearch && matchSifat;
  });

  /* ─── Reset ke halaman 1 setiap kali pencarian / filter / tab berubah ─── */
  useEffect(() => {
    setHalamanMasuk(1);
    setHalamanInternal(1);
  }, [searchQuery, filterKategori, filterSifat, filterTab]);

  /* ─── Kalkulasi Pagination Surat Masuk ─── */
  const totalHalamanMasuk = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const halamanMasukAman = Math.min(halamanMasuk, totalHalamanMasuk);
  const startIndexMasuk = (halamanMasukAman - 1) * ITEMS_PER_PAGE;
  const endIndexMasuk = startIndexMasuk + ITEMS_PER_PAGE;
  const paginatedMasuk = filtered.slice(startIndexMasuk, endIndexMasuk);

  /* ─── Kalkulasi Pagination Naskah Internal ─── */
  const totalHalamanInternal = Math.max(1, Math.ceil(filteredInternal.length / ITEMS_PER_PAGE));
  const halamanInternalAman = Math.min(halamanInternal, totalHalamanInternal);
  const startIndexInternal = (halamanInternalAman - 1) * ITEMS_PER_PAGE;
  const endIndexInternal = startIndexInternal + ITEMS_PER_PAGE;
  const paginatedInternal = filteredInternal.slice(startIndexInternal, endIndexInternal);

  /* ─── Autocomplete: bangun saran dari surat masuk & naskah internal ─── */
  const buildSuggestions = useCallback(
    (q: string): string[] => {
      if (!q || q.length < 2) return [];
      const qLow = q.toLowerCase();
      const pool = new Set<string>();

      tampilkanDaftar.forEach((s) => {
        [s.no_agenda, s.asal_surat, s.perihal, s.no_surat, s.nama_kategori || ''].forEach(
          (field) => {
            field.split(/[\s,/\-]+/).forEach((word) => {
              if (word.length >= 2 && word.toLowerCase().startsWith(qLow)) {
                pool.add(word);
              }
            });
            if (field.toLowerCase().includes(qLow) && field.length < 60) {
              pool.add(field);
            }
          }
        );
      });

      tampilkanInternal.forEach((sk) => {
        [
          sk.no_draft || '',
          sk.nama_bagian_pengirim || '',
          sk.nama_bagian_tujuan || '',
          sk.perihal || '',
          sk.jenis_naskah || ''
        ].forEach((field) => {
          field.split(/[\s,/\-]+/).forEach((word) => {
            if (word.length >= 2 && word.toLowerCase().startsWith(qLow)) {
              pool.add(word);
            }
          });
          if (field.toLowerCase().includes(qLow) && field.length < 60) {
            pool.add(field);
          }
        });
      });

      return Array.from(pool)
        .sort((a, b) => a.localeCompare(b, 'id'))
        .slice(0, 8);
    },
    [tampilkanDaftar, tampilkanInternal]
  );

  const suggestions = buildSuggestions(searchQuery);

  /* ─── Tutup suggestion saat klik luar ─── */
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestionRef.current &&
        !suggestionRef.current.contains(e.target as Node) &&
        !searchRef.current?.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /* ─── Handler Arsipkan Surat Masuk ─── */
  const handleOpenArsip = (surat: SuratMasuk) => {
    setTargetSurat(surat);
    setKeteranganArsip('');
    setModalArsipOpen(true);
  };

  const handleConfirmArsip = () => {
    if (!targetSurat) return;
    arsipkanSurat(targetSurat.id, keteranganArsip.trim());
    setModalArsipOpen(false);
    setFilterTab('arsip');
  };

  const [trackingSurat, setTrackingSurat] = useState<SuratMasuk | null>(null);
  const [previewLampiranUrl, setPreviewLampiranUrl] = useState<string | null>(null);

  /* ─── Handler Batalkan Arsip Surat Masuk ─── */
  const handleBatalArsip = (id: number) => {
    if (window.confirm('Batalkan pengarsipan surat ini? Surat akan dikembalikan ke daftar aktif.')) {
      batalArsip(id);
    }
  };

  /* ─── Badge sifat surat ─── */
  const sifatColor = (sifat: string) => {
    if (sifat === 'Sangat Segera') return 'bg-red-100 text-red-800 border-red-300';
    if (sifat === 'Segera') return 'bg-amber-100 text-amber-800 border-amber-300';
    if (sifat === 'Rahasia') return 'bg-slate-700 text-white border-slate-600';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const canArchive =
    currentUser?.role === 'SEKRETARIAT' ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'KEPALA_BADAN' ||
    currentUser?.role === 'KEPALA_BAGIAN';

  const canArchiveInternal =
    currentUser?.role === 'SEKRETARIAT' || currentUser?.role === 'ADMIN';

  const formatWaktuInput = (tgl?: string) => {
    if (!tgl) return '-';
    return (
      new Date(tgl).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }) +
      ' • ' +
      new Date(tgl).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }) +
      ' WITA'
    );
  };

  return (
    <div className="space-y-2.5">
      {/* Header Judul Ringkas */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none">ARSIP SURAT</h3>
          <p className="text-slate-500 text-xs mt-1">Daftar surat yang sudah diarsipkan</p>
        </div>

        <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            onClick={() => setFilterTab('arsip')}
            className={`px-3.5 py-1.5 rounded-lg transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${filterTab === 'arsip'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Archive className="w-3.5 h-3.5 shrink-0" />
            <span>Daftar Arsip ({suratArsip.length + internalArsip.length})</span>
          </button>
        </div>
      </div>

      {/* ─── PANEL PENCARIAN + FILTER RINGKAS ─── */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-3 sm:p-3.5 space-y-2.5">
        <div className="flex flex-col lg:flex-row gap-2.5">
          {/* Baris Pencarian */}
          <div className="relative flex-1">
            <div className="relative flex items-center">
              <Search className="absolute left-3 w-4 h-4 text-slate-400 shrink-0 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Cari no. agenda, no. draft, asal/bagian, perihal, no. surat..."
                className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-teal-500 focus:outline-none focus:bg-white transition"
                autoComplete="off"
              />
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(''); setShowSuggestions(false); }}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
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
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchQuery(sug);
                      setShowSuggestions(false);
                      searchRef.current?.focus();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-900 transition flex items-center gap-2 border-b border-slate-50 last:border-0"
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

          {/* Filter Kategori + Sifat + Info Hasil dalam 1 baris di layar desktop */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Tag className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-teal-500 pointer-events-none" />
              <select
                value={filterKategori}
                onChange={(e) =>
                  setFilterKategori(e.target.value === 'semua' ? 'semua' : Number(e.target.value))
                }
                className="pl-7 pr-6 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-teal-500 focus:outline-none appearance-none cursor-pointer hover:bg-white transition min-w-[145px]"
              >
                <option value="semua">Semua Kategori</option>
                {kategoriList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama_kategori}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative">
              <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-teal-500 pointer-events-none" />
              <select
                value={filterSifat}
                onChange={(e) => setFilterSifat(e.target.value)}
                className="pl-7 pr-6 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-teal-500 focus:outline-none appearance-none cursor-pointer hover:bg-white transition min-w-[140px]"
              >
                <option value="semua">Semua Sifat Surat</option>
                <option value="Segera">Segera</option>
                <option value="Sangat Segera">Sangat Segera</option>
                <option value="Rahasia">Rahasia</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 px-1">
              <FileText className="w-3.5 h-3.5 text-teal-500 shrink-0" />
              <span>
                <strong className="text-slate-800">{filtered.length + filteredInternal.length}</strong> /{' '}
                <strong className="text-slate-800">{tampilkanDaftar.length + tampilkanInternal.length}</strong> berkas
              </span>
              {(searchQuery || filterKategori !== 'semua' || filterSifat !== 'semua') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterKategori('semua');
                    setFilterSifat('semua');
                  }}
                  className="ml-1 px-2 py-0.5 bg-red-50 text-red-600 rounded-lg border border-red-200 hover:bg-red-100 font-semibold text-[10px] transition cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── GABUNGAN TABEL SURAT MASUK & NASKAH INTERNAL DENGAN TAB + PAGINATION ─── */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        {/* Header Tab Navigasi */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Tab 1: Surat Masuk */}
            <button
              type="button"
              onClick={() => {
                setActiveJenisArsip('surat_masuk');
                setHalamanMasuk(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${activeJenisArsip === 'surat_masuk'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {filterTab === 'arsip' ? (
                <Archive className="w-3.5 h-3.5" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5" />
              )}
              <span>
                {filterTab === 'arsip'
                  ? 'Daftar Surat Masuk Diarsipkan'
                  : 'Surat Masuk Selesai & Siap Diarsipkan'}
              </span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${activeJenisArsip === 'surat_masuk'
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-200 text-slate-700'
                  }`}
              >
                {filtered.length}
              </span>
            </button>

            {/* Tab 2: Naskah Dinas Internal */}
            <button
              type="button"
              onClick={() => {
                setActiveJenisArsip('naskah_internal');
                setHalamanInternal(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${activeJenisArsip === 'naskah_internal'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {filterTab === 'arsip'
                  ? 'Daftar Naskah Dinas Internal Diarsipkan'
                  : 'Naskah Dinas Internal Siap Diarsipkan'}
              </span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${activeJenisArsip === 'naskah_internal'
                  ? 'bg-indigo-700 text-white'
                  : 'bg-slate-200 text-slate-700'
                  }`}
              >
                {filteredInternal.length}
              </span>
            </button>
          </div>

          {activeJenisArsip === 'surat_masuk' && filterTab === 'belum_arsip' && canArchive && (
            <div className="flex items-center gap-1.5 text-[10px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              <Info className="w-3 h-3" />
              <span>Hanya surat masuk berstatus SELESAI yang bisa diarsip</span>
            </div>
          )}
        </div>

        {/* Konten Tabel Berdasarkan Tab yang Dipilih */}
        <div className="p-2.5 space-y-2.5">
          {activeJenisArsip === 'surat_masuk' ? (
            /* ─── ISI TAB 1: TABEL SURAT MASUK + PAGINATION MODEL HALAMAN ANGKA ─── */
            <>
              <div className="w-full overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full min-w-[760px] text-left text-xs border-collapse">
                  <thead className="bg-slate-50">
                    <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200 text-[10px]">
                      <th className="w-[15%] py-2 px-2 text-center border-r border-slate-200">No. Agenda</th>
                      <th className="w-[23%] py-2 px-2 text-center border-r border-slate-200">Asal Surat</th>
                      <th className="w-[15%] py-2 px-2 text-center border-r border-slate-200">Kategori</th>
                      <th className="w-[11%] py-2 px-2 text-center border-r border-slate-200">Sifat</th>
                      <th className="w-[11%] py-2 px-2 text-center border-r border-slate-200">Tgl. Surat</th>
                      {filterTab === 'arsip' && (
                        <th className="w-[11%] py-2 px-2 text-center border-r border-slate-200">Tgl. Arsip</th>
                      )}
                      <th className="w-[14%] py-2 px-2 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                    {paginatedMasuk.length === 0 ? (
                      <tr>
                        <td
                          colSpan={filterTab === 'arsip' ? 7 : 6}
                          className="text-center py-8 text-slate-400"
                        >
                          <div className="flex flex-col items-center gap-1.5">
                            <Archive className="w-8 h-8 text-slate-200" />
                            <p className="font-semibold text-slate-500 text-xs">
                              {searchQuery || filterKategori !== 'semua' || filterSifat !== 'semua'
                                ? 'Tidak ditemukan surat masuk yang sesuai filter'
                                : filterTab === 'arsip'
                                  ? 'Belum ada surat masuk yang diarsipkan'
                                  : 'Tidak ada surat masuk yang siap diarsipkan'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginatedMasuk.map((surat) => {
                        const rawTglSurat = (surat as any).tgl_surat || (surat as any).tanggal_surat;
                        const rawTglArsip = (surat as any).tgl_arsip;

                        return (
                          <tr key={surat.id} className="hover:bg-teal-50/40 transition group">
                            <td className="py-1.5 px-2 font-mono font-bold text-center text-slate-900 text-[11px] border-r border-slate-200">
                              {surat.no_agenda}
                            </td>

                            {/* Kolom Asal Surat (Klik untuk buka Slide-Over Drawer) */}
                            <td className="py-1.5 px-2 text-center border-r border-slate-200">
                              <button
                                type="button"
                                onClick={() => setDetailDrawerSurat(surat)}
                                className="inline-flex items-center justify-center gap-1 max-w-[200px] mx-auto font-bold text-slate-900 hover:text-emerald-700 text-[11px] transition cursor-pointer group/btn"
                                title="Klik untuk melihat detail metadata surat"
                              >
                                <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover/btn:decoration-emerald-500 underline-offset-4">
                                  {surat.asal_surat}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover/btn:text-emerald-600 group-hover/btn:translate-x-0.5 transition-all" />
                              </button>
                              <p className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">
                                {surat.no_surat}
                              </p>
                            </td>

                            <td className="py-1.5 px-2 text-center border-r border-slate-200">
                              <span className="inline-block leading-tight px-2 py-0.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">
                                {surat.nama_kategori || '-'}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-center border-r border-slate-200">
                              <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${sifatColor(surat.sifat)}`}>
                                {surat.sifat}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-slate-600 text-[11px] text-center border-r border-slate-200">
                              <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                                <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{rawTglSurat ? String(rawTglSurat).slice(0, 10) : '-'}</span>
                              </div>
                            </td>
                            {filterTab === 'arsip' && (
                              <td className="py-1.5 px-2 text-teal-700 text-[11px] text-center border-r border-slate-200">
                                <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                                  <CheckCircle className="w-3 h-3 text-teal-500 shrink-0" />
                                  <span>{rawTglArsip ? String(rawTglArsip).slice(0, 10) : '—'}</span>
                                </div>
                              </td>
                            )}
                            <td className="py-1.5 px-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => onLihatSurat(surat)}
                                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 transition text-[10px] cursor-pointer"
                                  title="Lihat Detail"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Lihat</span>
                                </button>

                                {filterTab === 'belum_arsip' && canArchive && (
                                  <button
                                    onClick={() => handleOpenArsip(surat)}
                                    className="px-2 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold inline-flex items-center gap-1 transition text-[10px] shadow-xs cursor-pointer"
                                  >
                                    <Archive className="w-3 h-3" />
                                    <span>Arsipkan</span>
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

              {/* Pagination Surat Masuk (Model Halaman Angka) */}
              {filtered.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-1 text-xs text-slate-600">
                  <span>
                    Menampilkan{' '}
                    <strong className="text-slate-900">
                      {startIndexMasuk + 1} – {Math.min(endIndexMasuk, filtered.length)}
                    </strong>{' '}
                    dari <strong className="text-slate-900">{filtered.length}</strong> surat
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={halamanMasukAman <= 1}
                      onClick={() => setHalamanMasuk((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      &larr; Sebelumnya
                    </button>

                    {Array.from({ length: totalHalamanMasuk }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setHalamanMasuk(pageNum)}
                        className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${halamanMasukAman === pageNum
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={halamanMasukAman >= totalHalamanMasuk}
                      onClick={() => setHalamanMasuk((p) => Math.min(totalHalamanMasuk, p + 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      Selanjutnya &rarr;
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* ─── ISI TAB 2: TABEL NASKAH DINAS INTERNAL + PAGINATION MODEL HALAMAN ANGKA ─── */
            <>
              <div className="w-full overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full min-w-[760px] text-left text-xs border-collapse">
                  <thead className="bg-slate-50">
                    <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200 text-[10px]">
                      <th className="w-[18%] py-2 px-2 text-center border-r border-slate-200">No. Draft</th>
                      <th className="w-[26%] py-2 px-2 text-center border-r border-slate-200">Asal Surat</th>
                      <th className="w-[18%] py-2 px-2 text-center border-r border-slate-200">Bagian Tujuan</th>
                      <th className="w-[11%] py-2 px-2 text-center border-r border-slate-200">Sifat</th>
                      <th className="w-[13%] py-2 px-2 text-center border-r border-slate-200">Status</th>
                      <th className="w-[14%] py-2 px-2 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                    {paginatedInternal.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-slate-400">
                          <p className="font-semibold text-slate-500 text-xs">
                            {filterTab === 'arsip'
                              ? 'Belum ada naskah dinas internal yang diarsipkan'
                              : 'Tidak ada naskah internal yang siap diarsipkan'}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      paginatedInternal.map((sk) => (
                        <tr key={sk.id} className="hover:bg-indigo-50/40 transition">
                          <td className="py-1.5 px-2 font-mono font-bold text-slate-900 text-[11px] text-center border-r border-slate-200">
                            <div>{sk.no_draft}</div>
                            <span className="mt-0.5 inline-block px-1.5 py-0.2 text-[9px] font-bold rounded bg-indigo-100 text-indigo-800">
                              {sk.jenis_naskah || 'Nota Dinas'}
                            </span>
                          </td>

                          {/* Kolom Asal Surat untuk Naskah Internal (Klik untuk buka Slide-Over Drawer) */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-200">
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
                              className="inline-flex items-center justify-center gap-1 max-w-[210px] mx-auto font-bold text-slate-900 hover:text-emerald-700 text-[11px] transition cursor-pointer group/btn"
                              title="Klik untuk melihat detail metadata naskah"
                            >
                              <span className="line-clamp-1 underline decoration-dotted decoration-slate-300 group-hover/btn:decoration-emerald-500 underline-offset-4">
                                Dari: {sk.nama_bagian_pengirim}
                              </span>
                              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover/btn:text-emerald-600 group-hover/btn:translate-x-0.5 transition-all" />
                            </button>
                            <p className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">
                              {sk.no_draft}
                            </p>
                          </td>

                          <td className="py-1.5 px-2 text-center font-bold text-purple-900 text-[11px] border-r border-slate-200">
                            {sk.nama_bagian_tujuan}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-200">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${sifatColor(sk.sifat)}`}>
                              {sk.sifat}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-200">
                            {sk.status_persetujuan === 'DIARSIPKAN' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-300 inline-block">
                                DIARSIPKAN
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 inline-block">
                                SUDAH DILIHAT
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 px-2 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {onLihatSuratKeluar && (
                                <button
                                  onClick={() => onLihatSuratKeluar(sk)}
                                  className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold inline-flex items-center gap-1 transition text-[10px] cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Lihat</span>
                                </button>
                              )}

                              {filterTab === 'belum_arsip' && canArchiveInternal && (
                                <button
                                  onClick={() => {
                                    if (window.confirm(`Arsipkan naskah internal ${sk.no_draft}?`)) {
                                      arsipkanSuratKeluar(sk.id);
                                      setFilterTab('arsip');
                                    }
                                  }}
                                  className="px-2 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold inline-flex items-center gap-1 transition text-[10px] shadow-xs cursor-pointer"
                                >
                                  <Archive className="w-3 h-3" />
                                  <span>Arsipkan</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Naskah Internal (Model Halaman Angka) */}
              {filteredInternal.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-1 text-xs text-slate-600">
                  <span>
                    Menampilkan{' '}
                    <strong className="text-slate-900">
                      {startIndexInternal + 1} – {Math.min(endIndexInternal, filteredInternal.length)}
                    </strong>{' '}
                    dari <strong className="text-slate-900">{filteredInternal.length}</strong> naskah
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={halamanInternalAman <= 1}
                      onClick={() => setHalamanInternal((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      &larr; Sebelumnya
                    </button>

                    {Array.from({ length: totalHalamanInternal }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setHalamanInternal(pageNum)}
                        className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${halamanInternalAman === pageNum
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={halamanInternalAman >= totalHalamanInternal}
                      onClick={() => setHalamanInternal((p) => Math.min(totalHalamanInternal, p + 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      Selanjutnya &rarr;
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ─── MODAL KONFIRMASI ARSIP SURAT MASUK ─── */}
      {modalArsipOpen && targetSurat && (
        <div
          onClick={() => setModalArsipOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-teal-700 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Archive className="w-4 h-4" />
                <span className="text-sm font-bold">Konfirmasi Pengarsipan Surat</span>
              </div>
              <button
                type="button"
                onClick={() => setModalArsipOpen(false)}
                className="p-1 rounded-lg hover:bg-teal-600 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <p className="font-mono font-bold text-slate-900">{targetSurat.no_agenda}</p>
                <p className="font-semibold text-slate-700">{targetSurat.asal_surat}</p>
                <p className="text-slate-500 italic">"{targetSurat.perihal}"</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Keterangan / Catatan Arsip (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={keteranganArsip}
                  onChange={(e) => setKeteranganArsip(e.target.value)}
                  placeholder="Contoh: Disimpan di ordner Bidang Mutasi rak 2..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalArsipOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmArsip}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Arsipkan Sekarang</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ─── SLIDE-OVER DRAWER METADATA SURAT ─── */}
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
  );
};