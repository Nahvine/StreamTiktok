import { WEAPON_REGISTRY } from '../weapons/WeaponRegistry.js';

/**
 * Module vẽ hiển thị vũ khí trên Canvas.
 * Được chuẩn hóa theo mô hình OOP: ủy nhiệm trực tiếp tới phương thức draw() của từng Class vũ khí.
 */
export const WEAPON_DRAWERS = new Proxy({}, {
    get(target, prop) {
        return (ctx, ball, renderer) => {
            const weapon = WEAPON_REGISTRY[prop] || WEAPON_REGISTRY.stick;
            if (weapon && weapon.draw) {
                weapon.draw(ctx, ball, renderer);
            }
        };
    }
});
