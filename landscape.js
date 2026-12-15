// Render only the water surface. The tree, rocks and mountains stay still.
(() => {
  const lake = document.querySelector('#lake');
  const image = document.querySelector('#sunrise');
  const button = document.querySelector('#motion');
  const gl = lake.getContext('webgl2', {
    antialias: false,
    depth: false,
    premultipliedAlpha: false,
    powerPreference: 'low-power',
  });
  // Retain the full static scene on devices without WebGL.
  if (!gl) return;

  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
      uv = vec2(p.x, 1.0 - p.y);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 color;
    uniform float time;
    uniform vec3 drops[3];

    // Intersect the view ray with a lake 1.6 metres below the eye.
    vec2 world(vec2 p) {
      return 1.6 * vec2((p.x - .5) * 1.777, 1.2) / (.15 + p.y * .2);
    }

    // Deep-water dispersion. Suppress waves smaller than two pixels.
    vec2 wave(vec2 p, vec2 heading, float k, float steepness) {
      vec2 direction = normalize(heading);
      float phase = dot(p, direction) * k - sqrt(9.81 * k) * time * .44;
      float visibility = 1.0 - smoothstep(1.1, 3.1, fwidth(phase));
      return direction * (cos(phase) * steepness * visibility);
    }

    void main() {
      float edge = .765 - .08 * smoothstep(.03,.5,uv.y);
      float lakeMask = smoothstep(.0,.08,uv.y) * (1.0 - smoothstep(edge-.045,edge,uv.x));
      vec2 p = world(uv);
      vec2 slope = wave(p,vec2(.14,-1),5.6,.009)
                 + wave(p,vec2(-.48,-1),8.2,.008)
                 + wave(p,vec2(.31,1),13.9,.010)
                 + wave(p,vec2(.08,-1),20.8,.014)
                 + wave(p,vec2(.18,1),25.7,.011)
                 + wave(p,vec2(-.22,-1),33.5,.009)
                 + wave(p,vec2(-.54,1),45.1,.009)
                 + wave(p,vec2(.33,-1),52.4,.007)
                 + wave(p,vec2(.26,1),63.3,.006)
                 + wave(p,vec2(-.14,1),82.2,.006);
      for(int i=0;i<3;i++) {
        float age=time-drops[i].z;
        if(age>=0. && age<4.) {
          vec2 offset=p-world(drops[i].xy);
          float distanceToDrop=length(offset);
          float front=distanceToDrop-age*.85;
          float fade=exp(-1.22*age-15.*front*front) * smoothstep(0.,.12,age);
          slope+=offset/max(.001,distanceToDrop) * cos(front*39.) * fade*.20;
        }
      }

      // Grazing reflections of sky, forest and the sun.
      vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 reflected=reflect(normalize(vec3(p.x,-1.6,p.y)),normal);
      vec2 delta=vec2(reflected.x/reflected.z - .196, reflected.y/reflected.z - .19);
      float glint=exp(-dot(delta*vec2(1110.,152.),delta));
      float band=exp(-580.*(uv.x-.631)*(uv.x-.631));
      float shade=clamp(slope.y*10.,-1.,1.);
      vec3 tint=mix(vec3(.17,.115,.12),vec3(1.,.876,.66),smoothstep(-.27,.27,shade));
      float opacity=abs(shade)*.40;
      float sun=clamp(glint*1.12+band*.16*shade,0.,1.);
      color=vec4(mix(tint,vec3(1.,.98,.82),smoothstep(.0,.48,sun)),
                 lakeMask * max(opacity,sun));
    }`;

  function createProgram() {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    return {
      time: gl.getUniformLocation(program, 'time'),
      drops: gl.getUniformLocation(program, 'drops[0]'),
    };
  }

  let uniforms = null,
    visible = false,
    frame = 0,
    last = 0,
    seconds = 0;
  const drops = new Float32Array(9).fill(-5);
  const paused = () => document.body.classList.contains('paused');

  function draw() {
    gl.uniform1f(uniforms.time, seconds);
    gl.uniform3fv(uniforms.drops, drops);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function animate(now) {
    if (now - last >= 32) {
      seconds += Math.min(0.075, (now - last) / 1000);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || paused() || !uniforms || !image.naturalWidth) return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.5, 1920 / lake.clientWidth);
    lake.width = Math.round(lake.clientWidth * ratio);
    lake.height = Math.round(lake.clientHeight * ratio);
    gl.viewport(0, 0, lake.width, lake.height);
    if (uniforms && seconds > 0) draw();
  }
  function setup() {
    uniforms = createProgram();
    button.hidden = !uniforms;
    resize();
    update();
  }
  document.querySelector('#hero').addEventListener('pointerdown', (e) => {
    if (!uniforms || paused() || e.target.closest('button,a') || e.button !== 0) return;
    const rect = lake.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    if (y < 0 || y > 1 || x > 0.76 - 0.08 * Math.min(y * 2, 1)) return;
    drops.copyWithin(3, 0, 6);
    drops.set([x, y, seconds]);
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(lake);
  new ResizeObserver(resize).observe(lake);
  image.addEventListener('load', update);
  document.addEventListener('visibilitychange', update);
  document.addEventListener('motionchange', update);
  lake.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    uniforms = null;
    button.hidden = true;
    update();
  });
  lake.addEventListener('webglcontextrestored', setup);
  setup();
})();
