
import Phaser from "phaser";

export class KeiVan {
  static create(
    scene: Phaser.Scene,
    x: number,
    y: number,
    rotation: number
  ): Phaser.GameObjects.Container {
    const van = scene.add.container(x, y);

    const graphics = scene.add.graphics();

    // Ground shadow
    graphics.fillStyle(0x000000, 0.25);
    graphics.fillEllipse(0, 8, 82, 38);

    // Wheels
    graphics.fillStyle(0x202020, 1);
    graphics.fillRect(-25, -19, 15, 9);
    graphics.fillRect(15, -19, 15, 9);
    graphics.fillRect(-25, 10, 15, 9);
    graphics.fillRect(15, 10, 15, 9);

    // Main van body
    graphics.fillStyle(0xd9dedc, 1);
    graphics.fillPoints(
      [
        { x: -36, y: -14 },
        { x: 24, y: -14 },
        { x: 36, y: -7 },
        { x: 36, y: 13 },
        { x: -30, y: 13 },
        { x: -36, y: 7 }
      ],
      true
    );

    // Roof
    graphics.fillStyle(0xf5f5f0, 1);
    graphics.fillPoints(
      [
        { x: -25, y: -10 },
        { x: 20, y: -10 },
        { x: 29, y: -4 },
        { x: 29, y: 7 },
        { x: -25, y: 7 }
      ],
      true
    );

    // Front windshield
    graphics.fillStyle(0x527b91, 1);
    graphics.fillPoints(
      [
        { x: 20, y: -10 },
        { x: 29, y: -4 },
        { x: 29, y: 7 },
        { x: 20, y: 7 }
      ],
      true
    );

    // Rear window
    graphics.fillStyle(0x527b91, 1);
    graphics.fillPoints(
      [
        { x: -25, y: -9 },
        { x: -16, y: -9 },
        { x: -16, y: 7 },
        { x: -25, y: 7 }
      ],
      true
    );

    // Side window
    graphics.fillStyle(0x527b91, 1);
    graphics.fillRect(-12, -9, 28, 16);

    // Window divider
    graphics.lineStyle(1, 0xd9dedc, 1);
    graphics.lineBetween(0, -9, 0, 7);

    // Front bumper
    graphics.fillStyle(0x444b4b, 1);
    graphics.fillRect(33, -5, 5, 12);

    // Headlights
    graphics.fillStyle(0xffe6a1, 1);
    graphics.fillRect(34, -7, 3, 4);
    graphics.fillRect(34, 8, 3, 4);

    // Rear lights
    graphics.fillStyle(0xd94435, 1);
    graphics.fillRect(-37, -7, 3, 5);
    graphics.fillRect(-37, 7, 3, 5);

    // Door handle
    graphics.fillStyle(0x555555, 1);
    graphics.fillRect(7, 8, 5, 2);

    van.add(graphics);
    van.setRotation(rotation);
    van.setDepth(y + 20);

    return van;
  }
}
