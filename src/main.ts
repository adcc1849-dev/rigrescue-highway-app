import './styles.css';
import {
  COMMISSION_RATE,
  MechanicPartner,
  SAMPLE_PARTNERS,
  SERVICE_CATALOG,
} from './core/data';
import {
  AppState,
  STATUS_FLOW,
  STATUS_LABELS,
  advanceDispatchStatus,
  calculateCommissionEstimate,
  cancelDispatchRequest,
  createDispatchRequest,
  evaluateEwayRisk,
  filterAndSortPartners,
  formatInr,
} from './core/state';
import { loadState, saveState, serializeState, validateImportedState } from './core/storage';
import {
  CORRIDORS,
  HighwayCorridor,
  SERVICES,
  ServiceType,
  TRUCK_TYPES,
  TruckType,
} from './core/validation';

type ViewTab = 'request' | 'mechanics' | 'dispatches' | 'services';

let state: AppState = loadState();
let activeTab: ViewTab = 'request';

// Request form state
let formDriver = '';
let formVehicle = '';
let formTruckType: TruckType = '12-Whl Heavy';
let formService: ServiceType = 'Engine Breakdown';
let formCorridor: HighwayCorridor = 'NH-48 · Jaipur–Delhi Hwy';
let formKm = '';
let formEwayHours = 4;
let formNotes = '';
let formPartnerId = SAMPLE_PARTNERS[0].id;
let formError = '';

// Directory filter state
let dirQuery = '';
let dirService = 'All';
let dirCorridor = 'All';
let dirOnly24x7 = false;
let dirSort: 'distance' | 'eta' | 'rating' | 'price' = 'eta';

// UI state
let inspectedPartner: MechanicPartner | null = null;
let toastMsg = '';
let toastTimer: number | null = null;

function applyTheme(): void {
  document.documentElement.setAttribute('data-theme', state.theme);
}

function persist(): void {
  saveState(state);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Array<Node | string | null | undefined>
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c === null || c === undefined) continue;
    node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

function showToast(msg: string): void {
  toastMsg = msg;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  renderToast();
  toastTimer = window.setTimeout(() => {
    toastMsg = '';
    renderToast();
  }, 3000);
}

function renderToast(): void {
  const existing = document.getElementById('live-toast');
  if (!toastMsg) {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.textContent = toastMsg;
    return;
  }
  document.body.append(
    el('div', { id: 'live-toast', class: 'toast', role: 'status', 'aria-live': 'polite' }, toastMsg),
  );
}

function getSelectedPartner(): MechanicPartner {
  const found = SAMPLE_PARTNERS.find((p) => p.id === formPartnerId);
  if (found) return found;
  const matching = filterAndSortPartners(SAMPLE_PARTNERS, {
    service: formService,
    corridor: formCorridor,
    sortBy: 'eta',
  });
  return matching[0] ?? SAMPLE_PARTNERS[0];
}

function buildHeader(): HTMLElement {
  const tabsNav = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Application views' });
  const tabs: Array<{ id: ViewTab; label: string }> = [
    { id: 'request', label: 'Request Help' },
    { id: 'mechanics', label: 'Mechanics' },
    { id: 'dispatches', label: 'Dispatches' },
    { id: 'services', label: '5+ Services' },
  ];
  for (const t of tabs) {
    const btn = el(
      'button',
      {
        type: 'button',
        class: 'tab-btn',
        role: 'tab',
        'aria-selected': String(activeTab === t.id),
        'data-tab': t.id,
      },
      t.label,
    );
    btn.addEventListener('click', () => {
      activeTab = t.id;
      formError = '';
      render();
    });
    tabsNav.append(btn);
  }

  const themeBtn = el(
    'button',
    {
      type: 'button',
      class: 'btn btn-sm',
      'data-testid': 'theme-toggle',
      'aria-label': state.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
    },
    state.theme === 'dark' ? 'Light Mode' : 'Dark Mode',
  );
  themeBtn.addEventListener('click', () => {
    state = { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    applyTheme();
    persist();
    render();
  });

  return el(
    'header',
    { class: 'topbar' },
    el(
      'div',
      { class: 'brand' },
      el('div', { class: 'brand-mark', 'aria-hidden': 'true' }, 'RR'),
      el(
        'div',
        {},
        el('h1', {}, 'RigRescue'),
        el('p', {}, '24×7 Highway Truck Mechanic & Breakdown Ecosystem'),
      ),
    ),
    el('div', { class: 'nav-actions' }}, tabsNav, themeBtn),
  );
}

