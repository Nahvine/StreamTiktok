import { FireSwordWeapon } from './FireSwordWeapon.js';
import { IceSwordWeapon } from './IceSwordWeapon.js';
import { LeafFanWeapon } from './LeafFanWeapon.js';
import { BrushPenWeapon } from './BrushPenWeapon.js';
import { ScrollTomeWeapon } from './ScrollTomeWeapon.js';
import { FishingRodWeapon } from './FishingRodWeapon.js';
import { KineticOrbWeapon } from './KineticOrbWeapon.js';
import { VampireFangsWeapon } from './VampireFangsWeapon.js';
import { MinecraftRailWeapon } from './MinecraftRailWeapon.js';
import { MagicStaffWeapon } from './MagicStaffWeapon.js';
import { WarHammerWeapon } from './WarHammerWeapon.js';
import { RotatingLaserWeapon } from './RotatingLaserWeapon.js';
import { ShadowCloneWeapon } from './ShadowCloneWeapon.js';
import { ReverseGravityWeapon } from './ReverseGravityWeapon.js';
import { StickWeapon } from './StickWeapon.js';


/**
 * Danh sách đăng ký tập trung tất cả vũ khí trong game theo chuẩn OOP (BaseWeapon).
 * Mỗi vũ khí là một Class độc lập, tự quản lý thuộc tính, vật lý, va chạm, âm thanh và hiệu ứng.
 * Muốn thêm vũ khí mới: Chỉ cần tạo class kế thừa BaseWeapon và khai báo 1 dòng tại đây!
 */
export const WEAPON_REGISTRY = {
    fire_sword: new FireSwordWeapon(),
    ice_sword: new IceSwordWeapon(),
    leaf_fan: new LeafFanWeapon(),
    brush_pen: new BrushPenWeapon(),
    scroll_tome: new ScrollTomeWeapon(),
    fishing_rod: new FishingRodWeapon(),
    kinetic_orb: new KineticOrbWeapon(),
    vampire_fangs: new VampireFangsWeapon(),
    minecraft_rail: new MinecraftRailWeapon(),
    magic_staff: new MagicStaffWeapon(),
    war_hammer: new WarHammerWeapon(),
    rotating_laser: new RotatingLaserWeapon(),
    shadow_clone: new ShadowCloneWeapon(),
    reverse_gravity: new ReverseGravityWeapon(),
    stick: new StickWeapon()
};

export const WEAPON_LIST = Object.values(WEAPON_REGISTRY);
