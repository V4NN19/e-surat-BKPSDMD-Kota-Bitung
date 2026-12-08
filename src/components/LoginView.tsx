/**
 * @file LoginView.tsx
 * @description Tampilan Halaman Login Sistem Persuratan BKPSDMD Kota Bitung
 * Pengguna langsung memasukkan Username dan Password tanpa memilih role terlebih dahulu.
 * Sistem otomatis mendeteksi role akun pengguna yang telah terdaftar di database.
 */

import React, { useState, useEffect } from 'react';
import { usePersuratan } from '../context/PersuratanContext';
import LOGO_KOTA_BITUNG_SULAWESI_UTARA from '../assets/LOGO_KOTA_BITUNG_SULAWESI_UTARA.png'
import bgKantor from '../assets/kantor.png';
import {
  AlertCircle,
  CheckCircle2,
  UserCheck,
  Eye,
  EyeOff,
  ArrowRight,
  Send,
  FileSearch,
  ShieldCheck,
} from 'lucide-react';

interface LoginViewProps {
  onOpenSchemaModal?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onOpenSchemaModal }) => {
  const { login } = usePersuratan();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Submit login langsung dengan username & password
  // Submit login langsung dengan username & password
  const [hasError, setHasError] = useState(false);

  const [usernameError, setUsernameError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setUsernameError(false);
    setPasswordError(false);

    // Validasi input kosong per kolom
    if (!username.trim() || !password.trim()) {
      setErrorMessage('Username dan Kata Sandi wajib diisi.');
      if (!username.trim()) setUsernameError(true);
      if (!password.trim()) setPasswordError(true);
      return;
    }

    setIsLoading(true);
    const res = await login(username.trim(), password.trim());
    setIsLoading(false);

    if (!res.success) {
      const msg = (res.message || '').toLowerCase();
      setErrorMessage(res.message);

      const isPasswordMsg =
        msg.includes('sandi') || msg.includes('password');
      const isUsernameMsg =
        msg.includes('username') ||
        msg.includes('pengguna') ||
        msg.includes('user');

      if (isPasswordMsg && !isUsernameMsg) {
        // Hanya kata sandi yang salah
        setPasswordError(true);
      } else if (isUsernameMsg && !isPasswordMsg) {
        // Hanya username yang salah / tidak terdaftar
        setUsernameError(true);
      } else {
        // Keduanya tidak cocok, tidak ditemukan, atau akun dinonaktifkan
        setUsernameError(true);
        setPasswordError(true);
      }
    } else {
      setUsernameError(false);
      setPasswordError(false);
      setSuccessMessage('Login berhasil! Mengalihkan ke sistem...');
    }
  };


  return (
    <div className="relative h-dvh w-full overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row font-sans overflow-x-hidden bg-slate-950">
      {/* BACKGROUND FULL-SCREEN: Dikunci fixed inset-0 agar menempel penuh ke semua tepi layar */}
      <div
        className="fixed inset-0 bg-cover bg-no-repeat scale-105 brightness-75 pointer-events-none"
        style={{
          backgroundImage: `url(${bgKantor})`,
          backgroundPosition: '60% center',
        }}
      />

      {/* OVERLAY GRADASI: Menempel dari paling atas hingga paling bawah layar (fixed inset-0) */}
      <div className="fixed inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/45 to-slate-950/15 pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-slate-950/35 pointer-events-none" />

      {/* KOLOM KIRI TUNGGAL */}
      <div className="relative z-10 w-full lg:w-[660px] xl:w-[730px] h-full flex flex-col justify-center px-6 py-4 sm:px-10 lg:pl-60 xl:pl-85 lg:pr-6">
        {/* Grup Tengah: Identitas Instansi Rapat di Atas Kartu Login */}
        <div className="w-full max-w-sm mx-auto lg:mx-0">
          {/* Logo & Identitas Instansi */}
          <div className="flex flex-col items-center text-center mb-4">
            <img
              src={LOGO_KOTA_BITUNG_SULAWESI_UTARA}
              alt="Logo Kota Bitung"
              className="w-15 h-15 object-contain mb-2 drop-shadow-[0_8px_18px_rgba(0,0,0,0.9)]"
            />
            <p className="text-[11px] font-bold tracking-widest text-emerald-300 uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              Pemerintah Kota Bitung
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight mt-0.5 drop-shadow-[0_3px_12px_rgba(0,0,0,0.95)]">
              E-SURAT BKPSDMD
            </h1>
            <p className="text-xs text-slate-200/90 leading-relaxed mt-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              Aplikasi online pengelolaan surat masuk, surat keluar (Internal), disposisi pimpinan berjenjang, dan pengarsipan digital terpadu.
            </p>
          </div>

          {/* Kartu Kaca Form Login */}
          <div className="relative overflow-hidden bg-gradient-to-br from-white/20 via-white/10 to-slate-900/40 backdrop-blur-md p-6 sm:p-7 rounded-3xl border border-white/35 shadow-[0_25px_60px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.45)]">
            {/* Kilau pantulan cahaya kaca di sudut kiri atas */}
            <div className="pointer-events-none absolute -top-24 -left-24 w-52 h-52 rounded-full bg-white/15 blur-2xl" />

            <div className="relative z-10">
              <div className="mb-3">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow">
                  Selamat Datang
                </h2>
                <p className="text-xs text-slate-100/90 mt-1 leading-relaxed">
                  Gunakan akun pegawai Anda untuk mengakses dashboard sesuai hak akses.
                </p>
              </div>

              {/* Slot Tetap Alert Error / Success (mencegah kartu melompat naik-turun) */}
              <div className="min-h-[42px] mb-2.5 flex items-center">
                {errorMessage && (
                  <div className="w-full p-2.5 bg-red-500/25 backdrop-blur-md border border-red-300/40 rounded-xl text-xs text-red-100 flex items-center gap-2 animate-shake">
                    <AlertCircle className="w-4 h-4 text-red-200 shrink-0" />
                    <p className="leading-snug font-semibold">{errorMessage}</p>
                  </div>
                )}

                {!errorMessage && successMessage && (
                  <div className="w-full p-2.5 bg-emerald-500/25 backdrop-blur-md border border-emerald-300/40 rounded-xl text-xs text-emerald-100 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
                    <p className="leading-snug font-semibold">{successMessage}</p>
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {/* Input Username */}
                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 drop-shadow-xs transition-colors ${usernameError ? 'text-red-300' : 'text-white'
                      }`}
                  >
                    Username Pengguna
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      autoFocus
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (usernameError) setUsernameError(false);
                      }}
                      placeholder="Masukkan username Anda..."
                      className={`w-full pl-3.5 pr-10 py-2.5 backdrop-blur-md border rounded-xl text-xs font-semibold text-white placeholder-slate-200/75 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] focus:outline-hidden transition ${usernameError
                          ? 'bg-red-950/35 border-red-400 ring-2 ring-red-400/40 focus:bg-red-950/45 focus:ring-red-400 focus:border-red-300'
                          : 'bg-slate-950/40 border-white/30 focus:bg-slate-950/55 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-300'
                        }`}
                    />
                    <UserCheck
                      className={`absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors ${usernameError ? 'text-red-300' : 'text-white/80'
                        }`}
                    />
                  </div>
                </div>

                {/* Input Password */}
                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-1.5 drop-shadow-xs transition-colors ${passwordError ? 'text-red-300' : 'text-white'
                      }`}
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError(false);
                      }}
                      placeholder="Masukkan kata sandi..."
                      className={`w-full pl-3.5 pr-10 py-2.5 backdrop-blur-md border rounded-xl text-xs font-semibold text-white placeholder-slate-200/75 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] focus:outline-hidden transition ${passwordError
                          ? 'bg-red-950/35 border-red-400 ring-2 ring-red-400/40 focus:bg-red-950/45 focus:ring-red-400 focus:border-red-300'
                          : 'bg-slate-950/40 border-white/30 focus:bg-slate-950/55 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-300'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={`absolute right-3.5 top-1/2 -translate-y-1/2 transition ${passwordError
                          ? 'text-red-300 hover:text-red-200'
                          : 'text-white/80 hover:text-white'
                        }`}
                      title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Tombol Submit */}
                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold shadow-[0_10px_25px_rgba(16,185,129,0.4)] border border-white/30 flex items-center justify-center gap-2 transition duration-150 cursor-pointer disabled:opacity-50"
                  >
                    <span>{isLoading ? 'Memverifikasi Akun...' : 'Masuk ke Sistem Persuratan'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER TENGAH PALING BAWAH LAYAR */}
      <p className="fixed bottom-3 inset-x-0 z-20 px-4 text-center text-[10px] text-white/80 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] pointer-events-none">
        © 2026 Badan Kepegawaian dan Pengembangan Sumber Daya Manusia Daerah Kota Bitung
      </p>

      {/* KOLOM KANAN KOSONG: Ruang Terbuka untuk Menampilkan Pintu & Gedung Kantor */}
      <div className="hidden lg:block lg:flex-1 pointer-events-none" />
    </div>
  );
};