function buildKpiRow(): HTMLElement {
  const activeCount = state.requests.filter((r) => r.status !== 'completed' && r.status !== 'cancelled').length;
  const completedCount = state.requests.filter((r) => r.status === 'completed').length;
  const totalCommission = state.requests
    .filter((r) => r.status !== 'cancelled')
    .reduce((acc, r) => acc + r.commissionEstimateInr, 0);
  const fastestEta = Math.min(...SAMPLE_PARTNERS.map((p) => p.etaMinutes));

  const card = (label: string, val: string, testId: string): HTMLElement =>
    el(
      'div',
      { class: 'card' },
      el('div', { class: 'kpi-label' }, label),
      el('div', { class: 'kpi-value', 'data-testid': testId }, val),
    );

  return el(
    'section',
    { class: 'grid-kpi', 'aria-label': 'Platform summary metrics' },
    card('Active Dispatches', String(activeCount), 'kpi-active-dispatches'),
    card('Completed Jobs', String(completedCount), 'kpi-completed-jobs'),
    card('Fastest Partner ETA', `${fastestEta}m`, 'kpi-fastest-eta'),
    card(`Est. Commission (${Math.round(COMMISSION_RATE * 100)}%)`, formatInr(totalCommission), 'kpi-commission'),
  );
}

