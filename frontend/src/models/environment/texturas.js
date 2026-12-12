// Texturas procedurales "pintadas a mano" del escenario (todas cacheadas vía paintedTexture).
import * as THREE from 'three';
import { paintedTexture } from '../../core/toon.js';
import { rng } from './lib.js';

const hex = (c) => '#' + new THREE.Color(c).getHexString();
function shade(c, k) { const col = new THREE.Color(c); col.offsetHSL(0, 0, k); return hex(col); }

// Paleta de las casillas (dos tonos de césped de campaña).
export const TILE_A = '#74b13a';
export const TILE_B = '#5a962f';

/**
 * Textura del tablero 9×5. Se pinta en coordenadas de mundo (x: -0.5..8.5, z: -0.5..4.5).
 */
export function boardTexture() {
  return paintedTexture('gvz_board_v5', 2048, (g, S) => {
    const sx = S / 9, sz = S / 5;
    const W = (fn) => { g.save(); g.setTransform(sx, 0, 0, sz, 0.5 * sx, 0.5 * sz); fn(); g.restore(); };
    const R = rng(7);
    W(() => {
      for (let c = 0; c < 9; c++) for (let r = 0; r < 5; r++) {
        const base = (c + r) % 2 ? TILE_B : TILE_A;
        const x0 = c - 0.5, z0 = r - 0.5;
        g.fillStyle = base; g.fillRect(x0, z0, 1, 1);
        // franjas de corte (muy sutiles) dentro de cada casilla
        for (let k = 0; k < 4; k++) {
          g.fillStyle = k % 2 ? 'rgba(255,255,210,0.035)' : 'rgba(0,30,0,0.03)';
          g.fillRect(x0, z0 + k * 0.25, 1, 0.25);
        }
        // abombado: centro algo más claro
        const rg = g.createRadialGradient(c - 0.12, r - 0.15, 0.05, c, r, 0.75);
        rg.addColorStop(0, 'rgba(255,255,200,0.13)'); rg.addColorStop(0.6, 'rgba(255,255,200,0.0)'); rg.addColorStop(1, 'rgba(10,40,0,0.16)');
        g.fillStyle = rg; g.fillRect(x0, z0, 1, 1);
        // manchas de color (variación orgánica)
        for (let i = 0; i < 6; i++) {
          const px = x0 + 0.1 + R() * 0.8, pz = z0 + 0.1 + R() * 0.8, rr = 0.08 + R() * 0.16;
          const gr = g.createRadialGradient(px, pz, 0, px, pz, rr);
          const col = R() < 0.5 ? 'rgba(170,210,60,0.18)' : 'rgba(40,90,20,0.14)';
          gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.fillRect(px - rr, pz - rr, rr * 2, rr * 2);
        }
        // briznas
        g.lineCap = 'round';
        for (let i = 0; i < 520; i++) {
          const px = x0 + R(), pz = z0 + R();
          const len = 0.025 + R() * 0.045, lean = (R() - 0.5) * 0.03;
          const light = R() < 0.55;
          g.strokeStyle = light ? shade(base, 0.07 + R() * 0.07) : shade(base, -0.06 - R() * 0.06);
          g.globalAlpha = 0.55 + R() * 0.4;
          g.lineWidth = 0.006 + R() * 0.005;
          g.beginPath(); g.moveTo(px, pz); g.quadraticCurveTo(px + lean * 0.3, pz - len * 0.6, px + lean, pz - len); g.stroke();
        }
        g.globalAlpha = 1;
        // tréboles
        for (let i = 0; i < 3; i++) {
          if (R() < 0.4) continue;
          const px = x0 + 0.12 + R() * 0.76, pz = z0 + 0.12 + R() * 0.76;
          g.fillStyle = shade(base, -0.08);
          for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(); g.beginPath(); g.ellipse(px + Math.cos(a) * 0.016, pz + Math.sin(a) * 0.016, 0.016, 0.016, 0, 0, 7); g.fill(); }
          g.fillStyle = shade(base, 0.05);
          g.beginPath(); g.ellipse(px - 0.004, pz - 0.006, 0.008, 0.008, 0, 0, 7); g.fill();
        }
        // florecillas (pocas)
        if (R() < 0.3) {
          const n = 1;
          for (let i = 0; i < n; i++) {
            const px = x0 + 0.1 + R() * 0.8, pz = z0 + 0.1 + R() * 0.8;
            const pet = R() < 0.7 ? '#fffdf0' : '#ffe27a';
            g.fillStyle = 'rgba(20,50,10,0.25)';
            g.beginPath(); g.ellipse(px + 0.006, pz + 0.01, 0.026, 0.02, 0, 0, 7); g.fill();
            g.fillStyle = pet;
            for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.ellipse(px + Math.cos(a) * 0.014, pz + Math.sin(a) * 0.014, 0.011, 0.011, 0, 0, 7); g.fill(); }
            g.fillStyle = '#f2a628'; g.beginPath(); g.ellipse(px, pz, 0.008, 0.008, 0, 0, 7); g.fill();
          }
        }
      }
      // manchas de tierra muy sutiles (pocas, no tapan la lectura)
      const spots = [[3.2, 1.7, 0.22], [6.6, 3.3, 0.18], [1.4, 3.9, 0.14], [7.7, 0.4, 0.2], [4.9, 0.1, 0.12]];
      for (const [px, pz, rr] of spots) {
        const gr = g.createRadialGradient(px, pz, 0, px, pz, rr);
        gr.addColorStop(0, 'rgba(120,90,45,0.32)'); gr.addColorStop(0.6, 'rgba(120,90,45,0.18)'); gr.addColorStop(1, 'rgba(120,90,45,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(px, pz, rr, rr * 0.8, 0.4, 0, 7); g.fill();
        g.fillStyle = 'rgba(90,65,35,0.35)';
        for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(px + (R() - 0.5) * rr, pz + (R() - 0.5) * rr, 0.012, 0.009, 0, 0, 7); g.fill(); }
      }
      // separación entre casillas: línea oscura suave + brillo
      for (let c = 0; c <= 9; c++) {
        g.fillStyle = 'rgba(20,50,10,0.18)'; g.fillRect(c - 0.5 - 0.006, -0.5, 0.012, 5);
      }
      for (let r = 0; r <= 5; r++) {
        g.fillStyle = 'rgba(20,50,10,0.18)'; g.fillRect(-0.5, r - 0.5 - 0.006, 9, 0.012);
      }
    });
  });
}

