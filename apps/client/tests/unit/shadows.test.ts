import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applySun, SpriteShadow, sunFor } from '../../src/render/shadows.ts';

describe('sunFor (hướng và độ dài bóng theo giờ)', () => {
  it('sáng bóng đổ về tây (−x), chiều đổ về đông (+x), luôn lùi ra sau (−z)', () => {
    const am = sunFor(7, 0);
    const pm = sunFor(17, 0);
    expect(am.dx).toBeLessThan(-0.5);
    expect(pm.dx).toBeGreaterThan(0.5);
    expect(am.dz).toBeLessThan(0);
    expect(pm.dz).toBeLessThan(0);
    expect(Math.hypot(am.dx, am.dz)).toBeCloseTo(1, 5);
  });
  it('trưa bóng ngắn nhất, sáng sớm/chiều muộn dài hơn nhưng có trần', () => {
    const noon = sunFor(12, 0).stretch;
    expect(noon).toBeGreaterThanOrEqual(1);
    expect(sunFor(7, 0).stretch).toBeGreaterThan(noon);
    expect(sunFor(17.5, 0).stretch).toBeGreaterThan(noon);
    for (const h of [0, 5, 6, 12, 18, 24]) expect(sunFor(h, 0).stretch).toBeLessThanOrEqual(2.6);
  });
  it('về đêm bóng mờ đi nhưng vẫn còn một chút', () => {
    expect(sunFor(12, 0).alpha).toBeGreaterThan(sunFor(23, 1).alpha);
    expect(sunFor(23, 1).alpha).toBeGreaterThan(0);
    expect(sunFor(23, 1).alpha).toBeLessThan(0.2);
  });
});

it('đổi nắng giữ nguyên hướng sprite, khung atlas và điểm chân khi chạy', () => {
  const source = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map: new THREE.Texture() }));
  const shadow = new SpriteShadow(source);
  source.material.map = new THREE.Texture();
  source.scale.x = -1;
  shadow.sync(source, 0.04);
  applySun(shadow, 7, 0);
  expect(shadow.matrix.elements[4]).toBeLessThan(0);
  applySun(shadow, 17, 0);
  expect(shadow.matrix.elements[4]).toBeGreaterThan(0);
  expect(shadow.matrix.elements[0]).toBe(-1);
  expect(shadow.matrix.elements[13]! + 0.04).toBeCloseTo(0.018);
  expect(shadow.material.map).toBe(source.material.map);
  expect(shadow.geometry).toBe(source.geometry);
  expect(new THREE.Raycaster().intersectObject(shadow)).toHaveLength(0);
});