function buildPartnerSummaryCard(partner: MechanicPartner, compact = false): HTMLElement {
  const comm = calculateCommissionEstimate(partner.minChargeInr, partner.maxChargeInr);
  const inspectBtn = el(
    'button',
    { type: 'button', class: 'btn btn-sm', 'data-testid': `inspect-${partner.id}` },
    'Partner Details',
  );
  inspectBtn.addEventListener('click', () => {
    inspectedPartner = partner;
    render();
  });

  const selectBtn = el(
    'button',
    { type: 'button', class: 'btn btn-primary btn-sm', 'data-testid': `select-${partner.id}` },
    partner.id === formPartnerId && compact ? 'Selected Partner' : 'Select & Request',
  );
  selectBtn.addEventListener('click', () => {
    formPartnerId = partner.id;
    formCorridor = partner.corridor;
    if (!partner.specialties.includes(formService)) {
      formService = partner.specialties[0];
    }
    activeTab = 'request';
    showToast(`Selected ${partner.name} (ETA ${partner.etaMinutes}m).`);
    render();
  });

  return el(
    'article',
    { class: 'partner-card', 'data-testid': 'partner-card' },
    el(
      'div',
      { class: 'partner-top' },
      el(
        'div',
        {},
        el('h3', { class: 'partner-name' }, partner.name),
        el('div', { style: 'color:var(--text-muted);font-size:0.8rem;' }, `${partner.corridor} · ${partner.landmark}`),
      ),
      el('span', { class: 'badge badge-success' }, partner.verified ? 'Verified' : 'Pending'),
    ),
    el(
      'div',
      { class: 'partner-meta' },
      el('span', { class: 'badge badge-accent' }, `★ ${partner.rating.toFixed(1)} · ${partner.jobsCompleted} jobs`),
      partner.is24x7 ? el('span', { class: 'badge badge-info' }, '24×7') : el('span', { class: 'badge' }, 'Daytime'),
      ...partner.specialties.map((s) => el('span', { class: 'badge' }, s)),
    ),
    el(
      'div',
      { class: 'stat-row' },
      el('div', { class: 'stat-cell' }, el('small', {}, 'Distance'), el('strong', {}, `${partner.distanceKm} km`)),
      el('div', { class: 'stat-cell' }, el('small', {}, 'Est. ETA'), el('strong', {}, `${partner.etaMinutes} mins`)),
      el(
        'div',
        { class: 'stat-cell' },
        el('small', {}, 'Estimate'),
        el('strong', {}, `${formatInr(partner.minChargeInr)}–${formatInr(partner.maxChargeInr)}`),
      ),
    ),
    el(
      'div',
      { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;' },
      el('span', { style: 'font-size:0.78rem;color:var(--text-muted);' }, `${partner.phoneMasked} · Fee est. ${formatInr(comm)}`),
      el('div', { class: 'nav-actions' }, inspectBtn, selectBtn),
    ),
  );
}

function buildRequestView(): HTMLElement {
  const selected = getSelectedPartner();
  const risk = evaluateEwayRisk(formEwayHours, selected.etaMinutes);
  const comm = calculateCommissionEstimate(selected.minChargeInr, selected.maxChargeInr);

  const riskBanner = el(
    'div',
    { class: `risk-banner risk-${risk.level}`, role: 'status', 'data-testid': 'eway-risk-banner' },
    el('strong', {}, `${risk.label}: `),
    risk.message,
  );

  const errNode = formError ? el('div', { class: 'error-banner', role: 'alert' }, formError) : null;

  const driverInput = el('input', {
    id: 'driver-name-input',
    type: 'text',
    class: 'input',
    maxlength: '60',
    value: formDriver,
    placeholder: 'e.g., Suresh Yadav',
    'data-testid': 'driver-name-input',
  });
  driverInput.addEventListener('input', () => {
    formDriver = driverInput.value;
  });

  const vehicleInput = el('input', {
    id: 'vehicle-no-input',
    type: 'text',
    class: 'input',
    maxlength: '20',
    value: formVehicle,
    placeholder: 'e.g., RJ 14 GB 4821',
    'data-testid': 'vehicle-no-input',
  });
  vehicleInput.addEventListener('input', () => {
    formVehicle = vehicleInput.value;
  });

  const truckSelect = el('select', { id: 'truck-type-select', class: 'select', 'aria-label': 'Truck type' });
  for (const t of TRUCK_TYPES) {
    const opt = el('option', { value: t }, t);
    if (t === formTruckType) opt.selected = true;
    truckSelect.append(opt);
  }
  truckSelect.addEventListener('change', () => {
    formTruckType = truckSelect.value as TruckType;
  });

  const serviceSelect = el('select', { id: 'service-select', class: 'select', 'aria-label': 'Breakdown service' });
  for (const s of SERVICES) {
    const opt = el('option', { value: s }, s);
    if (s === formService) opt.selected = true;
    serviceSelect.append(opt);
  }
  serviceSelect.addEventListener('change', () => {
    formService = serviceSelect.value as ServiceType;
    render();
  });

  const corridorSelect = el('select', { id: 'corridor-select', class: 'select', 'aria-label': 'Highway corridor' });
  for (const c of CORRIDORS) {
    const opt = el('option', { value: c }, c);
    if (c === formCorridor) opt.selected = true;
    corridorSelect.append(opt);
  }
  corridorSelect.addEventListener('change', () => {
    formCorridor = corridorSelect.value as HighwayCorridor;
    render();
  });

  const kmInput = el('input', {
    id: 'km-marker-input',
    type: 'text',
    class: 'input',
    maxlength: '60',
    value: formKm,
    placeholder: 'e.g., KM 184 near Shahpura Toll',
    'data-testid': 'km-marker-input',
  });
  kmInput.addEventListener('input', () => {
    formKm = kmInput.value;
  });

  const ewayInput = el('input', {
    id: 'eway-hours-input',
    type: 'number',
    class: 'input',
    min: '0',
    max: '168',
    step: '0.5',
    value: String(formEwayHours),
    'data-testid': 'eway-hours-input',
  });
  ewayInput.addEventListener('change', () => {
    const val = Number(ewayInput.value);
    if (Number.isFinite(val)) {
      formEwayHours = Math.max(0, Math.min(168, val));
      render();
    }
  });

  const notesInput = el('textarea', {
    id: 'breakdown-notes-input',
    class: 'textarea',
    maxlength: '200',
    placeholder: 'Describe visible symptoms (e.g., overheating, flat rear axle tyre, dead 24V battery)...',
  });
  notesInput.value = formNotes;
  notesInput.addEventListener('input', () => {
    formNotes = notesInput.value;
  });

  const form = el(
    'form',
    { novalidate: 'novalidate' },
    el(
      'div',
      { class: 'form-grid' },
      el('div', { class: 'field' }, el('label', { for: 'driver-name-input' }, 'Driver / Fleet contact'), driverInput),
      el('div', { class: 'field' }, el('label', { for: 'vehicle-no-input' }, 'Truck registration'), vehicleInput),
      el('div', { class: 'field' }, el('label', { for: 'truck-type-select' }, 'Truck axle type'), truckSelect),
      el('div', { class: 'field' }, el('label', { for: 'service-select' }, 'Problem / Service'), serviceSelect),
      el('div', { class: 'field' }, el('label', { for: 'corridor-select' }, 'Highway corridor'), corridorSelect),
      el('div', { class: 'field' }, el('label', { for: 'km-marker-input' }, 'Landmark / KM marker'), kmInput),
      el('div', { class: 'field full' }, el('label', { for: 'eway-hours-input' }, 'E-Way Bill hours remaining (risk check)'), ewayInput),
      el('div', { class: 'field full' }, el('label', { for: 'breakdown-notes-input' }, 'Breakdown details'), notesInput),
    ),
    el(
      'button',
      { type: 'submit', class: 'btn btn-primary', style: 'width:100%;', 'data-testid': 'submit-request-btn' },
      `Request ${selected.name} (ETA ~${selected.etaMinutes}m · Est. ${formatInr(selected.minChargeInr)}–${formatInr(selected.maxChargeInr)})`,
    ),
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = createDispatchRequest(state, {
      driverName: formDriver,
      vehicleNo: formVehicle,
      truckType: formTruckType,
      service: formService,
      corridor: formCorridor,
      kmMarker: formKm,
      notes: formNotes,
      ewayHoursLeft: formEwayHours,
      partner: selected,
    });
    if (res.error || !res.request) {
      formError = res.error ?? 'Could not create request.';
      render();
      return;
    }
    formError = '';
    state = res.state;
    persist();
    formDriver = '';
    formVehicle = '';
    formKm = '';
    formNotes = '';
    activeTab = 'dispatches';
    showToast(`Created demo dispatch ${res.request.id} with ${selected.name}.`);
    render();
  });

  const matchingPartners = filterAndSortPartners(SAMPLE_PARTNERS, {
    service: formService,
    sortBy: 'eta',
  }).slice(0, 2);

  return el(
    'div',
    { class: 'grid-2' },
    el(
      'section',
      { class: 'card' },
      el('h2', {}, '24×7 Emergency Breakdown Request'),
      el('p', { class: 'card-subtitle' }, 'Protect cargo schedules and e-way bill deadlines with instant cost estimates.'),
      riskBanner,
      errNode,
      form,
    ),
    el(
      'section',
      { class: 'card' },
      el('h2', {}, 'Matched Verified Partner'),
      el('p', { class: 'card-subtitle' }, `Includes transparent ${Math.round(COMMISSION_RATE * 100)}% platform booking commission estimate (${formatInr(comm)} midpoint).`),
      el('div', { style: 'display:flex;flex-direction:column;gap:12px;' }, ...matchingPartners.map((p) => buildPartnerSummaryCard(p, true))),
    ),
  );
}

