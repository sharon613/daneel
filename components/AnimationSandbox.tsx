'use client';

import { useEffect, useState } from 'react';

interface AnimationSandboxProps {
  sketchCode: string | null;
  fadingCode?: string | null; // previous code fading out
}

function buildSrcdoc(code: string): string {
  const trimmed = code.trim();

  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    return trimmed;
  }

  if (trimmed.includes('void main()') && (trimmed.includes('gl_FragColor') || trimmed.includes('gl_FragCoord'))) {
    // Smart injection: check what's already declared, only add missing
    const hasPrecision = /precision\s+\w+\s+float/.test(trimmed);
    const hasTime = /uniform\s+float\s+time/.test(trimmed);
    const hasResolution = /uniform\s+vec2\s+resolution/.test(trimmed);
    const hasMouse = /uniform\s+vec2\s+mouse/.test(trimmed);

    const preamble = [
      !hasPrecision ? 'precision highp float;' : '',
      !hasTime ? 'uniform float time;' : '',
      !hasResolution ? 'uniform vec2 resolution;' : '',
      !hasMouse ? 'uniform vec2 mouse;' : '',
    ].filter(Boolean).join('\n');

    const fragmentShader = preamble ? `${preamble}\n${trimmed}` : trimmed;

    return `<!DOCTYPE html>
<html>
<head>
<style>*{margin:0;padding:0;}body{background:#0F1923;overflow:hidden;}canvas{display:block;}</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
const canvas = document.getElementById('c');
const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
if (!gl) { document.body.style.background='#0F1923'; }

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

const vs = \`attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }\`;

const fs = \`${fragmentShader.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`;

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('Shader error:', gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

const vs_ = compile(gl.VERTEX_SHADER, vs);
const fs_ = compile(gl.FRAGMENT_SHADER, fs);
if (!vs_ || !fs_) { document.body.style.background='#0F1923'; }
else {
  const prog = gl.createProgram();
  gl.attachShader(prog, vs_);
  gl.attachShader(prog, fs_);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const pos = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, pos);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, 'position');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const timeLoc = gl.getUniformLocation(prog, 'time');
  const resLoc = gl.getUniformLocation(prog, 'resolution');
  const mouseLoc = gl.getUniformLocation(prog, 'mouse');
  let mouse = [0.5, 0.5];
  window.addEventListener('mousemove', e => { mouse = [e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight]; });

  const start = Date.now();
  function render() {
    gl.uniform1f(timeLoc, (Date.now() - start) / 1000.0);
    gl.uniform2f(resLoc, canvas.width, canvas.height);
    gl.uniform2f(mouseLoc, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(render);
  }
  render();
}
<\/script>
</body>
</html>`;
  }

  // p5.js fallback
  return `<!DOCTYPE html>
<html>
<head>
<style>*{margin:0;padding:0;}body{background:#0F1923;overflow:hidden;}</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js"><\/script>
</head>
<body>
<script>${trimmed}<\/script>
</body>
</html>`;
}

export default function AnimationSandbox({ sketchCode, fadingCode }: AnimationSandboxProps) {
  const [activeSrcdoc, setActiveSrcdoc] = useState<string | null>(null);
  const [fadingSrcdoc, setFadingSrcdoc] = useState<string | null>(null);
  const [activeVisible, setActiveVisible] = useState(false);
  const [fadingVisible, setFadingVisible] = useState(false);

  useEffect(() => {
    if (!sketchCode) return;
    const newSrc = buildSrcdoc(sketchCode);

    if (!activeSrcdoc) {
      // First load
      setActiveSrcdoc(newSrc);
      setTimeout(() => setActiveVisible(true), 100);
    } else if (newSrc !== activeSrcdoc) {
      // Transition: fade out active, fade in new
      setFadingSrcdoc(activeSrcdoc);
      setFadingVisible(true);
      setActiveSrcdoc(newSrc);
      setActiveVisible(false);
      // Start fade sequence
      setTimeout(() => setActiveVisible(true), 200);
      setTimeout(() => setFadingVisible(false), 1200);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sketchCode]);

  const iframeStyle = (visible: boolean): React.CSSProperties => ({
    position: 'fixed',
    top: 0, left: 0,
    width: '100%', height: '100%',
    border: 'none',
    opacity: visible ? 1 : 0,
    transition: 'opacity 1s ease',
    pointerEvents: 'none',
  });

  return (
    <>
      {fadingSrcdoc && (
        <iframe
          key="fading"
          sandbox="allow-scripts"
          srcDoc={fadingSrcdoc}
          style={{ ...iframeStyle(fadingVisible), zIndex: 1 }}
        />
      )}
      {activeSrcdoc && (
        <iframe
          key={activeSrcdoc.slice(-20)}
          sandbox="allow-scripts"
          srcDoc={activeSrcdoc}
          style={{ ...iframeStyle(activeVisible), zIndex: 2 }}
        />
      )}
    </>
  );
}
