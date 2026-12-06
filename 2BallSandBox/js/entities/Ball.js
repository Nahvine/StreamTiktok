/**
 * Đại diện cho một quả bóng trong Sandbox đấu trường
 */
export class Ball {
    constructor({ id, x, y, r, color, vx, vy = 0, hp, maxhp, spinDir }) {
        this.id = id || (color === '#ff3b30' ? 'red' : 'blue');
        this.x = x;
        this.y = y;
        this.r = r;
        this.color = color;
        this.vx = vx;
        this.vy = vy;
        this.hp = hp;
        this.maxhp = maxhp !== undefined ? maxhp : hp;

        this.mass = r * r;
        this.angle = Math.random() * Math.PI * 2;
        this.spinDir = spinDir;
        this.cd = 0; // Cooldown đánh trúng
        this.trail = [];

        // Góc xoay tự thân của quả bóng (lăn theo chuyển động và va chạm)
        this.ballAngle = 0;
        this.swordFixedAngle = (id === 'red' || color === '#ff3b30') ? 0 : Math.PI; // Góc cố định gắn vào thân bóng
        this.weaponType = (id === 'red' || color === '#ff3b30') ? 'fire_sword' : 'ice_sword'; // Vũ khí riêng cho từng bóng

        // Style 2: Xiên kiếm (Thrust attack properties)
        this.thrustOffset = 0; // Độ vươn dài ra khi đâm xiên (pixel)
        this.thrustPhase = 0;  // Chu kỳ vung/đâm xiên
        this.flurryTimer = 0;  // Thời gian duy trì đợt xiên liên hoàn khi trúng đòn
        this.flurryCount = 0;  // Số nhát đâm trong đợt combo

        // Gậy năng lượng: Đánh trúng người địch thì dài thêm 1 chút, ngày càng dài cho đến khi chết
        this.stickLengthBonus = 0;

        // Nghịch trọng lực (Reverse Gravity)
        this.gravMul = 1.0;  // +1: rơi xuống bình thường, -1: rơi ngược lên trần
        this.flipTimer = 0;  // Thời gian duy trì hiệu ứng đảo trọng lực (giây)
        this.ceilingSlamCd = 0; // Cooldown sát thương va đập trần
        this.isMeteorDrop = false; // Cú giáng thiên thạch rơi thịch dứt điểm
        this.player = null; // { id, name, avatar, avatarImg, wins, streak }
    }

    /**
     * Vị trí đỉnh mũi nhọn vũ khí xoay
     */
    getWeaponTip(multiplier = 1.9) {
        const len = this.r * multiplier + (this.stickLengthBonus || 0);
        return {
            x: this.x + Math.cos(this.angle) * len,
            y: this.y + Math.sin(this.angle) * len
        };
    }

    /**
     * Cập nhật kích thước & khối lượng
     */
    setSize(size) {
        this.r = size;
        this.mass = size * size;
    }

    /**
     * Cập nhật máu tối đa
     */
    setMaxHp(hp) {
        this.maxhp = hp;
        this.hp = Math.min(this.hp, hp);
    }

    /**
     * Dọn sạch hoàn toàn các trạng thái và hiệu ứng vũ khí khi sang trận mới
     */
    resetRoundState(defaultHp) {
        if (defaultHp !== undefined) {
            this.hp = defaultHp;
            this.maxhp = defaultHp;
        } else {
            this.hp = this.maxhp;
        }
        this.cd = 0;
        this.trail = [];
        this.bittenTarget = null;
        this.bittenBy = null;
        this.biteTimer = 0;
        this.bitesDone = 0;
        this.fangClamping = 0;
        this.poisonTicks = 0;
        this.poisonTimer = 0;
        this.dustHitCd = 0;
        this.laserBurn = 0;
        this.currentLaserBeam = null;
        this.hammerLaunched = 0;
        this.hammerBounces = 0;
        this.hammerCharge = 0;
        this.hammerRecoil = 0;
        this.dizzySpin = 0;
        this.dislodgeDist = 0;
        this.dislodgeWobble = 0;
        this.dislodgeTilt = 0;
        this.dislodgeTimer = 0;
        this.fireSpinBoost = 0;
        this.kineticSpeedBonus = 0;
        this.gravMul = 1.0;
        this.flipTimer = 0;
        this.ceilingSlamCd = 0;
        this.isMeteorDrop = false;
        this.thrustOffset = 0;
        this.thrustPhase = 0;
        this.hookedTarget = null;
        this.cordTension = 0;
        this.rodSnapTimer = 0;
        this.scrollOpenTimer = 0;
    }
}
