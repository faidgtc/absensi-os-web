// Data master lokasi penempatan (site) dan karyawan fiktif outsourcing (OS)
window.APP_DATA = {
  sites: [
    {
      id: 'graha-mandiri',
      name: 'Graha Mandiri',
      displayName: 'Site Graha Mandiri',
      address: 'Jl. Imam Bonjol No. 61, Jakarta Pusat',
      type: 'office'
    },
    {
      id: 'mm2100',
      name: 'Kawasan MM2100',
      displayName: 'Site Kawasan MM2100',
      address: 'Cikarang Barat, Kab. Bekasi',
      type: 'industrial'
    }
  ],

  employees: [
    {
      id: 'OS-001',
      name: 'Budi Santoso',
      initials: 'BS',
      role: 'Security Officer',
      shift: 'Shift Pagi',
      siteId: 'graha-mandiri',
      siteName: 'Graha Mandiri'
    },
    {
      id: 'OS-002',
      name: 'Siti Aminah',
      initials: 'SA',
      role: 'Cleaning Service',
      shift: 'Shift Pagi',
      siteId: 'graha-mandiri',
      siteName: 'Graha Mandiri'
    },
    {
      id: 'OS-003',
      name: 'Andi Wijaya',
      initials: 'AW',
      role: 'Receptionist',
      shift: 'Shift Pagi',
      siteId: 'graha-mandiri',
      siteName: 'Graha Mandiri'
    },
    {
      id: 'OS-004',
      name: 'Dewi Lestari',
      initials: 'DL',
      role: 'Admin Gudang',
      shift: 'Shift 1',
      siteId: 'mm2100',
      siteName: 'Kawasan MM2100'
    },
    {
      id: 'OS-005',
      name: 'Rizky Pratama',
      initials: 'RP',
      role: 'Helper Logistik',
      shift: 'Shift 1',
      siteId: 'mm2100',
      siteName: 'Kawasan MM2100'
    },
    {
      id: 'OS-006',
      name: 'Hendra Gunawan',
      initials: 'HG',
      role: 'Operator Produksi',
      shift: 'Shift 1',
      siteId: 'mm2100',
      siteName: 'Kawasan MM2100'
    }
  ],

  // Membuat data contoh awal agar halaman Riwayat & Ringkasan langsung terisi saat pertama dibuka
  createSeedRecords: function (todayStr, yesterdayStr) {
    return [
      {
        id: `OS-002_${todayStr}`,
        employeeId: 'OS-002',
        date: todayStr,
        checkIn: '07:48',
        checkOut: null
      },
      {
        id: `OS-003_${todayStr}`,
        employeeId: 'OS-003',
        date: todayStr,
        checkIn: '07:54',
        checkOut: '17:05'
      },
      {
        id: `OS-004_${todayStr}`,
        employeeId: 'OS-004',
        date: todayStr,
        checkIn: '07:59',
        checkOut: null
      },
      {
        id: `OS-006_${todayStr}`,
        employeeId: 'OS-006',
        date: todayStr,
        checkIn: '07:45',
        checkOut: '17:00'
      },
      // Data riwayat hari kemarin untuk menguji filter tanggal
      {
        id: `OS-001_${yesterdayStr}`,
        employeeId: 'OS-001',
        date: yesterdayStr,
        checkIn: '07:50',
        checkOut: '17:03'
      },
      {
        id: `OS-005_${yesterdayStr}`,
        employeeId: 'OS-005',
        date: yesterdayStr,
        checkIn: '08:01',
        checkOut: '17:10'
      }
    ];
  }
};