function buildMechanicsView(): HTMLElement {
  const queryInput = el('input', {
    id: 'dir-query-input',
    type: 'search',
    class: 'input',
    value: dirQuery,
    placeholder: 'Search garage, highway, or service...',
    'data-testid': 'dir-query-input',
  });
  queryInput.addEventListener('input', () => {
    dirQuery = queryInput.value;
    render();
  });

  const serviceSel = el('select', { id: 'dir-service-select', class: 'select', 'aria-label': 'Filter by service' });
  for (const s of ['All', ...SERVICES]) {
    const opt = el('option', { value: s }, s);
    if (s === dirService) opt.selected = true;
    serviceSel.append(opt);
  }
  serviceSel.addEventListener('change', () => {
    dirService = serviceSel.value;
    render();
  });

  const corridorSel = el('select', { id: 'dir-corridor-select', class: 'select', 'aria-label': 'Filter by highway corridor' });
  for (const c of ['All', ...CORRIDORS]) {
    const opt = el('option', { value: c }, c);
    if (c === dirCorridor) opt.selected = true;
    corridorSel.append(opt);
  }
  corridorSel.addEventListener('change', () => {
    dirCorridor = corridorSel.value;
    render();
  });

  const sortSel = el('select', { id: 'dir-sort-select', class: 'select', 'aria-label': 'Sort mechanics' });
  for (const [val, lbl] of [
    ['eta', 'Fastest ETA'],
    ['distance', 'Nearest'],
    ['rating', 'Highest Rated'],
    ['price', 'Lowest Estimate'],
  ] as const) {
    const opt = el('option', { value: val }, lbl);
    if (val === dirSort) opt.selected = true;
    sortSel.append(opt);
  }
  sortSel.addEventListener('change', () => {
    dirSort = sortSel.value as typeof dirSort;
    render();
  });

  const toggle24 = el(
    'button',
    {
      type: 'button',
      class: `btn btn-sm${dirOnly24x7 ? ' btn-primary' : ''}`,
      'aria-pressed': String(dirOnly24x7),
    },
    dirOnly24x7 ? '24×7 Only ✓' : '24×7 Only',
  );
  toggle24.addEventListener('click', () => {
    dirOnly24x7 = !dirOnly24x7;
    render();
  });

  const partners = filterAndSortPartners(SAMPLE_PARTNERS, {
    query: dirQuery,
    service: dirService,
    corridor: dirCorridor,
    only24x7: dirOnly24x7,
    sortBy: dirSort,
  });

  const grid = el('div', { class: 'grid-2', style: 'margin-top:14px;' });
  if (partners.length === 0) {
    grid.append(el('div', { class: 'empty-state', style: 'grid-column:1/-1;' }, 'No sample partners match your filters.'));
  } else {
    for (const p of partners) grid.append(buildPartnerSummaryCard(p));
  }

  return el(
    'section',
    { class: 'card' },
    el('h2', {}, 'Nearby Verified Mechanics (Sample Directory)'),
    el('p', { class: 'card-subtitle' }, 'Compare verified highway partners by ETA, distance, rating, and estimated repair range.'),
    el(
      'div',
      { class: 'form-grid' },
      el('div', { class: 'field' }, el('label', { for: 'dir-query-input' }, 'Search'), queryInput),
      el('div', { class: 'field' }, el('label', { for: 'dir-service-select' }, 'Service'), serviceSel),
      el('div', { class: 'field' }, el('label', { for: 'dir-corridor-select' }, 'Corridor'), corridorSel),
      el('div', { class: 'field' }, el('label', { for: 'dir-sort-select' }, 'Sort by'), sortSel),
    ),
    toggle24,
    grid,
  );
}

