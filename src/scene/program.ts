export type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

/** Menyusun shader tanpa menunggu hasilnya. Letak atribut yang tidak ditulis di shader bisa disebut di attributes. */
export function link(gl: WebGL2RenderingContext, vertex: string, fragment: string, attributes: string[] = []): Program {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  attributes.forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  const names = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at: (name) => {
      if (!names.has(name)) names.set(name, gl.getUniformLocation(program, name));
      return names.get(name)!;
    },
  };
}

/** Shader disusun di belakang layar, jadi halaman tidak tersendat saat pertama dibuka. */
export async function linked(gl: WebGL2RenderingContext, programs: Program[]) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  for (const { program } of programs) {
    while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) await new Promise((r) => setTimeout(r, 16));
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) continue;
    const logs = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
    throw new Error(`Shader gagal disusun\n${logs ?? ""}`);
  }
}

/** Segitiga selayar penuh untuk shader yang menggambar tiap piksel. */
export function screenShape(gl: WebGL2RenderingContext) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return array;
}
