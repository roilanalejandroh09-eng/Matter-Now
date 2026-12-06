import * as THREE from "three";

export function createCreature({ clothMaterial, skinMaterial, maskMaterial }) {
  const root = new THREE.Group();
  root.scale.setScalar(0.73);
  const torso = new THREE.Group();
  torso.position.y = 0.82;
  root.add(torso);
  const bodyParts = new THREE.Group();
  bodyParts.position.y = -0.82;
  torso.add(bodyParts);
  const arms = [];
  const legs = [];
  const detailMaterial = new THREE.MeshStandardMaterial({
    color: 0x080809,
    roughness: 0.96,
  });
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hairMaterial = new THREE.MeshStandardMaterial({
    color: 0x030304,
    roughness: 1,
  });

  addLoft(bodyParts, clothMaterial, [
    { y: 0.72, rx: 0.23, rz: 0.15 },
    { y: 0.78, rx: 0.31, rz: 0.17 },
    { y: 0.9, rx: 0.32, rz: 0.18 },
    { y: 1.02, rx: 0.27, rz: 0.16 },
    { y: 1.18, rx: 0.3, rz: 0.17 },
    { y: 1.38, rx: 0.36, rz: 0.19 },
    { y: 1.58, rx: 0.42, rz: 0.2 },
    { y: 1.75, rx: 0.45, rz: 0.19 },
    { y: 1.87, rx: 0.35, rz: 0.16 },
    { y: 1.94, rx: 0.16, rz: 0.13 },
  ]);

  addLoft(bodyParts, skinMaterial, [
    { y: 1.82, rx: 0.12, rz: 0.12 },
    { y: 1.88, rx: 0.15, rz: 0.13 },
    { y: 2.02, rx: 0.14, rz: 0.12 },
    { y: 2.08, rx: 0.11, rz: 0.1 },
  ]);

  [-1, 1].forEach((side) => {
    addTube(bodyParts, skinMaterial, [
      [side * 0.08, 1.82, -0.12],
      [side * 0.2, 1.78, -0.16],
      [side * 0.34, 1.76, -0.14],
      [side * 0.42, 1.72, -0.08],
    ], [0.035, 0.03, 0.027, 0.035]);
  });

  const head = new THREE.Group();
  head.position.y = 2.02;
  bodyParts.add(head);
  addLoft(head, skinMaterial, [
    { y: 0, rx: 0.12, rz: 0.12 },
    { y: 0.045, rx: 0.15, rz: 0.15 },
    { y: 0.12, rx: 0.17, rz: 0.17 },
    { y: 0.22, rx: 0.19, rz: 0.175 },
    { y: 0.32, rx: 0.18, rz: 0.17 },
    { y: 0.41, rx: 0.15, rz: 0.145 },
    { y: 0.48, rx: 0.09, rz: 0.09 },
    { y: 0.51, rx: 0.012, rz: 0.012 },
  ], 28);

  addLoft(head, hairMaterial, [
    { y: 0.39, rx: 0.15, rz: 0.145 },
    { y: 0.43, rx: 0.16, rz: 0.15 },
    { y: 0.47, rx: 0.13, rz: 0.13 },
    { y: 0.5, rx: 0.08, rz: 0.08 },
    { y: 0.515, rx: 0.012, rz: 0.012 },
  ], 24);

  [-1, 1].forEach((side) => {
    addLoft(head, skinMaterial, [
      { y: 0.11, cx: side * 0.17, rx: 0.025, rz: 0.055 },
      { y: 0.16, cx: side * 0.19, rx: 0.045, rz: 0.065 },
      { y: 0.22, cx: side * 0.18, rx: 0.035, rz: 0.052 },
      { y: 0.27, cx: side * 0.16, rx: 0.015, rz: 0.03 },
    ], 16);

    const socket = new THREE.Mesh(
      new THREE.CircleGeometry(0.038, 16),
      detailMaterial,
    );
    socket.position.set(side * 0.074, 0.255, -0.158);
    socket.rotation.y = Math.PI;
    head.add(socket);

    addLoft(head, eyeMaterial, [
      { y: 0.238, cx: side * 0.074, cz: -0.174, rx: 0.012, rz: 0.012 },
      { y: 0.246, cx: side * 0.074, cz: -0.174, rx: 0.021, rz: 0.018 },
      { y: 0.256, cx: side * 0.074, cz: -0.174, rx: 0.024, rz: 0.02 },
      { y: 0.266, cx: side * 0.074, cz: -0.174, rx: 0.019, rz: 0.016 },
      { y: 0.271, cx: side * 0.074, cz: -0.174, rx: 0.008, rz: 0.008 },
    ], 12);

    addTube(head, hairMaterial, [
      [side * 0.035, 0.305, -0.165],
      [side * 0.075, 0.32, -0.16],
      [side * 0.12, 0.31, -0.145],
    ], [0.016, 0.02, 0.014]);
  });

  addLoft(head, skinMaterial, [
    { y: 0.12, rx: 0.012, rz: 0.012, cz: -0.155 },
    { y: 0.2, rx: 0.026, rz: 0.03, cz: -0.16 },
    { y: 0.25, rx: 0.022, rz: 0.035, cz: -0.17 },
    { y: 0.28, rx: 0.012, rz: 0.018, cz: -0.16 },
  ], 16);
  addTube(head, detailMaterial, [
    [-0.07, 0.13, -0.155],
    [0, 0.115, -0.174],
    [0.07, 0.13, -0.155],
  ], [0.008, 0.01, 0.008]);

  for (let index = 0; index < 5; index += 1) {
    const x = (index - 2) * 0.045;
    addTube(head, hairMaterial, [
      [x, 0.44, -0.01],
      [x * 1.08, 0.48, -0.045],
      [x * 1.1, 0.46, -0.12],
    ], [0.018, 0.016, 0.003]);
  }

  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.41, 1.76, 0);
    bodyParts.add(shoulder);
    addLoft(shoulder, clothMaterial, [
      { y: 0.08, rx: 0.11, rz: 0.13 },
      { y: 0, rx: 0.15, rz: 0.15 },
      { y: -0.12, rx: 0.15, rz: 0.13 },
      { y: -0.29, rx: 0.125, rz: 0.115 },
      { y: -0.47, rx: 0.1, rz: 0.095 },
      { y: -0.53, rx: 0.09, rz: 0.09 },
    ]);

    const elbow = new THREE.Group();
    elbow.position.y = -0.5;
    shoulder.add(elbow);
    addLoft(elbow, skinMaterial, [
      { y: 0.05, rx: 0.105, rz: 0.095 },
      { y: 0, rx: 0.1, rz: 0.09 },
      { y: -0.16, rx: 0.085, rz: 0.078 },
      { y: -0.34, rx: 0.068, rz: 0.065 },
      { y: -0.47, rx: 0.055, rz: 0.052 },
    ]);

    const hand = new THREE.Group();
    hand.position.y = -0.45;
    elbow.add(hand);
    addLoft(hand, skinMaterial, [
      { y: 0.04, rx: 0.06, rz: 0.05 },
      { y: -0.025, rx: 0.075, rz: 0.045 },
      { y: -0.11, rx: 0.065, rz: 0.035 },
      { y: -0.16, rx: 0.048, rz: 0.03 },
    ]);
    [-0.045, -0.015, 0.015, 0.045].forEach((offset, index) => {
      const length = 0.16 + (1 - Math.abs(index - 1.5) / 1.5) * 0.045;
      addLoft(hand, skinMaterial, [
        { y: -0.12, cx: offset, rx: 0.018, rz: 0.018 },
        { y: -0.18, cx: offset * 1.12, rx: 0.015, rz: 0.015 },
        { y: -length, cx: offset * 1.25, rx: 0.009, rz: 0.01 },
      ], 10);
    });
    addLoft(hand, skinMaterial, [
      { y: -0.035, cx: side * 0.055, cz: -0.005, rx: 0.024, rz: 0.022 },
      { y: -0.09, cx: side * 0.09, cz: -0.015, rx: 0.018, rz: 0.018 },
      { y: -0.15, cx: side * 0.11, cz: -0.025, rx: 0.01, rz: 0.012 },
    ], 10);
    arms.push(shoulder);
  });

  [-1, 1].forEach((side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, 0.82, 0);
    root.add(hip);
    addLoft(hip, clothMaterial, [
      { y: 0.06, rx: 0.16, rz: 0.16 },
      { y: 0, rx: 0.17, rz: 0.16 },
      { y: -0.12, rx: 0.15, rz: 0.15 },
      { y: -0.3, rx: 0.13, rz: 0.13 },
      { y: -0.43, rx: 0.105, rz: 0.11 },
      { y: -0.48, rx: 0.1, rz: 0.105 },
    ]);
    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);
    addLoft(knee, clothMaterial, [
      { y: 0.04, rx: 0.1, rz: 0.105 },
      { y: 0, rx: 0.105, rz: 0.11 },
      { y: -0.12, rx: 0.09, rz: 0.095 },
      { y: -0.29, rx: 0.075, rz: 0.08 },
      { y: -0.4, rx: 0.06, rz: 0.07 },
    ]);
    addFoot(knee, skinMaterial);
    legs.push(hip);
  });

  addTorsoDetails(bodyParts, maskMaterial);
  addTornCoat(bodyParts, clothMaterial);
  return { root, torso, arms, legs, head };
}

