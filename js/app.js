(function () {
  'use strict';

  const STORAGE_KEY_RECORDS = 'absensi_os_records_v1';
  const STORAGE_KEY_NOTIFS = 'absensi_os_notifs_v1';

  const { sites, employees, createSeedRecords } = window.APP_DATA;

  const TAB_TITLES = {
    beranda: 'Absensi OS',
    karyawan: 'Data Karyawan',
    riwayat: 'Riwayat Absensi',
    ringkasan: 'Absensi OS'
  };

  const state = {
    activeTab: 'beranda',
    selectedEmployeeId: employees[0].id,
    employeeSearch: '',
    employeeSiteFilter: 'all',
    historyDateFilter: '',
    historySiteFilter: 'all',
    records: [],
    notifications: []
  };

  // --- Utilitas Tanggal & Waktu ---
  function toIsoDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getTodayIso() {
    return toIsoDate(new Date());
  }

  function getYesterdayIso() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return toIsoDate(d);
  }

  function formatTimeHHMM(date) {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function formatTimeHHMMSS(date) {
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${formatTimeHHMM(date)}:${ss}`;
  }

  function formatDateLongId(dateInput) {
    const date = typeof dateInput === 'string' ? new Date(`${dateInput}T00:00:00`) : dateInput;
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  function formatDateShortId(isoStr) {
    const date = new Date(`${isoStr}T00:00:00`);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // --- Penyimpanan LocalStorage ---
  function loadState() {
    const today = getTodayIso();
    const yesterday = getYesterdayIso();

    try {
      const savedRecords = localStorage.getItem(STORAGE_KEY_RECORDS);
      state.records = savedRecords ? JSON.parse(savedRecords) : createSeedRecords(today, yesterday);

      const savedNotifs = localStorage.getItem(STORAGE_KEY_NOTIFS);
      state.notifications = savedNotifs
        ? JSON.parse(savedNotifs)
        : [
            {
              message: 'Sistem Absensi OS aktif dan siap mencatat kehadiran.',
              time: formatTimeHHMM(new Date()) + ' WIB'
            }
          ];
    } catch (_err) {
      state.records = createSeedRecords(today, yesterday);
      state.notifications = [];
    }

    state.historyDateFilter = today;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(state.records));
      localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(state.notifications));
    } catch (_err) {
      // Abaikan jika browser memblokir localStorage
    }
  }

  function resetDemoData() {
    const today = getTodayIso();
    const yesterday = getYesterdayIso();
    state.records = createSeedRecords(today, yesterday);
    state.notifications = [
      {
        message: 'Data demo berhasil direset ke kondisi awal.',
        time: formatTimeHHMM(new Date()) + ' WIB'
      }
    ];
    state.historyDateFilter = today;
    const dateInput = document.getElementById('historyDateFilter');
    if (dateInput) {
      dateInput.value = today;
    }
    saveState();
    renderAll();
    showToast('Data demo berhasil direset.', 'success');
  }

  // --- Helper Lookup Data ---
  function getEmployeeById(empId) {
    return employees.find((emp) => emp.id === empId);
  }

  function getTodayRecord(empId) {
    const today = getTodayIso();
    return state.records.find((rec) => rec.employeeId === empId && rec.date === today) || null;
  }

  function getEmployeeStatusToday(empId) {
    const rec = getTodayRecord(empId);
    if (!rec) {
      return {
        key: 'belum-absen',
        label: 'Belum Absen',
        badgeClass: 'badge-amber',
        timeText: '--:-- WIB'
      };
    }
    if (rec.checkIn && !rec.checkOut) {
      return {
        key: 'hadir',
        label: 'Belum Pulang',
        badgeClass: 'badge-amber',
        timeText: `${rec.checkIn} WIB`
      };
    }
    return {
      key: 'pulang',
      label: 'Hadir',
      badgeClass: 'badge-green',
      timeText: `${rec.checkIn} WIB`
    };
  }

  // --- Toast & Notifikasi ---
  let toastTimer = null;
  function showToast(message, type = 'info') {
    const toastEl = document.getElementById('toast');
    if (!toastEl) return;

    toastEl.textContent = message;
    toastEl.className = 'toast';
    if (type === 'success') toastEl.classList.add('toast-success');
    if (type === 'error') toastEl.classList.add('toast-error');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 3200);
  }

  function addNotification(message) {
    state.notifications.unshift({
      message,
      time: `${formatTimeHHMM(new Date())} WIB`
    });
    if (state.notifications.length > 10) {
      state.notifications.length = 10;
    }
    saveState();
    renderNotifications();
  }

  // --- Logika Absen Masuk & Pulang + Validasi ---
  function handleCheckIn() {
    const emp = getEmployeeById(state.selectedEmployeeId);
    if (!emp) return;

    const today = getTodayIso();
    const existing = getTodayRecord(emp.id);

    // Validasi 1: Mencegah absen masuk lebih dari sekali di hari yang sama
    if (existing && existing.checkIn) {
      showToast(
        `${emp.name} sudah melakukan Absen Masuk hari ini pada pukul ${existing.checkIn} WIB.`,
        'error'
      );
      return;
    }

    const nowTime = formatTimeHHMM(new Date());
    state.records.unshift({
      id: `${emp.id}_${today}`,
      employeeId: emp.id,
      date: today,
      checkIn: nowTime,
      checkOut: null
    });

    saveState();
    addNotification(`${emp.name} (${emp.siteName}) melakukan Absen Masuk pukul ${nowTime} WIB.`);
    renderAll();
    showToast(`Absen Masuk berhasil untuk ${emp.name} (${nowTime} WIB).`, 'success');
  }

  function handleCheckOut() {
    const emp = getEmployeeById(state.selectedEmployeeId);
    if (!emp) return;

    const existing = getTodayRecord(emp.id);

    // Validasi 2: Mencegah absen pulang sebelum melakukan absen masuk
    if (!existing || !existing.checkIn) {
      showToast(
        `Gagal: ${emp.name} belum melakukan Absen Masuk hari ini.`,
        'error'
      );
      return;
    }

    // Validasi 3: Mencegah absen pulang lebih dari sekali di hari yang sama
    if (existing.checkOut) {
      showToast(
        `${emp.name} sudah melakukan Absen Pulang hari ini pada pukul ${existing.checkOut} WIB.`,
        'error'
      );
      return;
    }

    const nowTime = formatTimeHHMM(new Date());
    existing.checkOut = nowTime;

    saveState();
    addNotification(`${emp.name} (${emp.siteName}) melakukan Absen Pulang pukul ${nowTime} WIB.`);
    renderAll();
    showToast(`Absen Pulang berhasil untuk ${emp.name} (${nowTime} WIB).`, 'success');
  }

  // --- Navigasi Tab ---
  function switchTab(tabName) {
    state.activeTab = tabName;

    document.querySelectorAll('.tab-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `tab-${tabName}`);
    });

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    const headerTitle = document.getElementById('headerTitle');
    if (headerTitle) {
      headerTitle.textContent = TAB_TITLES[tabName] || 'Absensi OS';
    }
  }

  // --- Render Komponen ---
  function updateLiveClock() {
    const now = new Date();
    const clockEl = document.getElementById('liveClock');
    const dateEl = document.getElementById('currentDateText');
    const summaryDateEl = document.getElementById('summaryDateSubtitle');

    if (clockEl) clockEl.textContent = `${formatTimeHHMMSS(now)} WIB`;
    if (dateEl) dateEl.textContent = formatDateLongId(now);
    if (summaryDateEl) summaryDateEl.textContent = formatDateLongId(now);
  }

  function renderSiteChips(containerId, activeSiteId, onSelect) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const chipItems = [{ id: 'all', name: 'Semua Site' }, ...sites];
    container.innerHTML = chipItems
      .map(
        (site) => `
          <button
            type="button"
            class="chip-btn ${activeSiteId === site.id ? 'active' : ''}"
            data-site="${escapeHtml(site.id)}"
          >
            ${escapeHtml(site.name)}
          </button>
        `
      )
      .join('');

    container.querySelectorAll('.chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => onSelect(btn.getAttribute('data-site')));
    });
  }

  function renderBeranda() {
    const selectEl = document.getElementById('employeeSelect');
    if (selectEl) {
      if (selectEl.options.length === 0) {
        selectEl.innerHTML = employees
          .map(
            (emp) =>
              `<option value="${escapeHtml(emp.id)}">${escapeHtml(emp.id)} • ${escapeHtml(emp.name)} (Site: ${escapeHtml(emp.siteName)})</option>`
          )
          .join('');
      }
      selectEl.value = state.selectedEmployeeId;
    }

    const emp = getEmployeeById(state.selectedEmployeeId);
    if (!emp) return;

    const shiftLabel = document.getElementById('shiftLabel');
    if (shiftLabel) {
      shiftLabel.textContent = `${emp.shift} (08:00 - 17:00)`;
    }

    const rec = getTodayRecord(emp.id);
    const badgeEl = document.getElementById('todayStatusBadge');
    const inEl = document.getElementById('todayJamMasuk');
    const outEl = document.getElementById('todayJamPulang');
    const btnIn = document.getElementById('btnAbsenMasuk');
    const btnOut = document.getElementById('btnAbsenPulang');

    if (!rec) {
      badgeEl.className = 'status-badge badge-amber';
      badgeEl.innerHTML = '<span class="badge-dot"></span> Belum Absen';
      inEl.textContent = '--:-- WIB';
      outEl.textContent = '--:-- WIB';
      btnIn.classList.remove('is-disabled');
      btnOut.classList.add('is-disabled');
    } else if (!rec.checkOut) {
      badgeEl.className = 'status-badge badge-blue';
      badgeEl.innerHTML = '<span class="badge-dot"></span> Sudah Masuk';
      inEl.textContent = `${rec.checkIn} WIB`;
      outEl.textContent = '--:-- WIB';
      btnIn.classList.add('is-disabled');
      btnOut.classList.remove('is-disabled');
    } else {
      badgeEl.className = 'status-badge badge-green';
      badgeEl.innerHTML = '<span class="badge-dot"></span> Selesai Shift';
      inEl.textContent = `${rec.checkIn} WIB`;
      outEl.textContent = `${rec.checkOut} WIB`;
      btnIn.classList.add('is-disabled');
      btnOut.classList.add('is-disabled');
    }
  }

  function renderEmployeesTab() {
    renderSiteChips('employeeSiteChips', state.employeeSiteFilter, (siteId) => {
      state.employeeSiteFilter = siteId;
      renderEmployeesTab();
    });

    const query = state.employeeSearch.trim().toLowerCase();
    const filtered = employees.filter((emp) => {
      const matchesSite = state.employeeSiteFilter === 'all' || emp.siteId === state.employeeSiteFilter;
      const matchesQuery =
        !query ||
        emp.name.toLowerCase().includes(query) ||
        emp.id.toLowerCase().includes(query) ||
        emp.siteName.toLowerCase().includes(query);
      return matchesSite && matchesQuery;
    });

    const countEl = document.getElementById('employeeCount');
    if (countEl) countEl.textContent = String(filtered.length);

    const listEl = document.getElementById('employeeList');
    if (!listEl) return;

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="empty-state">Tidak ada karyawan yang cocok dengan pencarian atau filter site.</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((emp) => {
        const status = getEmployeeStatusToday(emp.id);
        return `
          <article class="emp-card">
            <div class="emp-card-top">
              <div class="emp-identity">
                <div class="avatar-circle">${escapeHtml(emp.initials)}</div>
                <div>
                  <div class="emp-id-code">${escapeHtml(emp.id)}</div>
                  <div class="emp-name">${escapeHtml(emp.name)}</div>
                  <div class="emp-role">${escapeHtml(emp.role)}</div>
                </div>
              </div>
              <span class="status-badge ${status.badgeClass}">${escapeHtml(status.label)}</span>
            </div>
            <div class="emp-card-footer">
              <span class="meta-icon-text">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                ${escapeHtml(emp.siteName)}
              </span>
              <div class="emp-actions-inline">
                <span>${escapeHtml(status.timeText)}</span>
                <button class="btn-quick-select" type="button" data-pick-emp="${escapeHtml(emp.id)}">
                  Absen
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-pick-emp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedEmployeeId = btn.getAttribute('data-pick-emp');
        renderBeranda();
        switchTab('beranda');
      });
    });
  }

  function renderHistoryTab() {
    renderSiteChips('historySiteChips', state.historySiteFilter, (siteId) => {
      state.historySiteFilter = siteId;
      renderHistoryTab();
    });

    const filtered = state.records
      .map((rec) => ({
        rec,
        emp: getEmployeeById(rec.employeeId)
      }))
      .filter(({ rec, emp }) => {
        if (!emp) return false;
        const matchesDate = !state.historyDateFilter || rec.date === state.historyDateFilter;
        const matchesSite = state.historySiteFilter === 'all' || emp.siteId === state.historySiteFilter;
        return matchesDate && matchesSite;
      })
      .sort((a, b) => {
        if (a.rec.date !== b.rec.date) return b.rec.date.localeCompare(a.rec.date);
        return (b.rec.checkIn || '').localeCompare(a.rec.checkIn || '');
      });

    const doneCount = filtered.filter(({ rec }) => Boolean(rec.checkOut)).length;
    const pendingCount = filtered.length - doneCount;

    document.getElementById('histTotalCount').textContent = String(filtered.length);
    document.getElementById('histDoneCount').textContent = String(doneCount);
    document.getElementById('histPendingCount').textContent = String(pendingCount);
    document.getElementById('historyCount').textContent = String(filtered.length);

    const listEl = document.getElementById('historyList');
    if (!listEl) return;

    if (filtered.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">Belum ada catatan absensi pada tanggal dan lokasi site yang dipilih.</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map(({ rec, emp }) => {
        const isDone = Boolean(rec.checkOut);
        const badgeClass = isDone ? 'badge-green' : 'badge-amber';
        const badgeLabel = isDone ? 'Selesai' : 'Belum Pulang';

        return `
          <article class="hist-card">
            <div class="hist-card-top">
              <div class="emp-identity">
                <div class="avatar-circle">${escapeHtml(emp.initials)}</div>
                <div>
                  <div class="emp-name">${escapeHtml(emp.name)}</div>
                  <div class="emp-role">${escapeHtml(emp.role)}</div>
                </div>
              </div>
              <span class="status-badge ${badgeClass}">${badgeLabel}</span>
            </div>

            <div class="hist-meta-row">
              <span class="meta-icon-text">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                ${escapeHtml(emp.siteName)}
              </span>
              <span class="meta-icon-text">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                ${escapeHtml(formatDateShortId(rec.date))}
              </span>
            </div>

            <div class="hist-time-bar">
              <div class="hist-time-cell">
                <span>Jam Masuk</span>
                <strong>${escapeHtml(rec.checkIn || '--:--')}</strong>
              </div>
              <div class="hist-time-cell">
                <span>Jam Pulang</span>
                <strong>${escapeHtml(rec.checkOut || '--:--')}</strong>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderSummaryTab() {
    let presentCount = 0;
    let checkoutCount = 0;
    let absentCount = 0;

    employees.forEach((emp) => {
      const rec = getTodayRecord(emp.id);
      if (!rec) {
        absentCount += 1;
      } else if (!rec.checkOut) {
        presentCount += 1;
      } else {
        checkoutCount += 1;
      }
    });

    document.getElementById('kpiTotal').textContent = String(employees.length);
    document.getElementById('kpiTotalSub').textContent = `${sites.length} Lokasi Penempatan`;
    document.getElementById('kpiPresent').textContent = String(presentCount);
    document.getElementById('kpiCheckout').textContent = String(checkoutCount);
    document.getElementById('kpiAbsent').textContent = String(absentCount);
    document.getElementById('activeSitesLabel').textContent = `${sites.length} Site Aktif`;

    const siteContainer = document.getElementById('siteSummaryList');
    if (!siteContainer) return;

    siteContainer.innerHTML = sites
      .map((site) => {
        const siteEmps = employees.filter((emp) => emp.siteId === site.id);
        const attendedCount = siteEmps.filter((emp) => Boolean(getTodayRecord(emp.id))).length;
        const pct = siteEmps.length > 0 ? Math.round((attendedCount / siteEmps.length) * 100) : 0;
        const pctBadgeClass = pct === 100 ? 'badge-green' : 'badge-amber';
        const barFillClass = pct === 100 ? 'fill-green' : 'fill-blue';

        const rowsHtml = siteEmps
          .map((emp) => {
            const rec = getTodayRecord(emp.id);
            let timeDisplay = '--:--';
            let statusClass = 'badge-amber';
            let statusLabel = 'Belum Absen';

            if (rec && !rec.checkOut) {
              timeDisplay = rec.checkIn;
              statusClass = 'badge-green';
              statusLabel = 'Hadir';
            } else if (rec && rec.checkOut) {
              timeDisplay = rec.checkOut;
              statusClass = 'badge-blue';
              statusLabel = 'Pulang';
            }

            return `
              <div class="site-emp-row">
                <div>
                  <div class="site-emp-name">${escapeHtml(emp.name)}</div>
                  <div class="site-emp-sub">${escapeHtml(emp.role)} • ${escapeHtml(emp.shift)}</div>
                </div>
                <div class="site-emp-right">
                  <span class="site-emp-time">${escapeHtml(timeDisplay)}</span>
                  <span class="status-badge ${statusClass}">${statusLabel}</span>
                </div>
              </div>
            `;
          })
          .join('');

        return `
          <article class="site-card">
            <div class="site-card-header">
              <div class="site-header-left">
                <div class="site-icon-box" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="4" y="2" width="16" height="20" rx="2" />
                    <path d="M9 22v-4h6v4" />
                    <path d="M8 6h.01" />
                    <path d="M16 6h.01" />
                    <path d="M12 6h.01" />
                    <path d="M12 10h.01" />
                    <path d="M12 14h.01" />
                    <path d="M16 10h.01" />
                    <path d="M16 14h.01" />
                    <path d="M8 10h.01" />
                    <path d="M8 14h.01" />
                  </svg>
                </div>
                <div>
                  <h3 class="site-name">${escapeHtml(site.displayName)}</h3>
                  <div class="site-address">${escapeHtml(site.address)}</div>
                </div>
              </div>
              <span class="status-badge ${pctBadgeClass}">${pct}%</span>
            </div>

            <div class="site-progress-box">
              <div class="site-progress-top">
                <span>Persentase Kehadiran</span>
                <strong>${attendedCount} / ${siteEmps.length} Karyawan</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${barFillClass}" style="width: ${pct}%"></div>
              </div>
            </div>

            <div class="site-emp-list-title">Status Karyawan</div>
            <div>${rowsHtml}</div>
          </article>
        `;
      })
      .join('');
  }

  function renderNotifications() {
    const listEl = document.getElementById('notifList');
    const dotEl = document.getElementById('notifDot');
    if (!listEl) return;

    if (dotEl) {
      dotEl.classList.toggle('hidden', state.notifications.length === 0);
    }

    if (state.notifications.length === 0) {
      listEl.innerHTML = '<li class="notif-item">Belum ada aktivitas terbaru.</li>';
      return;
    }

    listEl.innerHTML = state.notifications
      .map(
        (item) => `
          <li class="notif-item">
            <div>${escapeHtml(item.message)}</div>
            <span class="notif-time">${escapeHtml(item.time)}</span>
          </li>
        `
      )
      .join('');
  }

  function renderAll() {
    renderBeranda();
    renderEmployeesTab();
    renderHistoryTab();
    renderSummaryTab();
    renderNotifications();
  }

  // --- Inisialisasi Event ---
  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    const empSelect = document.getElementById('employeeSelect');
    if (empSelect) {
      empSelect.addEventListener('change', (e) => {
        state.selectedEmployeeId = e.target.value;
        renderBeranda();
      });
    }

    document.getElementById('btnAbsenMasuk')?.addEventListener('click', handleCheckIn);
    document.getElementById('btnAbsenPulang')?.addEventListener('click', handleCheckOut);

    document.getElementById('employeeSearch')?.addEventListener('input', (e) => {
      state.employeeSearch = e.target.value;
      renderEmployeesTab();
    });

    const historyDateInput = document.getElementById('historyDateFilter');
    if (historyDateInput) {
      historyDateInput.value = state.historyDateFilter;
      historyDateInput.addEventListener('change', (e) => {
        state.historyDateFilter = e.target.value;
        renderHistoryTab();
      });
    }

    document.getElementById('btnAllDates')?.addEventListener('click', () => {
      state.historyDateFilter = '';
      if (historyDateInput) historyDateInput.value = '';
      renderHistoryTab();
    });

    const btnNotif = document.getElementById('btnNotif');
    const notifPanel = document.getElementById('notifPanel');
    btnNotif?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = notifPanel.classList.toggle('hidden');
      btnNotif.setAttribute('aria-expanded', String(!isHidden));
    });

    document.addEventListener('click', (e) => {
      if (notifPanel && !notifPanel.classList.contains('hidden')) {
        if (!notifPanel.contains(e.target) && !btnNotif.contains(e.target)) {
          notifPanel.classList.add('hidden');
          btnNotif.setAttribute('aria-expanded', 'false');
        }
      }
    });

    document.getElementById('btnResetDemoDesktop')?.addEventListener('click', resetDemoData);
    document.getElementById('btnResetDemoMobile')?.addEventListener('click', resetDemoData);
  }

  function init() {
    loadState();
    bindEvents();
    updateLiveClock();
    setInterval(updateLiveClock, 1000);
    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
