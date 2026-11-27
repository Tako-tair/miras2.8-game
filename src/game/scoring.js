// Score calculation from the actual state of mission models (never from robot
// proximity). Implements the global rules of the BIOGLOW Robot Game Rulebook:
// No Equipment Constraint, precision tokens and equipment inspection.

export const PRECISION_POINTS = [0, 10, 15, 25, 35, 50, 50]; // tokens left -> points
export const INSPECTION_POINTS = 20;

/**
 * @param {object} p
 * @param {MissionManager} p.missions
 * @param {Physics} p.physics
 * @param {Collider[]} p.equipment  colliders of the robot, attachments and other equipment
 * @param {number} p.tokens         precision tokens left (0..6)
 * @param {boolean} p.inspection    equipment inspection passed
 */
export function computeScore({ missions, physics, equipment, tokens, inspection }) {
  const result = { total: 0, missions: [], tokens, tokenPoints: PRECISION_POINTS[Math.max(0, Math.min(6, tokens))], inspection: inspection ? INSPECTION_POINTS : 0 };
  const equip = new Set(equipment.map((c) => c.handle));
  for (const inst of missions.instances) {
    const { def, logic } = inst;
    let items = [];
    try { items = logic.score ? logic.score() : []; } catch (e) { console.warn('score error', def.id, e); }
    let blocked = false;
    if (def.noEquipmentConstraint) {
      for (const c of missions.collidersOf(inst)) {
        for (const other of physics.contactsOf(c, 0.001)) {
          if (equip.has(other.handle)) { blocked = true; break; }
        }
        if (blocked) break;
      }
    }
    const points = blocked ? 0 : items.reduce((s, it) => s + (it.done ? it.points * (it.count ?? 1) : 0), 0);
    result.missions.push({ id: def.id, number: def.number, points, max: def.maxPoints, items, blocked, note: logic.note?.() });
    result.total += points;
  }
  result.total += result.tokenPoints + result.inspection;
  return result;
}