function buildDispatchesView(): HTMLElement {
  const exportBtn = el('button', { type: 'button', class: 'btn btn-primary btn-sm', 'data-testid': 'export-json-btn' }, 'Export JSON');
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([serializeState(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: 'rigrescue-dispatches.json' });
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported dispatch backup.');
  });

  const importInput = el('input', { type: 'file', accept: 'application/json', class: 'sr-only', id: 'import-dispatch-file' });
  const importLabel = el('label', { for: 'import-dispatch-file', class: 'btn btn-sm', role: 'button', tabindex: '0' }, 'Import JSON');
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const valid = validateImportedState(parsed);
      if (!valid) {
        showToast('Invalid backup schema.');
        return;
      }
      state = valid;
      applyTheme();
      persist();
      showToast('Imported dispatch backup.');
      render();
    } catch {
      showToast('Could not parse JSON backup.');
    }
  });

  const list = el('ul', { class: 'list', 'data-testid': 'dispatch-list' });
  if (state.requests.length === 0) {
    list.append(el('li', { class: 'empty-state' }, 'No breakdown requests logged yet. Submit one in Request Help.'));
  } else {
    for (const req of state.requests) {
      const currentIdx = STATUS_FLOW.indexOf(req.status);
      const track = el('div', { class: 'steps-track' });
      if (req.status !== 'cancelled') {
        STATUS_FLOW.forEach((st, idx) => {
          const cls = idx < currentIdx ? 'step-pill done' : idx === currentIdx ? 'step-pill current' : 'step-pill';
          track.append(el('div', { class: cls }, STATUS_LABELS[st]));
        });
      }

      const actions = el('div', { class: 'nav-actions' });
      if (req.status !== 'completed' && req.status !== 'cancelled') {
        const advBtn = el('button', { type: 'button', class: 'btn btn-success btn-sm', 'data-testid': `advance-${req.id}` }, 'Advance Status');
        advBtn.addEventListener('click', () => {
          state = advanceDispatchStatus(state, req.id);
          persist();
          showToast(`Updated ${req.id} status.`);
          render();
        });
        const cancelBtn = el('button', { type: 'button', class: 'btn btn-danger btn-sm' }, 'Cancel');
        cancelBtn.addEventListener('click', () => {
          state = cancelDispatchRequest(state, req.id);
          persist();
          showToast(`Cancelled ${req.id}.`);
          render();
        });
        actions.append(advBtn, cancelBtn);
      }

      list.append(
        el(
          'li',
          { class: 'dispatch-card', 'data-testid': 'dispatch-item' },
          el(
            'div',
            { class: 'partner-top' },
            el(
              'div',
              {},
              el('strong', {}, `${req.id} · ${req.service} (${req.truckType})`),
              el('div', { style: 'font-size:0.8rem;color:var(--text-muted);' }, `${req.driverName} · ${req.vehicleNo} · ${req.corridor} (${req.kmMarker})`),
            ),
            el(
              'span',
              {
                class: `badge ${req.status === 'completed' ? 'badge-success' : req.status === 'cancelled' ? '' : 'badge-accent'}`,
              },
              STATUS_LABELS[req.status],
            ),
          ),
          el(
            'div',
            { class: 'partner-meta' },
            el('span', { class: 'badge badge-info' }, req.partnerName),
            el('span', { class: 'badge' }, `Est. ${formatInr(req.estimateMinInr)}–${formatInr(req.estimateMaxInr)}`),
            el('span', { class: 'badge' }, `Commission est. ${formatInr(req.commissionEstimateInr)}`),
            el('span', { class: `badge ${req.riskLevel === 'critical' ? '' : 'badge-accent'}` }, `E-Way: ${req.ewayHoursLeft}h (${req.riskLevel})`),
          ),
          req.notes ? el('div', { style: 'font-size:0.82rem;color:var(--text-muted);' }, req.notes) : null,
          track,
          actions,
        ),
      );
    }
  }

  return el(
    'section',
    { class: 'card' },
    el(
      'div',
      { class: 'partner-top', style: 'margin-bottom:14px;' },
      el('div', {}, el('h2', {}, 'Active Dispatches & History'), el('p', { class: 'card-subtitle', style: 'margin-bottom:0;' }, 'All dispatch state persists locally in your browser with validated JSON backup.')),
      el('div', { class: 'nav-actions' }, exportBtn, importLabel, importInput),
    ),
    list,
  );
}

