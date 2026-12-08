/**
 * @file KepalaBadanDashboard.tsx
 * @description Dashboard Eksekutif Kepala BKPSDMD Kota Bitung (Disposisi Digital & Persetujuan Surat Keluar)
 * Status persuratan (Menunggu Disposisi, Terverifikasi, Tolak/Revisi) ditempatkan langsung di dalam Daftar Surat
 * Responsif untuk semua perangkat (iOS, Android, Windows, Mac)
 */

import React, { useState, useEffect, useMemo } from 'react';
import LOGO_KOTA_BITUNG_SULAWESI_UTARA from '../../assets/LOGO_KOTA_BITUNG_SULAWESI_UTARA.png'
import { usePersuratan } from '../../context/PersuratanContext';
import { SuratMasuk, SuratKeluar } from '../../types';
import {
  Crown,
  CheckCircle,
  Clock,
  Eye,
  RotateCcw,
  Search,
  BarChart3,
  Download,
  Printer,
  FileSignature,
  ChevronRight,
  FileText,
  X,
  Calendar,
  Tag,
  UserCheck,
  Building2,
  Check,
  ImageIcon,
  ExternalLink,
  User

} from 'lucide-react';
import { createPortal } from 'react-dom';

interface KepalaBadanDashboardProps {
  onLihatSuratMasuk: (surat: SuratMasuk) => void;
  onLihatSuratKeluar: (surat: SuratKeluar) => void;
  activeMenu?: string;
  onSelectMenu?: (menu: string) => void;
}

