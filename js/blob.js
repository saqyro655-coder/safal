/*
 * The "melting glass" 3D shape in the hero of index.html.
 *
 * It is drawn with WebGL by a small shader (no 3D library): a few glossy
 * drops that slowly merge and pull apart, reflecting soft studio lights in
 * the site's mint and blue. The shape leans toward the mouse / finger.
 *
 * - Pauses when it is off-screen or the tab is hidden (saves battery).
 * - Visitors who ask for reduced motion get one still frame.
 * - If WebGL is not available, the CSS glow behind the canvas stays as is.
 */
(function () {
  var canvas = document.getElementById("blob");
  if (!canvas) return;
  var box = canvas.parentElement;

  var gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;

  var VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";

  var FRAG = [
    "precision highp float;",
    "uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uInk;",

    // Smooth union: lets the drops melt into each other
    "float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0-h); }",

    "float map(vec3 p){",
    "  float t = uTime;",
    "  vec3 c1 = vec3(sin(t*0.53)*0.32, cos(t*0.41)*0.22, 0.0);",
    "  vec3 c2 = vec3(cos(t*0.47+1.3)*0.46, sin(t*0.61)*0.30, sin(t*0.37)*0.20);",
    "  vec3 c3 = vec3(sin(t*0.71+2.1)*0.30, -sin(t*0.43)*0.42, cos(t*0.59)*0.22);",
    "  vec3 c4 = vec3(uMouse*0.5, 0.25);",
    "  float d = length(p-c1) - 0.58;",
    "  d = smin(d, length(p-c2) - 0.40, 0.38);",
    "  d = smin(d, length(p-c3) - 0.36, 0.38);",
    "  d = smin(d, length(p-c4) - 0.24, 0.42);",
    // Gentle surface ripples
    "  d += 0.025*sin(p.x*5.0+t*1.1)*sin(p.y*4.0+t*0.9)*sin(p.z*4.5+t*0.7);",
    "  return d;",
    "}",

    "vec3 normalAt(vec3 p){",
    "  vec2 e = vec2(0.0015, -0.0015);",
    "  return normalize(e.xyy*map(p+e.xyy) + e.yyx*map(p+e.yyx) + e.yxy*map(p+e.yxy) + e.xxx*map(p+e.xxx));",
    "}",

    // A soft 'studio' around the glass: what it reflects and shows through
    "vec3 env(vec3 d){",
    "  vec3 c = mix(vec3(0.02, 0.03, 0.06), vec3(0.20, 0.24, 0.34), d.y*0.5 + 0.5);",
    "  c += vec3(1.0) * smoothstep(0.55, 0.95, d.y) * 1.1;",                                        // light from above
    "  c += vec3(0.49, 0.95, 0.79) * pow(max(dot(d, normalize(vec3(-1.0, 0.25, 0.45))), 0.0), 2.0) * 1.9;", // mint
    "  c += vec3(0.48, 0.64, 1.00) * pow(max(dot(d, normalize(vec3(1.0, -0.15, 0.5))), 0.0), 2.0) * 1.9;",  // blue
    "  c += vec3(0.95, 0.55, 0.85) * pow(max(dot(d, normalize(vec3(0.2, -1.0, 0.3))), 0.0), 7.0) * 0.7;",   // pink
    "  c += vec3(0.8) * smoothstep(0.035, 0.0, abs(d.x + 0.55)) * step(0.0, d.y);",                    // window strip
    "  return c;",
    "}",

    "void main(){",
    "  vec2 uv = (gl_FragCoord.xy - 0.5*uRes) / min(uRes.x, uRes.y);",
    "  vec3 ro = vec3(0.0, 0.0, 3.7);",
    "  vec3 rd = normalize(vec3(uv*0.95, -1.6));",
    "  float t = 0.0; float d; float dmin = 9.0; bool hit = false;",
    "  for (int i = 0; i < 70; i++) {",
    "    d = map(ro + rd*t); dmin = min(dmin, d);",
    "    if (d < 0.001) { hit = true; break; }",
    "    t += d;",
    "    if (t > 6.0) break;",
    "  }",
    // Just outside the edge: a faint glow, so the outline looks smooth
    "  if (!hit) { float a = smoothstep(0.012, 0.0, dmin) * 0.55; gl_FragColor = vec4(mix(vec3(0.6, 0.85, 0.95), vec3(0.05), uInk)*a, a); return; }",
    "  vec3 p = ro + rd*t;",
    "  vec3 n = normalAt(p);",
    "  float fres = 0.05 + 0.95*pow(1.0 - max(dot(n, -rd), 0.0), 3.0);",
    "  vec3 refl = env(reflect(rd, n));",
    // Light bending through glass, slightly different per colour (rainbow edges)
    "  vec3 refr = vec3(env(refract(rd, n, 1.0/1.42)).r, env(refract(rd, n, 1.0/1.46)).g, env(refract(rd, n, 1.0/1.50)).b);",
    "  vec3 tint = vec3(0.80, 1.00, 0.97);",
    // A soft mint-to-blue glow inside the glass
    "  vec3 inner = mix(vec3(0.49, 0.95, 0.79), vec3(0.48, 0.64, 1.0), n.y*0.5 + 0.5) * 0.30;",
    "  vec3 col = mix(refr*tint + inner, refl, fres);",
    // Black glass (for white pages): a dark body that mirrors the lights
    "  vec3 ink = mix(vec3(0.015, 0.016, 0.02) + refr*0.04, refl*1.1, 0.12 + 0.88*fres);",
    "  col = mix(col, ink, uInk);",
    // Rainbow shimmer on the edges, like a soap bubble
    "  vec3 irid = 0.5 + 0.5*cos(6.2831*(fres*1.4 + uTime*0.04 + vec3(0.0, 0.33, 0.67)));",
    "  col += irid * fres * mix(0.45, 0.25, uInk);",
    "  vec3 L = normalize(vec3(-0.4, 0.8, 0.6));",
    "  col += pow(max(dot(reflect(rd, n), L), 0.0), 80.0) * 1.4;",
    "  col = col / (1.0 + col*0.45);",          // soften bright spots
    "  col = pow(col, vec3(0.85));",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  var uRes = gl.getUniformLocation(prog, "uRes");
  var uTime = gl.getUniformLocation(prog, "uTime");
  var uMouse = gl.getUniformLocation(prog, "uMouse");
  // --blob: dark in css/style.css makes it black glass (for a white page)
  var ink = getComputedStyle(box).getPropertyValue("--blob").trim() === "dark" ? 1 : 0;
  gl.uniform1f(gl.getUniformLocation(prog, "uInk"), ink);

  // Sharpness: 1.5x on retina screens is plenty and keeps phones cool.
  var scale = Math.min(window.devicePixelRatio || 1, 1.5);
  function resize() {
    var w = Math.max(1, Math.round(canvas.clientWidth * scale));
    var h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
  }

  // Mouse / finger: the shape gently follows, then drifts back
  var target = [0.35, 0.15], mouse = [0.35, 0.15];
  function point(x, y) {
    var r = canvas.getBoundingClientRect();
    var s = Math.min(r.width, r.height);
    target[0] = Math.max(-1, Math.min(1, (x - r.left - r.width / 2) / (s / 2)));
    target[1] = Math.max(-1, Math.min(1, -(y - r.top - r.height / 2) / (s / 2)));
  }
  window.addEventListener("pointermove", function (e) { point(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener("pointerleave", function () { target = [0.35, 0.15]; });

  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var visible = true, running = false, start = performance.now(), last = start;
  var slowFrames = 0;

  function frame(now) {
    running = false;
    if (!visible || document.hidden) return;
    // If the phone struggles, draw at a lower resolution
    if (now - last > 40 && ++slowFrames > 20 && scale > 0.75) { scale -= 0.25; slowFrames = 0; }
    last = now;
    mouse[0] += (target[0] - mouse[0]) * 0.05;
    mouse[1] += (target[1] - mouse[1]) * 0.05;
    resize();
    gl.uniform1f(uTime, (now - start) / 1000 + 4.0);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    box.classList.add("is-ready");
    if (!calm) loop();
  }
  function loop() { if (!running) { running = true; requestAnimationFrame(frame); } }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) loop();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) loop(); });
  window.addEventListener("resize", function () { if (calm) loop(); });
  loop();
})();
