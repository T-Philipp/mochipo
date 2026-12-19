/**
 * Kleine WebGL-2-Hilfen der Szene (M0.8, M2.3): ein Programm, Texturen, Gitter.
 *
 * Alles, was der Grafik-Kontext hält (Programm, Puffer, Texturen), geht mit ihm verloren.
 * `reset()` legt Programm und Grundzustand neu an; Gitter und Texturen baut die Bühne
 * danach aus ihren Bildern neu auf.
 */

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec2 aUv;
in float aEdge;
uniform vec2 uScale;
uniform vec2 uOffset;
out vec2 vUv;
out float vEdge;
void main() {
	vUv = aUv;
	vEdge = aEdge;
	gl_Position = vec4(aPosition * uScale + uOffset, 0.0, 1.0);
}`;

/*
 * uTint färbt um (Verblassen im Alter, später Skins). Die Farben sind mit Alpha
 * vormultipliziert: Nach dem Umfärben darf kein Kanal über dem Alpha liegen.
 *
 * vEdge glättet die Kanten gezeichneter Flächen (Mund): 0 in der Fläche, ±1 an ihrem
 * Rand. Die Deckkraft fällt über den letzten Bildpunkt vor dem Rand ab – unabhängig
 * davon, ob das Gerät die Kantenglättung des Kontexts gewährt. Bilder haben vEdge 0.
 */
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
in float vEdge;
uniform sampler2D uTexture;
uniform vec4 uColor;
uniform mat3 uTint;
uniform float uBright;
out vec4 color;
void main() {
	vec4 texel = texture(uTexture, vUv);
	texel.rgb = clamp(uTint * texel.rgb, 0.0, texel.a);
	float edge = abs(vEdge);
	float cover = clamp((1.0 - edge) / max(fwidth(edge), 1e-6), 0.0, 1.0);
	color = texel * uColor * cover;
	color.rgb = mix(color.rgb, vec3(color.a), uBright);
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
	readonly indices: WebGLBuffer;
	readonly count: number;
}

/** Farbmatrix, zeilenweise (3 × 3). */
export type Tint = readonly number[];
const NO_TINT: Tint = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export interface Painter {
	readonly gl: WebGL2RenderingContext;
	/** Nach einem wiederhergestellten Kontext: Programm und Grundzustand neu anlegen. */
	reset(): void;
	createMesh(uvs: Float32Array, indices: Uint16Array): Mesh;
	setUvs(mesh: Mesh, uvs: Float32Array): void;
	/** Bild als Textur (Alpha vormultipliziert, Ursprung unten links). */
	createTexture(source: TexImageSource): WebGLTexture;
	/** Gibt eine Textur im Grafikspeicher frei (M3.21); danach nicht mehr zeichnen. */
	deleteTexture(texture: WebGLTexture): void;
	/** Gibt ein Gitter samt seinen Puffern frei (M3.21). */
	deleteMesh(mesh: Mesh): void;
	begin(scaleX: number, scaleY: number, offsetX: number, offsetY: number): void;
	/** Verschiebt alles, was danach gezeichnet wird (Mochipo an seinem Platz, M2.6). */
	shift(offsetX: number, offsetY: number): void;
	/**
	 * Hellt alles, was danach gezeichnet wird, zu Weiß auf (0 bis 1, Deckkraft bleibt):
	 * die helle Silhouette bei der Entwicklung (M2.7). `begin` setzt es zurück.
	 */
	brighten(amount: number): void;
	draw(
		mesh: Mesh,
		positions: Float32Array,
		texture: WebGLTexture,
		alpha: number,
		tint?: Tint,
	): void;
	/**
	 * Zeichnet einfarbige Dreiecke: `positions` sind x und y je Ecke, Farbe als 0..255.
	 * `edges`: je Ecke ein Randwert für die Kantenglättung (0 in der Fläche, ±1 am Rand);
	 * ohne Angabe bleibt die Kante hart.
	 */
	fill(
		positions: readonly number[],
		edges: readonly number[] | undefined,
		color: readonly [number, number, number],
		alpha: number,
	): void;
}

export function createPainter(canvas: HTMLCanvasElement): Painter {
	const gl = must(
		// Ohne die Kantenglättung des Kontexts: Die Bilder haben weiche Ränder, der Mund
		// glättet sich selbst – und vierfache Abtastung kostet auf dem Handy viel Speicher
		canvas.getContext("webgl2", { alpha: true, antialias: false }),
		"WebGL 2 starten",
	);

	let program: WebGLProgram;
	let uScale: WebGLUniformLocation | null;
	let uOffset: WebGLUniformLocation | null;
	let uColor: WebGLUniformLocation | null;
	let uTint: WebGLUniformLocation | null;
	let uBright: WebGLUniformLocation | null;
	let white: WebGLTexture;
	let fillVao: WebGLVertexArrayObject;
	let fillBuffer: WebGLBuffer;
	/** x, y und Randwert je Ecke. */
	let fillData = new Float32Array(3 * 1024);
	const tintData = new Float32Array(9);

	function setTint(tint: Tint) {
		// Zeilenweise angegeben, WebGL erwartet spaltenweise
		for (let row = 0; row < 3; row++)
			for (let column = 0; column < 3; column++)
				tintData[column * 3 + row] = tint[row * 3 + column] ?? 0;
		gl.uniformMatrix3fv(uTint, false, tintData);
	}

	function reset() {
		program = must(gl.createProgram(), "Programm anlegen");
		gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
		gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
		gl.bindAttribLocation(program, 0, "aPosition");
		gl.bindAttribLocation(program, 1, "aUv");
		gl.bindAttribLocation(program, 2, "aEdge");
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS))
			throw new Error(`WebGL: ${gl.getProgramInfoLog(program)}`);

		uScale = gl.getUniformLocation(program, "uScale");
		uOffset = gl.getUniformLocation(program, "uOffset");
		uColor = gl.getUniformLocation(program, "uColor");
		uTint = gl.getUniformLocation(program, "uTint");
		uBright = gl.getUniformLocation(program, "uBright");

		gl.useProgram(program);
		gl.uniform1i(gl.getUniformLocation(program, "uTexture"), 0);
		setTint(NO_TINT);
		gl.enable(gl.BLEND);
		// Vormultipliziertes Alpha: saubere Ränder, das Gelee lässt den Hintergrund durchscheinen
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

		// Einfarbige Flächen (Mund): eigene Dreiecke je Bild, weiße Textur, Farbe über uColor
		white = must(gl.createTexture(), "Textur anlegen");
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
		fillVao = must(gl.createVertexArray(), "Gitter anlegen");
		fillBuffer = must(gl.createBuffer(), "Puffer anlegen");
		gl.bindVertexArray(fillVao);
		gl.bindBuffer(gl.ARRAY_BUFFER, fillBuffer);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0);
		gl.enableVertexAttribArray(2);
		gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 12, 8);
		// Ohne UV-Puffer: Attribut 1 bleibt aus und liefert für jede Ecke (0, 0)
		gl.bindVertexArray(null);
	}
	reset();

	return {
		gl,
		reset,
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
			// Attribut 2 (Randwert) bleibt aus und liefert 0: Bilder haben keine gezeichnete Kante

			const indexBuffer = must(gl.createBuffer(), "Puffer anlegen");
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

			gl.bindVertexArray(null);
			return {
				vao,
				positions,
				uvs: uvBuffer,
				indices: indexBuffer,
				count: indices.length,
			};
		},
		deleteMesh(mesh) {
			gl.deleteVertexArray(mesh.vao);
			gl.deleteBuffer(mesh.positions);
			gl.deleteBuffer(mesh.uvs);
			gl.deleteBuffer(mesh.indices);
		},
		deleteTexture(texture) {
			gl.deleteTexture(texture);
		},
		setUvs(mesh, uvs) {
			gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvs);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, uvs);
		},
		createTexture(source) {
			const texture = must(gl.createTexture(), "Textur anlegen");
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texImage2D(
				gl.TEXTURE_2D,
				0,
				gl.RGBA,
				gl.RGBA,
				gl.UNSIGNED_BYTE,
				source,
			);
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
		},
		begin(scaleX, scaleY, offsetX, offsetY) {
			gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.useProgram(program);
			gl.uniform2f(uScale, scaleX, scaleY);
			gl.uniform2f(uOffset, offsetX, offsetY);
			gl.uniform1f(uBright, 0);
			gl.activeTexture(gl.TEXTURE0);
		},
		shift(offsetX, offsetY) {
			gl.uniform2f(uOffset, offsetX, offsetY);
		},
		brighten(amount) {
			gl.uniform1f(uBright, Math.min(1, Math.max(0, amount)));
		},
		draw(mesh, positions, texture, alpha, tint = NO_TINT) {
			gl.bindBuffer(gl.ARRAY_BUFFER, mesh.positions);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
			gl.bindVertexArray(mesh.vao);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.uniform4f(uColor, alpha, alpha, alpha, alpha);
			setTint(tint);
			gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
			gl.bindVertexArray(null);
		},
		fill(positions, edges, color, alpha) {
			const corners = positions.length / 2;
			if (corners === 0) return;
			if (corners * 3 > fillData.length)
				fillData = new Float32Array(corners * 6);
			for (let i = 0; i < corners; i++) {
				fillData[i * 3] = positions[i * 2] ?? 0;
				fillData[i * 3 + 1] = positions[i * 2 + 1] ?? 0;
				fillData[i * 3 + 2] = edges?.[i] ?? 0;
			}
			gl.bindVertexArray(fillVao);
			gl.bindBuffer(gl.ARRAY_BUFFER, fillBuffer);
			gl.bufferData(
				gl.ARRAY_BUFFER,
				fillData.subarray(0, corners * 3),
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
			setTint(NO_TINT);
			gl.drawArrays(gl.TRIANGLES, 0, corners);
			gl.bindVertexArray(null);
		},
	};
}

/** Lädt ein Bild. Es bleibt im Speicher, damit die Textur nach einem verlorenen Kontext neu entstehen kann. */
export async function loadImage(url: string): Promise<HTMLImageElement> {
	const image = new Image();
	image.src = url;
	await image.decode();
	return image;
}

/** Regelmäßiges Gitter: UV-Koordinaten (0..1) und Dreiecke. */
export function gridGeometry(
	columns: number,
	rows: number = columns,
): {
	uvs: Float32Array;
	indices: Uint16Array;
} {
	const across = columns + 1;
	const uvs = new Float32Array(across * (rows + 1) * 2);
	for (let row = 0; row <= rows; row++) {
		for (let col = 0; col <= columns; col++) {
			const i = (row * across + col) * 2;
			uvs[i] = col / columns;
			uvs[i + 1] = row / rows;
		}
	}
	const indices = new Uint16Array(columns * rows * 6);
	let n = 0;
	for (let row = 0; row < rows; row++) {
		for (let col = 0; col < columns; col++) {
			const a = row * across + col;
			const b = a + 1;
			const c = a + across;
			const d = c + 1;
			indices.set([a, b, c, b, d, c], n);
			n += 6;
		}
	}
	return { uvs, indices };
}

export const QUAD_INDICES = new Uint16Array([0, 1, 2, 1, 3, 2]);
