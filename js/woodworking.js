/**
 * js/woodworking.js - 6-Stage Hand-Tool Woodworking Walkthrough Guide
 * Stealth Rail-Wedge CAD Designer
 */
window.Derby = window.Derby || {};

Derby.Woodworking = (function () {
  'use strict';

  let currentStage = 1;
  const TOTAL_STAGES = 6;

  // Stage Cut Progress synchronization mapping
  const STAGE_CUT_PROGRESS = {
    1: 0.00,
    2: 0.00, // Drilling in square block
    3: 0.33, // Rear deck cut
    4: 0.66, // Main wedge cut
    5: 1.00, // Nose chamfers
    6: 1.00  // Sanding and final tuning
  };

  function goToStage(stageNum) {
    if (stageNum < 1 || stageNum > TOTAL_STAGES) return;
    currentStage = stageNum;

    // 1. Update Stepper Pills
    for (let i = 1; i <= TOTAL_STAGES; i++) {
      const pill = document.getElementById('nav-step-' + i);
      const sidePill = document.getElementById('sidebar-step-' + i);
      if (pill) {
        if (i === currentStage) {
          pill.classList.add('active');
        } else {
          pill.classList.remove('active');
        }
      }
      if (sidePill) {
        if (i === currentStage) {
          sidePill.classList.add('active');
        } else {
          sidePill.classList.remove('active');
        }
      }
    }

    // 2. Update Stage Cards
    for (let i = 1; i <= TOTAL_STAGES; i++) {
      const card = document.getElementById('step-' + i);
      if (card) {
        if (i === currentStage) {
          card.classList.add('active');
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          card.classList.remove('active');
        }
      }
    }

    // 3. Update Indicator Text
    const indicator = document.getElementById('step-indicator');
    if (indicator) {
      indicator.textContent = `Stage ${currentStage} of ${TOTAL_STAGES}`;
    }

    // 4. Synchronize 3D Exploded Cut Progress
    const targetProgress = STAGE_CUT_PROGRESS[currentStage] || 0.0;
    const cutSlider = document.getElementById('slider-cut-progress');
    const cutSliderSidebar = document.getElementById('slider-cut-progress-sidebar');
    const cutVal = document.getElementById('hud-cut-progress-val');
    const cutValSidebar = document.getElementById('val-cut-progress');

    if (cutSlider) cutSlider.value = targetProgress;
    if (cutSliderSidebar) cutSliderSidebar.value = targetProgress;
    const pctStr = Math.round(targetProgress * 100) + '%';
    if (cutVal) cutVal.textContent = pctStr;
    if (cutValSidebar) cutValSidebar.textContent = pctStr;

    if (Derby.CadViewer && Derby.CadViewer.setExplodeProgress) {
      Derby.CadViewer.setExplodeProgress(targetProgress);
    }

    // If stage 2 (Drill Bays First), emphasize X-Ray view
    if (currentStage === 2 && Derby.CadViewer) {
      Derby.CadViewer.setLayerVisibility('xray', true);
    }

    console.log(`[Woodworking] Switched to Stage ${currentStage}`);
  }

  function nextStage() {
    if (currentStage < TOTAL_STAGES) {
      goToStage(currentStage + 1);
    }
  }

  function prevStage() {
    if (currentStage > 1) {
      goToStage(currentStage - 1);
    }
  }

  function init() {
    // Stepper Pills click handling (HUD & Sidebar)
    for (let i = 1; i <= TOTAL_STAGES; i++) {
      const pill = document.getElementById('nav-step-' + i);
      if (pill) {
        pill.addEventListener('click', () => goToStage(i));
      }
      const sidePill = document.getElementById('sidebar-step-' + i);
      if (sidePill) {
        sidePill.addEventListener('click', () => goToStage(i));
      }
      const card = document.getElementById('step-' + i);
      if (card) {
        card.addEventListener('click', () => goToStage(i));
      }
    }

    // Prev / Next buttons
    const btnPrev = document.getElementById('btn-prev-step');
    const btnNext = document.getElementById('btn-next-step');
    if (btnPrev) btnPrev.addEventListener('click', prevStage);
    if (btnNext) btnNext.addEventListener('click', nextStage);

    goToStage(1);
  }

  return {
    init: init,
    goToStage: goToStage,
    nextStage: nextStage,
    prevStage: prevStage,
    getCurrentStage: () => currentStage
  };
})();