function buildServicesView(): HTMLElement {
  const grid = el('div', { class: 'grid-3' });
  for (const s of SERVICE_CATALOG) {
    const tile = el(
      'button',
      {
        type: 'button',
        class: `service-tile${s.ecosystemStage === 'expanded' ? ' future' : ''}`,
        'data-testid': `service-tile-${s.id}`,
      },
      el('div', { class: 'service-icon', 'aria-hidden': 'true' }, s.symbol),
      el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, el('strong', {}, s.name), el('span', { class: 'badge badge-info' }, s.badge)),
      el('div', { style: 'font-size:0.82rem;color:var(--text-muted);' }, s.description),
      el('div', { style: 'font-size:0.78rem;color:var(--accent);font-weight:700;' }, `Typical ETA ~${s.typicalEtaMin}m · ${formatInr(s.baseRange[0])}–${formatInr(s.baseRange[1])}`),
    );
    tile.addEventListener('click', () => {
      formService = s.name;
      activeTab = 'request';
      showToast(`Ready to request ${s.name}.`);
      render();
    });
    grid.append(tile);
  }

  return el(
    'section',
    { class: 'card' },
    el('h2', {}, '5+ Highway Services Ecosystem'),
    el('p', { class: 'card-subtitle' }, 'One-stop roadside support beyond engine mechanics. Select any service to start a breakdown request.'),
    grid,
  );
}

