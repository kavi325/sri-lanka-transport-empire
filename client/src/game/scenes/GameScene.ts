
import Phaser from "phaser";
import { Vegetation } from "../world/Vegetation";
import { KeiVan } from "../entities/KeiVan";

type Point = {
  x: number;
  y: number;
};

export class GameScene extends Phaser.Scene {
  private readonly tileWidth = 64;
  private readonly tileHeight = 32;

  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor() {
    super("GameScene");
  }

  private projectTile(
    col: number,
    row: number,
    offsetX: number,
    offsetY: number
  ): Point {
    return {
      x: offsetX + ((col - row) * this.tileWidth) / 2,
      y: offsetY + ((col + row) * this.tileHeight) / 2
    };
  }

  // Convert ordinary coordinate objects into Phaser Vector2 objects.
  private fillPolygon(
    graphics: Phaser.GameObjects.Graphics,
    points: Point[]
  ): void {
    const vectorPoints = points.map(
      (point) => new Phaser.Math.Vector2(point.x, point.y)
    );

    graphics.fillPoints(vectorPoints, true);
  }

  private strokePolygon(
    graphics: Phaser.GameObjects.Graphics,
    points: Point[]
  ): void {
    const vectorPoints = points.map(
      (point) => new Phaser.Math.Vector2(point.x, point.y)
    );

    graphics.strokePoints(vectorPoints, true);
  }

