/**
 * js/car-geometry.js - 3D Parametric CAD Geometry Engine for Three.js
 * Stealth Rail-Wedge CAD Designer
 */
window.Derby = window.Derby || {};

Derby.CarGeometry = (function () {
  'use strict';

  // Finish color presets
  const FINISH_COLORS = {
    'natural-pine': 0xd4a373,
    'stealth-black': 0x1a1a1a,
    'formula-red': 0xd90429,
    'electric-blue': 0x0077b6,
    'sunburst-gold': 0xffb703
  };

  /**
   * Builds the finished aerodynamic pine wedge body mesh.
   */
  function createCarBodyMesh(finishKey) {
    const color = FINISH_COLORS[finishKey] || FINISH_COLORS['natural-pine'];
    
    // Custom BufferGeometry for the Stealth Rail-Wedge
    // Origin (0,0,0) is bottom-center of rear end:
    // X in [0, 7.000], Y in [0, 0.5625 -> 0.200], Z in [-0.875, 0.875]
    // Chamfers at nose: X in [5.625, 7.000], Z narrows from [-0.875, 0.875] to [-0.500, 0.500]
    const geom = new THREE.BufferGeometry();

    // 12 Key Vertices defining the body
    // Bottom vertices (Y = 0)
    // 0: rear-left (0, 0, -0.875)
    // 1: rear-right (0, 0, 0.875)
    // 2: mid-rear-left (1.75, 0, -0.875)
    // 3: mid-rear-right (1.75, 0, 0.875)
    // 4: chamfer-start-left (5.625, 0, -0.875)
    // 5: chamfer-start-right (5.625, 0, 0.875)
    // 6: nose-left (7.0, 0, -0.500)
    // 7: nose-right (7.0, 0, 0.500)
    //
    // Top vertices
    // 8: rear-top-left (0, 0.5625, -0.875)
    // 9: rear-top-right (0, 0.5625, 0.875)
    // 10: deck-top-left (1.75, 0.5625, -0.875)
    // 11: deck-top-right (1.75, 0.5625, 0.875)
    // 12: chamfer-top-left (5.625, 0.2952, -0.875)   [Y = 0.5625 + (0.20-0.5625)/(7.0-1.75)*(5.625-1.75) = 0.2952]
    // 13: chamfer-top-right (5.625, 0.2952, 0.875)
    // 14: nose-top-left (7.0, 0.20, -0.500)
    // 15: nose-top-right (7.0, 0.20, 0.500)

    const yChamfer = 0.750 + ((0.3125 - 0.750) / (7.000 - 2.125)) * (5.625 - 2.125); // ~0.4359

    const rawVertices = [
      // 0..7 Bottom
      0, 0, -0.875,
      0, 0, 0.875,
      2.125, 0, -0.875,
      2.125, 0, 0.875,
      5.625, 0, -0.875,
      5.625, 0, 0.875,
      7.000, 0, -0.500,
      7.000, 0, 0.500,
      // 8..15 Top (Zero-side-hole 3/4" rear housing -> 5/16" strong nose)
      0, 0.750, -0.875,
      0, 0.750, 0.875,
      2.125, 0.750, -0.875,
      2.125, 0.750, 0.875,
      5.625, yChamfer, -0.875,
      5.625, yChamfer, 0.875,
      7.000, 0.3125, -0.500,
      7.000, 0.3125, 0.500
    ];

    // Indices for quads split into triangles
    const indices = [
      // Bottom face (facing -Y)
      0, 1, 3,  0, 3, 2,
      2, 3, 5,  2, 5, 4,
      4, 5, 7,  4, 7, 6,

      // Top face (facing +Y)
      8, 10, 11,  8, 11, 9,
      10, 12, 13, 10, 13, 11,
      12, 14, 15, 12, 15, 13,

      // Rear face (facing -X)
      0, 8, 9,  0, 9, 1,

      // Front nose face (facing +X)
      6, 7, 15,  6, 15, 14,

      // Left face (facing -Z)
      0, 2, 10,  0, 10, 8,
      2, 4, 12,  2, 12, 10,
      4, 6, 14,  4, 14, 12,

      // Right face (facing +Z)
      1, 9, 11,  1, 11, 3,
      3, 11, 13, 3, 13, 5,
      5, 13, 15, 5, 15, 7
    ];

    geom.setAttribute('position', new THREE.Float32BufferAttribute(rawVertices, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.45,
      metalness: 0.15,
      flatShading: false
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = 'car-body';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Builds the translucent uncut 7 x 1.75 x 1.25" stock BSA pine block.
   */
  function createGhostBlockMesh() {
    const geom = new THREE.BoxGeometry(7.00, 1.25, 1.75);
    // Center of block is at (3.50, 0.625, 0)
    geom.translate(3.50, 0.625, 0);

    const mat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.22,
      roughness: 0.8,
      wireframe: false
    });

    const edges = new THREE.EdgesGeometry(geom);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 });
    const wireframe = new THREE.LineSegments(edges, lineMat);

    const group = new THREE.Group();
    group.name = 'ghost-block';
    group.add(new THREE.Mesh(geom, mat));
    group.add(wireframe);
    group.visible = false;
    return group;
  }

  /**
   * Builds the 4 exploded waste wood pieces with true complementary wedge geometry
   * and glowing saw-cut plane indicators.
   */
  function createExplodedWasteMeshes() {
    const group = new THREE.Group();
    group.name = 'exploded-cuts';

    const wasteMat = new THREE.MeshStandardMaterial({
      color: 0xd4a373,
      roughness: 0.75,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });

    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.75
    });

    const cutPlaneMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    function addEdgesAndCutPlane(mesh, geom) {
      const edges = new THREE.EdgesGeometry(geom);
      mesh.add(new THREE.LineSegments(edges, edgeMat));
    }

    // Waste Piece 1: Upper Rear Deck Waste (Cut #1: Horizontal Rip at Y = 0.750" [3/4"], X in [0, 2.125])
    const g1 = new THREE.BoxGeometry(2.125, 1.25 - 0.750, 1.75);
    g1.translate(2.125 / 2, 0.750 + (1.25 - 0.750) / 2, 0);
    const m1 = new THREE.Mesh(g1, wasteMat.clone());
    addEdgesAndCutPlane(m1, g1);
    const cp1Geom = new THREE.PlaneGeometry(2.22, 1.85);
    cp1Geom.rotateX(-Math.PI / 2);
    cp1Geom.translate(2.125 / 2, 0.750, 0);
    m1.add(new THREE.Mesh(cp1Geom, cutPlaneMat));
    m1.userData = { direction: new THREE.Vector3(-0.25, 1.35, 0) };
    group.add(m1);

    // Waste Piece 2: True Complementary Wedge above Main Diagonal Cut #2 (0.750" -> 0.3125")
    const g2 = new THREE.BufferGeometry();
    const w2Verts = [
      2.125, 0.7500, -0.875, // 0
      2.125, 0.7500,  0.875, // 1
      7.000, 0.3125, -0.875, // 2
      7.000, 0.3125,  0.875, // 3
      2.125, 1.2500, -0.875, // 4
      2.125, 1.2500,  0.875, // 5
      7.000, 1.2500, -0.875, // 6
      7.000, 1.2500,  0.875  // 7
    ];
    const w2Idx = [
      0, 1, 3,  0, 3, 2,
      4, 6, 7,  4, 7, 5,
      0, 4, 5,  0, 5, 1,
      2, 3, 7,  2, 7, 6,
      0, 2, 6,  0, 6, 4,
      1, 5, 7,  1, 7, 3
    ];
    g2.setAttribute('position', new THREE.Float32BufferAttribute(w2Verts, 3));
    g2.setIndex(w2Idx);
    g2.computeVertexNormals();
    const m2 = new THREE.Mesh(g2, wasteMat.clone());
    addEdgesAndCutPlane(m2, g2);
    m2.userData = { direction: new THREE.Vector3(0.35, 1.65, 0) };
    group.add(m2);

    // Waste Piece 3: Left Front Nose Corner Chamfer Prism (Cut #3)
    const yChamfer = 0.750 + ((0.3125 - 0.750) / (7.000 - 2.125)) * (5.625 - 2.125);
    const g3 = new THREE.BufferGeometry();
    const w3Verts = [
      5.625, 0, -0.875,
      7.000, 0, -0.875,
      7.000, 0, -0.500,
      5.625, yChamfer, -0.875,
      7.000, 0.3125, -0.875,
      7.000, 0.3125, -0.500
    ];
    const w3Idx = [
      0, 2, 1,  3, 4, 5,
      0, 1, 4,  0, 4, 3,
      1, 2, 5,  1, 5, 4,
      2, 0, 3,  2, 3, 5
    ];
    g3.setAttribute('position', new THREE.Float32BufferAttribute(w3Verts, 3));
    g3.setIndex(w3Idx);
    g3.computeVertexNormals();
    const m3 = new THREE.Mesh(g3, wasteMat.clone());
    addEdgesAndCutPlane(m3, g3);
    m3.userData = { direction: new THREE.Vector3(0.45, 0.15, -1.25) };
    group.add(m3);

    // Waste Piece 4: Right Front Nose Corner Chamfer Prism (Cut #4)
    const g4 = new THREE.BufferGeometry();
    const w4Verts = [
      5.625, 0, 0.875,
      7.000, 0, 0.875,
      7.000, 0, 0.500,
      5.625, yChamfer, 0.875,
      7.000, 0.3125, 0.875,
      7.000, 0.3125, 0.500
    ];
    const w4Idx = [
      0, 1, 2,  3, 5, 4, // bottom & top triangles
      0, 3, 4,  0, 4, 1, // outer right face
      1, 4, 5,  1, 5, 2, // front face
      2, 5, 3,  2, 3, 0  // diagonal saw cut plane
    ];
    g4.setAttribute('position', new THREE.Float32BufferAttribute(w4Verts, 3));
    g4.setIndex(w4Idx);
    g4.computeVertexNormals();
    const m4 = new THREE.Mesh(g4, wasteMat.clone());
    addEdgesAndCutPlane(m4, g4);
    m4.userData = { direction: new THREE.Vector3(0.45, 0.15, 1.25) }; // moves out right
    group.add(m4);

    return group;
  }

  /**
   * Builds the internal weight cavities for 100% bottom-drilled vertical 3/8" holes (ZERO side holes):
   * - Row 1 (X = 0.4375"): 3 upright tungsten cylinders at Z = -0.50, 0, +0.50 (1.50 oz)
   * - Row 2 (X = 1.3125"): 3 upright tungsten cylinders at Z = -0.50, 0, +0.50 (1.50 oz)
   * - Row 3 (X = 1.875"):  1 upright center tungsten cylinder (0.50 oz) + 2 orange putty cylinders (Z = ±0.50)
   * All vertical holes are 1/2" deep inside the 3/4" rear deck (1/4" solid wood roof above every hole!).
   */
  function createWeightBaysMesh(bay1Count, bay2Count, puttyMass, design) {
    const group = new THREE.Group();
    group.name = 'weight-bays';

    const tungstenMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.9,
      roughness: 0.2
    });

    const puttyMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.3,
      roughness: 0.8
    });

    const cylGeom = new THREE.CylinderGeometry(0.1875, 0.1875, 0.45, 20);
    const puttyGeom = new THREE.CylinderGeometry(0.1875, 0.1875, 0.28, 20);

    // Row 1 (X = 7/16"): 3 upright cylinders
    for (const z of [-0.50, 0.00, 0.50]) {
      const m = new THREE.Mesh(cylGeom, tungstenMat);
      m.position.set(0.4375, 0.235, z);
      group.add(m);
    }

    // Row 2 (X = 1-5/16"): 3 upright cylinders
    for (const z of [-0.50, 0.00, 0.50]) {
      const m = new THREE.Mesh(cylGeom, tungstenMat);
      m.position.set(1.3125, 0.235, z);
      group.add(m);
    }

    // Row 3 (X = 1-7/8"): 1 center tungsten cylinder + 2 outer putty cylinders
    const m3 = new THREE.Mesh(cylGeom, tungstenMat);
    m3.position.set(1.875, 0.235, 0.00);
    group.add(m3);

    for (const z of [-0.50, 0.50]) {
      const p = new THREE.Mesh(puttyGeom, puttyMat);
      p.position.set(1.875, 0.15, z);
      group.add(p);
    }

    return group;
  }

  /**
   * Builds the 4 BSA wheels with rail-rider camber, toe-in yaw, and raised wheel.
   * Factory axle slots are at the BOTTOM of the wood block (Y = 0.08" above the Y = 0.00" underbody).
   * With BSA wheel radius = 0.59" (1.18" OD), the wheels extend below the car to the track at Y = -0.51",
   * giving the car 0.51" of ground clearance above the track (exceeding the 3/8" BSA minimum).
   */
  function createRailRiderWheelsMesh() {
    const group = new THREE.Group();
    group.name = 'wheels';

    const AXLE_SLOT_Y = 0.08; // Factory axle slots sit in the bottom face of the pine block (Y = 0.08")

    const wheelGeom = new THREE.CylinderGeometry(0.59, 0.59, 0.40, 32);
    wheelGeom.rotateX(Math.PI / 2);

    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.55,
      metalness: 0.15
    });

    const rimGeom = new THREE.CylinderGeometry(0.38, 0.38, 0.415, 24);
    rimGeom.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.32,
      metalness: 0.65
    });

    const rimRingGeom = new THREE.TorusGeometry(0.37, 0.025, 8, 24);
    const rimRingMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.85
    });

    const spokeGeom = new THREE.BoxGeometry(0.68, 0.055, 0.02);

    const axleGeom = new THREE.CylinderGeometry(0.044, 0.044, 0.85, 16);
    axleGeom.rotateX(Math.PI / 2);
    const axleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.12 });

    const nailHeadGeom = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16);
    nailHeadGeom.rotateX(Math.PI / 2);

    // Visual factory axle slot grooves along the bottom face of the wood block (Y = 0.04")
    const slotGeom = new THREE.BoxGeometry(0.09, 0.09, 1.76);
    const slotMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const rearSlot = new THREE.Mesh(slotGeom, slotMat);
    rearSlot.position.set(0.875, 0.045, 0);
    group.add(rearSlot);
    const frontSlot = new THREE.Mesh(slotGeom, slotMat);
    frontSlot.position.set(5.250, 0.045, 0);
    group.add(frontSlot);

    function makeWheel(x, y, z, cantAngle, steerAngle, isRaised) {
      const wGroup = new THREE.Group();
      const actualY = isRaised ? y + 0.0625 : y; // +1/16" raised wheel for 3-wheel rail rider
      wGroup.position.set(x, actualY, z);

      if (cantAngle) wGroup.rotation.x = cantAngle;
      if (steerAngle) wGroup.rotation.y = steerAngle;

      const wheel = new THREE.Mesh(wheelGeom, wheelMat);
      const rim = new THREE.Mesh(rimGeom, rimMat);
      const axle = new THREE.Mesh(axleGeom, axleMat);
      const signZ = z < 0 ? -1 : 1;
      axle.position.z = -signZ * 0.20; // Extends inward into the wood block's bottom axle slot
      const nailHead = new THREE.Mesh(nailHeadGeom, axleMat);
      nailHead.position.z = signZ * 0.22;

      // Painted metallic rim lip & 5-spoke detail on outer face (BSA-legal paint accent)
      const rimRing = new THREE.Mesh(rimRingGeom, rimRingMat);
      rimRing.position.z = signZ * 0.205;
      wGroup.add(rimRing);
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(spokeGeom, rimRingMat);
        spoke.position.z = signZ * 0.208;
        spoke.rotation.z = (s * Math.PI) / 3;
        wGroup.add(spoke);
      }

      wGroup.add(wheel);
      wGroup.add(rim);
      wGroup.add(axle);
      wGroup.add(nailHead);
      return wGroup;
    }

    // Rear Wheels (X = 0.875, Y = AXLE_SLOT_Y, Z = ±1.095, -2.5° negative camber: tops tilt inward)
    // In Three.js right-handed coords, +rotation.x tilts +Y toward +Z (inward for Z<0), -rotation.x tilts +Y toward -Z (inward for Z>0)
    const cantRad = (2.5 * Math.PI) / 180;
    group.add(makeWheel(0.875, AXLE_SLOT_Y, -1.095, cantRad, 0, false));
    group.add(makeWheel(0.875, AXLE_SLOT_Y, 1.095, -cantRad, 0, false));

    // Front Wheels (X = 5.250, Y = AXLE_SLOT_Y, Z = ±1.095)
    // Front-Left is RAISED (+1/16" = 0.0625") for 3-wheel rail rider
    group.add(makeWheel(5.250, AXLE_SLOT_Y, -1.095, 0, 0, true));
    // Front-Right is Dominant Steer (+1.75° toe-in into center guide rail, ~1.5" drift / 4 ft)
    const steerRad = (1.75 * Math.PI) / 180;
    group.add(makeWheel(5.250, AXLE_SLOT_Y, 1.095, 0, steerRad, false));

    return group;
  }

  /**
   * Builds the live 3D Center of Gravity indicator marker.
   */
  function createCoGMarkerGroup(initialX) {
    const group = new THREE.Group();
    group.name = 'cog-marker';

    const x = typeof initialX === 'number' ? initialX : 1.500;

    // Glowing sphere plumb bob at internal CoG height
    const sphereGeom = new THREE.SphereGeometry(0.12, 16, 16);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.6,
      roughness: 0.2
    });
    const sphere = new THREE.Mesh(sphereGeom, sphereMat);
    sphere.position.set(0, 0.28, 0);

    // Vertical indicator needle line from above deck down to track surface (Y = -0.51)
    const lineGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.75, 0),
      new THREE.Vector3(0, -0.50, 0)
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 2 });
    const line = new THREE.Line(lineGeom, lineMat);

    // Track target ring
    const ringGeom = new THREE.RingGeometry(0.15, 0.22, 24);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.position.set(0, -0.50, 0);

    group.add(sphere);
    group.add(line);
    group.add(ring);
    group.position.set(x, 0, 0);

    return group;
  }

  /**
   * Builds track ground surface and center guide rail below the wheels (Y = -0.51").
   * Since axles are at Y = 0.08" and wheel radius is 0.59", the tire bottoms rest on Y = -0.51",
   * giving 0.51" underbody clearance above the track and 0.26" clearance above the 0.25" guide rail.
   */
  function createTrackMesh() {
    const group = new THREE.Group();
    group.name = 'track';

    const TRACK_Y = -0.51; // Exact bottom of the 0.59" radius wheels mounted in Y = 0.08" bottom axle slots

    // Track surface: 14" long x 4.0" wide
    const trackGeom = new THREE.PlaneGeometry(14.0, 4.0);
    trackGeom.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.1
    });
    const track = new THREE.Mesh(trackGeom, trackMat);
    track.position.set(3.50, TRACK_Y, 0);
    track.receiveShadow = true;
    group.add(track);

    // Center Guide Rail: 14" long x 1.625" wide x 0.25" high sitting on top of the track
    const railGeom = new THREE.BoxGeometry(14.0, 0.25, 1.625);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.6,
      metalness: 0.3
    });
    const rail = new THREE.Mesh(railGeom, railMat);
    rail.position.set(3.50, TRACK_Y + 0.125, 0);
    rail.receiveShadow = true;
    group.add(rail);

    return group;
  }

  /**
   * Builds 3D dimension measurement callouts.
   */
  function createDimensionCalloutsMesh() {
    const group = new THREE.Group();
    group.name = 'dimensions';

    const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });

    function makeDimLine(p1, p2) {
      const geom = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      return new THREE.Line(geom, lineMat);
    }

    // Length callout: (0, -0.2, 1.1) to (7.0, -0.2, 1.1)
    group.add(makeDimLine(new THREE.Vector3(0, -0.1, 1.1), new THREE.Vector3(7.0, -0.1, 1.1)));
    // Width callout: (0, -0.1, -0.875) to (0, -0.1, 0.875)
    group.add(makeDimLine(new THREE.Vector3(-0.2, 0, -0.875), new THREE.Vector3(-0.2, 0, 0.875)));
    // Rear Height callout: (0, 0, -1.0) to (0, 0.5625, -1.0)
    group.add(makeDimLine(new THREE.Vector3(-0.1, 0, -1.0), new THREE.Vector3(-0.1, 0.5625, -1.0)));

    return group;
  }

  /**
   * Builds the upgraded "Apex GT-R Coupe" body mesh:
   * - True 3D sculpted sports coupe with outward-facing facet normals
   * - Lowered, rearward-shifted aero fastback:
   *     (0.00, 0.580) -> (1.60, 0.780) -> (2.80, 0.780) -> (4.40, 0.380) -> (7.00, 0.200)
   * - Tapered tumblehome greenhouse (1.75" beltline -> 1.15" roof) + 0.08" fender crown bevels
   * - Integrated rear ducktail lip spoiler, matte-carbon diffuser & twin exhausts,
   *   front chin splitter, recessed grille, swept LED headlights, side skirts & brake vents
   * - 100% buildable with basic hand tools (coping/hand saw + sandpaper + 3/8" drill + paint)
   */
  function createCoupeBodyMesh(finishKey) {
    const color = FINISH_COLORS[finishKey] || FINISH_COLORS['formula-red'];

    const yChamfer = 0.480 + ((0.3125 - 0.480) / (7.000 - 4.400)) * (5.625 - 4.400); // ~0.4011
    // 6-point cross-section ring (Zero-side-hole 3/4" rear housing, 0.90" roof, 1.20" cabin top, 5/16" nose)
    const stations = [
      { x: 0.000, yBelt: 0.6700, yTop: 0.7500, hzB: 0.875, hzBelt: 0.875, hzTop: 0.795 },
      { x: 0.400, yBelt: 0.6700, yTop: 0.7875, hzB: 0.875, hzBelt: 0.875, hzTop: 0.755 },
      { x: 1.600, yBelt: 0.6700, yTop: 0.9000, hzB: 0.875, hzBelt: 0.875, hzTop: 0.600 },
      { x: 2.800, yBelt: 0.6700, yTop: 0.9000, hzB: 0.875, hzBelt: 0.875, hzTop: 0.600 },
      { x: 4.400, yBelt: 0.4000, yTop: 0.4800, hzB: 0.875, hzBelt: 0.875, hzTop: 0.795 },
      { x: 5.625, yBelt: 0.3200, yTop: yChamfer, hzB: 0.875, hzBelt: 0.875, hzTop: 0.795 },
      { x: 7.000, yBelt: 0.2500, yTop: 0.3125, hzB: 0.500, hzBelt: 0.500, hzTop: 0.450 }
    ];

    function getRing(s) {
      return [
        [s.x, 0.000, -s.hzB],
        [s.x, s.yBelt, -s.hzBelt],
        [s.x, s.yTop, -s.hzTop],
        [s.x, s.yTop, s.hzTop],
        [s.x, s.yBelt, s.hzBelt],
        [s.x, 0.000, s.hzB]
      ];
    }

    // Build non-indexed BufferGeometry so each sculpted plane has crisp outward facet normals
    const positions = [];
    function pushTri(a, b, c) {
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
    function pushQuad(a, b, c, d) {
      pushTri(a, b, c);
      pushTri(a, c, d);
    }

    const rings = stations.map(getRing);
    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = rings[i];
      const r1 = rings[i + 1];
      for (let k = 0; k < 6; k++) {
        const kn = (k + 1) % 6;
        // Verified outward CCW winding for all 6 sides around the cross-section
        pushQuad(r0[k], r0[kn], r1[kn], r1[k]);
      }
    }

    // Rear cap (-X outward normal)
    const rRear = rings[0];
    for (let k = 1; k < 5; k++) {
      pushTri(rRear[0], rRear[k + 1], rRear[k]);
    }

    // Front nose cap (+X outward normal)
    const rFront = rings[rings.length - 1];
    for (let k = 1; k < 5; k++) {
      pushTri(rFront[0], rFront[k], rFront[k + 1]);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.24,
      metalness: 0.28,
      flatShading: false
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = 'car-body';
    mesh.userData = { design: 'coupe' };
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Show-car visual accents & aero trim (gloss canopy, ducktail, diffuser, splitter, livery)
    const accentGroup = new THREE.Group();
    accentGroup.name = 'coupe-accents';

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0b192c,
      roughness: 0.08,
      metalness: 0.92
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.62,
      metalness: 0.25
    });

    const trimSilverMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.25,
      metalness: 0.78
    });

    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.25
    });

    // Helper: quad flush on an arbitrary 3D surface, offset slightly along outward normal
    function makeSurfaceQuad(p0, p1, p2, p3, matRef, offsetN) {
      const v0 = new THREE.Vector3(...p0);
      const v1 = new THREE.Vector3(...p1);
      const v2 = new THREE.Vector3(...p2);
      const v3 = new THREE.Vector3(...p3);
      const e1 = new THREE.Vector3().subVectors(v1, v0);
      const e2 = new THREE.Vector3().subVectors(v2, v0);
      const n = new THREE.Vector3().crossVectors(e1, e2).normalize().multiplyScalar(offsetN || 0.008);
      v0.add(n); v1.add(n); v2.add(n); v3.add(n);
      const g = new THREE.BufferGeometry();
      const verts = new Float32Array([
        v0.x, v0.y, v0.z,  v1.x, v1.y, v1.z,  v2.x, v2.y, v2.z,
        v0.x, v0.y, v0.z,  v2.x, v2.y, v2.z,  v3.x, v3.y, v3.z
      ]);
      g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      g.computeVertexNormals();
      return new THREE.Mesh(g, matRef);
    }

    // Helper: interpolate coupe top surface at any X
    function sampleTop(x) {
      for (let i = 0; i < stations.length - 1; i++) {
        const a = stations[i], b = stations[i + 1];
        if (x >= a.x - 1e-6 && x <= b.x + 1e-6) {
          const t = (x - a.x) / (b.x - a.x);
          return {
            yTop: a.yTop + (b.yTop - a.yTop) * t,
            yBelt: a.yBelt + (b.yBelt - a.yBelt) * t,
            hzTop: a.hzTop + (b.hzTop - a.hzTop) * t,
            hzBelt: a.hzBelt + (b.hzBelt - a.hzBelt) * t
          };
        }
      }
      const last = stations[stations.length - 1];
      return { yTop: last.yTop, yBelt: last.yBelt, hzTop: last.hzTop, hzBelt: last.hzBelt };
    }

    function addTopQuad(x1, z1L, z1R, x2, z2L, z2R, matRef, offsetN) {
      const s1 = sampleTop(x1), s2 = sampleTop(x2);
      // Outward normal is +Y: (x1, z1L) -> (x1, z1R) -> (x2, z2R) -> (x2, z2L)
      accentGroup.add(makeSurfaceQuad(
        [x1, s1.yTop, z1L],
        [x1, s1.yTop, z1R],
        [x2, s2.yTop, z2R],
        [x2, s2.yTop, z2L],
        matRef,
        offsetN || 0.008
      ));
    }

    // 1. Deep-Tinted Gloss Front Windshield (tapers with tumblehome from roof to cowl)
    addTopQuad(2.86, -0.50, 0.50, 4.30, -0.68, 0.68, glassMat, 0.010);
    // Silver windshield trim strips (A-pillar accent borders)
    addTopQuad(2.84, -0.54, -0.50, 4.32, -0.72, -0.68, trimSilverMat, 0.011);
    addTopQuad(2.84, 0.50, 0.54, 4.32, 0.68, 0.72, trimSilverMat, 0.011);

    // 2. Fastback Rear Window Glass (tapered louver-ready coupe backlight)
    addTopQuad(0.46, -0.62, 0.62, 1.54, -0.50, 0.50, glassMat, 0.010);
    addTopQuad(0.45, -0.66, -0.62, 1.55, -0.54, -0.50, trimSilverMat, 0.011);
    addTopQuad(0.45, 0.62, 0.66, 1.55, 0.50, 0.54, trimSilverMat, 0.011);

    // 3. Flush Sloped Tumblehome Side Windows (lying on the 43° angled upper-cabin bevels!)
    // Left side (-Z) and Right side (+Z)
    function addSideWindow(sideSign) {
      // Sample 4 points on the bevel between beltline (t=0.14) and roof (t=0.88)
      function bevelPt(x, frac) {
        const s = sampleTop(x);
        const y = s.yBelt + (s.yTop - s.yBelt) * frac;
        const hz = s.hzBelt + (s.hzTop - s.hzBelt) * frac;
        return [x, y, sideSign * hz];
      }
      // Main cabin glass split cleanly at X=2.80 so each pane lies 100% flush on its flat bevel plane
      const q1BL = bevelPt(1.62, 0.16);
      const q1TL = bevelPt(1.66, 0.86);
      const q1TR = bevelPt(2.78, 0.86);
      const q1BR = bevelPt(2.78, 0.16);

      // Front A-pillar quarter glass (X = 2.80..3.48) on the windshield-side bevel plane
      const q2BL = bevelPt(2.81, 0.16);
      const q2TL = bevelPt(2.81, 0.84);
      const q2TR = bevelPt(3.48, 0.22);
      const q2BR = bevelPt(3.48, 0.16);

      // Rear C-pillar quarter glass (X = 1.18..1.58) on the fastback-side bevel plane
      const q0BL = bevelPt(1.18, 0.16);
      const q0TL = bevelPt(1.58, 0.84);
      const q0TR = bevelPt(1.58, 0.16);

      if (sideSign < 0) {
        accentGroup.add(makeSurfaceQuad(q1BL, q1TL, q1TR, q1BR, glassMat, 0.010));
        accentGroup.add(makeSurfaceQuad(q2BL, q2TL, q2TR, q2BR, glassMat, 0.010));
        accentGroup.add(makeSurfaceQuad(q0BL, q0TL, q0TL, q0TR, glassMat, 0.010));
      } else {
        accentGroup.add(makeSurfaceQuad(q1BL, q1BR, q1TR, q1TL, glassMat, 0.010));
        accentGroup.add(makeSurfaceQuad(q2BL, q2BR, q2TR, q2TL, glassMat, 0.010));
        accentGroup.add(makeSurfaceQuad(q0BL, q0TR, q0TL, q0TL, glassMat, 0.010));
      }

      // Gloss silver upper window belt trim (flush along both cabin & windshield segments)
      const t10 = bevelPt(1.60, 0.10), t11 = bevelPt(1.60, 0.16), t12 = bevelPt(2.80, 0.16), t13 = bevelPt(2.80, 0.10);
      const t20 = bevelPt(2.80, 0.10), t21 = bevelPt(2.80, 0.16), t22 = bevelPt(3.52, 0.16), t23 = bevelPt(3.52, 0.10);
      if (sideSign < 0) {
        accentGroup.add(makeSurfaceQuad(t10, t11, t12, t13, trimSilverMat, 0.012));
        accentGroup.add(makeSurfaceQuad(t20, t21, t22, t23, trimSilverMat, 0.012));
      } else {
        accentGroup.add(makeSurfaceQuad(t10, t13, t12, t11, trimSilverMat, 0.012));
        accentGroup.add(makeSurfaceQuad(t20, t23, t22, t21, trimSilverMat, 0.012));
      }

      // B-pillar divider bar (body-tinted black vertical strut)
      const b0 = bevelPt(2.14, 0.16);
      const b1 = bevelPt(2.18, 0.86);
      const b2 = bevelPt(2.26, 0.86);
      const b3 = bevelPt(2.22, 0.16);
      if (sideSign < 0) {
        accentGroup.add(makeSurfaceQuad(b0, b1, b2, b3, carbonMat, 0.014));
      } else {
        accentGroup.add(makeSurfaceQuad(b0, b3, b2, b1, carbonMat, 0.014));
      }
    }
    addSideWindow(-1);
    addSideWindow(1);

    // 4. Integrated Rear GT Ducktail Lip Spoiler (hand-cut pine/balsa lip, height 0.70" < 0.78" roof -> 0 drag penalty)
    const spoilerMat = mat; // Shares main body material so Paint Finish selector updates it automatically!
    const spShape = new THREE.Shape();
    spShape.moveTo(0.00, 0.748);
    spShape.lineTo(0.36, 0.790);
    spShape.lineTo(0.14, 0.850);
    spShape.lineTo(-0.04, 0.862);
    spShape.lineTo(-0.02, 0.750);
    spShape.closePath();
    const spGeom = new THREE.ExtrudeGeometry(spShape, {
      depth: 1.56,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    spGeom.translate(0, 0, -0.78);
    const spoilerMesh = new THREE.Mesh(spGeom, spoilerMat);
    spoilerMesh.castShadow = true;
    spoilerMesh.receiveShadow = true;
    accentGroup.add(spoilerMesh);

    // Matte-carbon gurney flap strip on spoiler trailing edge
    const gurney = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 1.58), carbonMat);
    gurney.position.set(-0.035, 0.867, 0);
    accentGroup.add(gurney);

    // 5. Rear Fascia: Full-Width GT Taillight Bar, Matte-Carbon Diffuser & Twin Exhausts
    const tailBarBg = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.095, 1.56), carbonMat);
    tailBarBg.position.set(-0.008, 0.415, 0);
    accentGroup.add(tailBarBg);

    const tailLedMat = new THREE.MeshStandardMaterial({
      color: 0xff1e27,
      emissive: 0xe11d48,
      emissiveIntensity: 0.75,
      roughness: 0.15
    });
    const tailLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 1.48), tailLedMat);
    tailLedStrip.position.set(-0.010, 0.415, 0);
    accentGroup.add(tailLedStrip);

    // Rear matte-carbon diffuser + 4 vertical aero strakes
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 1.58), carbonMat);
    diffuser.position.set(-0.012, 0.115, 0);
    accentGroup.add(diffuser);
    for (const fz of [-0.52, -0.18, 0.18, 0.52]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.17, 0.022), carbonMat);
      fin.position.set(-0.032, 0.105, fz);
      accentGroup.add(fin);
    }

    // Twin chrome-tipped exhaust outlets
    const exhaustGeom = new THREE.CylinderGeometry(0.052, 0.052, 0.05, 16);
    exhaustGeom.rotateZ(Math.PI / 2);
    for (const ez of [-0.36, 0.36]) {
      const ex = new THREE.Mesh(exhaustGeom, trimSilverMat);
      ex.position.set(-0.030, 0.105, ez);
      accentGroup.add(ex);
      const exInner = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.055, 12).rotateZ(Math.PI / 2), carbonMat);
      exInner.position.set(-0.033, 0.105, ez);
      accentGroup.add(exInner);
    }

    // 6. Aggressive Front Chin Splitter, Recessed Grille & Swept LED Headlights
    // Front chin splitter (keeps 1.00" flat sensor nose intact)
    const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.99), carbonMat);
    frontSplitter.position.set(7.002, 0.024, 0);
    accentGroup.add(frontSplitter);

    // Angled chin splitter wings along the 15.3° nose chamfers
    const chLen = Math.hypot(7.000 - 5.625, 0.875 - 0.500);
    const chAngle = Math.atan2(0.875 - 0.500, 7.000 - 5.625);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(chLen, 0.045, 0.04), carbonMat);
      wing.position.set((5.625 + 7.000) / 2, 0.024, side * ((0.875 + 0.500) / 2 + 0.008));
      wing.rotation.y = side * chAngle;
      accentGroup.add(wing);
    }

    // Recessed-look matte-black front grille intake
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.075, 0.72), carbonMat);
    grille.position.set(7.005, 0.098, 0);
    accentGroup.add(grille);

    // Swept-back LED blade headlights on the front hood/chamfer shoulders
    const drlMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.85,
      roughness: 0.1
    });
    for (const side of [-1, 1]) {
      const zIn1 = side * 0.42, zOut1 = side * 0.68;
      const zIn2 = side * 0.25, zOut2 = side * 0.41;
      const z1L = Math.min(zIn1, zOut1), z1R = Math.max(zIn1, zOut1);
      const z2L = Math.min(zIn2, zOut2), z2R = Math.max(zIn2, zOut2);
      addTopQuad(5.85, z1L, z1R, 6.86, z2L, z2R, carbonMat, 0.009);
      // Crisp glowing DRL strip inside headlight housing
      const d1L = Math.min(side * 0.47, side * 0.61), d1R = Math.max(side * 0.47, side * 0.61);
      const d2L = Math.min(side * 0.28, side * 0.37), d2R = Math.max(side * 0.28, side * 0.37);
      addTopQuad(5.96, d1L, d1R, 6.82, d2L, d2R, drlMat, 0.013);
    }

    // 7. Side Rocker Skirts & Angled Brake-Duct Side Air Intakes
    for (const side of [-1, 1]) {
      // Lower rocker side skirt tying front & rear wheels together
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.90, 0.075, 0.028), carbonMat);
      skirt.position.set(3.06, 0.042, side * 0.882);
      accentGroup.add(skirt);

      // Angled side air-intake vent ahead of rear wheels
      const ventShape = new THREE.Shape();
      ventShape.moveTo(1.62, 0.13);
      ventShape.lineTo(2.38, 0.17);
      ventShape.lineTo(2.20, 0.40);
      ventShape.lineTo(1.62, 0.36);
      ventShape.closePath();
      const ventGeom = new THREE.ShapeGeometry(ventShape);
      const ventMat = carbonMat.clone();
      ventMat.side = THREE.DoubleSide;
      const ventMesh = new THREE.Mesh(ventGeom, ventMat);
      ventMesh.position.z = side * 0.882;
      accentGroup.add(ventMesh);

      // Subtle silver vent strake accent
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.020, 0.014), trimSilverMat);
      strake.position.set(1.94, 0.265, side * 0.886);
      strake.rotation.z = 0.06;
      accentGroup.add(strake);
    }

    // 8. Refined Dual Tapered Racing Stripes with Silver Pinstripes + Hood Aero Vent
    // Hood matte-carbon extractor vent (X = 4.70..5.45)
    addTopQuad(4.72, -0.26, 0.26, 5.42, -0.20, 0.20, carbonMat, 0.009);

    for (const side of [-1, 1]) {
      // Hood tapered stripe (X = 5.55..6.95)
      const h1L = Math.min(side * 0.06, side * 0.16), h1R = Math.max(side * 0.06, side * 0.16);
      const h2L = Math.min(side * 0.04, side * 0.12), h2R = Math.max(side * 0.04, side * 0.12);
      addTopQuad(5.52, h1L, h1R, 6.96, h2L, h2R, stripeMat, 0.009);
      // Outer silver pinstripe on hood
      const p1L = Math.min(side * 0.175, side * 0.195), p1R = Math.max(side * 0.175, side * 0.195);
      const p2L = Math.min(side * 0.135, side * 0.155), p2R = Math.max(side * 0.135, side * 0.155);
      addTopQuad(5.52, p1L, p1R, 6.96, p2L, p2R, trimSilverMat, 0.009);

      // Roof dual stripes (X = 1.62..2.78)
      const rL = Math.min(side * 0.06, side * 0.16), rR = Math.max(side * 0.06, side * 0.16);
      addTopQuad(1.62, rL, rR, 2.78, rL, rR, stripeMat, 0.009);
      const rpL = Math.min(side * 0.175, side * 0.195), rpR = Math.max(side * 0.175, side * 0.195);
      addTopQuad(1.62, rpL, rpR, 2.78, rpL, rpR, trimSilverMat, 0.009);
    }

    mesh.add(accentGroup);
    return mesh;
  }

  /**
   * Builds the exploded waste wood pieces matching the upgraded Apex GT-R Coupe cuts:
   * 4 upper profile cuts + 2 front nose chamfers + 2 upper-cabin tumblehome bevel strips.
   */
  function createCoupeExplodedWasteMeshes() {
    const group = new THREE.Group();
    group.name = 'exploded-cuts';

    const wasteMat = new THREE.MeshStandardMaterial({
      color: 0xd4a373,
      roughness: 0.75,
      transparent: true,
      opacity: 0.26,
      depthWrite: false
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.75
    });

    function buildPrism(verts, idx, dir) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, wasteMat.clone());
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat));
      m.userData = { direction: dir };
      return m;
    }

    function buildSideQuadWaste(x1, y1, x2, y2, dir) {
      const verts = [
        x1, y1, -0.875,  x1, y1, 0.875,  x2, y2, -0.875,  x2, y2, 0.875,
        x1, 1.25, -0.875, x1, 1.25, 0.875, x2, 1.25, -0.875, x2, 1.25, 0.875
      ];
      const idx = [
        0, 2, 3,  0, 3, 1,
        4, 5, 7,  4, 7, 6,
        0, 1, 5,  0, 5, 4,
        2, 6, 7,  2, 7, 3,
        0, 4, 6,  0, 6, 2,
        1, 3, 7,  1, 7, 5
      ];
      return buildPrism(verts, idx, dir);
    }

    // 1. Rear fastback waste (X=0..1.60, Y=0.750->0.900 to 1.25)
    group.add(buildSideQuadWaste(0.00, 0.750, 1.60, 0.900, new THREE.Vector3(-0.4, 1.3, 0)));
    // 2. Roof top trim waste (X=1.60..2.80, Y=0.900 to 1.25)
    group.add(buildSideQuadWaste(1.60, 0.900, 2.80, 0.900, new THREE.Vector3(0.0, 1.5, 0)));
    // 3. Windshield waste (X=2.80..4.40, Y=0.900->0.480 to 1.25)
    group.add(buildSideQuadWaste(2.80, 0.900, 4.40, 0.480, new THREE.Vector3(0.35, 1.55, 0)));
    // 4. Hood waste (X=4.40..7.00, Y=0.480->0.3125 to 1.25)
    group.add(buildSideQuadWaste(4.40, 0.480, 7.00, 0.3125, new THREE.Vector3(0.6, 1.6, 0)));

    // 5. Left & Right upper-cabin tumblehome bevel waste strips (X=1.60..2.80, Y=0.670..0.900, Z=±0.600..±0.875)
    group.add(buildPrism([
      1.60, 0.670, -0.875,  1.60, 0.900, -0.875,  1.60, 0.900, -0.600,
      2.80, 0.670, -0.875,  2.80, 0.900, -0.875,  2.80, 0.900, -0.600
    ], [0,2,1, 3,4,5, 0,1,4, 0,4,3, 1,2,5, 1,5,4, 2,0,3, 2,3,5], new THREE.Vector3(0.0, 0.65, -1.15)));

    group.add(buildPrism([
      1.60, 0.670, 0.875,  1.60, 0.900, 0.875,  1.60, 0.900, 0.600,
      2.80, 0.670, 0.875,  2.80, 0.900, 0.875,  2.80, 0.900, 0.600
    ], [0,1,2, 3,5,4, 0,3,4, 0,4,1, 1,4,5, 1,5,2, 2,5,3, 2,3,0], new THREE.Vector3(0.0, 0.65, 1.15)));

    // 6. Left & Right front nose corner chamfer prisms (X=5.625..7.00)
    const yChamfer = 0.480 + ((0.3125 - 0.480) / (7.000 - 4.400)) * (5.625 - 4.400);
    group.add(buildPrism([
      5.625, 0, -0.875,  7.000, 0, -0.875,  7.000, 0, -0.500,
      5.625, yChamfer, -0.875,  7.000, 0.3125, -0.875,  7.000, 0.3125, -0.500
    ], [0,2,1, 3,4,5, 0,1,4, 0,4,3, 1,2,5, 1,5,4, 2,0,3, 2,3,5], new THREE.Vector3(0.45, 0.15, -1.25)));

    group.add(buildPrism([
      5.625, 0, 0.875,  7.000, 0, 0.875,  7.000, 0, 0.500,
      5.625, yChamfer, 0.875,  7.000, 0.3125, 0.875,  7.000, 0.3125, 0.500
    ], [0,1,2, 3,5,4, 0,3,4, 0,4,1, 1,4,5, 1,5,2, 2,5,3, 2,3,0], new THREE.Vector3(0.45, 0.15, 1.25)));

    return group;
  }

  /**
   * Builds the v3 "Valkyrie GP Roadster" body mesh (Speed 9.3 / Looks 9.7):
   * - Lowered 0.82" integral rear wing (tapered 1.75" -> 1.25" above Y=0.58") w/ 1-cut ~39° diagonal: (0.00, 0.82) -> (0.35, 0.82) -> (0.65, 0.58)
   * - Lowered 0.82" sweeping engine / headrest arch w/ Dremel shoulder taper (1.75" beltline -> 1.05" top):
   *   (0.95, 0.58) -> (1.75, 0.74) -> peak (2.45, 0.82) -> (3.05, 0.77) -> (3.45, 0.68)
   * - Easy straight-through open cockpit step w/ 26° sloped aero cowl: (3.45, 0.44) -> (4.40, 0.44) -> (4.70, 0.58)
   * - Sleek 9.3° tapered F1 nose: (4.70, 0.58) -> (7.00, 0.20) w/ 15.3° miter-saw chamfers & 1.00" flat sensor tip
   */
  function createRoadsterBodyMesh(finishKey) {
    const color = FINISH_COLORS[finishKey] || FINISH_COLORS['electric-blue'];

    const yNoseChamfer = 0.625 + ((0.3125 - 0.625) / (7.000 - 4.700)) * (5.625 - 4.700); // ~0.4993

    // Lower base body up to Y=3/4" (0.750") beltline + solid 1/2" cockpit floor + 23° cowl + 5/16" nose
    const shape = new THREE.Shape();
    shape.moveTo(0.000, 0.000);
    shape.lineTo(5.625, 0.000);
    shape.lineTo(5.625, yNoseChamfer);
    shape.lineTo(4.700, 0.625);
    shape.lineTo(4.400, 0.500); // Gentle ~23° sloped front cockpit cowl ramp
    shape.lineTo(3.450, 0.500); // Rock-solid 1/2" thick open cockpit floor
    shape.lineTo(3.450, 0.750); // Beltline step under tapered arch
    shape.lineTo(0.000, 0.750); // Flat 3/4" rear housing top (1/4" solid roof over 1/2" vertical holes!)
    shape.closePath();

    const bevel = 0.030;
    const bodyGeom = new THREE.ExtrudeGeometry(shape, {
      depth: 1.750 - 2 * bevel,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: 0.025,
      bevelSegments: 2
    });
    bodyGeom.translate(0, 0, -(1.750 - 2 * bevel) / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.22,
      metalness: 0.30,
      flatShading: false
    });

    const mesh = new THREE.Mesh(bodyGeom, mat);
    mesh.name = 'car-body';
    mesh.userData = { design: 'roadster' };
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    function pushTri(arr, a, b, c) {
      arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
    function pushQuad(arr, a, b, c, d) {
      pushTri(arr, a, b, c);
      pushTri(arr, a, c, d);
    }

    // Beefier Dremel-tapered rear wing (X = 0.00 -> 0.45 -> 0.75, Y = 0.75 -> 0.92)
    // Width tapers from 1.75" (±0.875") at beltline Y=3/4" down to 1.30" (±0.650") at Y=0.92" top
    const wingPts = [
      { x: 0.000, y: 0.920, hzTop: 0.650 },
      { x: 0.450, y: 0.920, hzTop: 0.650 },
      { x: 0.750, y: 0.750, hzTop: 0.875 }
    ];
    const wingPos = [];
    const wingRings = wingPts.map(p => [
      [p.x, 0.745, -0.875],
      [p.x, p.y, -p.hzTop],
      [p.x, p.y, p.hzTop],
      [p.x, 0.745, 0.875]
    ]);
    for (let i = 0; i < wingRings.length - 1; i++) {
      const r0 = wingRings[i], r1 = wingRings[i + 1];
      pushQuad(wingPos, r0[0], r0[1], r1[1], r1[0]);
      pushQuad(wingPos, r0[1], r0[2], r1[2], r1[1]);
      pushQuad(wingPos, r0[2], r0[3], r1[3], r1[2]);
    }
    const wRear = wingRings[0];
    pushQuad(wingPos, wRear[0], wRear[3], wRear[2], wRear[1]);
    const wingGeom = new THREE.BufferGeometry();
    wingGeom.setAttribute('position', new THREE.Float32BufferAttribute(wingPos, 3));
    wingGeom.computeVertexNormals();
    const wingMesh = new THREE.Mesh(wingGeom, mat);
    wingMesh.castShadow = true;
    wingMesh.receiveShadow = true;
    mesh.add(wingMesh);

    // Dremel-tapered sweeping engine/headrest arch (X = 0.95 -> 3.45, Y = 0.75 -> 0.94 peak)
    // Width tapers from 1.75" (±0.875") at beltline Y=3/4" down to 1.15" (±0.575") at Y=0.94" peak
    const archPts = [
      { x: 0.950, y: 0.7500 },
      { x: 1.350, y: 0.8100 },
      { x: 1.750, y: 0.8600 },
      { x: 2.100, y: 0.9100 },
      { x: 2.450, y: 0.9400 },
      { x: 2.750, y: 0.9200 },
      { x: 3.050, y: 0.8800 },
      { x: 3.450, y: 0.7800 }
    ];
    const archPos = [];
    const archRings = archPts.map(p => {
      const frac = (p.y - 0.7500) / (0.9400 - 0.7500);
      const hzTop = 0.875 - frac * (0.875 - 0.575);
      return [
        [p.x, 0.745, -0.875],
        [p.x, p.y, -hzTop],
        [p.x, p.y, hzTop],
        [p.x, 0.745, 0.875]
      ];
    });
    for (let i = 0; i < archRings.length - 1; i++) {
      const r0 = archRings[i], r1 = archRings[i + 1];
      pushQuad(archPos, r0[0], r0[1], r1[1], r1[0]);
      pushQuad(archPos, r0[1], r0[2], r1[2], r1[1]);
      pushQuad(archPos, r0[2], r0[3], r1[3], r1[2]);
    }
    const rLast = archRings[archRings.length - 1];
    pushQuad(archPos, rLast[0], rLast[1], rLast[2], rLast[3]);
    const archGeom = new THREE.BufferGeometry();
    archGeom.setAttribute('position', new THREE.Float32BufferAttribute(archPos, 3));
    archGeom.computeVertexNormals();
    const archMesh = new THREE.Mesh(archGeom, mat);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    mesh.add(archMesh);

    // Front 15.3° chamfered F1 nose section (X = 5.625" -> 7.000", 5/16" strong tip)
    const noseStations = [
      { x: 5.625, yBelt: yNoseChamfer - 0.05, yTop: yNoseChamfer, hzB: 0.875, hzBelt: 0.875, hzTop: 0.840 },
      { x: 7.000, yBelt: 0.250, yTop: 0.3125, hzB: 0.500, hzBelt: 0.500, hzTop: 0.470 }
    ];
    const nosePositions = [];
    const nRings = noseStations.map(s => [
      [s.x, 0.000, -s.hzB],
      [s.x, s.yBelt, -s.hzBelt],
      [s.x, s.yTop, -s.hzTop],
      [s.x, s.yTop, s.hzTop],
      [s.x, s.yBelt, s.hzBelt],
      [s.x, 0.000, s.hzB]
    ]);
    for (let k = 0; k < 6; k++) {
      const kn = (k + 1) % 6;
      pushQuad(nosePositions, nRings[0][k], nRings[0][kn], nRings[1][kn], nRings[1][k]);
    }
    for (let k = 1; k < 5; k++) {
      pushTri(nosePositions, nRings[1][0], nRings[1][k], nRings[1][k + 1]);
    }
    const noseGeom = new THREE.BufferGeometry();
    noseGeom.setAttribute('position', new THREE.Float32BufferAttribute(nosePositions, 3));
    noseGeom.computeVertexNormals();
    const noseMesh = new THREE.Mesh(noseGeom, mat);
    noseMesh.castShadow = true;
    noseMesh.receiveShadow = true;
    mesh.add(noseMesh);

    // Show-car Indy/F1 Roadster visual accents
    const accentGroup = new THREE.Group();
    accentGroup.name = 'roadster-accents';

    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x161b22,
      roughness: 0.55,
      metalness: 0.28
    });
    const seatMat = new THREE.MeshStandardMaterial({
      color: 0x262c36,
      roughness: 0.78,
      metalness: 0.1
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.90
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0b192c,
      roughness: 0.08,
      metalness: 0.92,
      transparent: true,
      opacity: 0.85
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.22
    });
    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.78
    });

    function makeSurfaceQuad(p0, p1, p2, p3, matRef, offsetN) {
      const v0 = new THREE.Vector3(...p0);
      const v1 = new THREE.Vector3(...p1);
      const v2 = new THREE.Vector3(...p2);
      const v3 = new THREE.Vector3(...p3);
      const e1 = new THREE.Vector3().subVectors(v1, v0);
      const e2 = new THREE.Vector3().subVectors(v2, v0);
      const n = new THREE.Vector3().crossVectors(e1, e2).normalize().multiplyScalar(offsetN || 0.009);
      v0.add(n); v1.add(n); v2.add(n); v3.add(n);
      const g = new THREE.BufferGeometry();
      const verts = new Float32Array([
        v0.x, v0.y, v0.z,  v1.x, v1.y, v1.z,  v2.x, v2.y, v2.z,
        v0.x, v0.y, v0.z,  v2.x, v2.y, v2.z,  v3.x, v3.y, v3.z
      ]);
      g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      g.computeVertexNormals();
      return new THREE.Mesh(g, matRef);
    }

    function sampleNoseY(x) {
      return 0.625 + ((0.3125 - 0.625) / (7.000 - 4.700)) * (x - 4.700);
    }

    function addNoseTopQuad(x1, z1L, z1R, x2, z2L, z2R, matRef, offsetN) {
      accentGroup.add(makeSurfaceQuad(
        [x1, sampleNoseY(x1), z1L], [x1, sampleNoseY(x1), z1R],
        [x2, sampleNoseY(x2), z2R], [x2, sampleNoseY(x2), z2L],
        matRef, offsetN || 0.028
      ));
    }

    // 1. Open Driver Cockpit Step Interior (X = 3.45" -> 4.40", rock-solid 1/2" floor)
    const cockpitPad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.022, 1.48), carbonMat);
    cockpitPad.position.set(3.925, 0.522, 0);
    accentGroup.add(cockpitPad);

    for (const side of [-1, 1]) {
      const coaming = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.070, 0.14), carbonMat);
      coaming.position.set(3.925, 0.560, side * 0.78);
      accentGroup.add(coaming);
    }

    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 0.60), seatMat);
    seatBack.position.set(3.55, 0.62, 0);
    seatBack.rotation.z = 0.22;
    accentGroup.add(seatBack);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.40), goldAccentMat);
    headrest.position.set(3.49, 0.70, 0);
    accentGroup.add(headrest);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.44), carbonMat);
    torso.position.set(3.73, 0.595, 0);
    accentGroup.add(torso);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), stripeMat);
    helmet.position.set(3.76, 0.75, 0);
    accentGroup.add(helmet);

    const helmetStripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.30, 0.052), goldAccentMat);
    helmetStripe.position.set(3.76, 0.75, 0);
    accentGroup.add(helmetStripe);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.150, 0.150, 0.080, 18, 1, true, -Math.PI * 0.35, Math.PI * 0.70), glassMat);
    visor.rotation.y = Math.PI / 2;
    visor.position.set(3.76, 0.76, 0);
    accentGroup.add(visor);

    const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 12).rotateZ(Math.PI / 2), carbonMat);
    steerCol.position.set(4.32, 0.590, 0);
    steerCol.rotation.z = -0.18;
    accentGroup.add(steerCol);

    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.090, 0.016, 10, 20), carbonMat);
    steerWheel.rotation.y = Math.PI / 2;
    steerWheel.rotation.z = -0.18;
    steerWheel.position.set(4.19, 0.618, 0);
    accentGroup.add(steerWheel);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.020, 1.06), glassMat);
    screen.position.set(4.60, 0.680, 0);
    screen.rotation.z = -0.40;
    accentGroup.add(screen);

    const screenTrim = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 1.08), chromeMat);
    screenTrim.position.set(4.48, 0.730, 0);
    accentGroup.add(screenTrim);

    // 2. Tapered 0.92" Rear Spoiler Wing Trim (1.30" carbon gurney flap)
    const gurney = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.026, 1.32), carbonMat);
    gurney.position.set(0.01, 0.932, 0);
    accentGroup.add(gurney);

    for (const side of [-1, 1]) {
      const endTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.02), carbonMat);
      endTrim.position.set(0.22, 0.84, side * 0.685);
      endTrim.rotation.x = side * 0.78;
      accentGroup.add(endTrim);
    }

    // 3. Rear Fascia: Full-Width GT/F1 LED Taillight Bar, 4-Strake Diffuser & Twin Exhausts
    const tailBarBg = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.095, 1.56), carbonMat);
    tailBarBg.position.set(-0.028, 0.46, 0);
    accentGroup.add(tailBarBg);

    const tailLedMat = new THREE.MeshStandardMaterial({
      color: 0xff1e27,
      emissive: 0xe11d48,
      emissiveIntensity: 0.80,
      roughness: 0.15
    });
    const tailLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.044, 1.48), tailLedMat);
    tailLedStrip.position.set(-0.030, 0.46, 0);
    accentGroup.add(tailLedStrip);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 1.58), carbonMat);
    diffuser.position.set(-0.030, 0.12, 0);
    accentGroup.add(diffuser);
    for (const fz of [-0.52, -0.18, 0.18, 0.52]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.17, 0.022), carbonMat);
      fin.position.set(-0.048, 0.11, fz);
      accentGroup.add(fin);
    }
    const exhaustGeom = new THREE.CylinderGeometry(0.052, 0.052, 0.05, 16).rotateZ(Math.PI / 2);
    for (const ez of [-0.36, 0.36]) {
      const ex = new THREE.Mesh(exhaustGeom, chromeMat);
      ex.position.set(-0.048, 0.11, ez);
      accentGroup.add(ex);
    }

    // 4. Front Chin Splitter (preserving 1.00" flat sensor nose), Recessed Grille & Swept LED Headlights
    const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.99), carbonMat);
    frontSplitter.position.set(7.002, 0.024, 0);
    accentGroup.add(frontSplitter);

    const chLen = Math.hypot(7.000 - 5.625, 0.875 - 0.500);
    const chAngle = Math.atan2(0.875 - 0.500, 7.000 - 5.625);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(chLen, 0.045, 0.04), carbonMat);
      wing.position.set((5.625 + 7.000) / 2, 0.024, side * ((0.875 + 0.500) / 2 + 0.008));
      wing.rotation.y = side * chAngle;
      accentGroup.add(wing);
    }

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.075, 0.72), carbonMat);
    grille.position.set(7.005, 0.098, 0);
    accentGroup.add(grille);

    const drlMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.88,
      roughness: 0.1
    });
    for (const side of [-1, 1]) {
      const z1L = Math.min(side * 0.42, side * 0.68), z1R = Math.max(side * 0.42, side * 0.68);
      const z2L = Math.min(side * 0.25, side * 0.41), z2R = Math.max(side * 0.25, side * 0.41);
      addNoseTopQuad(5.85, z1L, z1R, 6.86, z2L, z2R, carbonMat, 0.010);
      const d1L = Math.min(side * 0.47, side * 0.61), d1R = Math.max(side * 0.47, side * 0.61);
      const d2L = Math.min(side * 0.28, side * 0.37), d2R = Math.max(side * 0.28, side * 0.37);
      addNoseTopQuad(5.96, d1L, d1R, 6.82, d2L, d2R, drlMat, 0.014);
    }

    // 5. Indy/F1 Sidepods, Lower Rocker Skirts & Gold Aero Strakes
    for (const side of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.10, 0.075, 0.028), carbonMat);
      skirt.position.set(3.10, 0.042, side * 0.884);
      accentGroup.add(skirt);

      const ventShape = new THREE.Shape();
      ventShape.moveTo(1.55, 0.14);
      ventShape.lineTo(2.75, 0.18);
      ventShape.lineTo(2.55, 0.44);
      ventShape.lineTo(1.55, 0.38);
      ventShape.closePath();
      const ventMat = carbonMat.clone();
      ventMat.side = THREE.DoubleSide;
      const ventMesh = new THREE.Mesh(new THREE.ShapeGeometry(ventShape), ventMat);
      ventMesh.position.z = side * 0.884;
      accentGroup.add(ventMesh);

      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.026, 0.016), goldAccentMat);
      strake.position.set(2.12, 0.29, side * 0.888);
      strake.rotation.z = 0.05;
      accentGroup.add(strake);
    }

    // 6. GP Racing Center Stripe w/ Gold Pinstripes + Classic Number Roundel on Nose Cowl
    addNoseTopQuad(4.76, -0.14, 0.14, 6.95, -0.10, 0.10, stripeMat, 0.028);
    for (const side of [-1, 1]) {
      const p1L = Math.min(side * 0.16, side * 0.185), p1R = Math.max(side * 0.16, side * 0.185);
      const p2L = Math.min(side * 0.12, side * 0.145), p2R = Math.max(side * 0.12, side * 0.145);
      addNoseTopQuad(4.76, p1L, p1R, 6.95, p2L, p2R, goldAccentMat, 0.028);
    }

    const hoodSlope = Math.atan2(0.200 - 0.580, 7.000 - 4.700);
    const roundelY = sampleNoseY(5.38);
    const roundelOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.014, 24), stripeMat);
    roundelOuter.position.set(5.38, roundelY + 0.032, 0);
    roundelOuter.rotation.z = hoodSlope;
    accentGroup.add(roundelOuter);

    const numBar = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.016, 0.060), carbonMat);
    numBar.position.set(5.38, roundelY + 0.035, 0);
    numBar.rotation.z = hoodSlope;
    accentGroup.add(numBar);

    mesh.add(accentGroup);
    return mesh;
  }

  /**
   * Builds the exploded waste wood pieces matching the upgraded 0.90" Valkyrie GP Roadster cuts.
   */
  function createRoadsterExplodedWasteMeshes() {
    const group = new THREE.Group();
    group.name = 'exploded-cuts';

    const wasteMat = new THREE.MeshStandardMaterial({
      color: 0xd4a373,
      roughness: 0.75,
      transparent: true,
      opacity: 0.26,
      depthWrite: false
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.75
    });

    function buildPrism(verts, idx, dir) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, wasteMat.clone());
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat));
      m.userData = { direction: dir };
      return m;
    }

    function buildSideQuadWaste(x1, y1, x2, y2, dir) {
      const verts = [
        x1, y1, -0.875,  x1, y1, 0.875,  x2, y2, -0.875,  x2, y2, 0.875,
        x1, 1.25, -0.875, x1, 1.25, 0.875, x2, 1.25, -0.875, x2, 1.25, 0.875
      ];
      const idx = [
        0, 2, 3,  0, 3, 1,
        4, 5, 7,  4, 7, 6,
        0, 1, 5,  0, 5, 4,
        2, 6, 7,  2, 7, 3,
        0, 4, 6,  0, 6, 2,
        1, 3, 7,  1, 7, 5
      ];
      return buildPrism(verts, idx, dir);
    }

    // 1. Rear wing top trim & 1-cut diagonal waste (0.92" -> 3/4")
    group.add(buildSideQuadWaste(0.00, 0.92, 0.45, 0.92, new THREE.Vector3(-0.45, 1.25, 0)));
    group.add(buildSideQuadWaste(0.45, 0.92, 0.75, 0.75, new THREE.Vector3(-0.30, 1.35, 0)));
    // 2. Engine / headrest arch top waste (0.94" peak)
    group.add(buildSideQuadWaste(0.75, 0.75, 1.75, 0.86, new THREE.Vector3(-0.18, 1.45, 0)));
    group.add(buildSideQuadWaste(1.75, 0.86, 2.45, 0.94, new THREE.Vector3(-0.04, 1.55, 0)));
    group.add(buildSideQuadWaste(2.45, 0.94, 3.45, 0.78, new THREE.Vector3(0.10, 1.55, 0)));
    // 3. Open driver cockpit step block waste (X = 3.45..4.70, 1/2" floor & 23° cowl)
    group.add(buildSideQuadWaste(3.45, 0.50, 4.40, 0.50, new THREE.Vector3(0.25, 1.65, 0)));
    group.add(buildSideQuadWaste(4.40, 0.50, 4.70, 0.625, new THREE.Vector3(0.35, 1.60, 0)));
    // 4. Tapered F1 nose waste (X = 4.70..7.00, 0.625" -> 5/16")
    group.add(buildSideQuadWaste(4.70, 0.625, 7.00, 0.3125, new THREE.Vector3(0.55, 1.55, 0)));

    // 5. Left & Right 15.3° front nose corner chamfer prisms
    const yChamfer = 0.625 + ((0.3125 - 0.625) / (7.000 - 4.700)) * (5.625 - 4.700);
    group.add(buildPrism([
      5.625, 0, -0.875,  7.000, 0, -0.875,  7.000, 0, -0.500,
      5.625, yChamfer, -0.875,  7.000, 0.3125, -0.875,  7.000, 0.3125, -0.500
    ], [0,2,1, 3,4,5, 0,1,4, 0,4,3, 1,2,5, 1,5,4, 2,0,3, 2,3,5], new THREE.Vector3(0.45, 0.15, -1.25)));

    group.add(buildPrism([
      5.625, 0, 0.875,  7.000, 0, 0.875,  7.000, 0, 0.500,
      5.625, yChamfer, 0.875,  7.000, 0.3125, 0.875,  7.000, 0.3125, 0.500
    ], [0,1,2, 3,5,4, 0,3,4, 0,4,1, 1,4,5, 1,5,2, 2,5,3, 2,3,0], new THREE.Vector3(0.45, 0.15, 1.25)));

    return group;
  }

  return {
    FINISH_COLORS: FINISH_COLORS,
    createCarBodyMesh: createCarBodyMesh,
    createCoupeBodyMesh: createCoupeBodyMesh,
    createRoadsterBodyMesh: createRoadsterBodyMesh,
    createGhostBlockMesh: createGhostBlockMesh,
    createExplodedWasteMeshes: createExplodedWasteMeshes,
    createCoupeExplodedWasteMeshes: createCoupeExplodedWasteMeshes,
    createRoadsterExplodedWasteMeshes: createRoadsterExplodedWasteMeshes,
    createWeightBaysMesh: createWeightBaysMesh,
    createRailRiderWheelsMesh: createRailRiderWheelsMesh,
    createCoGMarkerGroup: createCoGMarkerGroup,
    createTrackMesh: createTrackMesh,
    createDimensionCalloutsMesh: createDimensionCalloutsMesh
  };
})();