function buildPartnerModal(partner: MechanicPartner): HTMLElement {
  const comm = calculateCommissionEstimate(partner.minChargeInr, partner.maxChargeInr);
  const closeBtn = el('button', { type: 'button', class: 'btn btn-sm', 'aria-label': 'Close partner details' }, 'Close');
  closeBtn.addEventListener('click', () => {
    inspectedPartner = null;
    render();
  });

  const bookBtn = el('button', { type: 'button', class: 'btn btn-primary', style: 'width:100%;margin-top:12px;' }, `Use ${partner.name} for Request`);
  bookBtn.addEventListener('click', () => {
    formPartnerId = partner.id;
    formCorridor = partner.corridor;
    formService = partner.specialties[0];
    inspectedPartner = null;
    activeTab = 'request';
    render();
  });

  const backdrop = el(
    'div',
    { class: 'modal-backdrop', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${partner.name} details` },
    el(
      'div',
      { class: 'modal' },
      el('div', { class: 'partner-top' }, el('h2', {}, partner.name), closeBtn),
      el('p', { class: 'card-subtitle' }, `${partner.corridor} · ${partner.landmark}`),
      el(
        'div',
        { class: 'stat-row', style: 'margin-bottom:12px;' },
        el('div', { class: 'stat-cell' }, el('small', {}, 'Mechanic Number'), el('strong', {}, partner.phoneMasked)),
        el('div', { class: 'stat-cell' }, el('small', {}, 'Distance'), el('strong', {}, `${partner.distanceKm} km`)),
        el('div', { class: 'stat-cell' }, el('small', {}, 'ETA'), el('strong', {}, `${partner.etaMinutes} mins`)),
      ),
      el(
        'div',
        { class: 'stat-row', style: 'margin-bottom:12px;' },
        el('div', { class: 'stat-cell' }, el('small', {}, 'Rating'), el('strong', {}, `${partner.rating.toFixed(1)} / 5.0`)),
        el('div', { class: 'stat-cell' }, el('small', {}, 'Completed Jobs'), el('strong', {}, String(partner.jobsCompleted))),
        el('div', { class: 'stat-cell' }, el('small', {}, 'Booking Fee (8%)'), el('strong', {}, formatInr(comm))),
      ),
      el('div', { style: 'font-size:0.86rem;margin-bottom:10px;' }, `Estimated repair charge: ${formatInr(partner.minChargeInr)} – ${formatInr(partner.maxChargeInr)} (sample demo pricing).`),
      el('div', { class: 'partner-meta' }, ...partner.specialties.map((s) => el('span', { class: 'badge badge-success' }, s))),
      bookBtn,
    ),
  );
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      inspectedPartner = null;
      render();
    }
  });
  return backdrop;
}

function render(): void {
  const root = document.getElementById('app');
  if (!root) return;
  root.replaceChildren();

  const demoStrip = el(
    'div',
    { class: 'demo-strip' },
    el('span', {}, 'Sample Demo Directory · Client-side MVP (no live GPS dispatch or payment gateway connected).'),
    el('span', { class: 'badge badge-accent' }, '8% Commission Model'),
  );

  const main = el('main', { id: 'main-content', tabindex: '-1' });
  main.append(buildKpiRow());
  if (activeTab === 'request') main.append(buildRequestView());
  else if (activeTab === 'mechanics') main.append(buildMechanicsView());
  else if (activeTab === 'dispatches') main.append(buildDispatchesView());
  else main.append(buildServicesView());

  const footer = el(
    'footer',
    { class: 'footer' },
    'Original clean-room implementation inspired by ',
    el('a', { href: 'https://www.instagram.com/reel/DhX0by3tOzT/', target: '_blank', rel: 'noopener noreferrer' }, '@kartikmittal0531'),
    ' · MIT Licensed · Local browser storage only.',
  );

  root.append(el('div', { class: 'shell' }, demoStrip, buildHeader(), main, footer));
  if (inspectedPartner) {
    root.append(buildPartnerModal(inspectedPartner));
  }
  renderToast();
}

applyTheme();
render();