  create(): void {
    const columns = 22;
    const rows = 18;

    const mapHeight =
      ((columns + rows) * this.tileHeight) / 2;

    const offsetX =
      this.scale.width / 2 +
      ((rows - columns) * this.tileWidth) / 4;

    const offsetY =
      (this.scale.height - mapHeight) / 2;

    // =====================================
    // 1. GRASS TERRAIN
    // =====================================

    const terrain = this.add.graphics();

    const grassColors = [
      0x79a957,
      0x82b45e,
      0x75a451,
      0x8ab967
    ];

    terrain.lineStyle(1, 0x527c45, 0.8);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const point = this.projectTile(
          col,
          row,
          offsetX,
          offsetY
        );

        const x = point.x;
        const y = point.y;

        const variation =
          (col * 7 + row * 13) % grassColors.length;

        const tilePoints: Point[] = [
          { x, y },
          {
            x: x + this.tileWidth / 2,
            y: y + this.tileHeight / 2
          },
          {
            x,
            y: y + this.tileHeight
          },
          {
            x: x - this.tileWidth / 2,
            y: y + this.tileHeight / 2
          }
        ];

        terrain.fillStyle(grassColors[variation], 1);
        this.fillPolygon(terrain, tilePoints);
        this.strokePolygon(terrain, tilePoints);
      }
    }

    terrain.setDepth(0);

    // =====================================
    // 2. ASPHALT ROAD
    // =====================================

    const road = this.add.graphics();

    const roadStart = this.projectTile(
      0,
      9,
      offsetX,
      offsetY
    );

    const roadEnd = this.projectTile(
      22,
      9,
      offsetX,
      offsetY
    );

    const dx = roadEnd.x - roadStart.x;
    const dy = roadEnd.y - roadStart.y;

    const length = Math.sqrt(dx * dx + dy * dy);

    const perpX = -dy / length;
    const perpY = dx / length;

    const roadWidth = 48;
    const shoulderWidth = roadWidth / 2 + 5;

    // Road shoulder
    road.fillStyle(0x77766a, 1);

    this.fillPolygon(road, [
      {
        x: roadStart.x + perpX * shoulderWidth,
        y: roadStart.y + perpY * shoulderWidth
      },
      {
        x: roadEnd.x + perpX * shoulderWidth,
        y: roadEnd.y + perpY * shoulderWidth
      },
      {
        x: roadEnd.x - perpX * shoulderWidth,
        y: roadEnd.y - perpY * shoulderWidth
      },
      {
        x: roadStart.x - perpX * shoulderWidth,
        y: roadStart.y - perpY * shoulderWidth
      }
    ]);

    // Asphalt
    road.fillStyle(0x45494b, 1);

    this.fillPolygon(road, [
      {
        x: roadStart.x + perpX * roadWidth / 2,
        y: roadStart.y + perpY * roadWidth / 2
      },
      {
        x: roadEnd.x + perpX * roadWidth / 2,
        y: roadEnd.y + perpY * roadWidth / 2
      },
      {
        x: roadEnd.x - perpX * roadWidth / 2,
        y: roadEnd.y - perpY * roadWidth / 2
      },
      {
        x: roadStart.x - perpX * roadWidth / 2,
        y: roadStart.y - perpY * roadWidth / 2
      }
    ]);

    // Dashed road markings
    road.lineStyle(2, 0xf1d77a, 0.9);

    for (let i = 1; i < 22; i += 2) {
      const startT = i / 22;
      const endT = (i + 0.8) / 22;

      road.lineBetween(
        roadStart.x + dx * startT,
        roadStart.y + dy * startT,
        roadStart.x + dx * endT,
        roadStart.y + dy * endT
      );
    }

    road.setDepth(1);

    // =====================================
    // 3. VEGETATION
    // =====================================

    const vegetation = this.add.graphics();

    const trees = [
      { col: 2, row: 2, scale: 1.1 },
      { col: 7, row: 3, scale: 0.9 },
      { col: 16, row: 2, scale: 1.2 },
      { col: 19, row: 8, scale: 1.0 },
      { col: 4, row: 13, scale: 1.1 },
      { col: 13, row: 14, scale: 0.85 }
    ];

    trees.forEach((tree) => {
      const point = this.projectTile(
        tree.col,
        tree.row,
        offsetX,
        offsetY
      );

      Vegetation.drawPalmTree(
        vegetation,
        point.x,
        point.y + this.tileHeight / 2,
        tree.scale
      );
    });

    Vegetation.drawBush(
      vegetation,
      offsetX + 100,
      offsetY + 180,
      1
    );

    Vegetation.drawBush(
      vegetation,
      offsetX + 500,
      offsetY + 300,
      1.2
    );

    Vegetation.drawRock(
      vegetation,
      offsetX + 250,
      offsetY + 230,
      1
    );

    Vegetation.drawRock(
      vegetation,
      offsetX + 650,
      offsetY + 400,
      1.1
    );

    vegetation.setDepth(2);

    // =====================================
    // 4. FIRST VEHICLE: KEI VAN
    // =====================================

    const vanPosition = this.projectTile(
      10,
      9,
      offsetX,
      offsetY
    );

    const vanAngle = Math.atan2(dy, dx);

    KeiVan.create(
      this,
      vanPosition.x,
      vanPosition.y,
      vanAngle
    );

    // =====================================
    // 5. CAMERA
    // =====================================

    const camera = this.cameras.main;

    camera.setBackgroundColor("#182a22");

    camera.setBounds(
      -this.scale.width,
      -this.scale.height,
      this.scale.width * 3,
      this.scale.height * 3
    );

    camera.setZoom(1);

    // =====================================
    // 6. MOUSE DRAG
    // =====================================

    this.input.on(
      "pointerdown",
      (pointer: Phaser.Input.Pointer) => {
        this.isDragging = true;

        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
      }
    );

    this.input.on(
      "pointermove",
      (pointer: Phaser.Input.Pointer) => {
        if (!this.isDragging || !pointer.isDown) {
          return;
        }

        const deltaX = pointer.x - this.lastPointerX;
        const deltaY = pointer.y - this.lastPointerY;

        camera.scrollX -= deltaX / camera.zoom;
        camera.scrollY -= deltaY / camera.zoom;

        this.lastPointerX = pointer.x;
        this.lastPointerY = pointer.y;
      }
    );

    this.input.on("pointerup", () => {
      this.isDragging = false;
    });

    this.input.on("pointerupoutside", () => {
      this.isDragging = false;
    });

    // =====================================
    // 7. MOUSE WHEEL ZOOM
    // =====================================

    this.input.on(
      "wheel",
      (
        _pointer: Phaser.Input.Pointer,
        _gameObjects: Phaser.GameObjects.GameObject[],
        _deltaX: number,
        deltaY: number
      ) => {
        const zoomChange = deltaY * 0.001;

        camera.setZoom(
          Phaser.Math.Clamp(
            camera.zoom - zoomChange,
            0.6,
            2.2
          )
        );
      }
    );
  }
}
