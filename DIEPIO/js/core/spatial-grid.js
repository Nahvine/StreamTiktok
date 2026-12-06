/**
 * SPATIAL HASH GRID (ZERO-GC 2D PARTITIONING)
 * Tối ưu hóa cực hạn cho 400+ units và 1500+ đạn pháo:
 * Giảm độ phức tạp từ O(N * M) xuống O(1) cho va chạm đạn và dãn cách đồng minh.
 * Cấp phát tĩnh 1D array - 0 bytes rác bộ nhớ (Zero Garbage Collection).
 */

class SpatialGrid {
  constructor(width = 1920, height = 1080, cellSize = 120) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize) + 1;
    this.rows = Math.ceil(height / cellSize) + 1;
    this.cellCount = this.cols * this.rows;
    this.cells = new Array(this.cellCount);
    for (let i = 0; i < this.cellCount; i++) {
      this.cells[i] = [];
    }
  }

  resize(width, height, cellSize = 120) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize) + 1;
    this.rows = Math.ceil(height / cellSize) + 1;
    this.cellCount = this.cols * this.rows;
    if (!this.cells || this.cells.length < this.cellCount) {
      this.cells = new Array(this.cellCount);
      for (let i = 0; i < this.cellCount; i++) {
        this.cells[i] = [];
      }
    } else {
      this.clear();
    }
  }

  clear() {
    for (let i = 0; i < this.cellCount; i++) {
      this.cells[i].length = 0;
    }
  }

  insert(entity) {
    if (!entity || !entity.isAlive) return;
    const c = Math.floor(entity.x / this.cellSize);
    const r = Math.floor(entity.y / this.cellSize);
    if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) {
      this.cells[r * this.cols + c].push(entity);
    }
  }

  // Quét toàn bộ thực thể trong phạm vi bounding box của vòng tròn (x, y, radius)
  // callback(entity) -> nếu callback trả về true, dừng quét sớm
  queryCircle(x, y, radius, callback) {
    const cs = this.cellSize;
    const minC = Math.max(0, Math.floor((x - radius) / cs));
    const maxC = Math.min(this.cols - 1, Math.floor((x + radius) / cs));
    const minR = Math.max(0, Math.floor((y - radius) / cs));
    const maxR = Math.min(this.rows - 1, Math.floor((y + radius) / cs));
    const cols = this.cols;

    for (let r = minR; r <= maxR; r++) {
      const rowOffset = r * cols;
      for (let c = minC; c <= maxC; c++) {
        const cell = this.cells[rowOffset + c];
        for (let i = 0; i < cell.length; i++) {
          if (callback(cell[i]) === true) return true;
        }
      }
    }
    return false;
  }
}

if (typeof window !== "undefined") window.SpatialGrid = SpatialGrid;
if (typeof global !== "undefined") global.SpatialGrid = SpatialGrid;
if (typeof module !== "undefined" && module.exports) module.exports = SpatialGrid;
