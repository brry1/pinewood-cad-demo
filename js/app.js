/**
 * js/app.js - Application Bootloader, EventBus & SSOT State Coordinator
 * Stealth Rail-Wedge CAD Designer
 */
window.Derby = window.Derby || {};

// ==============================================================================
// 1. Zero-Dependency Pub-Sub EventBus
// ==============================================================================
class EventBus {
  constructor() {
    this.listeners = Object.create(null);
  }

  on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(handler);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(h => h !== handler);
  }

  emit(event, payload) {
    if (!this.listeners[event]) return;
    const callbacks = this.listeners[event].slice();
    for (let i = 0; i < callbacks.length; i++) {
      try {
        callbacks[i](payload);
      } catch (err) {
        console.error(`[EventBus Error] in handler for '${event}':`, err);
      }
    }
  }
}

// ==============================================================================
// 2. SSOT State Store with Immutability & Re-Entrancy Prevention
// ==============================================================================
class StateStore {
  constructor(initialState, bus) {
    this.state = Object.freeze(Object.assign({}, initialState));
    this.bus = bus;
    this.isUpdating = false;
  }

  getState() {
    return this.state;
  }

  setState(patch) {
    if (!patch || typeof patch !== 'object') return;
    if (this.isUpdating) {
      console.warn('[StateStore] Re-entrant state mutation suppressed:', patch);
      return;
    }

    const prevState = this.state;
    const nextState = Object.assign({}, prevState, patch);

    if (patch.toggles && typeof patch.toggles === 'object') {
      nextState.toggles = Object.assign({}, prevState.toggles, patch.toggles);
    }

    // Automatically compute physics immutably before freezing nextState
    if (
      typeof Derby !== 'undefined' && Derby.Physics &&
      ('woodMass' in patch ||
       'wheelsMass' in patch ||
       'bay1Mass' in patch ||
       'bay2Mass' in patch ||
       'bay3Mass' in patch ||
       'puttyMass' in patch ||
       'bay1Count' in patch ||
       'bay2Count' in patch ||
       'bodyCentroidX' in patch ||
       'puttyX' in patch ||
       'design' in patch)
    ) {
      nextState.physics = Derby.Physics.calculate({
        woodMass: nextState.woodMass,
        wheelsMass: nextState.wheelsMass,
        bay1Mass: nextState.bay1Mass,
        bay2Mass: nextState.bay2Mass,
        bay3Mass: nextState.bay3Mass,
        puttyMass: nextState.puttyMass,
        puttyX: nextState.puttyX,
        bodyCentroidX: nextState.bodyCentroidX
      });
    }

    this.state = Object.freeze(nextState);

    this.isUpdating = true;
    try {
      this.bus.emit('state:changed', {
        state: this.state,
        prevState: prevState,
        patch: patch
      });
    } finally {
      this.isUpdating = false;
    }
  }
}

// ==============================================================================
// 3. Canonical Initial Application State
// ==============================================================================
const INITIAL_APP_STATE = {
  // Active car profile ('wedge', 'coupe', or 'roadster')
  design: 'wedge',
  bodyCentroidX: 2.900,
  puttyX: 1.875,

  // Mass budget (oz) — 100% bottom-drilled vertical holes, 3/4" rear housing, 5/16" nose
  woodMass: 0.80,
  bay1Mass: 1.50,
  bay1Count: 3,
  bay2Mass: 1.50,
  bay2Count: 3,
  bay3Mass: 0.50,
  puttyMass: 0.15,
  wheelsMass: 0.55,
  paintFinish: 'natural-pine',

  // 3D Visualizer state
  cutProgress: 0.0,
  isCutAnimating: false,
  viewPreset: 'isometric',

  // Layer toggles
  toggles: {
    body: true,
    ghostBlock: false,
    cutPlanes: true,
    xray: false,
    dimensions: true,
    rail: true
  },

  // Woodworking guide state
  activeStage: 1,

  // Computed Physics
  physics: {
    totalMass: 5.000,
    totalMassGrams: 141.75,
    cogX: 1.500,
    deltaRear: 0.625,
    status: 'optimal',
    statusText: 'Optimal Championship Balance (5.00 oz, CoG +0.625")',
    recommendation: 'Maximum gravitational potential energy with optimal dynamic stability. CoG is safely 5/8" ahead of rear axle.'
  }
};