function addTorsoDetails(parent, material) {
  addTube(parent, material, [
    [-0.32, 1.7, -0.15],
    [-0.2, 1.65, -0.19],
    [-0.08, 1.62, -0.2],
    [0, 1.59, -0.2],
  ], [0.014, 0.018, 0.016, 0.012]);
  addTube(parent, material, [
    [0.32, 1.7, -0.15],
    [0.2, 1.65, -0.19],
    [0.08, 1.62, -0.2],
    [0, 1.59, -0.2],
  ], [0.014, 0.018, 0.016, 0.012]);
}

function addTornCoat(parent, material) {
  const positions = new Float32Array([
    -0.46, 1.82, 0.16,
    0.46, 1.82, 0.16,
    -0.52, 1.08, 0.2,
    0.52, 1.08, 0.2,
    -0.41, 0.65, 0.22,
    -0.2, 0.83, 0.22,
    0.06, 0.58, 0.22,
    0.24, 0.84, 0.22,
    0.46, 0.62, 0.22,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 5, 5, 4, 6, 5, 6, 7, 7, 6, 8]);
  geometry.computeVertexNormals();
  const coat = new THREE.Mesh(geometry, material);
  coat.castShadow = true;
  parent.add(coat);
}

function addFoot(parent, material) {
  const rings = [
    { z: 0.12, y: -0.035, rx: 0.07, ry: 0.055 },
    { z: 0.05, y: -0.025, rx: 0.095, ry: 0.065 },
    { z: -0.08, y: -0.015, rx: 0.11, ry: 0.06 },
    { z: -0.2, y: -0.025, rx: 0.1, ry: 0.05 },
    { z: -0.29, y: -0.04, rx: 0.015, ry: 0.018 },
  ];
  const positions = [];
  const segments = 20;
  rings.forEach((ring) => {
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2;
      positions.push(
        Math.cos(angle) * ring.rx,
        ring.y + Math.sin(angle) * ring.ry,
        ring.z,
      );
    }
  });
  const indices = [];
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let index = 0; index < segments; index += 1) {
      const current = ring * segments + index;
      const next = ring * segments + ((index + 1) % segments);
      const lower = (ring + 1) * segments + index;
      const lowerNext = (ring + 1) * segments + ((index + 1) % segments);
      indices.push(current, lower, next, next, lower, lowerNext);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const foot = new THREE.Mesh(geometry, material);
  foot.position.y = -0.28;
  foot.castShadow = true;
  parent.add(foot);
}