/** Detalle de terreno en gris claro (multiplica al color por vértice). Repetible. */
export function groundDetail() {
  const t = paintedTexture('gvz_gdetail_v2', 512, (g, S) => {
    const R = rng(3);
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) {
      const x = R() * S, y = R() * S, r = 20 + R() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const v = R() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.22)';
      gr.addColorStop(0, v); gr.addColorStop(1, 'rgba(0,0,0,0)');
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.fillStyle = gr; g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
    }
    g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      const x = R() * S, y = R() * S, l = 4 + R() * 7;
      g.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,0.6)' : 'rgba(120,120,120,0.45)';
      g.lineWidth = 1.2 + R();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - l); g.stroke();
    }
    for (let i = 0; i < 160; i++) {
      const x = R() * S, y = R() * S, r = 1.5 + R() * 2.5;
      g.fillStyle = 'rgba(110,105,100,0.5)'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x - 0.5, y - 0.6, r * 0.5, r * 0.4, 0, 0, 7); g.fill();
    }
  }, { repeat: true });
  return t;
}

/** Arpillera de saco terrero. */
export function burlapTexture() {
  return paintedTexture('gvz_burlap', 256, (g, S) => {
    const R = rng(11);
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 4) { g.fillStyle = `rgba(120,110,90,${0.1 + R() * 0.08})`; g.fillRect(0, y, S, 1.5); }
    for (let x = 0; x < S; x += 4) { g.fillStyle = `rgba(120,110,90,${0.08 + R() * 0.08})`; g.fillRect(x, 0, 1.5, S); }
    for (let i = 0; i < 25; i++) {
      const x = R() * S, y = R() * S, r = 10 + R() * 25;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(110,90,60,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // costuras en los extremos
    g.strokeStyle = 'rgba(90,70,45,0.7)'; g.lineWidth = 3; g.setLineDash([7, 6]);
    for (const x of [S * 0.1, S * 0.9]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
    g.setLineDash([]);
  });
}

/** Tablones de madera (cajas, vallas). */
export function woodTexture() {
  return paintedTexture('gvz_wood', 256, (g, S) => {
    const R = rng(5);
    g.fillStyle = '#efefef'; g.fillRect(0, 0, S, S);
    const n = 4, h = S / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${200 + R() * 40},${190 + R() * 40},${170 + R() * 40},0.35)`; g.fillRect(0, i * h, S, h);
      g.strokeStyle = 'rgba(110,80,50,0.35)'; g.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const y = i * h + 8 + R() * (h - 16);
        g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= S; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + k) * 2.5);
        g.stroke();
      }
      g.fillStyle = 'rgba(60,40,25,0.75)'; g.fillRect(0, i * h, S, 3);
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, i * h + 3, S, 2);
      g.fillStyle = 'rgba(60,50,40,0.8)';
      for (const x of [12, S - 12]) { g.beginPath(); g.arc(x, i * h + h / 2, 3, 0, 7); g.fill(); }
    }
  });
}

/** Cúpula del cielo: degradado vertical (v=1 cenit, v=0.5 horizonte). */
export function skyTexture() {
  const t = paintedTexture('gvz_sky_v2', 512, (g, S) => {
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0.0, '#3f93e0');
    gr.addColorStop(0.28, '#66b3f0');
    gr.addColorStop(0.43, '#a9dcfb');
    gr.addColorStop(0.49, '#e6f5f6');
    gr.addColorStop(0.505, '#fbf1d8');
    gr.addColorStop(0.56, '#d8e6c8');
    gr.addColorStop(1.0, '#a8c890');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
  return t;
}

/** Bandera propia: azul con estrella amarilla en sol naranja y franjas blancas. */
export function flagTexture() {
  return paintedTexture('gvz_flag', 256, (g, S) => {
    g.fillStyle = '#2f6fd6'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#1f4fa8'; g.fillRect(0, S * 0.78, S, S * 0.22);
    g.fillStyle = '#ffffff'; g.fillRect(0, S * 0.74, S, S * 0.05);
    g.fillStyle = '#ffc23a'; g.fillRect(0, S * 0.84, S, S * 0.05);
    const cx = S * 0.45, cy = S * 0.38;
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, S * 0.25, 0, 7); g.fill();
    g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(cx, cy, S * 0.21, 0, 7); g.fill();
    g.fillStyle = '#ffe14a'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? S * 0.08 : S * 0.18; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    g.closePath(); g.fill();
    g.strokeStyle = '#7a3a10'; g.lineWidth = 4; g.stroke();
  });
}

/** Lona del paracaídas / toldo: gajos alternos con lunares. */
export function stripeTexture(a = '#ff6a3d', b = '#fff4e0', key = 'gvz_stripes') {
  return paintedTexture(key, 256, (g, S) => {
    const n = 8;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * S / n, 0, S / n + 1, S); }
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < n; i += 2) for (let y = 0.2; y < 1; y += 0.3) { g.beginPath(); g.arc((i + 0.5) * S / n, y * S, S * 0.018, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, S * 0.92, S, S * 0.08);
  });
}

/** Halo radial suave (para glows aditivos en planos). */
export function radialTexture() {
  return paintedTexture('gvz_radial', 128, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
}

/** Rodadas de oruga (repetible horizontalmente; se desplaza con offset.x). */
export function treadTexture() {
  return paintedTexture('gvz_tread', 128, (g, S) => {
    g.fillStyle = '#4a4a50'; g.fillRect(0, 0, S, S);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const x = i * S / n;
      g.fillStyle = '#2a2a30'; g.fillRect(x, 0, S / n * 0.32, S);
      g.fillStyle = '#6e6e78'; g.fillRect(x + S / n * 0.36, 0, S / n * 0.12, S);
    }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, S, S * 0.12); g.fillRect(0, S * 0.88, S, S * 0.12);
  }, { repeat: true });
}
