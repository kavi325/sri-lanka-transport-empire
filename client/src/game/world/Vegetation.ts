
import Phaser from "phaser";

export class Vegetation {
  // ==========================================
  // COCONUT PALM TREE
  // ==========================================

  static drawPalmTree(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    scale = 1
  ): void {
    // Tree trunk
    graphics.fillStyle(0x79502f, 1);

    graphics.fillRect(
      x - 5 * scale,
      y - 48 * scale,
      10 * scale,
      48 * scale
    );

    // Trunk highlights
    graphics.lineStyle(2 * scale, 0x9b7045, 0.8);

    graphics.lineBetween(
      x - 2 * scale,
      y - 42 * scale,
      x - 2 * scale,
      y - 5 * scale
    );

    // Palm leaves
    graphics.fillStyle(0x24733b, 1);

    graphics.fillEllipse(
      x,
      y - 52 * scale,
      22 * scale,
      12 * scale
    );

    // Leaf directions
    graphics.fillTriangle(
      x,
      y - 52 * scale,
      x - 45 * scale,
      y - 83 * scale,
      x - 15 * scale,
      y - 45 * scale
    );

    graphics.fillTriangle(
      x,
      y - 52 * scale,
      x + 45 * scale,
      y - 83 * scale,
      x + 15 * scale,
      y - 45 * scale
    );

    graphics.fillTriangle(
      x,
      y - 52 * scale,
      x - 48 * scale,
      y - 48 * scale,
      x - 10 * scale,
      y - 43 * scale
    );

    graphics.fillTriangle(
      x,
      y - 52 * scale,
      x + 48 * scale,
      y - 48 * scale,
      x + 10 * scale,
      y - 43 * scale
    );

    graphics.fillTriangle(
      x,
      y - 52 * scale,
      x - 20 * scale,
      y - 95 * scale,
      x - 5 * scale,
      y - 48 * scale
    );

    graphics.fillTriangle(
      x,
      y - 52 * scale,
      x + 20 * scale,
      y - 95 * scale,
      x + 5 * scale,
      y - 48 * scale
    );

    // Coconut cluster
    graphics.fillStyle(0x8b572a, 1);

    graphics.fillCircle(
      x - 4 * scale,
      y - 49 * scale,
      4 * scale
    );

    graphics.fillCircle(
      x + 4 * scale,
      y - 49 * scale,
      4 * scale
    );
  }

  // ==========================================
  // GRASS BUSH
  // ==========================================

  static drawBush(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    scale = 1
  ): void {
    graphics.fillStyle(0x285c32, 1);

    graphics.fillEllipse(
      x,
      y,
      36 * scale,
      17 * scale
    );

    graphics.fillStyle(0x397c3e, 1);

    graphics.fillCircle(
      x - 10 * scale,
      y - 5 * scale,
      9 * scale
    );

    graphics.fillCircle(
      x + 2 * scale,
      y - 10 * scale,
      11 * scale
    );

    graphics.fillCircle(
      x + 12 * scale,
      y - 4 * scale,
      9 * scale
    );

    graphics.fillStyle(0x75b94e, 0.8);

    graphics.fillCircle(
      x - 8 * scale,
      y - 7 * scale,
      3 * scale
    );

    graphics.fillCircle(
      x + 3 * scale,
      y - 12 * scale,
      3 * scale
    );
  }

  // ==========================================
  // ROCK
  // ==========================================

  static drawRock(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    scale = 1
  ): void {
    // Main rock body
    graphics.fillStyle(0x69746b, 1);

    graphics.fillTriangle(
      x - 15 * scale,
      y,
      x - 5 * scale,
      y - 17 * scale,
      x + 15 * scale,
      y
    );

    graphics.fillTriangle(
      x - 15 * scale,
      y,
      x + 15 * scale,
      y,
      x + 8 * scale,
      y + 5 * scale
    );

    // Rock highlight
    graphics.fillStyle(0x9aa49a, 1);

    graphics.fillTriangle(
      x - 5 * scale,
      y - 17 * scale,
      x + 5 * scale,
      y - 10 * scale,
      x + 15 * scale,
      y
    );

    // Rock shadow
    graphics.fillStyle(0x424b45, 0.8);

    graphics.fillTriangle(
      x - 15 * scale,
      y,
      x + 8 * scale,
      y + 5 * scale,
      x - 7 * scale,
      y + 6 * scale
    );
  }
}
