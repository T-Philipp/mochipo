/** Kleine WebGL-2-Hilfen für den Grafik-Durchstich (M0.8): ein Programm, Texturen, Gitter. */

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec2 aUv;
uniform vec2 uScale;
uniform vec2 uOffset;
out vec2 vUv;
void main() {
	vUv = aUv;
	gl_Position = vec4(aPosition * uScale + uOffset, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTexture;
uniform vec4 uColor;
out vec4 color;
void main() {
	color = texture(uTexture, vUv) * uColor;
}`;

function must<T>(value: T | null, what: string): T {
	if (value === null) throw new Error(`WebGL: ${what} fehlgeschlagen`);
	return value;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
	const shader = must(gl.createShader(type), "Shader anlegen");
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
		throw new Error(`WebGL: ${gl.getShaderInfoLog(shader)}`);
	return shader;
}

/** Ein Gitter oder Viereck: Positionen ändern sich je Bild, der Rest bleibt. */
export interface Mesh {
	readonly vao: WebGLVertexArrayObject;
	readonly positions: WebGLBuffer;
	readonly uvs: WebGLBuffer;
	readonly count: number;
}

export interface Painter {
	readonly gl: WebGL2RenderingContext;
	createMesh(uvs: Float32Array, indices: Uint16Array): Mesh;
	setUvs(mesh: Mesh, uvs: Float32Array): void;
	/** Lädt ein Bild als Textur (Alpha vormultipliziert, Ursprung unten links). */
	loadTexture(url: string): Promise<WebGLTexture>;
	textureFromCanvas(source: HTMLCanvasElement): WebGLTexture;
	begin(scaleX: number, scaleY: number, offsetX: number, offsetY: number): void;
	draw(
		mesh: Mesh,
		positions: Float32Array,
		texture: WebGLTexture,
		alpha: number,
	): void;
	/** Zeichnet einfarbige Dreiecke: `positions` sind x und y je Ecke, Farbe als 0..255. */
	fill(
		positions: readonly number[],
		color: readonly [number, number, number],
		alpha: number,
	): void;
}

export function createPainter(canvas: HTMLCanvasElement): Painter {
	const gl = must(
		canvas.getContext("webgl2", { alpha: true, antialias: true }),
		"WebGL 2 starten",
	);
	const program = must(gl.createProgram(), "Programm anlegen");
	gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
	gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
	gl.bindAttribLocation(program, 0, "aPosition");
	gl.bindAttribLocation(program, 1, "aUv");
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS))
		throw new Error(`WebGL: ${gl.getProgramInfoLog(program)}`);

	const uScale = gl.getUniformLocation(program, "uScale");
	const uOffset = gl.getUniformLocation(program, "uOffset");
	const uColor = gl.getUniformLocation(program, "uColor");

	gl.useProgram(program);
	gl.uniform1i(gl.getUniformLocation(program, "uTexture"), 0);
	gl.enable(gl.BLEND);
	// Vormultipliziertes Alpha: saubere Ränder, das Gelee lässt den Hintergrund durchscheinen
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

	function upload(source: TexImageSource): WebGLTexture {
		const texture = must(gl.createTexture(), "Textur anlegen");
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(
			gl.TEXTURE_2D,
			gl.TEXTURE_MIN_FILTER,
			gl.LINEAR_MIPMAP_LINEAR,
		);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return texture;
	}

	// Einfarbige Flächen (Mund): eigene Dreiecke je Bild, weiße Textur, Farbe über uColor
	const white = must(gl.createTexture(), "Textur anlegen");
	gl.bindTexture(gl.TEXTURE_2D, white);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGBA,
		1,
		1,
		0,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		new Uint8Array([255, 255, 255, 255]),
	);
	// Ohne Mipmaps: Filter festlegen, damit die Textur auf jedem Gerät als vollständig gilt
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	const fillVao = must(gl.createVertexArray(), "Gitter anlegen");
	const fillBuffer = must(gl.createBuffer(), "Puffer anlegen");
	gl.bindVertexArray(fillVao);
	gl.bindBuffer(gl.ARRAY_BUFFER, fillBuffer);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	// Ohne UV-Puffer: Attribut 1 bleibt aus und liefert für jede Ecke (0, 0)
	gl.bindVertexArray(null);
	let fillData = new Float32Array(1024);

	return {
		gl,
		createMesh(uvs, indices) {
			const vao = must(gl.createVertexArray(), "Gitter anlegen");
			gl.bindVertexArray(vao);

			const positions = must(gl.createBuffer(), "Puffer anlegen");
			gl.bindBuffer(gl.ARRAY_BUFFER, positions);
			gl.bufferData(gl.ARRAY_BUFFER, uvs.byteLength, gl.DYNAMIC_DRAW);
			gl.enableVertexAttribArray(0);
			gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

			const uvBuffer = must(gl.createBuffer(), "Puffer anlegen");
			gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
			gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.DYNAMIC_DRAW);
			gl.enableVertexAttribArray(1);
			gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

			const indexBuffer = must(gl.createBuffer(), "Puffer anlegen");
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

			gl.bindVertexArray(null);
			return { vao, positions, uvs: uvBuffer, count: indices.length };
		},
		setUvs(mesh, uvs) {
			gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvs);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, uvs);
		},
		async loadTexture(url) {
			const image = new Image();
			image.src = url;
			await image.decode();
			return upload(image);
		},
		textureFromCanvas: upload,
		begin(scaleX, scaleY, offsetX, offsetY) {
			gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.useProgram(program);
			gl.uniform2f(uScale, scaleX, scaleY);
			gl.uniform2f(uOffset, offsetX, offsetY);
			gl.activeTexture(gl.TEXTURE0);
		},
		draw(mesh, positions, texture, alpha) {
			gl.bindBuffer(gl.ARRAY_BUFFER, mesh.positions);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
			gl.bindVertexArray(mesh.vao);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.uniform4f(uColor, alpha, alpha, alpha, alpha);
			gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
			gl.bindVertexArray(null);
		},
		fill(positions, color, alpha) {
			if (positions.length === 0) return;
			if (positions.length > fillData.length)
				fillData = new Float32Array(positions.length * 2);
			fillData.set(positions);
			gl.bindVertexArray(fillVao);
			gl.bindBuffer(gl.ARRAY_BUFFER, fillBuffer);
			gl.bufferData(
				gl.ARRAY_BUFFER,
				fillData.subarray(0, positions.length),
				gl.DYNAMIC_DRAW,
			);
			gl.bindTexture(gl.TEXTURE_2D, white);
			// Vormultipliziert: Farbe mal Deckkraft
			gl.uniform4f(
				uColor,
				(color[0] / 255) * alpha,
				(color[1] / 255) * alpha,
				(color[2] / 255) * alpha,
				alpha,
			);
			gl.drawArrays(gl.TRIANGLES, 0, positions.length / 2);
			gl.bindVertexArray(null);
		},
	};
}

/** Regelmäßiges Gitter über das ganze Bild: UV-Koordinaten und Dreiecke. */
export function gridGeometry(cells: number): {
	uvs: Float32Array;
	indices: Uint16Array;
} {
	const side = cells + 1;
	const uvs = new Float32Array(side * side * 2);
	for (let row = 0; row < side; row++) {
		for (let col = 0; col < side; col++) {
			const i = (row * side + col) * 2;
			uvs[i] = col / cells;
			uvs[i + 1] = row / cells;
		}
	}
	const indices = new Uint16Array(cells * cells * 6);
	let n = 0;
	for (let row = 0; row < cells; row++) {
		for (let col = 0; col < cells; col++) {
			const a = row * side + col;
			const b = a + 1;
			const c = a + side;
			const d = c + 1;
			indices.set([a, b, c, b, d, c], n);
			n += 6;
		}
	}
	return { uvs, indices };
}

export const QUAD_INDICES = new Uint16Array([0, 1, 2, 1, 3, 2]);