// ==============================================================================
// 4. Main Application Controller (Derby.App)
// ==============================================================================
Derby.App = (function () {
  'use strict';

  const bus = new EventBus();
  const store = new StateStore(INITIAL_APP_STATE, bus);
  let animInterval = null;

  function bindUIEvents() {
    // 1. Sidebar Tab Switching
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');
        tabButtons.forEach(b => {
          const isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });

        tabPanels.forEach(panel => {
          const panelId = panel.getAttribute('id');
          const isMatch = panelId === `panel-${targetTab}`;
          panel.classList.toggle('active', isMatch);
        });
      });
    });

    // 2. Sidebar Collapse / Toggle
    const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    const btnCollapseSidebar = document.getElementById('btn-collapse-sidebar');
    const appSidebar = document.getElementById('app-sidebar');
    const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');

    function syncBackdropVisibility() {
      if (!drawerBackdrop || !appSidebar) return;
      const isOpenMobile = !appSidebar.classList.contains('collapsed') && window.innerWidth <= 900;
      drawerBackdrop.classList.toggle('hidden', !isOpenMobile);
    }

    function setSidebarCollapsed(collapsed) {
      if (!appSidebar) return;
      appSidebar.classList.toggle('collapsed', collapsed);
      if (btnToggleSidebar) {
        btnToggleSidebar.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      }
      syncBackdropVisibility();
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    }

    if (btnToggleSidebar && appSidebar) {
      btnToggleSidebar.addEventListener('click', () => {
        setSidebarCollapsed(!appSidebar.classList.contains('collapsed'));
      });
    }
    if (btnCollapseSidebar && appSidebar) {
      btnCollapseSidebar.addEventListener('click', () => {
        setSidebarCollapsed(true);
      });
    }
    if (drawerBackdrop) {
      drawerBackdrop.addEventListener('click', () => {
        setSidebarCollapsed(true);
      });
    }
    window.addEventListener('resize', syncBackdropVisibility);

    // 3. Reset Camera View
    const btnResetView = document.getElementById('btn-reset-view');
    if (btnResetView) {
      btnResetView.addEventListener('click', () => {
        setCameraPreset('isometric');
      });
    }

    // 4. Help Modal
    const btnHelp = document.getElementById('btn-help');
    const btnCloseHelp = document.getElementById('btn-close-help');
    const modalHelp = document.getElementById('modal-help');

    if (btnHelp && modalHelp) {
      btnHelp.addEventListener('click', () => modalHelp.classList.remove('hidden'));
    }
    if (btnCloseHelp && modalHelp) {
      btnCloseHelp.addEventListener('click', () => modalHelp.classList.add('hidden'));
    }
    if (modalHelp) {
      modalHelp.addEventListener('click', (e) => {
        if (e.target === modalHelp) modalHelp.classList.add('hidden');
      });
    }

    // 5. Mass Sliders Binding
    const bindMassSlider = (sliderId, readoutId, stateKey, parser = parseFloat) => {
      const slider = document.getElementById(sliderId);
      const readout = document.getElementById(readoutId);
      if (!slider) return;

      const handler = (e) => {
        const val = parser(e.target.value);
        if (readout) readout.textContent = val.toFixed(2) + ' oz';
        store.setState({ [stateKey]: val });
      };

      slider.addEventListener('input', handler);
      slider.addEventListener('change', handler);
    };

    bindMassSlider('input-wood-mass', 'val-wood-mass', 'woodMass');
    bindMassSlider('input-putty-mass', 'val-putty-mass', 'puttyMass');
    bindMassSlider('input-wheels-mass', 'val-wheels-mass', 'wheelsMass');
    bindMassSlider('input-bay1-mass', 'val-bay1-mass', 'bay1Mass');
    bindMassSlider('input-bay2-mass', 'val-bay2-mass', 'bay2Mass');
    bindMassSlider('input-bay3-mass', 'val-bay3-mass', 'bay3Mass');

    // 6. Exploded Cut Progress Scrubber
    const cutSlider = document.getElementById('slider-cut-progress');
    const cutSliderSidebar = document.getElementById('slider-cut-progress-sidebar');
    const cutSliderAlias = document.getElementById('slider-explode');
    const hudValCut = document.getElementById('hud-cut-progress-val');
    const valCut = document.getElementById('val-cut-progress');

    function syncCutProgress(progress) {
      const p = Math.max(0, Math.min(1, parseFloat(progress) || 0));
      store.setState({ cutProgress: p });

      if (cutSlider && parseFloat(cutSlider.value) !== p) cutSlider.value = p;
      if (cutSliderSidebar && parseFloat(cutSliderSidebar.value) !== p) cutSliderSidebar.value = p;
      if (cutSliderAlias && parseFloat(cutSliderAlias.value) !== p) cutSliderAlias.value = p;

      const pctStr = Math.round(p * 100) + '%';
      const label = p === 0 ? '0% (Assembled)' : p === 1 ? '100% (Fully Exploded)' : `${pctStr} (Exploded)`;
      if (hudValCut) hudValCut.textContent = label;
      if (valCut) valCut.textContent = pctStr;

      if (Derby.CadViewer && Derby.CadViewer.setExplodeProgress) {
        Derby.CadViewer.setExplodeProgress(p);
      }
    }

    if (cutSlider) {
      cutSlider.addEventListener('input', (e) => syncCutProgress(e.target.value));
      cutSlider.addEventListener('change', (e) => syncCutProgress(e.target.value));
    }
    if (cutSliderSidebar) {
      cutSliderSidebar.addEventListener('input', (e) => syncCutProgress(e.target.value));
      cutSliderSidebar.addEventListener('change', (e) => syncCutProgress(e.target.value));
    }
    if (cutSliderAlias) {
      cutSliderAlias.addEventListener('input', (e) => syncCutProgress(e.target.value));
      cutSliderAlias.addEventListener('change', (e) => syncCutProgress(e.target.value));
    }

    // Explode Quick Jump Buttons
    const btnStep0 = document.getElementById('btn-cut-step-0');
    const btnStepDeck = document.getElementById('btn-cut-step-deck');
    const btnStepWedge = document.getElementById('btn-cut-step-wedge');
    const btnStepChamfer = document.getElementById('btn-cut-step-chamfer');
    if (btnStep0) btnStep0.addEventListener('click', () => syncCutProgress(0.00));
    if (btnStepDeck) btnStepDeck.addEventListener('click', () => syncCutProgress(0.33));
    if (btnStepWedge) btnStepWedge.addEventListener('click', () => syncCutProgress(0.66));
    if (btnStepChamfer) btnStepChamfer.addEventListener('click', () => syncCutProgress(1.00));

    // Cut Animation Playback
    const btnAnim = document.getElementById('btn-toggle-cut-anim');
    if (btnAnim) {
      btnAnim.addEventListener('click', () => {
        if (animInterval) {
          clearInterval(animInterval);
          animInterval = null;
          btnAnim.textContent = '▶';
          store.setState({ isCutAnimating: false });
        } else {
          btnAnim.textContent = '⏸';
          store.setState({ isCutAnimating: true });
          let dir = 1;
          animInterval = setInterval(() => {
            let cur = parseFloat(store.getState().cutProgress) || 0;
            cur += 0.02 * dir;
            if (cur >= 1.0) { cur = 1.0; dir = -1; }
            if (cur <= 0.0) { cur = 0.0; dir = 1; }
            syncCutProgress(cur);
          }, 40);
        }
      });
    }

    // 7. Camera View Presets
    function setCameraPreset(preset) {
      store.setState({ viewPreset: preset });

      // Update active states on HUD buttons
      document.querySelectorAll('#hud-camera-presets .btn-hud').forEach(btn => {
        const isMatch = btn.getAttribute('data-preset') === preset || btn.id === `btn-view-${preset}`;
        btn.classList.toggle('active', isMatch);
      });

      if (Derby.CadViewer && Derby.CadViewer.setViewPreset) {
        Derby.CadViewer.setViewPreset(preset);
      }
    }

    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const preset = e.currentTarget.getAttribute('data-preset');
        setCameraPreset(preset);
      });
    });

    // 8. Layer Toggles (Dual-bound: HUD button <-> Checkbox)
    const toggleConfigs = [
      { key: 'body', chkId: 'toggle-body', hudId: 'hud-toggle-body' },
      { key: 'ghostBlock', chkId: 'toggle-block', hudId: 'hud-toggle-block' },
      { key: 'cutPlanes', chkId: 'toggle-cuts', hudId: 'hud-toggle-cuts' },
      { key: 'xray', chkId: 'toggle-xray', hudId: 'hud-toggle-xray' },
      { key: 'dimensions', chkId: 'toggle-dimensions', hudId: 'hud-toggle-dimensions' },
      { key: 'rail', chkId: 'toggle-rail', hudId: 'hud-toggle-rail' }
    ];

    toggleConfigs.forEach(({ key, chkId, hudId }) => {
      const chk = document.getElementById(chkId);
      const hudBtn = document.getElementById(hudId);

      function updateToggle(val) {
        const nextToggles = Object.assign({}, store.getState().toggles, { [key]: val });
        store.setState({ toggles: nextToggles });

        if (chk && chk.checked !== val) chk.checked = val;
        if (hudBtn) hudBtn.classList.toggle('active', val);

        if (Derby.CadViewer && Derby.CadViewer.setLayerVisibility) {
          Derby.CadViewer.setLayerVisibility(key, val);
        }
      }

      if (chk) {
        chk.addEventListener('change', (e) => updateToggle(e.target.checked));
      }
      if (hudBtn) {
        hudBtn.addEventListener('click', () => {
          const current = store.getState().toggles[key];
          updateToggle(!current);
        });
      }
    });

    // 9. Paint Finish Selector
    const selectPaint = document.getElementById('select-paint-finish');
    if (selectPaint) {
      selectPaint.addEventListener('change', (e) => {
        const finish = e.target.value;
        store.setState({ paintFinish: finish });
        if (Derby.CadViewer && Derby.CadViewer.setPaintColor) {
          Derby.CadViewer.setPaintColor(finish);
        }
      });
    }

    // 9b. Car Body Design Selector ('wedge' <-> 'coupe')
    const DESIGN_PRESETS = {
      wedge: {
        title: 'Stealth Rail-Wedge',
        subtitle: 'Bottom-Drilled • Zero Side Holes • BSA CAD',
        finish: 'natural-pine',
        woodMass: 0.80,
        bay1Mass: 1.50,
        bay1Count: 3,
        bay2Mass: 1.50,
        bay2Count: 3,
        bay3Mass: 0.50,
        puttyMass: 0.15,
        puttyX: 1.875,
        bodyCentroidX: 2.900,
        blueprintHref: 'printable-blueprints.html'
      },
      coupe: {
        title: 'Apex GT-R Coupe',
        subtitle: 'Bottom-Drilled Sports Coupe • BSA CAD',
        finish: 'formula-red',
        woodMass: 0.90,
        bay1Mass: 1.50,
        bay1Count: 3,
        bay2Mass: 1.50,
        bay2Count: 3,
        bay3Mass: 0.50,
        puttyMass: 0.05,
        puttyX: 1.875,
        bodyCentroidX: 2.860,
        blueprintHref: 'printable-blueprints.html?design=coupe'
      },
      roadster: {
        title: 'Valkyrie GP Roadster',
        subtitle: 'Bottom-Drilled Indy/F1 Roadster • BSA CAD',
        finish: 'electric-blue',
        woodMass: 0.85,
        bay1Mass: 1.50,
        bay1Count: 3,
        bay2Mass: 1.50,
        bay2Count: 3,
        bay3Mass: 0.50,
        puttyMass: 0.10,
        puttyX: 1.875,
        bodyCentroidX: 2.740,
        blueprintHref: 'printable-blueprints.html?design=roadster'
      }
    };

    const selectDesign = document.getElementById('select-car-design');
    if (selectDesign) {
      selectDesign.addEventListener('change', (e) => {
        const val = e.target.value;
        const designKey = (val === 'coupe' || val === 'roadster') ? val : 'wedge';
        const preset = DESIGN_PRESETS[designKey];

        store.setState({
          design: designKey,
          paintFinish: preset.finish,
          woodMass: preset.woodMass,
          bay1Mass: preset.bay1Mass,
          bay1Count: preset.bay1Count,
          bay2Mass: preset.bay2Mass,
          bay2Count: preset.bay2Count,
          bay3Mass: preset.bay3Mass,
          puttyMass: preset.puttyMass,
          puttyX: preset.puttyX,
          bodyCentroidX: preset.bodyCentroidX
        });

        // Sync UI sliders & readouts
        const syncSlider = (id, valId, val) => {
          const el = document.getElementById(id);
          const lbl = document.getElementById(valId);
          if (el) el.value = val;
          if (lbl) lbl.textContent = Number(val).toFixed(2) + ' oz';
        };
        syncSlider('input-wood-mass', 'val-wood-mass', preset.woodMass);
        syncSlider('input-bay1-mass', 'val-bay1-mass', preset.bay1Mass);
        syncSlider('input-bay2-mass', 'val-bay2-mass', preset.bay2Mass);
        syncSlider('input-bay3-mass', 'val-bay3-mass', preset.bay3Mass);
        syncSlider('input-putty-mass', 'val-putty-mass', preset.puttyMass);
        if (selectPaint) selectPaint.value = preset.finish;

        // Update header title & blueprint links
        const hTitle = document.getElementById('header-brand-title');
        const hSub = document.getElementById('header-brand-subtitle');
        const bpLink = document.getElementById('link-open-blueprint');
        const drawerBpLink = document.getElementById('link-drawer-blueprint');
        if (hTitle) hTitle.textContent = preset.title;
        if (hSub) hSub.textContent = preset.subtitle;
        if (bpLink) bpLink.href = preset.blueprintHref;
        if (drawerBpLink) drawerBpLink.href = preset.blueprintHref;

        // Swap 3D body & waste meshes
        const curState = store.getState();
        if (Derby.CadViewer && Derby.CadViewer.setDesign) {
          Derby.CadViewer.setDesign(
            designKey,
            preset.finish,
            curState.cutProgress,
            curState.toggles.xray,
            curState.toggles.body,
            curState.toggles.cutPlanes
          );
        }

        // Re-render 1:1 SVG templates
        if (Derby.SvgTemplates) {
          const preview = document.getElementById('svg-template-preview');
          const container = document.getElementById('svg-template-container');
          if (preview) Derby.SvgTemplates.renderPreview(preview, 'preview', designKey);
          if (container) Derby.SvgTemplates.renderPreview(container, '', designKey);
        }
      });
    }

    // 10. Woodworking Stepper Init
    if (Derby.Woodworking) {
      Derby.Woodworking.init();
    }

    // 11. SVG Print & Export
    const btnPrint = document.getElementById('btn-print-template');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => {
        if (Derby.SvgTemplates) Derby.SvgTemplates.triggerPrint();
      });
    }
    const btnExport = document.getElementById('btn-export-svg');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        const designKey = store.getState().design || 'wedge';
        const fname = designKey === 'coupe'
          ? 'apex_gtr_coupe_1to1.svg'
          : designKey === 'roadster'
            ? 'valkyrie_gp_roadster_1to1.svg'
            : 'stealth_rail_wedge_1to1.svg';
        if (Derby.SvgTemplates) Derby.SvgTemplates.downloadSvgFile(fname, designKey);
      });
    }

    // 12. Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === '1') setCameraPreset('isometric');
      if (e.key === '2') setCameraPreset('top');
      if (e.key === '3') setCameraPreset('side');
      if (e.key === '4') setCameraPreset('front');
      if (e.key === '5') setCameraPreset('bottom');
      if (e.key === 'x' || e.key === 'X') {
        const currentXray = store.getState().toggles.xray;
        const next = !currentXray;
        const nextToggles = Object.assign({}, store.getState().toggles, { xray: next });
        store.setState({ toggles: nextToggles });
        const chk = document.getElementById('toggle-xray');
        const hud = document.getElementById('hud-toggle-xray');
        if (chk) chk.checked = next;
        if (hud) hud.classList.toggle('active', next);
        if (Derby.CadViewer) Derby.CadViewer.setLayerVisibility('xray', next);
      }
      if (e.code === 'Space') {
        e.preventDefault();
        const animBtn = document.getElementById('btn-toggle-cut-anim');
        if (animBtn) animBtn.click();
      }
    });
  }

  function bindStateSubscribers() {
    bus.on('state:changed', ({ state, patch }) => {
      // Recompute physics when any mass component or design is modified
      if (
        'woodMass' in patch ||
        'wheelsMass' in patch ||
        'bay1Mass' in patch ||
        'bay2Mass' in patch ||
        'bay3Mass' in patch ||
        'puttyMass' in patch ||
        'bay1Count' in patch ||
        'bay2Count' in patch ||
        'bodyCentroidX' in patch ||
        'puttyX' in patch ||
        'design' in patch
      ) {
        const result = state.physics || Derby.Physics.calculate({
          woodMass: state.woodMass,
          wheelsMass: state.wheelsMass,
          bay1Mass: state.bay1Mass,
          bay2Mass: state.bay2Mass,
          bay3Mass: state.bay3Mass,
          puttyMass: state.puttyMass,
          puttyX: state.puttyX,
          bodyCentroidX: state.bodyCentroidX
        });

        // Expose latest calculated physics on window.app for tests and external consumers
        window.app = window.app || {};
        window.app.physics = result;
        window.app.cogX = result.cogX;
        window.app.totalMass = result.totalMass;

        // Update DOM elements
        const totalMassEl = document.getElementById('val-total-mass');
        const totalMassGramsEl = document.getElementById('val-total-mass-grams');
        const cogXEl = document.getElementById('val-cog-x');
        const cogDeltaEl = document.getElementById('val-cog-delta');
        const badgeStatusEl = document.getElementById('badge-balance-status');
        const recEl = document.getElementById('msg-balance-recommendation');

        const headerMassEl = document.getElementById('badge-header-weight');
        const headerCogEl = document.getElementById('badge-header-cog');

        const hudMassEl = document.getElementById('hud-val-mass');
        const hudCogXEl = document.getElementById('hud-val-cog-x');
        const hudCogDeltaEl = document.getElementById('hud-val-cog-delta');
        const hudBadgeEl = document.getElementById('hud-badge-status');
        const hudDotEl = document.getElementById('hud-cog-status-dot');

        const deltaPrefix = result.deltaRear >= 0 ? '+' : '';

        if (totalMassEl) totalMassEl.textContent = result.totalMass.toFixed(2) + ' oz';
        if (totalMassGramsEl) totalMassGramsEl.textContent = `(${result.totalMassGrams.toFixed(2)} g)`;
        if (cogXEl) cogXEl.textContent = result.cogX.toFixed(3) + ' in';
        if (cogDeltaEl) cogDeltaEl.textContent = deltaPrefix + result.deltaRear.toFixed(3) + ' in';

        if (badgeStatusEl) {
          badgeStatusEl.className = `balance-status status-${result.status}`;
          badgeStatusEl.textContent = result.statusText;
        }
        if (recEl) {
          recEl.textContent = result.recommendation;
        }

        if (headerMassEl) {
          headerMassEl.textContent = result.totalMass.toFixed(2) + ' oz';
          headerMassEl.className = `spec-pill ${result.status === 'optimal' ? 'pill-optimal' : 'pill-danger'}`;
        }
        if (headerCogEl) {
          headerCogEl.textContent = `CoG: ${deltaPrefix}${result.deltaRear.toFixed(3)}"`;
        }

        if (hudMassEl) hudMassEl.textContent = result.totalMass.toFixed(2) + ' oz';
        if (hudCogXEl) hudCogXEl.textContent = result.cogX.toFixed(3) + '"';
        if (hudCogDeltaEl) hudCogDeltaEl.textContent = deltaPrefix + result.deltaRear.toFixed(3) + '"';
        if (hudBadgeEl) {
          hudBadgeEl.className = `status-badge status-${result.status}`;
          hudBadgeEl.textContent = result.status;
        }
        if (hudDotEl) {
          hudDotEl.className = `status-dot dot-${result.status === 'optimal' ? 'optimal' : result.status === 'overweight' ? 'danger' : 'warning'}`;
        }

        // Global inspection hook for automated tests
        window.app = window.app || {};
        window.app.cogX = result.cogX;
        window.app.totalMass = result.totalMass;

        // Reposition 3D CoG marker
        if (Derby.CadViewer && Derby.CadViewer.updateCoGMarker) {
          Derby.CadViewer.updateCoGMarker(result.cogX);
        }
      }
    });
  }

  function init() {
    console.log('[DerbyApp] Bootstrapping Stealth Rail-Wedge CAD Designer...');

    // 0. Start drawer collapsed on mobile/tablet so 3D viewport gets full screen
    const initialSidebar = document.getElementById('app-sidebar');
    const initialToggle = document.getElementById('btn-toggle-sidebar');
    if (initialSidebar && window.innerWidth <= 900) {
      initialSidebar.classList.add('collapsed');
      if (initialToggle) initialToggle.setAttribute('aria-expanded', 'false');
    } else if (initialToggle) {
      initialToggle.setAttribute('aria-expanded', 'true');
    }

    // 1. Initial 3D Canvas setup
    const canvas = document.getElementById('cad-canvas');
    if (canvas && Derby.CadViewer && typeof THREE !== 'undefined') {
      Derby.CadViewer.init(canvas, store.getState());
    }

    // 2. Render SVG templates into preview and isolated print area with unique ID namespaces
    if (Derby.SvgTemplates) {
      const preview = document.getElementById('svg-template-preview');
      const container = document.getElementById('svg-template-container');
      if (preview) Derby.SvgTemplates.renderPreview(preview, 'preview');
      if (container) Derby.SvgTemplates.renderPreview(container, '');
    }

    // 3. Bind UI & state events
    bindUIEvents();
    bindStateSubscribers();

    // 4. Trigger initial design preset (if default is not 'wedge') & physics computation
    const defaultSelect = document.getElementById('select-car-design');
    if (defaultSelect && defaultSelect.value && defaultSelect.value !== 'wedge') {
      defaultSelect.dispatchEvent(new Event('change'));
    } else {
      store.setState({ woodMass: store.getState().woodMass });
    }

    // Expose global app object for Playwright inspection
    window.app = Object.assign(window.app || {}, {
      bus: bus,
      store: store,
      physics: store.getState().physics || (window.app && window.app.physics),
      cogX: (store.getState().physics && store.getState().physics.cogX) || (window.app && window.app.cogX),
      totalMass: (store.getState().physics && store.getState().physics.totalMass) || (window.app && window.app.totalMass)
    });

    console.log('[DerbyApp] Application successfully initialized.');
  }

  // Auto-boot on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    bus: bus,
    store: store,
    init: init
  };
})();