export const KepalaBadanDashboard: React.FC<KepalaBadanDashboardProps> = ({
  onLihatSuratMasuk,
  onLihatSuratKeluar,
  activeMenu: externalActiveMenu,
  onSelectMenu
}) => {
  const {
    suratMasukList,
    suratKeluarList,
    bagianList,
    instruksiList,
    buatDisposisi,
    setujuiSuratKeluar,
    kembalikanRevisiSuratKeluar
  } = usePersuratan();




  const [internalTab, setInternalTab] = useState<string>('surat_masuk');
  const [statusFilter, setStatusFilter] = useState<string>('menunggu');
  const [searchQuery, setSearchQuery] = useState('');
  const currentView = externalActiveMenu || internalTab;

  const [halamanPemantauan, setHalamanPemantauan] = useState<number>(1);
  const ITEMS_PER_PAGE_PEMANTAUAN = 8;

  const [halamanDisposisi, setHalamanDisposisi] = useState<number>(1);
  const ITEMS_PER_PAGE_DISPOSISI = 8;

  const [tabPersetujuanKeluar, setTabPersetujuanKeluar] = useState<'menunggu' | 'disetujui' | 'revisi' | 'semua'>('menunggu');
  const [searchPersetujuanKeluar, setSearchPersetujuanKeluar] = useState<string>('');
  const [halamanPersetujuanKeluar, setHalamanPersetujuanKeluar] = useState<number>(1);
  const ITEMS_PER_PAGE_PERSETUJUAN = 5;

  const handleTabChange = (view: string) => {
    setInternalTab(view);
    onSelectMenu?.(view);
  };
  useEffect(() => {
    if (currentView === 'surat_masuk') {
      setStatusFilter('menunggu');
    }
    if (currentView === 'persetujuan_keluar') {
      setTabPersetujuanKeluar('menunggu');
      setHalamanPersetujuanKeluar(1);
    }
  }, [currentView]);

  const [detailDrawerSurat, setDetailDrawerSurat] = useState<SuratMasuk | null>(null);

  const formatTanggalSurat = (tgl?: string) => {
    if (!tgl) return '-';
    return new Date(tgl).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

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

  const [trackingSurat, setTrackingSurat] = useState<SuratMasuk | null>(null);
  const [previewLampiranUrl, setPreviewLampiranUrl] = useState<string | null>(null);

  // Modal Lembar Disposisi Digital
  const [modalDisposisiOpen, setModalDisposisiOpen] = useState(false);
  const [targetSuratDisposisi, setTargetSuratDisposisi] = useState<SuratMasuk | null>(null);
  const [selectedBagianTujuan, setSelectedBagianTujuan] = useState<number>(bagianList[1]?.id || 2);
  const [checkedPenerima, setCheckedPenerima] = useState<string[]>([]);
  const [instansiTerkait, setInstansiTerkait] = useState<string>('');
  const [selectedInstruksi, setSelectedInstruksi] = useState<string[]>([]);
  const [catatanKepala, setCatatanKepala] = useState('');

  // Modal Kembalikan untuk Revisi Surat Keluar
  const [modalRevisiKeluarOpen, setModalRevisiKeluarOpen] = useState(false);
  const [targetSuratRevisi, setTargetSuratRevisi] = useState<SuratKeluar | null>(null);
  const [catatanRevisiKeluar, setCatatanRevisiKeluar] = useState('');

  const [penerimaTerpilih, setPenerimaTerpilih] = useState<string[]>([]);

  const [detailSuratModal, setDetailSuratModal] = useState<SuratMasuk | null>(null);


  const togglePenerima = (jabatan: string) => {
    setPenerimaTerpilih((prev) =>
      prev.includes(jabatan)
        ? prev.filter((item) => item !== jabatan)
        : [...prev, jabatan]
    );
  };

  const formatTanggalIndo = (tgl?: string) => {
    if (!tgl) return '-';
    const date = new Date(tgl);
    if (isNaN(date.getTime())) return tgl;
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  // Perhitungan Status Persuratan
  const menungguDisposisi = suratMasukList.filter(
    (s: any) => s.status_surat === 'MENUNGGU_DISPOSISI_KEPALA_BADAN'
  );
  const terverifikasiList = suratMasukList.filter(
    (s) =>
      s.status_surat === 'DISPOSISI_DIBUAT' ||
      s.status_surat === 'DITERUSKAN_KE_BAGIAN' ||
      s.status_surat === 'SEDANG_DIPROSES' ||
      s.status_surat === 'SELESAI'
  );
  const revisiKeluarList = suratKeluarList.filter(
    (sk) => sk.status_persetujuan === 'REVISI'
  );
  const dikembalikanBagianList = suratMasukList.filter(
    (s: any) => s.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT'
  );
  const suratKeluarMenungguApproval = suratKeluarList.filter(
    (sk) => sk.status_persetujuan === 'PENGAJUAN_KE_KEPALA_BADAN'
  );
  const totalMenungguDisposisi = menungguDisposisi.length;

  const totalDiprosesBidang = suratMasukList.filter(
    (s: any) => s.status_surat === 'DITERUSKAN_KE_BAGIAN' || s.status_surat === 'SEDANG_DIPROSES'
  ).length;

  const totalSelesai = suratMasukList.filter(
    (s: any) => s.status_surat === 'SELESAI'
  ).length;

  const totalSuratKeluar = suratKeluarList.length;

  // Filter Surat Masuk untuk Tampilan Daftar Surat
  const filteredSuratMasuk = suratMasukList.filter((s) => {
    const matchesSearch =
      s.no_agenda.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.no_surat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.asal_surat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.perihal.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'menunggu') {
      return s.status_surat === 'MENUNGGU_DISPOSISI_KEPALA_BADAN';
    }
    if (statusFilter === 'terverifikasi') {
      return (
        s.status_surat === 'DISPOSISI_DIBUAT' ||
        s.status_surat === 'DITERUSKAN_KE_BAGIAN' ||
        s.status_surat === 'SEDANG_DIPROSES' ||
        s.status_surat === 'SELESAI'
      );
    }
    if (statusFilter === 'dikembalikan') {
      return s.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT';
    }
    return true;
  });

  // Helper Lokasi / Posisi Terakhir Surat
  const getPosisiTerakhir = (surat: SuratMasuk) => {
    switch (surat.status_surat) {
      case 'MENUNGGU_VERIFIKASI_SEKRETARIAT':
        return { text: 'Sekretariat (Verifikasi Berkas)', color: 'text-amber-700 bg-amber-50 border-amber-200' };
      case 'DIKEMBALIKAN_KE_LOKET':
        return { text: 'Loket (Menunggu Perbaikan Berkas)', color: 'text-red-700 bg-red-50 border-red-200' };
      case 'MENUNGGU_DISPOSISI_KEPALA_BADAN':
        return { text: 'Meja Kerja Kepala Badan (Disposisi)', color: 'text-blue-700 bg-blue-50 border-blue-200 font-bold' };
      case 'DISPOSISI_DIBUAT':
        return { text: 'Sekretariat (Penerusan ke Bagian)', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' };
      case 'DITERUSKAN_KE_BAGIAN':
      case 'SEDANG_DIPROSES':
        return {
          text: `${surat.disposisi?.nama_bagian_tujuan || 'Bidang Terkait'} (Pengerjaan)`,
          color: 'text-purple-700 bg-purple-50 border-purple-200'
        };
      case 'DIKEMBALIKAN_KE_SEKRETARIAT':
        return { text: 'Sekretariat (Salah Sasaran Disposisi)', color: 'text-amber-800 bg-amber-100 border-amber-300' };
      case 'SELESAI':
        return { text: 'Arsip Selesai Ditindaklanjuti', color: 'text-emerald-700 bg-emerald-50 border-emerald-200 font-bold' };
      default:
        return { text: 'Dalam Proses', color: 'text-slate-700 bg-slate-50 border-slate-200' };
    }
  };

  // Handler Buka Modal Lembar Disposisi
  const handleOpenDisposisiModal = (surat: SuratMasuk) => {
    setTargetSuratDisposisi(surat);
    if (surat.disposisi) {
      setSelectedBagianTujuan(surat.disposisi.id_bagian_tujuan);
      setSelectedInstruksi(surat.disposisi.instruksi);
      setCatatanKepala(surat.disposisi.catatan_kepala || '');
    } else {
      setSelectedBagianTujuan(bagianList[1]?.id || 2);
      setSelectedInstruksi([instruksiList[0]?.instruksi || 'Tindaklanjuti Sesuai Ketentuan Perundang-Undangan']);
      setCatatanKepala('');
    }
    setModalDisposisiOpen(true);
  };

  // Handler Kirim Lembar Disposisi
  const handleConfirmDisposisi = () => {
    if (!targetSuratDisposisi) return;
    if (selectedInstruksi.length === 0) {
      alert('Pilihlah setidaknya satu instruksi petunjuk disposisi.');
      return;
    }
    if (checkedPenerima.length === 0 || !selectedBagianTujuan) {
      alert('Silakan pilih minimal 1 tujuan pada bagian "Diteruskan Kepada Sdr." terlebih dahulu.');
      return;
    }

    buatDisposisi(
      targetSuratDisposisi.id,
      selectedBagianTujuan,
      selectedInstruksi,
      catatanKepala.trim()
    );

    setModalDisposisiOpen(false);
    alert(`Lembar disposisi untuk surat ${targetSuratDisposisi.no_agenda} berhasil diterbitkan dan dikirim ke Sekretariat (STATUS: DISPOSISI_DIBUAT).`);
  };

  const [revisiTargetSurat, setRevisiTargetSurat] = useState<SuratKeluar | null>(null);

  // Handler Buka Modal Revisi Surat Keluar
  const handleOpenRevisiKeluar = (surat: SuratKeluar) => {
    setTargetSuratRevisi(surat);
    setCatatanRevisiKeluar('');
    setModalRevisiKeluarOpen(true);
  };

  const handleConfirmRevisiKeluar = () => {
    if (!targetSuratRevisi) return;
    if (!catatanRevisiKeluar.trim()) {
      alert('Mohon cantumkan rincian instruksi revisi untuk Bagian pembuat surat.');
      return;
    }

    kembalikanRevisiSuratKeluar(targetSuratRevisi.id, catatanRevisiKeluar.trim());
    setModalRevisiKeluarOpen(false);
    alert(`Konsep naskah ${targetSuratRevisi.no_draft} dikembalikan ke Kepala Bagian dengan catatan revisi.`);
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

    suratMasukList.forEach((sm: any) => {
      const idx = getBulanIndex(sm.tgl_input || sm.created_at || sm.tgl_surat);
      if (idx !== null) {
        hasil[idx].masuk += 1;
        if (sm.disposisi) hasil[idx].disposisi += 1;
        if (sm.status_surat === 'ARSIP' || sm.status_surat === 'SELESAI' || sm.disposisi) {
          hasil[idx].selesai += 1;
        }
      }
    });

    suratKeluarList.forEach((sk: any) => {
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

  const [searchPemantauan, setSearchPemantauan] = useState('');

  const TIGA_HARI_MS = 3 * 24 * 60 * 60 * 1000;
  const sekarangMs = Date.now();

  const filteredSuratPemantauan = suratMasukList.filter((surat) => {
    // Sembunyikan otomatis surat SELESAI / ARSIP yang sudah lewat > 3 hari
    if (surat.status_surat === 'SELESAI' || surat.status_surat === 'ARSIP') {
      const waktuAcuanStr =
        (surat as any).updated_at ||
        (surat as any).tgl_selesai ||
        (surat as any).tgl_arsip ||
        (surat.disposisi as any)?.tgl_selesai ||
        surat.tgl_input;

      if (waktuAcuanStr) {
        const waktuAcuanMs = new Date(waktuAcuanStr).getTime();
        if (!Number.isNaN(waktuAcuanMs) && sekarangMs - waktuAcuanMs > TIGA_HARI_MS) {
          return false;
        }
      }
    }

    const q = searchPemantauan.toLowerCase().trim();
    if (!q) return true;
    const posisi = getPosisiTerakhir(surat);
    return (
      surat.no_agenda?.toLowerCase().includes(q) ||
      surat.asal_surat?.toLowerCase().includes(q) ||
      surat.perihal?.toLowerCase().includes(q) ||
      surat.no_surat?.toLowerCase().includes(q) ||
      surat.sifat?.toLowerCase().includes(q) ||
      posisi.text?.toLowerCase().includes(q)
    );
  });

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();
  const [jenisRekap, setJenisRekap] = useState<'mingguan' | 'bulanan' | 'tahunan'>('bulanan');
  const [bulanRekap, setBulanRekap] = useState<number>(currentMonth);
  const [tahunRekap, setTahunRekap] = useState<number>(currentYear);
  const [offset5Tahun, setOffset5Tahun] = useState<number>(0);
  const [tabTampilanRekap, setTabTampilanRekap] = useState<'grafik' | 'tabel'>('grafik');
  const [halamanTabelRekap, setHalamanTabelRekap] = useState<number>(1);
  const [kartuStatistikAktif, setKartuStatistikAktif] = useState<'masuk' | 'keluar' | 'disposisi' | null>(null);

  const [searchKartuStatistik, setSearchKartuStatistik] = useState<string>('');
  const [halamanKartuStatistik, setHalamanKartuStatistik] = useState<number>(1);

  return (
    <div className="space-y-1">
      {currentView === 'eksekutif' && (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-2">
          <div>
            <h1 className="text-[28px] font-black text-slate-900 tracking-tight">
              DASHBOARD KEPALA BKPSDMD KOTA BITUNG
            </h1>
            <p className="text-xs text-slate-500">
              Pemantauan arus surat masuk, disposisi, dan kinerja persuratan secara real-time
            </p>
          </div>

          {/* 2 Notifikasi Terpisah: Disposisi Surat & Persetujuan Surat Keluar */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Tombol Notifikasi 1: Disposisi Surat Masuk */}
            <button
              type="button"
              onClick={() => handleTabChange('surat_masuk')}
              className={`group flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shadow-2xs ${totalMenungguDisposisi > 0
                ? 'bg-amber-50 hover:bg-amber-100/80 border-amber-200 text-amber-950'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                }`}
              title="Klik untuk membuka menu Disposisi Surat"
            >
              <div
                className={`relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${totalMenungguDisposisi > 0
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-100 text-slate-400'
                  }`}
              >
                <FileText className="w-4 h-4" />
                {totalMenungguDisposisi > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-white animate-pulse" />
                )}
              </div>

              <div className="leading-tight">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Disposisi Surat
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs font-extrabold">
                    {totalMenungguDisposisi > 0
                      ? `${totalMenungguDisposisi} Menunggu`
                      : 'Semua Selesai'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>

            {/* Tombol Notifikasi 2: Persetujuan Surat Keluar */}
            <button
              type="button"
              onClick={() => handleTabChange('persetujuan_keluar')}
              className={`group flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shadow-2xs ${suratKeluarMenungguApproval.length > 0
                ? 'bg-indigo-50 hover:bg-indigo-100/80 border-indigo-200 text-indigo-950'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                }`}
              title="Klik untuk membuka menu Pemeriksaan & Persetujuan Surat Keluar"
            >
              <div
                className={`relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${suratKeluarMenungguApproval.length > 0
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-400'
                  }`}
              >
                <FileSignature className="w-4 h-4" />
                {suratKeluarMenungguApproval.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-white animate-pulse" />
                )}
              </div>

              <div className="leading-tight">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Persetujuan Keluar
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs font-extrabold">
                    {suratKeluarMenungguApproval.length > 0
                      ? `${suratKeluarMenungguApproval.length} Perlu Diperiksa`
                      : 'Tidak Ada Antrean'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {currentView === 'eksekutif' && (() => {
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

        // Helper parsing tanggal fleksibel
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
        const totalRasio = totalMasuk > 0 ? Math.round((totalDisposisi / totalMasuk) * 100) : 0;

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

        const handleExportPDF = () => {
          const rowsHtml = dataRekap
            .map((r, idx) => {
              const rasio = r.masuk > 0 ? Math.round((r.disposisi / r.masuk) * 100) : 0;
              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td>${r.label}</td>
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
                <title>${judulPeriode}</title>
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
                  <h3>PEMERINTAH KOTA BITUNG</h3>
                  <h2>BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA DAERAH</h2>
                  <p>${judulPeriode}</p>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>${labelKolomPeriode}</th>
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
            </html>
          `);

          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
            printWindow.print();
            printWindow.close();
          }, 300);
        };

        const handleExportExcel = () => {
          const rowsHtml = dataRekap
            .map((r, idx) => {
              const rasio = r.masuk > 0 ? Math.round((r.disposisi / r.masuk) * 100) : 0;
              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td>${r.label}</td>
                  <td style="text-align:center;">${r.masuk}</td>
                  <td style="text-align:center;">${r.keluar}</td>
                  <td style="text-align:center;">${r.disposisi}</td>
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
                <h3>${judulPeriode.toUpperCase()}</h3>
                <table border="1">
                  <thead>
                    <tr style="background-color:#047857; color:#ffffff; font-weight:bold;">
                      <th>No</th>
                      <th>${labelKolomPeriode}</th>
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
          link.download = `Rekapitulasi_Persuratan_BKPSDMD_${jenisRekap}_${tahunRekap}.xls`;
          link.click();
          URL.revokeObjectURL(url);
        };

        return (
          <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 space-y-4">
            {/* Header & Tombol Aksi (Ekspor PDF + Ekspor Excel) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-emerald-600" />
                  <span>{judulPeriode}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Grafik tata kelola: Surat Masuk, Surat Keluar Internal, dan Lembar Disposisi Kepala Badan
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
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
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

            {/* 3 Kartu Ringkasan Statistik Periode Terpilih (Klik untuk Rincian Surat) */}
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

              const cocokPeriode = (tglStr?: string) => {
                if (!tglStr) return false;
                const d = new Date(tglStr);
                if (Number.isNaN(d.getTime())) return false;
                const thn = d.getFullYear();
                const bln = d.getMonth();

                if (jenisRekap === 'mingguan') return thn === tahunRekap && bln === bulanRekap;
                if (jenisRekap === 'bulanan') return thn === tahunRekap;
                return thn >= tahunAwalBlok && thn <= tahunAkhirBlok;
              };

              const daftarMasukPeriode = suratMasukList.filter((s) =>
                cocokPeriode(s.tgl_input || s.tgl_surat)
              );
              const daftarKeluarPeriode = suratKeluarList.filter((sk) =>
                cocokPeriode(sk.tgl_dibuat)
              );
              const daftarDisposisiPeriode = suratMasukList.filter(
                (s) =>
                  Boolean(s.disposisi) &&
                  cocokPeriode(s.disposisi?.tgl_disposisi || s.tgl_input || s.tgl_surat)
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

              // Saran Autocomplete Unik dari Data Periode Aktif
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
                      {/* Search Bar dengan Autocomplete */}
                      <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                        <input
                          type="text"
                          list="autocomplete-kartu-statistik"
                          value={searchKartuStatistik}
                          onChange={(e) => {
                            setSearchKartuStatistik(e.target.value);
                            setHalamanKartuStatistik(1);
                          }}
                          placeholder="Cari agenda, pengirim, perihal..."
                          className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:outline-hidden transition"
                        />
                        <datalist id="autocomplete-kartu-statistik">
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
                                  <button
                                    type="button"
                                    onClick={() => setDetailDrawerSurat(s)}
                                    className="font-bold text-slate-900 hover:text-emerald-700 underline decoration-dotted underline-offset-4 cursor-pointer"
                                  >
                                    {s.asal_surat}
                                  </button>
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
                                    onClick={() => onLihatSuratMasuk(s)}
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

                  {/* NAVIGASI RINGKAS: TOMBOL SEBELUMNYA & SELANJUTNYA SAJA */}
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2.5">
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
              <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200">
                <div className="mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    {jenisRekap === 'mingguan'
                      ? `Visualisasi Aktivitas Per Minggu (${NAMA_BULAN[bulanRekap]} ${tahunRekap})`
                      : jenisRekap === 'bulanan'
                        ? `Visualisasi Aktivitas Per Bulan (${tahunRekap})`
                        : `Visualisasi Perbandingan Aktivitas Per 5 Tahun (${tahunAwalBlok}–${tahunAkhirBlok})`}
                  </span>
                </div>

                <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-5 px-2 border-b border-slate-300">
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

            {/* TAB 2: TABEL RINCIAN DATA + PAGINATION MODEL HALAMAN ANGKA */}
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
                        <th className="py-2.5 px-3 text-center">Rasio Penyelesaian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {dataRekapPaginated.map((row, i) => {
                        const rasio = row.masuk > 0 ? Math.round((row.disposisi / row.masuk) * 100) : 0;
                        return (
                          <tr key={startIndex + i} className="hover:bg-slate-50 transition">
                            <td className="py-2 px-3 font-semibold text-slate-900 border-r border-slate-200">
                              {row.label}
                            </td>
                            <td className="py-2 px-3 text-center font-mono border-r border-slate-200">
                              {row.masuk}
                            </td>
                            <td className="py-2 px-3 text-center font-mono border-r border-slate-200">
                              {row.keluar}
                            </td>
                            <td className="py-2 px-3 text-center font-mono border-r border-slate-200">
                              {row.disposisi}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${rasio >= 90
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : rasio >= 70
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-slate-100 text-slate-600'
                                  }`}
                              >
                                {rasio}% Selesai
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Model Halaman Angka */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-1 text-xs text-slate-600">
                  <span>
                    Menampilkan{' '}
                    <strong className="text-slate-900">
                      {dataRekap.length === 0 ? 0 : startIndex + 1} – {Math.min(endIndex, dataRekap.length)}
                    </strong>{' '}
                    dari <strong className="text-slate-900">{dataRekap.length}</strong> periode
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={halamanAman <= 1}
                      onClick={() => setHalamanTabelRekap((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      &larr; Sebelumnya
                    </button>

                    {Array.from({ length: totalHalaman }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setHalamanTabelRekap(pageNum)}
                        className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${halamanAman === pageNum
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={halamanAman >= totalHalaman}
                      onClick={() => setHalamanTabelRekap((p) => Math.min(totalHalaman, p + 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      Selanjutnya &rarr;
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* VIEW BARU: MENU SIDEBAR PEMANTAUAN POSISI SURAT REAL-TIME + PAGINATION */}
      {currentView === 'pemantauan' && (() => {
        const totalHalamanPemantauan = Math.max(
          1,
          Math.ceil(filteredSuratPemantauan.length / ITEMS_PER_PAGE_PEMANTAUAN)
        );
        const halamanPemantauanAman = Math.min(halamanPemantauan, totalHalamanPemantauan);
        const startIndexPemantauan = (halamanPemantauanAman - 1) * ITEMS_PER_PAGE_PEMANTAUAN;
        const endIndexPemantauan = startIndexPemantauan + ITEMS_PER_PAGE_PEMANTAUAN;
        const paginatedPemantauan = filteredSuratPemantauan.slice(
          startIndexPemantauan,
          endIndexPemantauan
        );

        return (
          <div className="space-y-3">
            {/* Header Judul Halaman */}
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                PEMANTAUAN POSISI SURAT REAL-TIME
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Lacak posisi terkini setiap berkas surat masuk di seluruh unit kerja secara langsung
              </p>
            </div>

            {/* Card Tabel Pemantauan */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-xs border border-slate-200 space-y-3">
              {/* Header & Search Bar */}
              <div className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Daftar Posisi Terakhir Berkas Surat
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Menampilkan <span className="font-bold text-slate-700">{filteredSuratPemantauan.length}</span> dari{' '}
                    <span className="font-bold text-slate-700">{suratMasukList.length}</span> berkas surat
                  </p>
                </div>

                {/* Kotak Search Bar */}
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchPemantauan}
                    onChange={(e) => {
                      setSearchPemantauan(e.target.value);
                      setHalamanPemantauan(1);
                    }}
                    placeholder="Cari no. agenda, asal, perihal, posisi..."
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-teal-500 focus:outline-hidden focus:bg-white transition"
                  />
                  {searchPemantauan && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchPemantauan('');
                        setHalamanPemantauan(1);
                      }}
                      title="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Tabel Pemantauan */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                  <thead className="bg-slate-50">
                    <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200 text-[10px]">
                      <th className="py-2.5 px-3 text-center border-r border-slate-200">No. Agenda</th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-200">Asal Surat</th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-200">Sifat</th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-200">Posisi Terakhir Berkas</th>
                      <th className="py-2.5 px-3 text-center border-r border-slate-200">Waktu Pembaruan Presisi</th>
                      <th className="py-2.5 px-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                    {paginatedPemantauan.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-slate-400">
                          Tidak ditemukan berkas surat yang cocok dengan kata kunci{' '}
                          <span className="font-semibold text-slate-600">"{searchPemantauan}"</span>.
                        </td>
                      </tr>
                    ) : (
                      paginatedPemantauan.map((surat) => {
                        const posisi = getPosisiTerakhir(surat);
                        return (
                          <tr key={surat.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-2 px-3 font-mono font-bold text-slate-900 whitespace-nowrap text-center border-r border-slate-200">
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
                            <td className="py-2 px-3 whitespace-nowrap text-center border-r border-slate-200">
                              <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-slate-100 text-slate-700">
                                {surat.sifat}
                              </span>
                            </td>
                            {/* Kolom Posisi Terakhir Berkas (Klik untuk Live Tracking) */}
                            <td className="py-3 px-3 text-center border-r border-slate-200 whitespace-normal break-words leading-tight">
                              {(() => {
                                const status = surat.status_surat;
                                const isSelesai = status === 'SELESAI' || status === 'ARSIP';
                                const isProses = status === 'SEDANG_DIPROSES' || status === 'DITERUSKAN_KE_BAGIAN';
                                const isKaban = status === 'MENUNGGU_DISPOSISI_KEPALA_BADAN';
                                const isKembali =
                                  status === 'DIKEMBALIKAN_KE_LOKET' || status === 'DIKEMBALIKAN_KE_SEKRETARIAT';

                                const labelPosisi =
                                  status === 'MENUNGGU_VERIFIKASI_SEKRETARIAT'
                                    ? 'Sekretariat (Verifikasi Berkas)'
                                    : status === 'MENUNGGU_DISPOSISI_KEPALA_BADAN'
                                      ? 'Meja Kerja Kepala Badan (Disposisi)'
                                      : status === 'DITERUSKAN_KE_BAGIAN'
                                        ? `${surat.disposisi?.nama_bagian_tujuan || 'Bagian Tujuan'} (Diterima)`
                                        : status === 'SEDANG_DIPROSES'
                                          ? `${surat.disposisi?.nama_bagian_tujuan || 'Bagian Tujuan'} (Pengerjaan)`
                                          : status === 'SELESAI'
                                            ? 'Selesai Dikerjakan (Menunggu Arsip)'
                                            : status === 'ARSIP'
                                              ? 'Selesai & Diarsipkan'
                                              : status === 'DIKEMBALIKAN_KE_LOKET'
                                                ? 'Dikembalikan ke Loket'
                                                : status === 'DIKEMBALIKAN_KE_SEKRETARIAT'
                                                  ? 'Dikembalikan ke Sekretariat'
                                                  : status.replace(/_/g, ' ');

                                return (
                                  <button
                                    type="button"
                                    onClick={() => setTrackingSurat(surat)}
                                    className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer hover:shadow-xs active:scale-95 ${isSelesai
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200/70'
                                      : isProses
                                        ? 'bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200/70'
                                        : isKaban
                                          ? 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200/70'
                                          : isKembali
                                            ? 'bg-red-100 text-red-800 border-red-300 hover:bg-red-200/70'
                                            : 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200/70'
                                      }`}
                                    title="Klik untuk membuka live tracking status pengerjaan surat"
                                  >
                                    <span>{labelPosisi}</span>
                                    <ChevronRight className="w-3 h-3 shrink-0 opacity-75" />
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap text-center border-r border-slate-200">
                              {surat.tgl_input ? (
                                <div className="flex flex-col items-center leading-tight">
                                  <span className="font-semibold text-slate-700 text-[11px]">
                                    {new Date(surat.tgl_input).toLocaleDateString('id-ID', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                      timeZone: 'Asia/Makassar',
                                    })}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-500 mt-0.5">
                                    {new Date(surat.tgl_input).toLocaleTimeString('id-ID', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      second: '2-digit',
                                      timeZone: 'Asia/Makassar',
                                    })}{' '}
                                    WITA
                                  </span>
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap text-center">
                              <button
                                onClick={() => onLihatSuratMasuk(surat)}
                                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                                title='Lihat Dokumen Surat'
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

              {/* Pagination Model Halaman Angka */}
              {filteredSuratPemantauan.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-1 text-xs text-slate-600">
                  <span>
                    Menampilkan{' '}
                    <strong className="text-slate-900">
                      {startIndexPemantauan + 1} –{' '}
                      {Math.min(endIndexPemantauan, filteredSuratPemantauan.length)}
                    </strong>{' '}
                    dari <strong className="text-slate-900">{filteredSuratPemantauan.length}</strong> surat
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={halamanPemantauanAman <= 1}
                      onClick={() => setHalamanPemantauan((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      &larr; Sebelumnya
                    </button>

                    {Array.from({ length: totalHalamanPemantauan }, (_, i) => i + 1).map(
                      (pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setHalamanPemantauan(pageNum)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${halamanPemantauanAman === pageNum
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                          {pageNum}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={halamanPemantauanAman >= totalHalamanPemantauan}
                      onClick={() =>
                        setHalamanPemantauan((p) => Math.min(totalHalamanPemantauan, p + 1))
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      Selanjutnya &rarr;
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}
      {/* 2. VIEW: DAFTAR SURAT MASUK / DISPOSISI SURAT + PAGINATION */}
      {currentView === 'surat_masuk' && (() => {
        const totalHalamanDisposisi = Math.max(
          1,
          Math.ceil(filteredSuratMasuk.length / ITEMS_PER_PAGE_DISPOSISI)
        );
        const halamanDisposisiAman = Math.min(halamanDisposisi, totalHalamanDisposisi);
        const startIndexDisposisi = (halamanDisposisiAman - 1) * ITEMS_PER_PAGE_DISPOSISI;
        const endIndexDisposisi = startIndexDisposisi + ITEMS_PER_PAGE_DISPOSISI;
        const paginatedSuratMasuk = filteredSuratMasuk.slice(
          startIndexDisposisi,
          endIndexDisposisi
        );

        return (
          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
            {/* Status Persuratan Diletakkan Langsung di Dalam Daftar Surat */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('menunggu');
                  setHalamanDisposisi(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${statusFilter === 'menunggu'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                  }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Menunggu Disposisi</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-200 text-amber-950 font-mono font-bold">
                  {menungguDisposisi.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('terverifikasi');
                  setHalamanDisposisi(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${statusFilter === 'terverifikasi'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                  }`}
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Didisposisi / Selesai</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-200 text-emerald-950 font-mono font-bold">
                  {terverifikasiList.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('dikembalikan');
                  setHalamanDisposisi(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${statusFilter === 'dikembalikan'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                  }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Salah Sasaran Disposisi</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-200 text-rose-950 font-mono font-bold">
                  {dikembalikanBagianList.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('semua');
                  setHalamanDisposisi(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${statusFilter === 'semua'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                <span>Semua Surat Masuk</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${statusFilter === 'semua'
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-200 text-slate-700'
                    }`}
                >
                  {suratMasukList.length}
                </span>
              </button>
            </div>

            {/* Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-2">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setHalamanDisposisi(1);
                  }}
                  placeholder="Cari No. Agenda, Nomor Surat, Pengirim..."
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono"
                />
              </div>

              <span className="text-[11px] text-slate-500 self-end sm:self-auto">
                Menampilkan <strong>{filteredSuratMasuk.length}</strong> surat
              </span>
            </div>

            {/* Table (Horizontal Touch-Scrollable) */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse min-w-[720px]">
                <thead className="bg-slate-50">
                  <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200 text-[10px]">
                    <th className="py-2.5 px-3 text-center border-r border-slate-200">No. Agenda</th>
                    <th className="py-2.5 px-3 text-center border-r border-slate-200">Asal Surat</th>
                    <th className="py-2.5 px-3 text-center border-r border-slate-200">Kategori</th>
                    <th className="py-2.5 px-3 text-center border-r border-slate-200">Sifat</th>
                    <th className="py-2.5 px-3 text-center border-r border-slate-200">Status Saat Ini</th>
                    <th className="py-2.5 px-3 text-center">Aksi Kepala Badan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                  {paginatedSuratMasuk.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        Tidak ada surat yang sesuai dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    paginatedSuratMasuk.map((surat) => (
                      <tr key={surat.id} className="hover:bg-slate-50/80 transition overflow-hidden">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap text-center border-r border-slate-200">
                          {surat.no_agenda}
                          <div className="text-[10px] text-slate-400 font-sans font-normal">
                            {surat.tgl_input.split(' ')[0]}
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
                        <td className="py-2.5 px-3 text-center border-r border-slate-200 whitespace-normal">
                          <span className="px-2 py-0.5 rounded-full text-black font-bold">
                            {surat.nama_kategori}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center border-r border-slate-200">
                          <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-slate-100 text-slate-700">
                            {surat.sifat}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-center border-r border-slate-200">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${surat.status_surat === 'MENUNGGU_DISPOSISI_KEPALA_BADAN'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : surat.status_surat === 'DIKEMBALIKAN_KE_SEKRETARIAT'
                                ? 'bg-red-100 text-red-800 border-red-300'
                                : surat.status_surat === 'SELESAI'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : 'bg-blue-100 text-blue-800 border-blue-300'
                              }`}
                          >
                            {surat.status_surat.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap space-x-1.5 text-center">
                          <button
                            onClick={() => onLihatSuratMasuk(surat)}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat</span>
                          </button>

                          <button
                            onClick={() => handleOpenDisposisiModal(surat)}
                            className={`px-3 py-1.5 rounded-lg font-bold text-xs transition inline-flex items-center gap-1 cursor-pointer ${surat.status_surat === 'MENUNGGU_DISPOSISI_KEPALA_BADAN'
                              ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-xs'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                              }`}
                          >
                            <Crown className="w-3.5 h-3.5" />
                            <span>{surat.disposisi ? 'Ubah Disposisi' : 'Buat Disposisi'}</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Model Halaman Angka */}
            {filteredSuratMasuk.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-1 text-xs text-slate-600">
                <span>
                  Menampilkan{' '}
                  <strong className="text-slate-900">
                    {startIndexDisposisi + 1} –{' '}
                    {Math.min(endIndexDisposisi, filteredSuratMasuk.length)}
                  </strong>{' '}
                  dari <strong className="text-slate-900">{filteredSuratMasuk.length}</strong> surat
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={halamanDisposisiAman <= 1}
                    onClick={() => setHalamanDisposisi((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    &larr; Sebelumnya
                  </button>

                  {Array.from({ length: totalHalamanDisposisi }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setHalamanDisposisi(pageNum)}
                      className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${halamanDisposisiAman === pageNum
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={halamanDisposisiAman >= totalHalamanDisposisi}
                    onClick={() =>
                      setHalamanDisposisi((p) => Math.min(totalHalamanDisposisi, p + 1))
                    }
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    Selanjutnya &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. VIEW: PERSETUJUAN SURAT KELUAR */}
      {currentView === 'persetujuan_keluar' && (() => {
        const keyword = searchPersetujuanKeluar.trim().toLowerCase();

        // Hitung jumlah tiap kategori status
        const countMenunggu = suratKeluarList.filter(
          (sk) => (sk.status_persetujuan || 'PENGAJUAN_KE_KEPALA_BADAN') === 'PENGAJUAN_KE_KEPALA_BADAN'
        ).length;
        const countDisetujui = suratKeluarList.filter((sk) =>
          ['DISETUJUI_KEPALA_BADAN', 'DITERUSKAN_KE_BAGIAN_TUJUAN', 'DIARSIPKAN'].includes(
            sk.status_persetujuan || ''
          )
        ).length;
        const countRevisi = suratKeluarList.filter(
          (sk) => sk.status_persetujuan === 'REVISI'
        ).length;

        // Filter berdasarkan Tab aktif & Pencarian
        const filteredPersetujuan = suratKeluarList.filter((sk) => {
          const st = sk.status_persetujuan || 'PENGAJUAN_KE_KEPALA_BADAN';

          if (tabPersetujuanKeluar === 'menunggu' && st !== 'PENGAJUAN_KE_KEPALA_BADAN') {
            return false;
          }
          if (
            tabPersetujuanKeluar === 'disetujui' &&
            !['DISETUJUI_KEPALA_BADAN', 'DITERUSKAN_KE_BAGIAN_TUJUAN', 'DIARSIPKAN'].includes(st)
          ) {
            return false;
          }
          if (tabPersetujuanKeluar === 'revisi' && st !== 'REVISI') {
            return false;
          }

          if (!keyword) return true;
          return (
            sk.no_draft?.toLowerCase().includes(keyword) ||
            sk.perihal?.toLowerCase().includes(keyword) ||
            sk.jenis_naskah?.toLowerCase().includes(keyword) ||
            sk.nama_bagian_pengirim?.toLowerCase().includes(keyword) ||
            sk.nama_bagian_tujuan?.toLowerCase().includes(keyword)
          );
        });

        // Pagination
        const totalPagesPersetujuan = Math.max(
          1,
          Math.ceil(filteredPersetujuan.length / ITEMS_PER_PAGE_PERSETUJUAN)
        );
        const currentPagePersetujuan = Math.min(halamanPersetujuanKeluar, totalPagesPersetujuan);
        const paginatedPersetujuan = filteredPersetujuan.slice(
          (currentPagePersetujuan - 1) * ITEMS_PER_PAGE_PERSETUJUAN,
          currentPagePersetujuan * ITEMS_PER_PAGE_PERSETUJUAN
        );

        return (
          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200 space-y-4">
            {/* Header Judul & Ringkasan */}
            <div className="pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Pemeriksaan &amp; Persetujuan Surat Keluar Internal
                </h3>
                <p className="text-xs text-slate-500">
                  Periksa draft nota dinas/memo antar-bagian sebelum disahkan dan diteruskan oleh Sekretariat.
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1 bg-amber-50 text-amber-800 rounded-full border border-amber-200">
                {countMenunggu} Menunggu Persetujuan
              </span>
            </div>

            {/* Tab Filter Status + Kotak Pencarian */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="inline-flex flex-wrap items-center bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setTabPersetujuanKeluar('menunggu');
                    setHalamanPersetujuanKeluar(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${tabPersetujuanKeluar === 'menunggu'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <span>Menunggu Persetujuan</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${tabPersetujuanKeluar === 'menunggu'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {countMenunggu}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTabPersetujuanKeluar('disetujui');
                    setHalamanPersetujuanKeluar(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${tabPersetujuanKeluar === 'disetujui'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <span>Sudah Disetujui</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${tabPersetujuanKeluar === 'disetujui'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {countDisetujui}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTabPersetujuanKeluar('revisi');
                    setHalamanPersetujuanKeluar(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${tabPersetujuanKeluar === 'revisi'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <span>Dikembalikan Revisi</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${tabPersetujuanKeluar === 'revisi'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {countRevisi}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTabPersetujuanKeluar('semua');
                    setHalamanPersetujuanKeluar(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${tabPersetujuanKeluar === 'semua'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <span>Semua Draft</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${tabPersetujuanKeluar === 'semua'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {suratKeluarList.length}
                  </span>
                </button>
              </div>

              {/* Pencarian */}
              <div className="relative w-full lg:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchPersetujuanKeluar}
                  onChange={(e) => {
                    setSearchPersetujuanKeluar(e.target.value);
                    setHalamanPersetujuanKeluar(1);
                  }}
                  placeholder="Cari no. draft, pengirim, perihal..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Tabel Naskah */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full table-fixed min-w-[780px] text-xs border-collapse">
                <thead className="bg-slate-50">
                  <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                    <th className="w-[17%] py-3 px-2.5 text-center border-r border-slate-200">
                      No. Draft
                    </th>
                    <th className="w-[18%] py-3 px-2.5 text-center border-r border-slate-200">
                      Jenis &amp; Perihal
                    </th>
                    <th className="w-[13%] py-3 px-2.5 text-center border-r border-slate-200">
                      Bagian Pengirim
                    </th>
                    <th className="w-[13%] py-3 px-2.5 text-center border-r border-slate-200">
                      Bagian Tujuan
                    </th>
                    <th className="w-[9%] py-3 px-2 text-center border-r border-slate-200">
                      Versi File
                    </th>
                    <th className="w-[16%] py-3 px-2.5 text-center border-r border-slate-200">
                      Status Approval
                    </th>
                    <th className="w-[14%] py-3 px-2 text-center">
                      Aksi Pimpinan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                  {paginatedPersetujuan.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        {searchPersetujuanKeluar
                          ? `Tidak ditemukan draft yang cocok dengan "${searchPersetujuanKeluar}".`
                          : tabPersetujuanKeluar === 'menunggu'
                            ? '✓ Tidak ada draft naskah surat keluar yang menunggu persetujuan saat ini.'
                            : 'Tidak ada data naskah pada kategori ini.'}
                      </td>
                    </tr>
                  ) : (
                    paginatedPersetujuan.map((sk) => {
                      const daftarVersi = Array.isArray(sk.versi_file) ? sk.versi_file : [];
                      const versiTerbaru = daftarVersi.length > 0 ? daftarVersi[daftarVersi.length - 1] : null;
                      const statusApproval = sk.status_persetujuan || 'PENGAJUAN_KE_KEPALA_BADAN';
                      const isMenungguApproval = statusApproval === 'PENGAJUAN_KE_KEPALA_BADAN';

                      return (
                        <tr key={sk.id} className="hover:bg-slate-50/80 transition align-middle">
                          {/* 1. NO. DRAFT */}
                          <td className="py-3 px-2.5 font-mono font-bold text-[11px] text-slate-900 break-words leading-snug text-center border-r border-slate-200">
                            {sk.no_draft}
                          </td>

                          {/* 2. JENIS & PERIHAL */}
                          <td className="py-3 px-2.5 text-center border-r border-slate-200">
                            <span className="inline-block px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700 leading-snug">
                              {sk.jenis_naskah}
                            </span>
                            <p className="font-bold text-slate-900 mt-1 leading-snug break-words">
                              {sk.perihal}
                            </p>
                            <p className="text-[11px] text-slate-500 italic line-clamp-1 mt-0.5">
                              "{sk.isi_ringkas}"
                            </p>
                          </td>

                          {/* 3. BAGIAN PENGIRIM */}
                          <td className="py-3 px-2.5 font-semibold text-purple-900 break-words leading-snug text-center border-r border-slate-200">
                            {sk.nama_bagian_pengirim}
                          </td>

                          {/* 4. BAGIAN TUJUAN */}
                          <td className="py-3 px-2.5 font-semibold text-slate-800 break-words leading-snug text-center border-r border-slate-200">
                            {sk.nama_bagian_tujuan}
                          </td>

                          {/* 5. VERSI FILE */}
                          <td className="py-3 px-2 text-center border-r border-slate-200">
                            <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 font-bold text-[11px] border border-slate-200">
                              Versi {versiTerbaru ? versiTerbaru.versi_ke : 1}
                            </span>
                          </td>

                          {/* 6. STATUS APPROVAL */}
                          <td className="py-3 px-2.5 text-center border-r border-slate-200">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold leading-tight whitespace-normal break-words border ${statusApproval === 'DISETUJUI_KEPALA_BADAN' ||
                                statusApproval === 'DITERUSKAN_KE_BAGIAN_TUJUAN' ||
                                statusApproval === 'DIARSIPKAN'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : statusApproval === 'REVISI'
                                  ? 'bg-red-100 text-red-800 border-red-300'
                                  : 'bg-amber-100 text-amber-800 border-amber-300'
                                }`}
                            >
                              {statusApproval.replace(/_/g, ' ')}
                            </span>
                          </td>

                          {/* 7. AKSI PIMPINAN */}
                          <td className="py-3 px-2 text-center">
                            <div className="flex flex-col items-center justify-center gap-1">
                              <button
                                onClick={() => onLihatSuratKeluar(sk)}
                                className="w-full max-w-[125px] px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-[11px] leading-tight cursor-pointer"
                              >
                                Pratinjau Draft
                              </button>

                              {isMenungguApproval && (
                                <>
                                  <button
                                    onClick={() => handleOpenRevisiKeluar(sk)}
                                    className="w-full max-w-[125px] px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg font-semibold text-[11px] leading-tight cursor-pointer"
                                  >
                                    Revisi
                                  </button>
                                  <button
                                    onClick={() => {
                                      setujuiSuratKeluar(sk.id);
                                      alert(`Konsep surat keluar ${sk.no_draft} telah disetujui Kepala Badan!`);
                                    }}
                                    className="w-full max-w-[125px] px-2 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] leading-tight shadow-xs cursor-pointer"
                                  >
                                    Setujui (Approve)
                                  </button>
                                </>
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

            {/* Pagination */}
            {filteredPersetujuan.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Menampilkan{' '}
                  <strong className="text-slate-900">
                    {(currentPagePersetujuan - 1) * ITEMS_PER_PAGE_PERSETUJUAN + 1} –{' '}
                    {Math.min(
                      currentPagePersetujuan * ITEMS_PER_PAGE_PERSETUJUAN,
                      filteredPersetujuan.length
                    )}
                  </strong>{' '}
                  dari <strong className="text-slate-900">{filteredPersetujuan.length}</strong> draft
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPagePersetujuan <= 1}
                    onClick={() => setHalamanPersetujuanKeluar((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    ← Sebelumnya
                  </button>

                  {Array.from({ length: totalPagesPersetujuan }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setHalamanPersetujuanKeluar(pageNum)}
                      className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition cursor-pointer ${currentPagePersetujuan === pageNum
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={currentPagePersetujuan >= totalPagesPersetujuan}
                    onClick={() =>
                      setHalamanPersetujuanKeluar((p) => Math.min(totalPagesPersetujuan, p + 1))
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    Selanjutnya →
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Modal Lembar Disposisi Digital - Format Resmi Template Badan BKPSDMD Kota Bitung */}
      {modalDisposisiOpen && targetSuratDisposisi && createPortal(
        <div
          style={{ zIndex: 9999 }}
          className="fixed inset-0 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3 md:p-4 z-[9999]"
        >
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[95dvh] sm:max-h-[93dvh] flex flex-col shadow-2xl border border-slate-300 animate-scale-up overflow-hidden print:max-h-none print:shadow-none print:border-none">

            {/* ===== AREA LEMBAR DISPOSISI (RESPONSIF & AUTO-FIT) ===== */}
            <div className="flex-1 overflow-y-auto">

              {/* KOP SURAT */}
              <div className="bg-white px-3 sm:px-6 pt-3 pb-2 flex items-center gap-3 sm:gap-4">
                <div className="shrink-0 w-11 h-11 sm:w-14 sm:h-14 flex items-center justify-center">
                  <img
                    src={LOGO_KOTA_BITUNG_SULAWESI_UTARA}
                    alt="Logo Pemerintah Kota Bitung"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 text-center sm:pr-12">
                  <p className="text-[10px] sm:text-xs font-bold text-slate-800 uppercase tracking-wide">
                    PEMERINTAH KOTA BITUNG
                  </p>
                  <h1 className="text-xs sm:text-sm md:text-base font-black text-slate-900 uppercase leading-tight">
                    BADAN KEPEGAWAIAN DAN PENGEMBANGAN<br />
                    SUMBER DAYA MANUSIA DAERAH
                  </h1>
                  <p className="text-[9px] sm:text-[10px] text-slate-600 mt-0.5 leading-tight">
                    Jln. DR. Sam Ratulangi No. 45 Bitung 95511. Telp/Fax. (0438) 21458 Email: bkpsdmd@kotabitung@gmail.com
                  </p>
                </div>
              </div>

              {/* KOTAK UTAMA BLANGKO DISPOSISI */}
              <div className="mx-2.5 sm:mx-5 mb-3 border-2 border-slate-800 text-slate-900 text-xs">

                {/* JUDUL LEMBAR DISPOSISI */}
                <div className="border-b border-slate-800 py-1 text-center bg-slate-50/70">
                  <h3 className="text-xs sm:text-sm font-black tracking-[0.3em] uppercase text-slate-900">
                    LEMBAR &nbsp; DISPOSISI
                  </h3>
                </div>

                {/* BAGIAN ATAS: DATA DARI LOKET (2 KOLOM RESPONSIF) */}
                <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-800 divide-y md:divide-y-0 md:divide-x divide-slate-800">
                  {/* Kiri Atas: Surat dari, No. Surat, Tgl. Surat */}
                  <div className="flex flex-col divide-y divide-slate-800">
                    <div className="px-2.5 py-1.5 flex-1 flex items-start gap-1.5 text-[10.5px] sm:text-[11px]">
                      <span className="font-semibold text-slate-700 w-16 sm:w-20 shrink-0">Surat dari</span>
                      <span>:</span>
                      <span className="font-bold text-slate-900 break-words">{targetSuratDisposisi.asal_surat || '—'}</span>
                    </div>
                    <div className="px-2.5 py-1 flex items-center gap-1.5 text-[10.5px] sm:text-[11px]">
                      <span className="font-semibold text-slate-700 w-16 sm:w-20 shrink-0">No. Surat</span>
                      <span>:</span>
                      <span className="font-mono font-semibold text-slate-900 break-all">{targetSuratDisposisi.no_surat || '—'}</span>
                    </div>
                    <div className="px-2.5 py-1 flex items-center gap-1.5 text-[10.5px] sm:text-[11px]">
                      <span className="font-semibold text-slate-700 w-16 sm:w-20 shrink-0">Tgl. Surat</span>
                      <span>:</span>
                      <span className="text-slate-900">
                        {targetSuratDisposisi.tgl_surat
                          ? new Date(targetSuratDisposisi.tgl_surat).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                          : '—'}
                      </span>
                    </div>
                  </div>

                  {/* Kanan Atas: Diterima Tgl, No. Agenda, Sifat */}
                  <div className="flex flex-col divide-y divide-slate-800">
                    <div className="px-2.5 py-1 flex items-center gap-1.5 text-[10.5px] sm:text-[11px]">
                      <span className="font-semibold text-slate-700 w-20 sm:w-24 shrink-0">Diterima Tgl</span>
                      <span>:</span>
                      <span className="font-bold text-slate-900">
                        {targetSuratDisposisi.tgl_input
                          ? new Date(targetSuratDisposisi.tgl_input).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                          : '—'}
                      </span>
                    </div>
                    <div className="px-2.5 py-1 flex items-center gap-1.5 text-[10.5px] sm:text-[11px]">
                      <span className="font-semibold text-slate-700 w-20 sm:w-24 shrink-0">No. Agenda</span>
                      <span>:</span>
                      <span className="font-mono font-bold text-slate-900">{targetSuratDisposisi.no_agenda || '—'}</span>
                    </div>
                    <div className="px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-slate-700">
                      Sifat
                    </div>
                    {/* 3 Kotak Sifat Sejajar */}
                    <div className="grid grid-cols-3 divide-x divide-slate-800 text-[10px] sm:text-[11px]">
                      {[
                        { label: 'Sangat Segera', activeBg: 'bg-red-600 border-red-600 text-white', activeText: 'font-bold text-red-700' },
                        { label: 'Segera', activeBg: 'bg-amber-500 border-amber-500 text-white', activeText: 'font-bold text-amber-700' },
                        { label: 'Rahasia', activeBg: 'bg-slate-800 border-slate-800 text-white', activeText: 'font-bold text-slate-900' },
                      ].map((s) => {
                        const isSifat = targetSuratDisposisi.sifat === s.label;
                        return (
                          <div key={s.label} className="px-1.5 sm:px-2 py-1 flex items-center gap-1 sm:gap-1.5">
                            <span
                              className={`w-3 h-3 sm:w-3.5 sm:h-3.5 border flex items-center justify-center text-[8px] sm:text-[9px] font-black shrink-0 ${isSifat ? s.activeBg : 'border-slate-700 bg-white'
                                }`}
                            >
                              {isSifat ? '✓' : ''}
                            </span>
                            <span className={`leading-tight ${isSifat ? s.activeText : 'text-slate-700'}`}>
                              {s.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* BARIS HAL (PERIHAL DARI LOKET) */}
                <div className="border-b border-slate-800 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px] sm:text-[11px]">
                  <div className="flex items-start gap-1.5 flex-1 min-w-[200px]">
                    <span className="font-semibold text-slate-700 w-16 sm:w-20 shrink-0">Hal :</span>
                    <span className="font-medium text-slate-900">{targetSuratDisposisi.perihal || '—'}</span>
                  </div>
                  {targetSuratDisposisi.nama_kategori && (
                    <span className="shrink-0 px-2 py-0.5 bg-slate-100 border border-slate-300 rounded text-[9.5px] sm:text-[10px] font-semibold text-slate-600">
                      {targetSuratDisposisi.nama_kategori}
                    </span>
                  )}
                </div>

                {/* BAGIAN TENGAH: CHECKLIST PENERIMA & HARAPAN (2 KOLOM) */}
                <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-800 divide-y md:divide-y-0 md:divide-x divide-slate-800">

                  {/* KOLOM KIRI: DITERUSKAN KEPADA SDR. */}
                  <div className="p-2 sm:p-2.5 flex flex-col justify-between">
                    <div>
                      <p className="text-[10.5px] font-bold text-slate-800 mb-1">
                        Diteruskan Kepada Sdr. :
                      </p>
                      <div className="space-y-0.5">
                        {(() => {
                          const cariIdBagian = (kode: string, kataKunci: string, fallbackIdx: number) => {
                            const cocok = bagianList.find(
                              (b) =>
                                b.kode_bagian?.toUpperCase() === kode.toUpperCase() ||
                                b.nama_bagian?.toLowerCase().includes(kataKunci.toLowerCase())
                            );
                            return cocok?.id ?? bagianList[fallbackIdx]?.id ?? bagianList[0]?.id ?? 0;
                          };

                          const idSekr = cariIdBagian('SEKR', 'sekretar', 0);
                          const idPembinaan = cariIdBagian('PU', 'pembinaan', 1);
                          const idMutasi = cariIdBagian('MIK', 'mutasi', 2);
                          const idPsdm = cariIdBagian('PSDM', 'pengembangan', 3);

                          const daftarPenerima = [
                            { id: 'sekretaris', label: 'SEKRETARIS', bagianId: idSekr, heading: true },
                            { id: 'kabid-pembinaan', label: 'KABID. PEMBINAAN UMUM', bagianId: idPembinaan, heading: true },
                            { id: 'kabid-psdm', label: 'KABID. PENGEMBANGAN SDM', bagianId: idPsdm, heading: true },
                            { id: 'kabid-mik', label: 'KABID MUTASI DAN INFORMASI KEPEGAWAIAN', bagianId: idMutasi, heading: true }
                          ];

                          const activeBagianId = daftarPenerima.find((d) => checkedPenerima.includes(d.id))?.bagianId;

                          return daftarPenerima.map((item) => {
                            const checked = checkedPenerima.includes(item.id);

                            return (
                              <label
                                key={item.id}
                                className={`flex items-center gap-2 px-1 py-[1px] rounded cursor-pointer transition select-none ${checked ? 'bg-amber-50' : 'hover:bg-slate-50'
                                  }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      if (activeBagianId === item.bagianId) {
                                        setCheckedPenerima([...checkedPenerima, item.id]);
                                      } else {
                                        setCheckedPenerima([item.id]);
                                        setSelectedBagianTujuan(item.bagianId);
                                      }
                                    } else {
                                      const sisa = checkedPenerima.filter((p) => p !== item.id);
                                      setCheckedPenerima(sisa);
                                      if (sisa.length === 0) {
                                        setSelectedBagianTujuan(0);
                                      }
                                    }
                                  }}
                                  className="w-3.5 h-3.5 rounded-none text-amber-600 border-slate-700 focus:ring-amber-500 shrink-0 cursor-pointer"
                                />
                                <span
                                  className={`text-[10px] leading-tight ${item.heading ? 'font-bold underline decoration-slate-700 underline-offset-2' : 'font-medium'
                                    } ${checked ? 'text-amber-900 font-bold' : 'text-slate-800'}`}
                                >
                                  {item.label}
                                </span>
                              </label>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* KOLOM KANAN: DENGAN HORMAT HARAP */}
                  <div className="p-2 sm:p-2.5">
                    <p className="text-[10.5px] font-bold text-slate-800 mb-1">
                      Dengan hormat harap :
                    </p>
                    <div className="space-y-0.5">
                      {[
                        'KOORDINASIKAN DENGAN INSTANSI TERKAIT',
                        'PELAJARI / MONITOR',
                        'WAKILI / HADIRI / WAKILKAN',
                        'TINDAKLANJUTI',
                        'BUAT TELAAHAN',
                        'PERTIMBANGKAN / KAJI KEMBALI',
                        'LAPORKAN HASILNYA',
                        'PROSES SESUAI KETENTUAN',
                        'PEDOMANI',
                        'JADWALKAN',
                        'PERSIAPKAN',
                        'UNTUK MENJADI PERHATIAN (UMP)',
                        'UNTUK DIKETAHUI (UDK)',
                        'SIAPKAN SAMBUTAN',
                        'INGATKAN',
                        'ARSIP',
                      ].map((harapan) => {
                        const checked = selectedInstruksi.includes(harapan);
                        return (
                          <label
                            key={harapan}
                            className={`flex items-center gap-2 px-1 py-[1px] rounded cursor-pointer transition select-none ${checked ? 'bg-amber-50' : 'hover:bg-slate-50'
                              }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedInstruksi([...selectedInstruksi, harapan]);
                                } else {
                                  setSelectedInstruksi(selectedInstruksi.filter((i) => i !== harapan));
                                }
                              }}
                              className="w-3.5 h-3.5 rounded-none text-amber-600 border-slate-700 focus:ring-amber-500 shrink-0 cursor-pointer"
                            />
                            <span
                              className={`text-[10px] leading-tight ${checked ? 'text-amber-900 font-bold' : 'text-slate-800 font-medium'
                                }`}
                            >
                              {harapan}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* BAGIAN BAWAH: CATATAN */}
                <div className="p-2">
                  <p className="text-[10.5px] font-bold text-slate-800 mb-1">
                    Catatan :
                  </p>
                  <textarea
                    rows={2}
                    value={catatanKepala}
                    onChange={(e) => setCatatanKepala(e.target.value)}
                    placeholder="Tuliskan catatan khusus pimpinan di sini..."
                    className="w-full px-2.5 py-1.5 bg-slate-50/50 border border-slate-300 rounded text-[11px] text-slate-900 focus:bg-white focus:ring-1 focus:ring-slate-800 focus:outline-none resize-none leading-snug"
                  />
                </div>
              </div>
            </div>

            {/* ===== FOOTER TOMBOL AKSI (SELALU TERLIHAT DI SEMUA UKURAN LAYAR) ===== */}
            <div className="shrink-0 bg-slate-50 border-t border-slate-200 px-3 sm:px-5 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 print:hidden">
              <p className="text-[10px] sm:text-[11px] text-slate-500 italic text-center sm:text-left">
                Lembar disposisi akan diteruskan ke bagian pelaksana setelah dikonfirmasi.
              </p>
              <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setModalDisposisiOpen(false)}
                  className="flex-1 sm:flex-none px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDisposisi}
                  className="flex-1 sm:flex-none px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold shadow-md shadow-amber-900/20 inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>Terbitkan Lembar Disposisi</span>
                </button>
              </div>
            </div>

          </div>
        </div>,
        document.body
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
      {/* SLIDE-OVER DRAWER LIVE TRACKING STATUS PENGERJAAN */}
      {trackingSurat &&
        createPortal(
          (() => {
            const st = trackingSurat.status_surat;
            const isArsip = st === 'ARSIP';
            const currentStep =
              st === 'MENUNGGU_VERIFIKASI_SEKRETARIAT' || st === 'DIKEMBALIKAN_KE_LOKET'
                ? 2
                : st === 'MENUNGGU_DISPOSISI_KEPALA_BADAN'
                  ? 3
                  : st === 'DITERUSKAN_KE_BAGIAN' || st === 'DIKEMBALIKAN_KE_SEKRETARIAT'
                    ? 4
                    : st === 'SEDANG_DIPROSES'
                      ? 5
                      : 6;

            const catatanBidang =
              (trackingSurat as any).catatan_tindak_lanjut ||
              (trackingSurat as any).laporan_pengerjaan ||
              (trackingSurat.disposisi as any)?.catatan_tindak_lanjut ||
              '';
            const lampiranLaporan =
              (trackingSurat as any).file_laporan ||
              (trackingSurat as any).lampiran_laporan ||
              (trackingSurat.disposisi as any)?.file_laporan ||
              '';
            const isImageFile = /\.(jpg|jpeg|png|webp|gif)$/i.test(lampiranLaporan);

            const steps = [
              {
                step: 1,
                title: 'Diterima & Diinput Loket',
                time: trackingSurat.tgl_input ? formatWaktuInput(trackingSurat.tgl_input) : 'Selesai',
                desc: `Diregistrasi oleh ${trackingSurat.nama_petugas_loket || 'Petugas Loket'}`,
              },
              {
                step: 2,
                title: 'Verifikasi Sekretariat',
                time: currentStep > 2 ? 'Terverifikasi' : 'Menunggu Verifikasi',
                desc: 'Berkas fisik & scan PDF telah diverifikasi kelengkapannya',
              },
              {
                step: 3,
                title: 'Disposisi Kepala Badan',
                time: currentStep > 3 ? 'Selesai Disposisi' : 'Menunggu Disposisi',
                desc: 'Telaah & pemberian instruksi disposisi oleh Kepala Badan',
              },
              {
                step: 4,
                title: 'Diteruskan ke Bidang Tujuan',
                time: currentStep > 4 ? 'Diterima Bidang' : 'Dalam Pengiriman',
                desc: trackingSurat.disposisi?.nama_bagian_tujuan
                  ? `Diteruskan ke ${trackingSurat.disposisi.nama_bagian_tujuan}`
                  : 'Menunggu penerusan ke bidang tujuan',
              },
              {
                step: 5,
                title: 'Dikerjakan Bidang',
                time:
                  st === 'SELESAI' || st === 'ARSIP'
                    ? 'Laporan Terlampir'
                    : st === 'SEDANG_DIPROSES'
                      ? 'Dalam Proses'
                      : 'Menunggu Proses',
                desc: 'Tindak lanjut lapangan / administrasi beserta bukti laporan',
                hasReport: st === 'SELESAI' || st === 'ARSIP',
              },
              {
                step: 6,
                title: 'Selesai & Diarsipkan',
                time: isArsip ? 'Tersimpan di Arsip' : 'Belum Diarsipkan',
                desc: 'Seluruh proses tuntas dan berkas tersimpan di Arsip Digital',
              },
            ];

            return (
              <div className="fixed inset-0 z-[999] flex justify-end bg-slate-950/45 backdrop-blur-[2px] transition-opacity">
                <div className="flex-1" onClick={() => setTrackingSurat(null)} />

                <div className="w-full max-w-md bg-slate-50 h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden">
                  {/* Header Drawer */}
                  <div className="bg-slate-900 text-white px-6 py-5 flex items-start justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Tracking Status Pengerjaan</span>
                      </div>
                      <h3 className="text-lg font-mono font-black tracking-tight mt-1 truncate">
                        {trackingSurat.no_agenda}
                      </h3>
                      <p className="text-xs text-slate-300 truncate mt-0.5">
                        {trackingSurat.asal_surat} — {trackingSurat.perihal}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setTrackingSurat(null)}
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

                                {/* Kartu Bukti Laporan Pengerjaan Bidang */}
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
                        onLihatSuratMasuk(target);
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

      {/* MODAL PRATINJAU LAMPIRAN LAPORAN BIDANG */}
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
      {/* MODAL KEMBALIKAN UNTUK REVISI SURAT KELUAR */}
      {modalRevisiKeluarOpen &&
        targetSuratRevisi &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
              <div className="bg-red-700 text-white px-5 py-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-200 block">
                    Instruksi Perbaikan Naskah
                  </span>
                  <h3 className="font-bold text-sm mt-0.5">
                    Kembalikan Revisi — {targetSuratRevisi.no_draft}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalRevisiKeluarOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-red-800 text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Perihal Naskah:</p>
                  <p className="font-bold text-slate-900 mt-0.5">{targetSuratRevisi.perihal}</p>
                  <p className="text-slate-500 mt-1">
                    Pengirim: <strong className="text-slate-800">{targetSuratRevisi.nama_bagian_pengirim}</strong>
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Catatan / Instruksi Revisi Kepala Badan <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={catatanRevisiKeluar}
                    onChange={(e) => setCatatanRevisiKeluar(e.target.value)}
                    placeholder="Tuliskan bagian naskah yang perlu diperbaiki oleh Kepala Bagian..."
                    className="w-full p-3 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setModalRevisiKeluarOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRevisiKeluar}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Kirim Instruksi Revisi
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div >
  );
};
