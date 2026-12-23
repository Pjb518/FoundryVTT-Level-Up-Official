export default class DetectionModeBlindSight
  extends foundry.canvas.perception.DetectionMode
{
  constructor() {
    super({
      angle: false,
      id: "blindsight",
      label: "A5E.senses.types.blindsight",
      type: foundry.canvas.perception.DetectionMode.DETECTION_TYPES.OTHER,
      walls: true,
    });
  }

  static getDetectionFilter() {
    this._detectionFilter ??= OutlineOverlayFilter.create({
      outlineColor: [1, 1, 1, 1],
      knockout: true,
      wave: true,
    });

    return this._detectionFilter;
  }

  _canDetect() {
    return true;
  }

  _testLOS(visionSource, _mode, _target, test) {
    const polygonBackend = CONFIG.Canvas.polygonBackends.sight;

    return !polygonBackend.testCollision(
      { x: visionSource.x, y: visionSource.y },
      test.point,
      {
        type: "sight",
        mode: "any",
        source: visionSource,
        useThreshold: false,
      },
    );
  }
}
