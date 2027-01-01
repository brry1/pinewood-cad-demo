/**
 * js/svg-templates.js - 1:1 Scale Wrap-Around Vector Template Generator
 * Stealth Rail-Wedge CAD Designer
 * Standard Screen & Print Resolution: 96 DPI (1.000 inch = 96.0 pixels)
 */
window.Derby = window.Derby || {};

Derby.SvgTemplates = (function () {
  'use strict';

  const DPI = 96.0;

  /**
   * Generates the SVG XML markup string for the 1:1 wrap-around template.
   * All dimensions are exact at 96 DPI (1.000" = 96px).
   * @param {string} [idPrefix=''] - Optional ID prefix to ensure DOM ID uniqueness.
   * @param {string} [design='wedge'] - 'wedge' (Stealth Rail-Wedge) or 'coupe' (Apex GT-R Coupe).
   */
  function generateSvgString(idPrefix = '', design = 'wedge') {
    const isCoupe = design === 'coupe';
    const isRoadster = design === 'roadster';
    // Car dimensions in pixels at 96 DPI:
    //   Length:           7.000" = 672px
    //   Width:            1.750" = 168px  (centerline Z=0 at y=84px)
    //   Height:           1.250" = 120px
    //   Rear deck end:    1.750" = 168px (wedge)
    //   Chamfer start:    5.625" (5-5/8") = 540px (1-3/8" from nose)
    //   Chamfer inset:    0.375" (3/8") = 36px per side -> 1.000" (96px) flat nose (y=36..132)
    //   Rear axle slot:   0.875" (7/8") = 84px
    //   Front axle slot:  5.250" (5-1/4") = 504px
    //   ZERO SIDE HOLES — 100% bottom-drilled vertical 3/8" holes (1/2" deep inside 3/4" rear housing -> 1/4" solid roof!)
    //   Row 1 (behind axle): X = 0.4375" (7/16")   = 42px  -> 3 holes at Z = -1/2", 0", +1/2" (cy = 36, 84, 132)
    //   Row 2 (ahead axle):  X = 1.3125" (1-5/16") = 126px -> 3 holes at Z = -1/2", 0", +1/2" (cy = 36, 84, 132)
    //   Row 3 (center+putty):X = 1.8750" (1-7/8")  = 180px -> center tungsten (cy = 84) + 2 putty (cy = 36, 132)

    const totalWidth = 672 + 60; // 732px = 7.625in at 96 DPI
    const totalHeight = 490 + 50; // 540px = 5.625in at 96 DPI
    const pfx = idPrefix ? `${idPrefix}-` : '';
    const hatchId = `${pfx}waste-hatch`;

    const topDesignRefs = isRoadster ? `
      <!-- Roadster Forgiving Key Station Reference Lines (Wing, 1.15" Arch, 1/2" Cockpit Floor) -->
      <line x1="43.2" y1="0" x2="43.2" y2="168" stroke="#d97706" stroke-width="0.8" stroke-dasharray="4, 3" />
      <line x1="235.2" y1="0" x2="235.2" y2="168" stroke="#d97706" stroke-width="0.8" stroke-dasharray="4, 3" />
      <polyline points="0,21.6 43.2,21.6 72.0,0" fill="none" stroke="#d97706" stroke-width="1.0" stroke-dasharray="3, 3" />
      <polyline points="0,146.4 43.2,146.4 72.0,168" fill="none" stroke="#d97706" stroke-width="1.0" stroke-dasharray="3, 3" />
      <polyline points="91.2,0 235.2,28.8 331.2,18" fill="none" stroke="#d97706" stroke-width="1.0" stroke-dasharray="3, 3" />
      <polyline points="91.2,168 235.2,139.2 331.2,150" fill="none" stroke="#d97706" stroke-width="1.0" stroke-dasharray="3, 3" />
      <rect x="331.2" y="0" width="91.2" height="168" fill="rgba(2, 132, 199, 0.10)" stroke="#0369a1" stroke-width="1.2" stroke-dasharray="5, 3" />
      <line x1="451.2" y1="0" x2="451.2" y2="168" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3, 3" />
      <rect x="334" y="42" width="85" height="24" class="badge-bg" />
      <text x="336" y="52" class="dim-label-blue">COCKPIT STEP</text>
      <text x="336" y="62" class="dim-label">3.45"–4.40" (1/2")</text>
      <text x="6" y="56" class="dim-label">1.30" Wing</text>
      <text x="160" y="43" class="dim-label">1.15" Arch (Dremel)</text>` : isCoupe ? `
      <!-- Coupe Roof, Windshield & Tumblehome Bevel Reference Lines -->
      <line x1="153.6" y1="0" x2="153.6" y2="168" stroke="#d97706" stroke-width="0.9" stroke-dasharray="4, 3" />
      <line x1="268.8" y1="0" x2="268.8" y2="168" stroke="#d97706" stroke-width="0.9" stroke-dasharray="4, 3" />
      <line x1="422.4" y1="0" x2="422.4" y2="168" stroke="#d97706" stroke-width="0.9" stroke-dasharray="4, 3" />
      <polyline points="38.4,8 153.6,26.4 268.8,26.4 422.4,8" fill="none" stroke="#d97706" stroke-width="1.0" stroke-dasharray="3, 3" />
      <polyline points="38.4,160 153.6,141.6 268.8,141.6 422.4,160" fill="none" stroke="#d97706" stroke-width="1.0" stroke-dasharray="3, 3" />
      <text x="157" y="42" class="dim-label">1.20" Roof (1.60"–2.80")</text>
      <text x="275" y="42" class="dim-label">Windshield → 4.40"</text>` : `
      <!-- Rear Deck End Reference (X = 2.125" = 204px) -->
      <line x1="204" y1="0" x2="204" y2="168" stroke="#d97706" stroke-width="1" stroke-dasharray="4, 3" />
      <text x="210" y="34" class="dim-label">X=2-1/8" Deck End</text>`;

    const sideGeometrySvg = isRoadster ? `
      <!-- Upper Waste Area to Saw Off (Zero-Side-Hole Roadster: 3/4" rear housing, 1/2" cockpit, 5/16" nose) -->
      <polygon points="0,0 672,0 672,90.0 451.2,60.0 422.4,72.0 331.2,72.0 331.2,45.1 292.8,35.5 235.2,29.8 168.0,37.4 91.2,48.0 72.0,48.0 43.2,31.7 0,31.7" class="waste-area" />
      <!-- Finished Roadster Keep Area -->
      <polygon points="0,31.7 43.2,31.7 72.0,48.0 91.2,48.0 168.0,37.4 235.2,29.8 292.8,35.5 331.2,45.1 331.2,72.0 422.4,72.0 451.2,60.0 672,90.0 672,120 0,120" class="keep-body" />
      <!-- Full Uncut Raw Block Outline (7.00" × 1.25") -->
      <rect x="0" y="0" width="672" height="120" class="outline" />

      <!-- Labels in Waste Zone -->
      <rect x="8" y="2" width="322" height="13" class="badge-bg" />
      <text x="10" y="12" class="face-label">FACE 2: SIDE — ROADSTER (NO SIDE HOLES • 3/4" REAR)</text>
      <text x="355" y="12" class="dim-label-green">GREEN = +1/16" SAFE ROUGH SAW LINE</text>

      <!-- Safe +1/16" Rough-Saw Line (Green Dashed) -->
      <polyline points="0,25.7 45.0,25.7 74.5,42.0 91.2,42.0 168.0,31.4 235.2,23.8 292.8,29.5 325.2,39.1 325.2,66.0 422.4,66.0 451.2,54.0 672,84.0" class="rough-line" />
      <!-- Final Finished Cut Line (Red Dashed) -->
      <polyline points="0,31.7 43.2,31.7 72.0,48.0 91.2,48.0 168.0,37.4 235.2,29.8 292.8,35.5 331.2,45.1 331.2,72.0 422.4,72.0 451.2,60.0 672,90.0" class="cut-line" />

      <text x="48" y="26" class="dim-label-red">0.92" Wing</text>
      <text x="165" y="21" class="dim-label-red">0.94" Arch (Dremel 1.15")</text>
      <text x="334" y="65" class="dim-label-blue">1/2" Floor</text>
      <text x="454" y="51" class="dim-label-red">23° Cowl → 5/16" Nose</text>
      <text x="615" y="114" class="dim-label">5/16" ↑</text>

      <!-- Vertical plunge cut guides for Open Cockpit Step -->
      <line x1="331.2" y1="0" x2="331.2" y2="72.0" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3, 3" />
      <line x1="422.4" y1="0" x2="422.4" y2="72.0" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3, 3" />` : isCoupe ? `
      <!-- Upper Waste Area to Saw Off (Zero-Side-Hole Apex GT-R Coupe: 3/4" rear, 0.90" roof, 5/16" nose) -->
      <polygon points="0,0 672,0 672,90.0 422.4,73.9 268.8,33.6 153.6,33.6 0,48.0" class="waste-area" />
      <!-- Finished Coupe Keep Area -->
      <polygon points="0,48.0 153.6,33.6 268.8,33.6 422.4,73.9 672,90.0 672,120 0,120" class="keep-body" />
      <!-- Full Uncut Raw Block Outline (7.00" × 1.25") -->
      <rect x="0" y="0" width="672" height="120" class="outline" />

      <!-- Labels in Waste Zone -->
      <rect x="8" y="2" width="320" height="13" class="badge-bg" />
      <text x="10" y="12" class="face-label">FACE 2: SIDE — APEX GT-R (NO SIDE HOLES • 3/4" REAR)</text>
      <text x="355" y="12" class="dim-label-green">GREEN = +1/16" SAFE ROUGH SAW LINE</text>

      <!-- Safe +1/16" Rough-Saw Line -->
      <polyline points="0,42.0 153.6,27.6 268.8,27.6 422.4,67.9 672,84.0" class="rough-line" />
      <!-- Final Finished Cut Line -->
      <polyline points="0,48.0 153.6,33.6 268.8,33.6 422.4,73.9 672,90.0" class="cut-line" />
      <text x="8" y="38" class="dim-label-red">+5.4° Fastback</text>
      <text x="166" y="23" class="dim-label-red">0.90" Roof (0°)</text>
      <text x="305" y="39" class="dim-label-red">14.7° Glass</text>
      <text x="458" y="70" class="dim-label-red">3.7° Hood → 5/16" nose</text>
      <text x="615" y="114" class="dim-label">5/16" ↑</text>

      <line x1="153.6" y1="0" x2="153.6" y2="33.6" stroke="#d97706" stroke-width="0.8" stroke-dasharray="3, 3" />
      <line x1="268.8" y1="0" x2="268.8" y2="33.6" stroke="#d97706" stroke-width="0.8" stroke-dasharray="3, 3" />
      <line x1="422.4" y1="0" x2="422.4" y2="73.9" stroke="#d97706" stroke-width="0.8" stroke-dasharray="3, 3" />` : `
      <!-- Upper Waste Area to Saw Off (Zero-Side-Hole Stealth Rail-Wedge: 3/4" rear, 5/16" nose) -->
      <polygon points="0,0 672,0 672,90.0 204,48.0 0,48.0" class="waste-area" />
      <!-- Finished Wedge Keep Area -->
      <polygon points="0,48.0 204,48.0 672,90.0 672,120 0,120" class="keep-body" />
      <!-- Full Uncut Raw Block Outline (7.00" × 1.25") -->
      <rect x="0" y="0" width="672" height="120" class="outline" />

      <!-- Labels in Waste Zone -->
      <rect x="8" y="2" width="324" height="13" class="badge-bg" />
      <text x="10" y="12" class="face-label">FACE 2: SIDE — RAIL-WEDGE (NO SIDE HOLES • 3/4" REAR)</text>
      <text x="355" y="12" class="dim-label-green">GREEN = +1/16" SAFE ROUGH SAW LINE</text>

      <!-- Safe +1/16" Rough-Saw Line -->
      <polyline points="0,42.0 204,42.0 672,84.0" class="rough-line" />
      <!-- Final Finished Cut Lines -->
      <line x1="0" y1="48.0" x2="204" y2="48.0" class="cut-line" />
      <text x="8" y="38" class="dim-label-red">Cut #1: 3/4" (0.750")</text>
      <line x1="204" y1="48.0" x2="672" y2="90.0" class="cut-line" />
      <text x="275" y="42" class="dim-label-red">Cut #2: Main Wedge (5.1° slope → 5/16" nose)</text>
      <text x="615" y="114" class="dim-label">5/16" ↑</text>

      <line x1="204" y1="0" x2="204" y2="48.0" stroke="#d97706" stroke-width="0.9" stroke-dasharray="3, 3" />`;

    const puttyRowNote = isCoupe
      ? 'R3: ctr cyl + 2 putty (~0.05 oz) • 3oz: all 3'
      : isRoadster
        ? 'R3: ctr cyl + 2 putty (~0.10 oz) • 3oz: all 3'
        : 'R3: ctr cyl + 2 putty (~0.15 oz) • 3oz: all 3';

    return `
<svg id="${pfx}svg-wrap-template" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}">
  <defs>
    <pattern id="${hatchId}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="rgba(239, 68, 68, 0.08)" />
      <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(220, 38, 38, 0.30)" stroke-width="1.2" />
    </pattern>
  </defs>
  <style>
    .calib-label { font-family: monospace; font-size: 10.5px; fill: #000000; font-weight: bold; }
    .face-label { font-family: sans-serif; font-size: 11px; font-weight: bold; fill: #0f172a; }
    .dim-label { font-family: monospace; font-size: 8.5px; fill: #1e293b; }
    .dim-label-red { font-family: monospace; font-size: 8.5px; font-weight: bold; fill: #b91c1c; }
    .dim-label-green { font-family: monospace; font-size: 8px; font-weight: bold; fill: #15803d; }
    .dim-label-blue { font-family: monospace; font-size: 8px; font-weight: bold; fill: #1d4ed8; }
    .outline { fill: none; stroke: #000000; stroke-width: 1.6; }
    .keep-body { fill: rgba(254, 243, 199, 0.25); stroke: none; }
    .waste-area { fill: url(#${hatchId}); stroke: none; }
    .cut-line { stroke: #dc2626; stroke-width: 2.0; stroke-dasharray: 6, 3; fill: none; }
    .rough-line { stroke: #16a34a; stroke-width: 1.5; stroke-dasharray: 4, 3; fill: none; }
    .pilot-ring { fill: rgba(29, 78, 216, 0.22); stroke: #1d4ed8; stroke-width: 0.9; }
    .pilot-putty { fill: rgba(180, 83, 9, 0.22); stroke: #b45309; stroke-width: 0.9; }
    .fold-line { stroke: #475569; stroke-width: 1.2; stroke-dasharray: 6, 4; }
    .ref-line { stroke: #94a3b8; stroke-width: 0.9; stroke-dasharray: 8, 4; }
    .drill-mark { fill: rgba(37, 99, 235, 0.16); stroke: #1d4ed8; stroke-width: 1.3; }
    .drill-putty { fill: rgba(217, 119, 6, 0.18); stroke: #b45309; stroke-width: 1.3; }
    .center-cross { stroke: #1d4ed8; stroke-width: 0.9; }
    .putty-cross { stroke: #b45309; stroke-width: 0.9; }
    .axle-slot { stroke: #0284c7; stroke-width: 1.4; fill: rgba(2, 132, 199, 0.16); }
    .axle-tick { stroke: #0284c7; stroke-width: 1.4; }
    .ruler-rect { fill: #000000; }
    .badge-bg { fill: rgba(255, 255, 255, 0.88); }
  </style>

  <!-- 1.000 INCH CALIBRATION CHECK RULER -->
  <g id="${pfx}group-calibration" transform="translate(30, 20)">
    <text x="0" y="-7" class="calib-label">1.000 INCH (25.4 mm) CALIBRATION RULER — PRINT AT 100% / ACTUAL SIZE</text>
    <rect id="${pfx}ruler-calibration" class="calibration-ruler ruler-rect" x="0" y="0" width="96" height="10" />
    <line x1="0" y1="0" x2="0" y2="16" stroke="#000" stroke-width="1.5" />
    <line x1="24" y1="0" x2="24" y2="13" stroke="#000" stroke-width="0.9" />
    <line x1="48" y1="0" x2="48" y2="15" stroke="#000" stroke-width="1.1" />
    <line x1="72" y1="0" x2="72" y2="13" stroke="#000" stroke-width="0.9" />
    <line x1="96" y1="0" x2="96" y2="16" stroke="#000" stroke-width="1.5" />
    <text x="-2" y="25" class="dim-label">0"</text>
    <text x="41" y="25" class="dim-label">1/2"</text>
    <text x="89" y="25" class="dim-label">1.00"</text>
    <text x="112" y="9" class="dim-label">← Measure with metal ruler before cutting!</text>
    <text x="112" y="21" class="dim-label">REAR (X=0") ←──────────── 7.000" BSA Block Length ────────────→ FRONT NOSE (X=7.00")</text>
  </g>

  <!-- WRAP-AROUND TEMPLATE CONTAINER (Top, Side, Bottom Faces) -->
  <g id="${pfx}group-faces" transform="translate(30, 58)">

    <!-- FACE 1: TOP PLAN VIEW (7.00" × 1.75" = 672 × 168 px) -->
    <g id="${pfx}svg-face-top" transform="translate(0, 0)">
      <!-- Two Front Nose Chamfer Waste Triangles (1-3/8" × 3/8" each -> 15.3° from side) -->
      <polygon points="540,0 672,0 672,36" class="waste-area" />
      <polygon points="540,168 672,168 672,132" class="waste-area" />
      <!-- Uncut Raw Block Outline (Flush alignment with 7.00" × 1.75" square block) -->
      <rect x="0" y="0" width="672" height="168" class="outline" />
      <!-- Centerline -->
      <line x1="0" y1="84" x2="672" y2="84" class="ref-line" />
      ${topDesignRefs}
      <!-- Chamfer Start Reference (X = 5.625" = 540px) -->
      <line x1="540" y1="0" x2="540" y2="168" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3, 3" />
      <!-- Axle Slot Reference Ticks on Top Edges -->
      <line x1="84" y1="0" x2="84" y2="10" class="axle-tick" />
      <line x1="84" y1="158" x2="84" y2="168" class="axle-tick" />
      <line x1="504" y1="0" x2="504" y2="10" class="axle-tick" />
      <line x1="504" y1="158" x2="504" y2="168" class="axle-tick" />
      <text x="58" y="19" class="dim-label">Rear Axle</text>
      <text x="476" y="19" class="dim-label">Front Axle</text>
      <!-- Chamfer Saw Cut Lines (Cuts #3 & #4) + Green +1/16" Safe Rough-Saw Lines -->
      <line x1="540" y1="0" x2="672" y2="30" class="rough-line" />
      <line x1="540" y1="168" x2="672" y2="138" class="rough-line" />
      <line x1="540" y1="0" x2="672" y2="36" class="cut-line" />
      <line x1="540" y1="168" x2="672" y2="132" class="cut-line" />
      <!-- Labels -->
      <rect x="6" y="30" width="166" height="16" class="badge-bg" />
      <text x="8" y="42" class="face-label">FACE 1: TOP (7.00" × 1.75")</text>
      <text x="8" y="158" class="dim-label">REAR TAIL (X=0")</text>
      <text x="454" y="156" class="dim-label">X=5.625" (5-5/8")</text>
      <text x="613" y="13" class="dim-label-red">WASTE</text>
      <text x="613" y="160" class="dim-label-red">WASTE</text>
      <text x="546" y="64" class="dim-label-red">Cut #3: 15.3° from side</text>
      <text x="546" y="75" class="dim-label">(1-3/8" back × 3/8" in)</text>
      <text x="546" y="106" class="dim-label-red">Cut #4: 15.3° from side</text>
      <text x="605" y="91" class="dim-label">1.00" Flat →</text>
      <!-- Fold indicator -->
      <rect x="275" y="156" width="122" height="11" class="badge-bg" />
      <text x="279" y="164" class="dim-label">▼ FOLD DOWN 90° ▼</text>
    </g>

    <!-- FOLD LINE: TOP TO SIDE -->
    <line x1="-10" y1="168" x2="682" y2="168" class="fold-line" />

    <!-- FACE 2: SIDE ELEVATION VIEW (7.00" × 1.25" = 672 × 120 px) -->
    <g id="${pfx}svg-face-side" transform="translate(0, 168)">
      ${sideGeometrySvg}

      <!-- Factory Axle Slots at Bottom Edge (Rear X=0.875"=84px, Front X=5.250"=504px) -->
      <rect x="79.7" y="102" width="8.6" height="18" class="axle-slot" />
      <text x="68" y="99" class="dim-label">Axle 7/8"</text>
      <rect x="499.7" y="102" width="8.6" height="18" class="axle-slot" />
      <text x="470" y="99" class="dim-label">Front Axle (5-1/4")</text>

      <!-- Hidden Bottom-Drilled Hole Depth Silhouettes (NO SIDE HOLES — solid visible sides!) -->
      <rect x="24" y="72" width="36" height="48" fill="rgba(37, 99, 235, 0.14)" stroke="#1d4ed8" stroke-width="1.2" stroke-dasharray="4, 3" />
      <rect x="108" y="72" width="36" height="48" fill="rgba(37, 99, 235, 0.14)" stroke="#1d4ed8" stroke-width="1.2" stroke-dasharray="4, 3" />
      <rect x="162" y="72" width="36" height="48" fill="rgba(37, 99, 235, 0.14)" stroke="#1d4ed8" stroke-width="1.2" stroke-dasharray="4, 3" />
      <text x="27" y="68" class="dim-label-blue">R1</text>
      <text x="111" y="68" class="dim-label-blue">R2</text>
      <text x="165" y="68" class="dim-label-blue">R3</text>
      <text x="206" y="88" class="dim-label-blue">NO SIDE HOLES! Drill 3/8" × 1/2" deep</text>
      <text x="206" y="99" class="dim-label-blue">from BOTTOM (1/4" solid roof above)</text>

      <!-- Fold indicator -->
      <rect x="275" y="108" width="122" height="11" class="badge-bg" />
      <text x="279" y="116" class="dim-label">▼ FOLD DOWN 90° ▼</text>
    </g>

    <!-- FOLD LINE: SIDE TO BOTTOM -->
    <line x1="-10" y1="288" x2="682" y2="288" class="fold-line" />

    <!-- FACE 3: BOTTOM UNDERSIDE VIEW (7.00" × 1.75" = 672 × 168 px) -->
    <g id="${pfx}svg-face-bottom" transform="translate(0, 288)">
      <!-- Corner Chamfer Waste Triangles -->
      <polygon points="540,0 672,0 672,36" class="waste-area" />
      <polygon points="540,168 672,168 672,132" class="waste-area" />
      <!-- Uncut Raw Block Outline (7.00" × 1.75") -->
      <rect x="0" y="0" width="672" height="168" class="outline" />
      <!-- Centerline -->
      <line x1="0" y1="84" x2="672" y2="84" class="ref-line" />
      <!-- Chamfer Saw Cut Lines + Green +1/16" Safe Rough-Saw Lines -->
      <line x1="540" y1="0" x2="672" y2="30" class="rough-line" />
      <line x1="540" y1="168" x2="672" y2="138" class="rough-line" />
      <line x1="540" y1="0" x2="672" y2="36" class="cut-line" />
      <line x1="540" y1="168" x2="672" y2="132" class="cut-line" />

      <!-- Factory Axle Slots Spanning Full Width (ALIGN PAPER TO THESE SLOTS!) -->
      <rect x="79.7" y="0" width="8.6" height="168" class="axle-slot" />
      <text x="92" y="16" class="dim-label">REAR SLOT (7/8") — Align here</text>
      <rect x="499.7" y="0" width="8.6" height="168" class="axle-slot" />
      <text x="394" y="16" class="dim-label">FRONT SLOT (5-1/4") →</text>

      <!-- 9 Vertical 3/8" Bottom-Drilled Holes (1/8" pilot first, tape depth stop at 1/2"!) -->
      <!-- Row 1 (X = 7/16" = 42px): 3 tungsten cylinders -->
      <circle cx="42" cy="36" r="18" class="drill-mark" /><circle cx="42" cy="36" r="6" class="pilot-ring" />
      <line x1="22" y1="36" x2="62" y2="36" class="center-cross" /><line x1="42" y1="16" x2="42" y2="56" class="center-cross" />
      <circle cx="42" cy="84" r="18" class="drill-mark" /><circle cx="42" cy="84" r="6" class="pilot-ring" />
      <line x1="22" y1="84" x2="62" y2="84" class="center-cross" /><line x1="42" y1="64" x2="42" y2="104" class="center-cross" />
      <circle cx="42" cy="132" r="18" class="drill-mark" /><circle cx="42" cy="132" r="6" class="pilot-ring" />
      <line x1="22" y1="132" x2="62" y2="132" class="center-cross" /><line x1="42" y1="112" x2="42" y2="152" class="center-cross" />
      <text x="20" y="162" class="dim-label-blue">R1 (7/16")</text>

      <!-- Row 2 (X = 1-5/16" = 126px): 3 tungsten cylinders -->
      <circle cx="126" cy="36" r="18" class="drill-mark" /><circle cx="126" cy="36" r="6" class="pilot-ring" />
      <line x1="106" y1="36" x2="146" y2="36" class="center-cross" /><line x1="126" y1="16" x2="126" y2="56" class="center-cross" />
      <circle cx="126" cy="84" r="18" class="drill-mark" /><circle cx="126" cy="84" r="6" class="pilot-ring" />
      <line x1="106" y1="84" x2="146" y2="84" class="center-cross" /><line x1="126" y1="64" x2="126" y2="104" class="center-cross" />
      <circle cx="126" cy="132" r="18" class="drill-mark" /><circle cx="126" cy="132" r="6" class="pilot-ring" />
      <line x1="106" y1="132" x2="146" y2="132" class="center-cross" /><line x1="126" y1="112" x2="126" y2="152" class="center-cross" />
      <text x="98" y="162" class="dim-label-blue">R2 (1-5/16")</text>

      <!-- Row 3 (X = 1-7/8" = 180px): center tungsten cyl + 2 outer putty holes -->
      <circle cx="180" cy="36" r="18" class="drill-putty" /><circle cx="180" cy="36" r="6" class="pilot-putty" />
      <line x1="160" y1="36" x2="200" y2="36" class="putty-cross" /><line x1="180" y1="16" x2="180" y2="56" class="putty-cross" />
      <circle cx="180" cy="84" r="18" class="drill-mark" /><circle cx="180" cy="84" r="6" class="pilot-ring" />
      <line x1="160" y1="84" x2="200" y2="84" class="center-cross" /><line x1="180" y1="64" x2="180" y2="104" class="center-cross" />
      <circle cx="180" cy="132" r="18" class="drill-putty" /><circle cx="180" cy="132" r="6" class="pilot-putty" />
      <line x1="160" y1="132" x2="200" y2="132" class="putty-cross" /><line x1="180" y1="112" x2="180" y2="152" class="putty-cross" />
      <text x="158" y="162" class="dim-label-blue">R3 (1-7/8")</text>

      <rect x="206" y="65" width="278" height="39" rx="3" class="badge-bg" />
      <text x="210" y="76" class="dim-label-blue">DRILL BOTTOM ONLY (9 holes, 1/8" pilot first)</text>
      <text x="210" y="88" class="dim-label">3/8" bit × 1/2" deep (tape stop) • Tape shut</text>
      <text x="210" y="100" class="dim-label">${puttyRowNote}</text>

      <!-- Labels -->
      <rect x="218" y="136" width="236" height="16" class="badge-bg" />
      <text x="220" y="148" class="face-label">FACE 3: BOTTOM (7.00" × 1.75")</text>
      <text x="613" y="13" class="dim-label-red">WASTE</text>
      <text x="613" y="160" class="dim-label-red">WASTE</text>
      <text x="605" y="91" class="dim-label">1.00" Flat →</text>
    </g>

  </g>
</svg>
`;
  }

  function renderPreview(containerEl, idPrefix = '', design = 'wedge') {
    if (!containerEl) return;
    containerEl.innerHTML = generateSvgString(idPrefix, design);
  }

  function downloadSvgFile(filename, design = 'wedge') {
    const svgStr = generateSvgString('', design);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || (design === 'coupe'
      ? 'apex_gtr_coupe_1to1_template.svg'
      : design === 'roadster'
        ? 'valkyrie_gp_roadster_1to1_template.svg'
        : 'stealth_rail_wedge_1to1_template.svg');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function triggerPrint() {
    window.print();
  }

  return {
    generateSvgString: generateSvgString,
    renderPreview: renderPreview,
    downloadSvgFile: downloadSvgFile,
    triggerPrint: triggerPrint
  };
})();
