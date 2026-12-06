/**
 * AVATAR GENERATOR & CACHE
 * Tạo avatar tròn phong cách Cyberpunk / Sci-Fi hiện đại cho người xem livestream.
 * Hỗ trợ tạo ảnh thủ tục (procedural) hoặc nạp ảnh URL từ TikTok.
 */

class AvatarManager {
  constructor() {
    this.cache = new Map();
    this.nameList = [
      "Alex Vance", "Cyber Ghost", "Nova Strike", "Shadow Fox", "Viper X",
      "Phoenix", "Blaze", "Titan Slayer", "Echo Knight", "Pulse Hunter",
      "Aero Dash", "Frost Wolf", "Storm Rider", "Neon Pulse", "Iron Claw",
      "Apex Predator", "Zenith", "Quantum Rift", "Hyperion", "Vortex"
    ];
  }

  getRandomName() {
    const base = this.nameList[Math.floor(Math.random() * this.nameList.length)];
    const num = Math.floor(Math.random() * 900 + 100);
    return `${base} #${num}`;
  }

  // Lấy hoặc tạo avatar canvas đã lưu đệm (offscreen canvas cache)
  getAvatar(name, teamColor, imageUrl = null) {
    const cacheKey = `${name}_${teamColor}_${imageUrl || "proc"}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");

    if (imageUrl) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        ctx.clearRect(0, 0, 64, 64);
        ctx.save();
        ctx.beginPath();
        ctx.arc(32, 32, 30, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, 0, 0, 64, 64);
        ctx.restore();
        // Viền năng lượng
        ctx.beginPath();
        ctx.arc(32, 32, 30, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = teamColor;
        ctx.stroke();
      };
      img.src = imageUrl;
    } else {
      this.drawProceduralAvatar(ctx, name, teamColor);
    }

    this.cache.set(cacheKey, canvas);
    return canvas;
  }

  drawProceduralAvatar(ctx, name, teamColor) {
    // Tạo seed băm từ tên
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash << 5) - hash + name.charCodeAt(i);
      hash |= 0;
    }
    const seed = Math.abs(hash);

    ctx.clearRect(0, 0, 64, 64);

    // Vòng tròn nền
    ctx.save();
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.clip();

    // Gradient nền công nghệ
    const hue = (seed % 360);
    const bgGrad = ctx.createLinearGradient(0, 0, 64, 64);
    bgGrad.addColorStop(0, `hsl(${hue}, 40%, 14%)`);
    bgGrad.addColorStop(1, `hsl(${(hue + 45) % 360}, 50%, 20%)`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 64, 64);

    // Lõi robot / chiến binh mecha tối giản
    const eyeType = seed % 4;
    ctx.fillStyle = teamColor;

    if (eyeType === 0) {
      // Kính ngắm visor ngang
      ctx.fillRect(16, 26, 32, 10);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(24, 28, 16, 4);
    } else if (eyeType === 1) {
      // Mắt đôi robot
      ctx.beginPath();
      ctx.arc(22, 29, 6, 0, Math.PI * 2);
      ctx.arc(42, 29, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(22, 29, 2.5, 0, Math.PI * 2);
      ctx.arc(42, 29, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (eyeType === 2) {
      // Lõi năng lượng tam giác
      ctx.beginPath();
      ctx.moveTo(32, 18);
      ctx.lineTo(44, 38);
      ctx.lineTo(20, 38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(30, 26, 4, 8);
    } else {
      // Ký tự viết tắt tên
      ctx.font = "bold 24px 'Inter', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const initial = name.trim().charAt(0).toUpperCase() || "X";
      ctx.fillText(initial, 32, 32);
    }

    // Chi tiết giáp công nghệ
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, 48);
    ctx.lineTo(32, 54);
    ctx.lineTo(52, 48);
    ctx.stroke();

    ctx.restore();

    // Viền tròn phát sáng theo màu phe với hiệu ứng vòng hào quang nhẹ
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = teamColor + "55";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = teamColor;
    ctx.stroke();
  }
}

window.avatarManager = new AvatarManager();
