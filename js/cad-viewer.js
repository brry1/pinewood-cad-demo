/**
 * js/cad-viewer.js - Three.js WebGL CAD Viewer & Viewport Controller
 * Stealth Rail-Wedge CAD Designer
 */
window.Derby = window.Derby || {};

Derby.CadViewer = (function () {
  'use strict';

  let scene = null;
  let camera = null;
  let renderer = null;
  let controls = null;
  let canvas = null;
  let rafId = null;
  let isContextLost = false;

  // Scene component groups
  let bodyMesh = null;
  let ghostBlockGroup = null;
  let explodedWasteGroup = null;
  let weightBaysGroup = null;
  let wheelsGroup = null;
  let cogMarkerGroup = null;
  let trackGroup = null;
  let dimensionsGroup = null;

  // Camera presets coordinates: position (x, y, z) and target (tx, ty, tz)
  const CAMERA_PRESETS = {
    isometric: { pos: [10.5, 6.5, 9.0], target: [3.5, 0.35, 0.0] },
    top:       { pos: [3.5, 13.0, 0.001], target: [3.5, 0.0, 0.0] },
    side:      { pos: [3.5, 0.35, 11.5], target: [3.5, 0.35, 0.0] },
    front:     { pos: [13.0, 0.40, 0.0], target: [3.5, 0.35, 0.0] },
    bottom:    { pos: [3.5, -12.0, 0.001], target: [3.5, 0.0, 0.0] },
    xray:      { pos: [-1.5, 3.5, 5.0], target: [1.1, 0.35, 0.0] }
  };

  function getResponsivePosition(preset) {
    const aspect = (camera && camera.aspect) ? camera.aspect : 1.33;
    const scale = aspect < 1.0 ? Math.min(2.05, 1.02 / Math.max(aspect, 0.45)) : 1.0;
    return [
      preset.target[0] + (preset.pos[0] - preset.target[0]) * scale,
      preset.target[1] + (preset.pos[1] - preset.target[1]) * scale,
      preset.target[2] + (preset.pos[2] - preset.target[2]) * scale
    ];
  }

  function init(canvasElement, initialOptions) {
    if (!canvasElement) return;
    canvas = canvasElement;
    initialOptions = initialOptions || {};

    if (typeof THREE === 'undefined') {
      console.warn('[CadViewer] Three.js is not loaded.');
      return;
    }

    // 1. Scene & Camera Setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const container = canvas.parentElement || document.body;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    const initialPreset = CAMERA_PRESETS.isometric;
    camera.position.set(...getResponsivePosition(initialPreset));

    // 2. WebGL Renderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
    } catch (e) {
      console.error('[CadViewer] WebGLRenderer creation failed:', e);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 3. OrbitControls
    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.target.set(...initialPreset.target);
      controls.minDistance = 2.5;
      controls.maxDistance = 45.0;
      controls.update();
    }

    // 4. Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    keyLight.position.set(12, 18, 14);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.35);
    fillLight.position.set(-10, 6, -10);
    scene.add(fillLight);

    // 5. Build Scene Meshes from Derby.CarGeometry
    if (Derby.CarGeometry) {
      bodyMesh = Derby.CarGeometry.createCarBodyMesh('natural-pine');
      scene.add(bodyMesh);

      ghostBlockGroup = Derby.CarGeometry.createGhostBlockMesh();
      scene.add(ghostBlockGroup);

      explodedWasteGroup = Derby.CarGeometry.createExplodedWasteMeshes();
      scene.add(explodedWasteGroup);

      weightBaysGroup = Derby.CarGeometry.createWeightBaysMesh(3, 4, 0.30, 'wedge');
      weightBaysGroup.visible = !!(initialOptions.toggles && initialOptions.toggles.xray);
      scene.add(weightBaysGroup);

      wheelsGroup = Derby.CarGeometry.createRailRiderWheelsMesh();
      scene.add(wheelsGroup);

      cogMarkerGroup = Derby.CarGeometry.createCoGMarkerGroup(1.500);
      scene.add(cogMarkerGroup);
      window.cogMarker = cogMarkerGroup; // Global inspection hook for tests

      trackGroup = Derby.CarGeometry.createTrackMesh();
      scene.add(trackGroup);

      dimensionsGroup = Derby.CarGeometry.createDimensionCalloutsMesh();
      scene.add(dimensionsGroup);
    }

    // 6. Context Loss Handlers (Mandatory preventDefault)
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      console.warn('[CadViewer] WebGL context lost.');
      isContextLost = true;
      if (rafId) cancelAnimationFrame(rafId);
    }, false);

    canvas.addEventListener('webglcontextrestored', () => {
      console.log('[CadViewer] WebGL context restored. Reinitializing scene...');
      isContextLost = false;
      init(canvas, initialOptions);
    }, false);

    // 7. Resize Observer
    function onResize() {
      if (!container || !renderer || !camera || isContextLost) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }

    if (window.ResizeObserver) {
      const resizeObserver = new ResizeObserver(() => onResize());
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', onResize);

    // 8. Animation Render Loop
    function animate() {
      rafId = requestAnimationFrame(animate);
      if (isContextLost) return;

      if (controls) controls.update();
      renderer.render(scene, camera);
    }
    animate();

    console.log('[CadViewer] Initialized 3D CAD Scene successfully.');
  }

  function setViewPreset(presetName) {
    const preset = CAMERA_PRESETS[presetName];
    if (!preset || !camera) return;

    camera.position.set(...getResponsivePosition(preset));
    if (controls) {
      controls.target.set(...preset.target);
      controls.update();
    }

    if (presetName === 'xray') {
      setLayerVisibility('xray', true);
    }
  }

  function setExplodeProgress(t) {
    if (!explodedWasteGroup) return;
    const progress = Math.max(0, Math.min(1, t));

    explodedWasteGroup.children.forEach(piece => {
      if (piece.userData && piece.userData.direction) {
        piece.position.copy(piece.userData.direction).multiplyScalar(progress);
      }
    });
  }

  function setLayerVisibility(layerKey, isVisible) {
    switch (layerKey) {
      case 'body':
        if (bodyMesh) bodyMesh.visible = !!isVisible;
        break;
      case 'ghostBlock':
      case 'block':
        if (ghostBlockGroup) ghostBlockGroup.visible = !!isVisible;
        break;
      case 'cutPlanes':
      case 'cuts':
        if (explodedWasteGroup) explodedWasteGroup.visible = !!isVisible;
        break;
      case 'xray':
        if (bodyMesh && bodyMesh.material) {
          bodyMesh.material.transparent = !!isVisible;
          bodyMesh.material.opacity = isVisible ? 0.35 : 1.0;
          bodyMesh.material.needsUpdate = true;
        }
        if (bodyMesh) {
          const coupeAccents = bodyMesh.getObjectByName && bodyMesh.getObjectByName('coupe-accents');
          if (coupeAccents) coupeAccents.visible = !isVisible;
          const roadsterAccents = bodyMesh.getObjectByName && bodyMesh.getObjectByName('roadster-accents');
          if (roadsterAccents) roadsterAccents.visible = !isVisible;
        }
        if (weightBaysGroup) {
          weightBaysGroup.visible = !!isVisible;
        }
        break;
      case 'dimensions':
        if (dimensionsGroup) dimensionsGroup.visible = !!isVisible;
        break;
      case 'rail':
        if (trackGroup) trackGroup.visible = !!isVisible;
        break;
    }
  }

  function updateCoGMarker(cogX) {
    if (cogMarkerGroup) {
      cogMarkerGroup.position.x = cogX;
    }
    if (window.app) {
      window.app.cogX = cogX;
    }
  }

  function setPaintColor(finishKey) {
    if (!bodyMesh || !bodyMesh.material || !Derby.CarGeometry) return;
    const colorHex = Derby.CarGeometry.FINISH_COLORS[finishKey] || 0xd4a373;
    bodyMesh.material.color.setHex(colorHex);
    bodyMesh.material.needsUpdate = true;
  }

  function simulateContextLoss() {
    if (!renderer) return;
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) {
      ext.loseContext();
      setTimeout(() => ext.restoreContext(), 400);
    }
  }

  function setDesign(designKey, finishKey, explodeProgress, isXray, bodyVisible, cutsVisible) {
    if (!scene || !Derby.CarGeometry) return;

    if (bodyMesh) {
      scene.remove(bodyMesh);
      if (bodyMesh.geometry) bodyMesh.geometry.dispose();
    }
    if (explodedWasteGroup) {
      scene.remove(explodedWasteGroup);
    }
    if (weightBaysGroup) {
      scene.remove(weightBaysGroup);
    }

    if (designKey === 'coupe' && Derby.CarGeometry.createCoupeBodyMesh) {
      bodyMesh = Derby.CarGeometry.createCoupeBodyMesh(finishKey || 'formula-red');
      explodedWasteGroup = Derby.CarGeometry.createCoupeExplodedWasteMeshes();
      weightBaysGroup = Derby.CarGeometry.createWeightBaysMesh(3, 4, 0.10, 'coupe');
    } else if (designKey === 'roadster' && Derby.CarGeometry.createRoadsterBodyMesh) {
      bodyMesh = Derby.CarGeometry.createRoadsterBodyMesh(finishKey || 'electric-blue');
      explodedWasteGroup = Derby.CarGeometry.createRoadsterExplodedWasteMeshes();
      weightBaysGroup = Derby.CarGeometry.createWeightBaysMesh(3, 4, 0.15, 'roadster');
    } else {
      bodyMesh = Derby.CarGeometry.createCarBodyMesh(finishKey || 'natural-pine');
      explodedWasteGroup = Derby.CarGeometry.createExplodedWasteMeshes();
      weightBaysGroup = Derby.CarGeometry.createWeightBaysMesh(3, 4, 0.30, 'wedge');
    }

    scene.add(bodyMesh);
    scene.add(explodedWasteGroup);
    scene.add(weightBaysGroup);

    setLayerVisibility('body', bodyVisible !== false);
    setLayerVisibility('cuts', cutsVisible !== false);
    setLayerVisibility('xray', !!isXray);
    setExplodeProgress(typeof explodeProgress === 'number' ? explodeProgress : 0);
  }

  return {
    init: init,
    setViewPreset: setViewPreset,
    setExplodeProgress: setExplodeProgress,
    setLayerVisibility: setLayerVisibility,
    setDesign: setDesign,
    updateCoGMarker: updateCoGMarker,
    setPaintColor: setPaintColor,
    simulateContextLoss: simulateContextLoss
  };
})();
