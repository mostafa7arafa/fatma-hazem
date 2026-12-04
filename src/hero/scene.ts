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
  onHighlightChange?: (slug: string | null) => void;
  onFrameRendered?: (timestamp: number) => void;
  container?: HTMLElement;
}

export interface HeroSceneHandle {
  start(): void;
  stop(): void;
  dispose(): void;
  raycastAt(clientX: number, clientY: number): string | null;
}

interface CardMeshState {
  input: SceneCardInput;
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  material: ShaderMaterial;
  chipEl: HTMLElement | null;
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
uniform float uFogStrength;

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

  vec3 viewDir = normalize(vViewPos);
  float fresnel = pow(1.0 - clamp(abs(dot(normalize(vNormalView), viewDir)), 0.0, 1.0), 2.2);
  float edgeBand = smoothstep(-0.06, 0.0, dist);
  vec3 rimTint = mix(uGlowColor, uSparkColor, uHover);
  color += rimTint * (edgeBand * mix(0.24, 0.52, uHover) + fresnel * 0.16);

  // Crisp 1px-equivalent #FFB98A spark border on hovered/focused card
  float activeBorder = smoothstep(-0.016, -0.004, dist) * (1.0 - smoothstep(-0.002, 0.006, dist));
  color = mix(color, uSparkColor, activeBorder * uHover);

  float depth = length(vViewPos);
  float fogFactor = smoothstep(uFogNear, uFogFar, depth);
  color = mix(color, uFogColor, fogFactor * uFogStrength);

  gl_FragColor = vec4(color, alpha * tex.a);
  #include <colorspace_fragment>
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

function computeSharedSectionFontSize(
  specs: { label: string; width: number; height: number }[],
): number {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  if (!ctx || specs.length === 0) return 32;

  let sharedSize = Math.min(...specs.map((s) => Math.round(s.height * 0.42)));

  for (const spec of specs) {
    const padX = Math.round(spec.width * 0.08);
    const maxContentW = spec.width - padX * 2;
    let size = sharedSize;
    while (size >= 14) {
      ctx.font = `600 ${size}px "Bricolage Grotesque Variable", "Hanken Grotesk Variable", sans-serif`;
      const textW = ctx.measureText(spec.label).width;
      const arrowGap = size * 0.42;
      const arrowLen = size * 0.65;
      if (textW + arrowGap + arrowLen <= maxContentW) {
        break;
      }
      size -= 1;
    }
    sharedSize = Math.min(sharedSize, size);
  }

  return sharedSize;
}

function createSectionCardTexture(
  label: string,
  width: number,
  height: number,
  fontSize: number,
  scale: number,
): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Full-opacity field blue #152166
    ctx.fillStyle = '#152166';
    ctx.fillRect(0, 0, width, height);

    // 1px #8FA3FF/40% inner border (scaled by DPR)
    const borderW = Math.max(1.5, scale);
    const inset = borderW * 1.5;
    const r = Math.min(14 * scale, height * 0.28);
    ctx.strokeStyle = 'rgba(143, 163, 255, 0.45)';
    ctx.lineWidth = borderW;
    ctx.beginPath();
    ctx.roundRect(inset, inset, width - inset * 2, height - inset * 2, r);
    ctx.stroke();

    ctx.font = `600 ${fontSize}px "Bricolage Grotesque Variable", "Hanken Grotesk Variable", sans-serif`;
    const textW = ctx.measureText(label).width;
    const arrowGap = fontSize * 0.45;
    const arrowLen = fontSize * 0.65;
    const contentW = textW + arrowGap + arrowLen;
    const startX = Math.max(Math.round(width * 0.08), Math.round((width - contentW) / 2));

    ctx.fillStyle = '#EEF1FF';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, startX, height / 2);

    // Crisp right arrow drawn as a vector path right after measured text + gap
    const arrowStartX = startX + textW + arrowGap;
    const head = fontSize * 0.24;
    const midY = height / 2;

    ctx.strokeStyle = '#FFB98A';
    ctx.lineWidth = Math.max(2, fontSize * 0.09);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowStartX, midY);
    ctx.lineTo(arrowStartX + arrowLen, midY);
    ctx.moveTo(arrowStartX + arrowLen - head, midY - head);
    ctx.lineTo(arrowStartX + arrowLen, midY);
    ctx.lineTo(arrowStartX + arrowLen - head, midY + head);
    ctx.stroke();
  }

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.generateMipmaps = true;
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

