import React from 'react';
import LOGO_KOTA_BITUNG_SULAWESI_UTARA from '../../assets/LOGO_KOTA_BITUNG_SULAWESI_UTARA.png';

interface TemplateSuratInternalProps {
    jenisNaskah?: string;
    noDraft: string;
    sifat?: string;
    lampiran?: string;
    perihal: string;
    namaBagianPengirim: string;
    namaBagianTujuan: string;
    tglSurat?: string;
    isiSurat: string;
    statusPersetujuan?: string;
}

export const TemplateSuratInternal: React.FC<TemplateSuratInternalProps> = ({
    jenisNaskah = 'NOTA DINAS',
    noDraft,
    sifat = 'Biasa',
    lampiran = '-',
    perihal,
    namaBagianPengirim,
    namaBagianTujuan,
    tglSurat,
    isiSurat,
    statusPersetujuan,
}) => {
    const tanggalFormat = tglSurat
        ? new Date(tglSurat).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        })
        : new Date().toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });

    return (
        <div id="dokumen-surat-resmi"
            className="bg-white text-slate-900 w-full max-w-[210mm] mx-auto p-8 sm:p-12 shadow-md border border-slate-200 font-serif text-[12pt] leading-relaxed">
            {/* ─── KOP SURAT PEMERINTAH KOTA BITUNG ─── */}
            <div className="flex items-center gap-4 pb-3 border-b-4 border-double border-slate-900">
                <img src={LOGO_KOTA_BITUNG_SULAWESI_UTARA} alt="Logo Pemerintah Kota Bitung" className="w-20 h-20 object-contain shrink-0" />
                <div className="flex-1 text-center leading-tight">
                    <p className="text-sm sm:text-base font-bold tracking-wide uppercase">
                        PEMERINTAH KOTA BITUNG
                    </p>
                    <p className="text-base sm:text-lg font-extrabold tracking-wide uppercase">
                        BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA DAERAH
                    </p>
                    <p className="text-[11px] font-sans text-slate-700 mt-1">
                        Jl. Dr. Sam Ratulangi No. 45, Kel. Bitung Tengah, Kec. Maesa, Kota Bitung – Sulawesi Utara 95511
                    </p>
                    <p className="text-[11px] font-sans text-slate-700">
                        Laman: bkpsdmd.bitungkota.go.id | Pos-el: bkpsdmd@bitungkota.go.id
                    </p>
                </div>
            </div>

            {/* ─── JUDUL JENIS NASKAH DINAS ─── */}
            <div className="text-center my-6">
                <h2 className="text-base font-bold uppercase underline tracking-wider">
                    {jenisNaskah}
                </h2>
                <p className="text-xs font-mono mt-0.5">Nomor: {noDraft || '___/BKPSDMD/2026'}</p>
            </div>

            {/* ─── KEPALA SURAT (KEPADA, DARI, TANGGAL, SIFAT, LAMPIRAN, HAL) ─── */}
            <table className="w-full text-sm mb-6 border-b border-slate-400 pb-4">
                <tbody>
                    <tr>
                        <td className="w-28 py-0.5 align-top font-semibold">Kepada Yth.</td>
                        <td className="w-4 py-0.5 align-top">:</td>
                        <td className="py-0.5 font-bold">Kepala {namaBagianTujuan || '-'}</td>
                    </tr>
                    <tr>
                        <td className="py-0.5 align-top font-semibold">Dari</td>
                        <td className="py-0.5 align-top">:</td>
                        <td className="py-0.5">Kepala {namaBagianPengirim || '-'}</td>
                    </tr>
                    <tr>
                        <td className="py-0.5 align-top font-semibold">Tanggal</td>
                        <td className="py-0.5 align-top">:</td>
                        <td className="py-0.5">{tanggalFormat}</td>
                    </tr>
                    <tr>
                        <td className="py-0.5 align-top font-semibold">Sifat</td>
                        <td className="py-0.5 align-top">:</td>
                        <td className="py-0.5">{sifat}</td>
                    </tr>
                    <tr>
                        <td className="py-0.5 align-top font-semibold">Lampiran</td>
                        <td className="py-0.5 align-top">:</td>
                        <td className="py-0.5">{lampiran || '-'}</td>
                    </tr>
                    <tr>
                        <td className="py-0.5 align-top font-semibold">Hal</td>
                        <td className="py-0.5 align-top">:</td>
                        <td className="py-0.5 font-bold">{perihal || '-'}</td>
                    </tr>
                </tbody>
            </table>

            {/* ─── ISI SURAT YANG DIKETIK BAGIAN ─── */}
            <div className="min-h-[220px] text-justify whitespace-pre-line text-sm leading-7 mb-10">
                {isiSurat || 'Isi naskah dinas akan tampil di sini...'}
            </div>

            {/* ─── BLOK TANDA TANGAN KEPALA BADAN ─── */}
            <div className="flex justify-end mt-8">
                <div className="w-72 text-center text-sm">
                    <p>Bitung, {tanggalFormat}</p>
                    <p className="font-bold uppercase mt-1">
                        KEPALA BADAN KEPEGAWAIAN DAN PENGEMBANGAN SDM DAERAH,
                    </p>

                    {/* Stempel / Status Persetujuan Elektronik */}
                    <div className="my-5 flex items-center justify-center">
                        {statusPersetujuan === 'DISETUJUI_KEPALA_BADAN' ||
                            statusPersetujuan === 'DITERIMA_BAGIAN' ||
                            statusPersetujuan === 'DIARSIPKAN' ? (
                            <div
                                className="px-3 py-1.5 border-2 border-emerald-700 text-emerald-800 rounded-lg text-[10px] font-sans font-bold uppercase tracking-wider">
                                ✓ Ditandatangani &amp; Disetujui Secara Elektronik
                            </div>
                        ) : (
                            <div className="h-14 flex items-center text-[11px] font-sans italic text-slate-400">
                                [Menunggu Persetujuan Kepala Badan]
                            </div>
                        )}
                    </div>

                    <p className="font-bold underline uppercase">KEPALA BKPSDMD KOTA BITUNG</p>
                    <p className="text-xs font-sans text-slate-600">Pembina Utama Muda</p>
                </div>
            </div>
        </div>
    );
};