/**
 * @file authController.cjs
 * @description Controller Autentikasi Pengguna & Profil Sistem Persuratan BKPSDMD
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database.cjs');
const { JWT_SECRET, catatLogAktivitas } = require('../middleware/auth.cjs');

/**
 * Login Pengguna
 */
const login = async (req, res) => {
  try {
    const { username, password, role_target } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username dan password wajib diisi.' });
    }

    const [users] = await db.query(
      `SELECT u.*, b.nama_bagian, b.kode_bagian 
       FROM users u 
       LEFT JOIN master_bagian b ON u.id_bagian = b.id 
       WHERE u.username = ?`,
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Username tidak ditemukan.' });
    }

    const user = users[0];

    if (Number(user.status_aktif) !== 1) {
      return res.status(403).json({ success: false, message: 'Akun dinonaktifkan. Hubungi Administrator.' });
    }

    // Cek kecocokan role target jika dipilih di UI
    if (role_target && user.role !== role_target) {
      return res.status(403).json({
        success: false,
        message: `Role akun (${user.role}) tidak cocok dengan pilihan login (${role_target}).`
      });
    }

    // Verifikasi password murni menggunakan bcrypt (atau plaintext lama jika belum di-hash)
    let isPasswordMatch = false;
    if (user.password.startsWith('$2y$') || user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
      const formattedHash = user.password.replace(/^\$2y\$/, '$2a$');
      isPasswordMatch = await bcrypt.compare(password, formattedHash);
    } else {
      isPasswordMatch = (user.password === password);
    }

    if (!isPasswordMatch) {
      return res.status(401).json({ success: false, message: 'Kata sandi salah.' });
    }

    // Generate JWT Token
    const payload = {
      id: user.id,
      nama: user.nama,
      nip: user.nip,
      username: user.username,
      role: user.role,
      id_bagian: user.id_bagian,
      nama_bagian: user.nama_bagian,
      jabatan: user.jabatan
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });

    // Catat log
    await catatLogAktivitas({
      userId: user.id,
      role: user.role,
      aksi: 'LOGIN',
      keterangan: `Pengguna ${user.nama} (${user.role}) berhasil login ke sistem`,
      ipAddress: req.ip
    });

    return res.json({
      success: true,
      message: 'Login berhasil.',
      token,
      user: payload
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi gangguan server saat proses login.' });
  }
};

/**
 * Ambil Profil Pengguna Aktif
 */
const getProfile = async (req, res) => {
  return res.json({ success: true, user: req.user });
};

module.exports = {
  login,
  getProfile
};