function loadSizedCoverTexture(
  url: string,
  targetCssWidth: number,
  dprCap: number,
  maxAniso: number,
): Promise<CanvasTexture | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = Math.min(
        1024,
        Math.max(256, Math.round((targetCssWidth || 320) * Math.min(2, dprCap))),
      );
      const scale = Math.min(1, targetW / Math.max(1, img.naturalWidth));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const tex = new CanvasTexture(c);
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getElementRotationRad(el: HTMLElement | undefined): number {
  if (!el) return 0;
  const slot = el.parentElement;
  if (!slot) return 0;
  const tf = window.getComputedStyle(slot).transform;
  if (!tf || tf === 'none') return 0;
  try {
    const m = new DOMMatrix(tf);
    return Math.atan2(m.b, m.a);
  } catch {
    return 0;
  }
}

export function createScene(
  canvas: HTMLCanvasElement,
  cards: SceneCardInput[],
  opts: SceneOptions,
): HeroSceneHandle {
  // Declare lifecycle state at top to prevent TDZ in early callbacks
  let destroyed = false;
  let inView = true;
  let rafId: number | null = null;
  let readyFired = false;
  let hasRenderedFrame = false;
  let texturesRemaining = cards.length;
  let hoveredState: CardMeshState | null = null;
  let openingState: CardMeshState | null = null;
  let openingStart = 0;
  let lastHighlightedSlug: string | null = null;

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
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const ownedTextures: Texture[] = [glowTexture];

  const placeholderTex = createPlaceholderTexture();
  ownedTextures.push(placeholderTex);

  // Derive visual scale from DOM bounding rects relative to the largest card
  const initialRects = cards.map((c) => c.el?.getBoundingClientRect() ?? null);
  const maxWidth = Math.max(
    1,
    ...initialRects.map((r) => (r && r.width > 0 ? r.width : 0)),
  );

  const cardStates: CardMeshState[] = [];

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

  const updateHighlight = () => {
    const active = hoveredState ?? cardStates.find((s) => s.focused) ?? null;
    for (const s of cardStates) {
      if (s.chipEl) {
        if (s === active) {
          s.chipEl.dataset.active = 'true';
        } else {
          delete s.chipEl.dataset.active;
        }
      }
    }
    const slug = active ? active.input.slug : null;
    if (slug !== lastHighlightedSlug) {
      lastHighlightedSlug = slug;
      opts.onHighlightChange?.(slug);
    }
  };

  const sectionScale = Math.min(2, Math.max(1.5, opts.dprCap));
  const sectionSpecs = cards
    .map((c, idx) => {
      const isSection = c.kind === 'section' || !c.cover;
      if (!isSection) return null;
      const r = initialRects[idx];
      if (!r || r.width === 0 || r.height === 0) return null;
      return {
        idx,
        label: c.label,
        width: Math.min(720, Math.max(160, Math.round(r.width * sectionScale))),
        height: Math.min(280, Math.max(72, Math.round(r.height * sectionScale))),
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  let sharedSectionFontSize: number | null = null;
  const getSharedSectionFontSize = () => {
    if (sharedSectionFontSize === null) {
      sharedSectionFontSize = computeSharedSectionFontSize(sectionSpecs);
    }
    return sharedSectionFontSize;
  };

  for (let i = 0; i < cards.length; i++) {
    const input = cards[i];
    const elRect = initialRects[i];
    const visualScale = elRect && elRect.width > 0 ? Math.min(1, elRect.width / maxWidth) : 0.85;
    const isSection = input.kind === 'section' || !input.cover;

    // Derive depth, dim, and rotation from DOM geometry; section cards get no fog/dim (F2)
    const zDepth = isSection ? -0.15 : -1.0 + visualScale * 1.6;
    const dim = isSection ? 1.0 : 0.74 + visualScale * 0.26;
    const fogStrength = isSection ? 0.0 : 0.65;
    const rotZ = -getElementRotationRad(input.el);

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
        uFogStrength: { value: fogStrength },
      },
    });

    const mesh = new Mesh(sharedGeometry, material);
    mesh.position.set(0, 0, zDepth);
    mesh.rotation.z = rotZ;
    worldGroup.add(mesh);

    const chipEl = !isSection
      ? container.querySelector<HTMLElement>(
          `[data-hero-labels] [data-label-slug="${input.slug}"]`,
        )
      : null;

    const state: CardMeshState = {
      input,
      mesh,
      material,
      chipEl,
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

    if (!elRect || elRect.width === 0 || elRect.height === 0) {
      mesh.visible = false;
      onTextureDone();
    } else if (isSection) {
      const spec = sectionSpecs.find((s) => s.idx === i);
      const texW = spec?.width ?? 360;
      const texH = spec?.height ?? 112;
      const buildSectionTex = () => {
        if (destroyed) return;
        const tex = createSectionCardTexture(
          input.label,
          texW,
          texH,
          getSharedSectionFontSize(),
          sectionScale,
        );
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
      const cssW = elRect?.width ?? 320;
      void loadSizedCoverTexture(input.cover, cssW, opts.dprCap, maxAniso).then((tex) => {
        if (destroyed) {
          tex?.dispose();
          return;
        }
        if (tex) {
          ownedTextures.push(tex);
          material.uniforms.uMap.value = tex;
        }
        onTextureDone();
      });
    }
  }

  const projectBL = new Vector3();
  const projectTR = new Vector3();
  const occlusionRaycaster = new Raycaster();
  const occlusionNdc = new Vector2();

  const updateProjectedCaptions = () => {
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    camera.updateMatrixWorld();
    const visibleMeshes = cardStates.filter((s) => s.mesh.visible).map((s) => s.mesh);
    for (const m of visibleMeshes) {
      m.updateMatrixWorld();
    }

    for (const state of cardStates) {
      if (!state.chipEl) continue;

      if (!state.mesh.visible) {
        state.chipEl.style.opacity = '0';
        state.chipEl.style.pointerEvents = 'none';
        continue;
      }

      // Check DOM card is not clipped outside .hero-poster
      const elRect = state.input.el?.getBoundingClientRect();
      const domClipped =
        !elRect ||
        elRect.width === 0 ||
        elRect.height === 0 ||
        elRect.bottom <= rect.top + 8 ||
        elRect.top >= rect.bottom - 8 ||
        elRect.right <= rect.left + 8 ||
        elRect.left >= rect.right - 8;

      const halfW = state.mesh.scale.x * 0.5;
      const halfH = state.mesh.scale.y * 0.5;
      projectBL.set(
        state.mesh.position.x - halfW,
        state.mesh.position.y - halfH,
        state.mesh.position.z,
      );
      projectBL.project(camera);

      projectTR.set(
        state.mesh.position.x + halfW,
        state.mesh.position.y + halfH,
        state.mesh.position.z,
      );
      projectTR.project(camera);

      const leftPx = (projectBL.x * 0.5 + 0.5) * rect.width;
      const bottomPx = (-projectBL.y * 0.5 + 0.5) * rect.height;
      const rightPx = (projectTR.x * 0.5 + 0.5) * rect.width;
      const topPx = (-projectTR.y * 0.5 + 0.5) * rect.height;

      const chipX = leftPx + 8;
      const chipY = bottomPx - 36;
      const outOfBounds =
        domClipped ||
        rightPx < 0 ||
        leftPx > rect.width ||
        bottomPx < 0 ||
        topPx > rect.height ||
        chipX < -4 ||
        chipX > rect.width - 40 ||
        chipY < -4 ||
        chipY > rect.height - 12;

      if (outOfBounds) {
        state.chipEl.style.opacity = '0';
        state.chipEl.style.pointerEvents = 'none';
        continue;
      }

      // Batch 2 A: Raycast at the chip anchor point; show chip ONLY if this card is front-most
      const anchorX = chipX + 16;
      const anchorY = chipY + 14;
      occlusionNdc.set((anchorX / rect.width) * 2 - 1, -((anchorY / rect.height) * 2 - 1));
      occlusionRaycaster.setFromCamera(occlusionNdc, camera);
      const hits = occlusionRaycaster.intersectObjects(visibleMeshes, false);
      const isFrontMost = hits.length > 0 && hits[0].object === state.mesh;

      if (!isFrontMost) {
        state.chipEl.style.opacity = '0';
        state.chipEl.style.pointerEvents = 'none';
        continue;
      }

      state.chipEl.style.opacity = '';
      state.chipEl.style.pointerEvents = '';
      state.chipEl.style.transform = `translate3d(${chipX.toFixed(1)}px, ${chipY.toFixed(1)}px, 0)`;
    }
  };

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
        state.mesh.visible = true;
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
        state.mesh.position.copy(state.basePos);
        state.mesh.scale.set(worldW, worldH, 1);
      } else {
        state.mesh.visible = false;
        if (state.chipEl) {
          state.chipEl.style.opacity = '0';
          state.chipEl.style.pointerEvents = 'none';
        }
      }
    }
  };

  syncLayout();

  const resizeObserver = new ResizeObserver(() => {
    if (destroyed) return;
    syncLayout();
    if (rafId === null) {
      updateProjectedCaptions();
      renderer.render(scene, camera);
    }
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
    updateHighlight();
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
      cardStates.filter((s) => s.mesh.visible).map((s) => s.mesh),
      false,
    );
    if (hits.length === 0) return null;
    const hitMesh = hits[0].object;
    return cardStates.find((s) => s.mesh === hitMesh) ?? null;
  };

  const triggerOpen = (state: CardMeshState) => {
    if (openingState) return;
    // R4: If render loop is paused, navigate immediately without glide
    if (rafId === null) {
      opts.onOpen(state.input.href);
      return;
    }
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
      updateHighlight();
    };
    const onBlur = () => {
      state.focused = false;
      updateHighlight();
    };
    const onLinkClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      triggerOpen(state);
    };
    el.addEventListener('focus', onFocus);
    el.addEventListener('blur', onBlur);
    el.addEventListener('click', onLinkClick);

    const chipEl = state.chipEl;
    const onChipEnter = () => {
      if (!isCoarsePointer && !openingState) setHovered(state);
    };
    const onChipClick = () => {
      if (!openingState) triggerOpen(state);
    };
    if (chipEl) {
      chipEl.addEventListener('pointerenter', onChipEnter);
      chipEl.addEventListener('click', onChipClick);
    }

    linkCleanups.push(() => {
      el.removeEventListener('focus', onFocus);
      el.removeEventListener('blur', onBlur);
      el.removeEventListener('click', onLinkClick);
      delete el.dataset.hovered;
      if (chipEl) {
        chipEl.removeEventListener('pointerenter', onChipEnter);
        chipEl.removeEventListener('click', onChipClick);
        delete chipEl.dataset.active;
        chipEl.style.transform = '';
      }
    });
  }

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
        // R1: Clear openingState immediately and reset camera before navigating (bfcache-safe)
        openingState = null;
        camera.position.set(0, 0, baseCameraZ);
        camera.lookAt(0, 0, 0);
        setHovered(null);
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

    updateProjectedCaptions();
    renderer.render(scene, camera);
    opts.onFrameRendered?.(now);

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

  // R1: Reset glide & camera state on bfcache restore
  const onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted || destroyed) return;
    openingState = null;
    targetCamX = 0;
    targetCamY = 0;
    currentCamX = 0;
    currentCamY = 0;
    camera.position.set(0, 0, baseCameraZ);
    camera.lookAt(0, 0, 0);
    setHovered(null);
    for (const s of cardStates) {
      s.focused = false;
      s.hover = 0;
    }
    updateHighlight();
    start();
  };
  window.addEventListener('pageshow', onPageShow);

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
    window.removeEventListener('pageshow', onPageShow);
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
    renderer.forceContextLoss();
    renderer.dispose();
  };

  const raycastAt = (clientX: number, clientY: number): string | null => {
    if (!updatePointerNdc(clientX, clientY)) return null;
    const hit = pickCard();
    return hit ? hit.input.slug : null;
  };

  start();

  return { start, stop, dispose, raycastAt };
}
