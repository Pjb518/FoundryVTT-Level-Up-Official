class A5EToolsLayer extends foundry.canvas.layers.CanvasLayer {
	override async _draw(_options?: object): Promise<void> {}

	override async _tearDown(_options?: object): Promise<void> {}
}

export default function registerCustomCanvasLayers() {
  CONFIG.Canvas.layers.a5eTools = {
    layerClass: A5EToolsLayer,
    group: "interface",
  };
}
