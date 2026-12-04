import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Fog,
  Group,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

export interface SceneCardInput {
  slug: string;
  href: string;
  cover: string;
  label: string;
  summary?: string;
  kind?: 'project' | 'section';
  el?: HTMLElement;
}

export interface SceneOptions {
  dprCap: number;
  onOpen(href: string): void;
  onReady?: () => void;
  onRunningChange?: (running: boolean) => void;
  container?: HTMLElement;
}

export interface HeroSceneHandle {
  start(): void;
  stop(): void;
  dispose(): void;
}

interface CardMeshState {
  input: SceneCardInput;
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  material: ShaderMaterial;
  basePos: Vector3;
  baseScale: Vector2;
  baseRotZ: number;
  baseDim: number;
  periodX: number;
  periodY: number;
  phaseX: number;
  phaseY: number;
  hover: number;
  focused: boolean;
}

const CARD_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;

void main() {
  vUv = uv;
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vViewPos = -mvPos.xyz;
  vNormalView = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const CARD_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform float uRadius;
uniform float uAspect;
uniform float uDim;
uniform float uHover;
uniform vec3 uGlowColor;
uniform vec3 uSparkColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;

float roundedBoxSdf(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec2 halfSize = vec2(0.5 * uAspect, 0.5);
  float dist = roundedBoxSdf(centered, halfSize, uRadius);
  float alpha = 1.0 - smoothstep(-0.008, 0.008, dist);
  if (alpha < 0.01) discard;

  vec4 tex = texture2D(uMap, vUv);
  vec3 color = tex.rgb * mix(uDim, 1.06, uHover);

  // Subtle fresnel + border rim glow
  vec3 viewDir = normalize(vViewPos);
  float fresnel = pow(1.0 - clamp(abs(dot(normalize(vNormalView), viewDir)), 0.0, 1.0), 2.2);
  float edgeBand = smoothstep(-0.06, 0.0, dist);
  vec3 rimTint = mix(uGlowColor, uSparkColor, uHover);
  color += rimTint * (edgeBand * mix(0.24, 0.52, uHover) + fresnel * 0.16);

  // Depth fog into ground blue
  float depth = length(vViewPos);
  float fogFactor = smoothstep(uFogNear, uFogFar, depth);
  color = mix(color, uFogColor, fogFactor * 0.65);

  gl_FragColor = vec4(color, alpha * tex.a);
}
`;

function createGlowTexture(): CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(143, 163, 255, 0.32)');
    grad.addColorStop(0.45, 'rgba(143, 163, 255, 0.12)');
    grad.addColorStop(1, 'rgba(10, 20, 70, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createSectionCardTexture(label: string): CanvasTexture {
  const width = 512;
  const height = 160;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#152166';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#EEF1FF';
    ctx.font = '600 40px "Bricolage Grotesque Variable", "Hanken Grotesk Variable", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, 42, height / 2);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPlaceholderTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#152166';
    ctx.fillRect(0, 0, 4, 4);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export function createScene(
  canvas: HTMLCanvasElement,
  cards: SceneCardInput[],
  opts: SceneOptions,
): HeroSceneHandle {
  const container = opts.container ?? canvas.parentElement ?? document.body;
  const heroRoot = container.closest<HTMLElement>('[data-hero]') ?? container;

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.dprCap));
  renderer.setClearColor(0x0a1446, 0);

  const scene = new Scene();
  scene.fog = new Fog(new Color('#0A1446'), 11, 24);

  const camera = new PerspectiveCamera(35, 16 / 11, 0.1, 100);
  const baseCameraZ = 12;
  camera.position.set(0, 0, baseCameraZ);

  const worldGroup = new Group();
  scene.add(worldGroup);

  // Sparse twinkling starfield
  const starCount = 320;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 26;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
    starPositions[i * 3 + 2] = -2.5 - Math.random() * 8;
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(starPositions, 3));
  const starMat = new PointsMaterial({
    color: new Color('#8FA3FF'),
    size: 0.045,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const stars = new Points(starGeo, starMat);
  scene.add(stars);

  // Soft additive periwinkle glow sprite behind the nearest cards
  const glowTexture = createGlowTexture();
  const glowMat = new SpriteMaterial({
    map: glowTexture,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    opacity: 0.85,
  });
  const glowSprite = new Sprite(glowMat);
  glowSprite.position.set(-1.5, 0.4, -1.6);
  glowSprite.scale.set(9.5, 7.5, 1);
  worldGroup.add(glowSprite);

  const sharedGeometry = new PlaneGeometry(1, 1);
  const loader = new TextureLoader();
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const ownedTextures: Texture[] = [glowTexture];

  const cardStates: CardMeshState[] = [];
  const depthByIndex = [0.6, 0.1, 0.2, -0.4, -0.9, -0.1, -0.2, -0.3];
  const dimByIndex = [1.0, 0.94, 0.92, 0.84, 0.78, 0.9, 0.88, 0.86];
  const rotByIndex = [-0.035, 0.044, -0.035, 0.052, -0.052, 0.026, -0.035, 0.035];

  let texturesRemaining = cards.length;
  let readyFired = false;
  let hasRenderedFrame = false;

  const maybeNotifyReady = () => {
    if (!readyFired && texturesRemaining <= 0 && hasRenderedFrame) {
      readyFired = true;
      opts.onReady?.();
    }
  };

  const onTextureDone = () => {
    texturesRemaining = Math.max(0, texturesRemaining - 1);
    maybeNotifyReady();
  };

  const placeholderTex = createPlaceholderTexture();
  ownedTextures.push(placeholderTex);

  for (let i = 0; i < cards.length; i++) {
    const input = cards[i];
    const zDepth = depthByIndex[i] ?? -0.5;
    const dim = dimByIndex[i] ?? 0.85;
    const rotZ = rotByIndex[i] ?? 0;

    const material = new ShaderMaterial({
      vertexShader: CARD_VERTEX_SHADER,
      fragmentShader: CARD_FRAGMENT_SHADER,
      transparent: true,
      uniforms: {
        uMap: { value: placeholderTex },
        uRadius: { value: 0.06 },
        uAspect: { value: 1.33 },
        uDim: { value: dim },
        uHover: { value: 0 },
        uGlowColor: { value: new Color('#8FA3FF') },
        uSparkColor: { value: new Color('#FFB98A') },
        uFogColor: { value: new Color('#0A1446') },
        uFogNear: { value: 11.0 },
        uFogFar: { value: 24.0 },
      },
    });

    const mesh = new Mesh(sharedGeometry, material);
    mesh.position.set(0, 0, zDepth);
    mesh.rotation.z = rotZ;
    worldGroup.add(mesh);

    const state: CardMeshState = {
      input,
      mesh,
      material,
      basePos: new Vector3(0, 0, zDepth),
      baseScale: new Vector2(2.2, 1.7),
      baseRotZ: rotZ,
      baseDim: dim,
      periodX: 6500 + (i % 4) * 950,
      periodY: 7400 + ((i + 2) % 4) * 850,
      phaseX: i * 1.17,
      phaseY: i * 1.73 + 0.5,
      hover: 0,
      focused: false,
    };
    cardStates.push(state);

    if (input.kind === 'section' || !input.cover) {
      const buildSectionTex = () => {
        if (destroyed) return;
        const tex = createSectionCardTexture(input.label);
        tex.anisotropy = maxAniso;
        ownedTextures.push(tex);
        material.uniforms.uMap.value = tex;
        onTextureDone();
      };
      if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        void document.fonts.ready.then(buildSectionTex);
      } else {
        buildSectionTex();
      }
    } else {
      loader.load(
        input.cover,
        (tex) => {
          if (destroyed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.generateMipmaps = true;
          ownedTextures.push(tex);
          material.uniforms.uMap.value = tex;
          onTextureDone();
        },
        undefined,
        () => {
          onTextureDone();
        },
      );
    }
  }

  // Sync renderer size and map DOM card rects to world positions
  const syncLayout = () => {
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));

    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const vFovRad = (camera.fov * Math.PI) / 180;

    for (const state of cardStates) {
      const dist = baseCameraZ - state.basePos.z;
      const visibleH = 2 * Math.tan(vFovRad / 2) * dist;
      const visibleW = visibleH * camera.aspect;

      const elRect = state.input.el?.getBoundingClientRect();
      if (elRect && elRect.width > 0 && elRect.height > 0 && rect.width > 0 && rect.height > 0) {
        const cx = elRect.left - rect.left + elRect.width / 2;
        const cy = elRect.top - rect.top + elRect.height / 2;
        const nx = (cx / rect.width) * 2 - 1;
        const ny = -((cy / rect.height) * 2 - 1);

        const worldW = (elRect.width / rect.width) * visibleW;
        const worldH = (elRect.height / rect.height) * visibleH;

        state.basePos.x = nx * (visibleW / 2);
        state.basePos.y = ny * (visibleH / 2);
        state.baseScale.set(worldW, worldH);
        state.material.uniforms.uAspect.value = worldW / Math.max(0.01, worldH);
        state.mesh.scale.set(worldW, worldH, 1);
      }
    }
  };

  syncLayout();

  const resizeObserver = new ResizeObserver(() => {
    syncLayout();
  });
  resizeObserver.observe(container);

  // Pointer parallax + raycast hover & click
  const raycaster = new Raycaster();
  const pointerNdc = new Vector2(99, 99);
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

  let targetCamX = 0;
  let targetCamY = 0;
  let currentCamX = 0;
  let currentCamY = 0;
  let hoveredState: CardMeshState | null = null;
  let openingState: CardMeshState | null = null;
  let openingStart = 0;
  const openStartCam = new Vector3();
  const OPEN_DURATION_MS = 700;

  const setHovered = (next: CardMeshState | null) => {
    if (hoveredState === next) return;
    if (hoveredState?.input.el) {
      delete hoveredState.input.el.dataset.hovered;
    }
    hoveredState = next;
    if (hoveredState?.input.el) {
      hoveredState.input.el.dataset.hovered = 'true';
    }
    canvas.style.cursor = hoveredState ? 'pointer' : '';
  };

  const updatePointerNdc = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
    return true;
  };

  const pickCard = (): CardMeshState | null => {
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(
      cardStates.map((s) => s.mesh),
      false,
    );
    if (hits.length === 0) return null;
    const hitMesh = hits[0].object;
    return cardStates.find((s) => s.mesh === hitMesh) ?? null;
  };

  const triggerOpen = (state: CardMeshState) => {
    if (openingState) return;
    openingState = state;
    openingStart = performance.now();
    openStartCam.copy(camera.position);
  };

  const onHeroPointerMove = (event: PointerEvent) => {
    if (isCoarsePointer || openingState) return;
    const heroRect = heroRoot.getBoundingClientRect();
    if (heroRect.width > 0 && heroRect.height > 0) {
      const nx = ((event.clientX - heroRect.left) / heroRect.width) * 2 - 1;
      const ny = ((event.clientY - heroRect.top) / heroRect.height) * 2 - 1;
      targetCamX = Math.max(-1, Math.min(1, nx)) * 0.55;
      targetCamY = -Math.max(-1, Math.min(1, ny)) * 0.35;
    }
    if (updatePointerNdc(event.clientX, event.clientY)) {
      setHovered(pickCard());
    }
  };

  const onHeroPointerLeave = () => {
    targetCamX = 0;
    targetCamY = 0;
    setHovered(null);
  };

  const onCanvasClick = (event: MouseEvent) => {
    if (openingState) return;
    if (!updatePointerNdc(event.clientX, event.clientY)) return;
    const hit = pickCard();
    if (hit) {
      triggerOpen(hit);
    }
  };

  heroRoot.addEventListener('pointermove', onHeroPointerMove, { passive: true });
  heroRoot.addEventListener('pointerleave', onHeroPointerLeave, { passive: true });
  canvas.addEventListener('click', onCanvasClick);

  // Keyboard focus & direct click on HTML links sync with 3D cards
  const linkCleanups: (() => void)[] = [];
  for (const state of cardStates) {
    const el = state.input.el;
    if (!el) continue;
    const onFocus = () => {
      state.focused = true;
    };
    const onBlur = () => {
      state.focused = false;
    };
    const onLinkClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      triggerOpen(state);
    };
    el.addEventListener('focus', onFocus);
    el.addEventListener('blur', onBlur);
    el.addEventListener('click', onLinkClick);
    linkCleanups.push(() => {
      el.removeEventListener('focus', onFocus);
      el.removeEventListener('blur', onBlur);
      el.removeEventListener('click', onLinkClick);
      delete el.dataset.hovered;
    });
  }

  let rafId: number | null = null;
  let inView = true;
  let destroyed = false;

  const renderFrame = (now: number) => {
    if (destroyed) return;

    if (openingState) {
      const elapsed = now - openingStart;
      const t = Math.min(1, elapsed / OPEN_DURATION_MS);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);

      camera.position.x = openStartCam.x + (openingState.mesh.position.x - openStartCam.x) * eased;
      camera.position.y = openStartCam.y + (openingState.mesh.position.y - openStartCam.y) * eased;
      camera.position.z =
        openStartCam.z + (openingState.mesh.position.z + 2.4 - openStartCam.z) * eased;
      camera.lookAt(openingState.mesh.position);

      renderer.render(scene, camera);
      if (t >= 1) {
        const href = openingState.input.href;
        stop();
        opts.onOpen(href);
        return;
      }
      rafId = window.requestAnimationFrame(renderFrame);
      return;
    }

    currentCamX += (targetCamX - currentCamX) * 0.06;
    currentCamY += (targetCamY - currentCamY) * 0.06;
    camera.position.set(currentCamX, currentCamY, baseCameraZ);
    camera.lookAt(0, 0, 0);

    // Subtle starfield twinkle
    starMat.opacity = 0.48 + Math.sin(now * 0.0012) * 0.12;
    stars.rotation.z = now * 0.000015;

    for (const state of cardStates) {
      const isHighlighted = state === hoveredState || state.focused;
      const targetHover = isHighlighted ? 1 : 0;
      state.hover += (targetHover - state.hover) * 0.12;

      const driftAmp = 0.075 * (1 - state.hover * 0.85);
      const dx = Math.sin((now / state.periodX) * Math.PI * 2 + state.phaseX) * driftAmp;
      const dy = Math.cos((now / state.periodY) * Math.PI * 2 + state.phaseY) * driftAmp;
      const dz = state.hover * 0.4;

      state.mesh.position.set(state.basePos.x + dx, state.basePos.y + dy, state.basePos.z + dz);

      const scaleFactor = 1 + state.hover * 0.05;
      state.mesh.scale.set(
        state.baseScale.x * scaleFactor,
        state.baseScale.y * scaleFactor,
        1,
      );

      state.mesh.rotation.x = -currentCamY * 0.18;
      state.mesh.rotation.y = currentCamX * 0.18;
      state.mesh.rotation.z = state.baseRotZ * (1 - state.hover * 0.5);

      state.material.uniforms.uHover.value = state.hover;
    }

    renderer.render(scene, camera);
    if (!hasRenderedFrame) {
      hasRenderedFrame = true;
      maybeNotifyReady();
    }

    rafId = window.requestAnimationFrame(renderFrame);
  };

  const start = () => {
    if (destroyed || rafId !== null || document.hidden || !inView) return;
    opts.onRunningChange?.(true);
    rafId = window.requestAnimationFrame(renderFrame);
  };

  const stop = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    opts.onRunningChange?.(false);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (!entry) return;
      inView = entry.isIntersecting;
      if (inView) {
        start();
      } else {
        stop();
      }
    },
    { threshold: 0 },
  );
  intersectionObserver.observe(heroRoot);

  const dispose = () => {
    destroyed = true;
    stop();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    heroRoot.removeEventListener('pointermove', onHeroPointerMove);
    heroRoot.removeEventListener('pointerleave', onHeroPointerLeave);
    canvas.removeEventListener('click', onCanvasClick);
    for (const cleanup of linkCleanups) cleanup();

    sharedGeometry.dispose();
    starGeo.dispose();
    starMat.dispose();
    glowMat.dispose();
    for (const state of cardStates) {
      state.material.dispose();
    }
    for (const tex of ownedTextures) {
      tex.dispose();
    }
    renderer.dispose();
  };

  start();

  return { start, stop, dispose };
}
