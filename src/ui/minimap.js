// Mini-map: the mat seen from above, mission states and the robot.
import { MAT } from '../field/layout.js';

export class Minimap {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.game = game;
    this.bg = null;
    this.t = 0;
  }

  /** Pre-scales the mat texture once (call after the mat is rebuilt). */
  refresh() {
    const img = this.game.field.matMesh?.material.map?.image;
    if (!img) return;
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    g.fillStyle = 'rgba(3,8,23,0.25)'; g.fillRect(0, 0, c.width, c.height);
    this.bg = c;
  }

  draw(dt) {
    this.t += dt;
    if (this.t < 0.08) return;
    this.t = 0;
    if (!this.bg) this.refresh();
    const { g, canvas: cv, game } = this;
    const W = cv.width, H = cv.height;
    const X = (x) => (x / MAT.w + 0.5) * W, Z = (z) => (z / MAT.d + 0.5) * H;
    if (this.bg) g.drawImage(this.bg, 0, 0); else { g.fillStyle = '#123'; g.fillRect(0, 0, W, H); }
    // missions
    const score = game.lastScore;
    for (const def of game.missionDefs) {
      const p = game.missions.focusOf(def, game.config);
      const m = score?.missions.find((x) => x.id === def.id);
      const done = m && m.points >= m.max && m.points > 0, some = m && m.points > 0;
      g.beginPath(); g.arc(X(p.x), Z(p.z), 11, 0, Math.PI * 2);
      g.fillStyle = done ? 'rgba(255,198,26,0.95)' : some ? 'rgba(125,178,255,0.95)' : 'rgba(7,22,54,0.8)';
      g.fill();
      g.lineWidth = 2; g.strokeStyle = done ? '#FFF3C4' : 'rgba(255,255,255,0.7)'; g.stroke();
      g.fillStyle = done || some ? '#040B1F' : '#EEF3FF';
      g.font = 'bold 11px Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(def.number), X(p.x), Z(p.z) + 0.5);
    }
    // robot
    const r = game.robot, h = r.heading;
    g.save();
    g.translate(X(r.position.x), Z(r.position.z));
    g.rotate(-h);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#FFC61A'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -16); g.lineTo(10, 11); g.lineTo(0, 6); g.lineTo(-10, 11); g.closePath();
    g.shadowColor = '#FFC61A'; g.shadowBlur = 12;
    g.fill(); g.stroke();
    g.restore();
  }
}