function addLoft(parent, material, rings, segments = 20) {
  const positions = [];
  const indices = [];
  rings.forEach((ring) => {
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2;
      positions.push(
        (ring.cx ?? 0) + Math.cos(angle) * ring.rx,
        ring.y,
        (ring.cz ?? 0) + Math.sin(angle) * ring.rz,
      );
    }
  });
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let index = 0; index < segments; index += 1) {
      const current = ring * segments + index;
      const next = ring * segments + ((index + 1) % segments);
      const above = (ring + 1) * segments + index;
      const aboveNext = (ring + 1) * segments + ((index + 1) % segments);
      indices.push(current, above, next, above, aboveNext, next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addTube(parent, material, points, radii, segments = 8) {
  const vectors = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const positions = [];
  const indices = [];
  vectors.forEach((point, index) => {
    const tangent = vectors[Math.min(index + 1, vectors.length - 1)]
      .clone()
      .sub(vectors[Math.max(index - 1, 0)])
      .normalize();
    const reference = Math.abs(tangent.y) > 0.9
      ? new THREE.Vector3(1, 0, 0)
      : new THREE.Vector3(0, 1, 0);
    const normal = tangent.clone().cross(reference).normalize();
    const binormal = tangent.clone().cross(normal).normalize();
    for (let segment = 0; segment < segments; segment += 1) {
      const angle = (segment / segments) * Math.PI * 2;
      const offset = normal.clone().multiplyScalar(Math.cos(angle) * radii[index])
        .addScaledVector(binormal, Math.sin(angle) * radii[index]);
      positions.push(point.x + offset.x, point.y + offset.y, point.z + offset.z);
    }
  });
  for (let ring = 0; ring < vectors.length - 1; ring += 1) {
    for (let segment = 0; segment < segments; segment += 1) {
      const current = ring * segments + segment;
      const next = ring * segments + ((segment + 1) % segments);
      const ahead = (ring + 1) * segments + segment;
      const aheadNext = (ring + 1) * segments + ((segment + 1) % segments);
      indices.push(current, next, ahead, next, aheadNext, ahead);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
