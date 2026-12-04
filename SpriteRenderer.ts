export interface SpriteActionConfig {
  imageUrl: string;
  totalFrames: number;
  frameWidth: number;
  frameHeight: number;
  fps: number;
  loop?: boolean;
  /** Optional first frame index inside the strip (defaults to 0). */
  startFrame?: number;
  /** Optional smooth ping-pong cycle across [startFrame .. startFrame + totalFrames - 1]. */
  pingPong?: boolean;
}

export interface SpriteAnimationState {
  currentAction: string;
  currentFrame: number;
  timer: number;
}

export interface SpriteFrameSlice {
  img: HTMLImageElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  actionKey: string;
  startFrame: number;
}

export class SpriteRenderer {
  private configs: Record<string, SpriteActionConfig>;

  constructor(configs: Record<string, SpriteActionConfig>) {
    this.configs = configs;
  }

  getActionConfig(action: string): SpriteActionConfig | undefined {
    return this.configs[action];
  }

  /**
   * Advances the animation state based on delta time and optional playback speed scale
   * (e.g. dynamically scaling RUN FPS with player ground velocity for zero leg-slide!).
   */
  getNextState(
    currentState: SpriteAnimationState,
    deltaTime: number,
    fpsScale = 1,
  ): SpriteAnimationState {
    const config = this.configs[currentState.currentAction];
    if (!config) return currentState;

    const effectiveFps = Math.max(1, config.fps * Math.max(0.1, fpsScale));
    const nextState = {...currentState};
    nextState.timer += deltaTime;
    const frameDuration = 1 / effectiveFps;

    if (nextState.timer >= frameDuration) {
      const framesToAdvance = Math.floor(nextState.timer / frameDuration);
      nextState.timer %= frameDuration;
      const rawNext = nextState.currentFrame + framesToAdvance;

      if (config.loop === false) {
        nextState.currentFrame = Math.min(config.totalFrames - 1, rawNext);
      } else if (config.pingPong && config.totalFrames > 1) {
        const cycleLen = (config.totalFrames - 1) * 2;
        nextState.currentFrame = rawNext % cycleLen;
      } else {
        nextState.currentFrame = rawNext % config.totalFrames;
      }
    }
    return nextState;
  }

  /**
   * Returns the exact source image and frame slice rect for masked/custom rendering.
   */
  getFrameSlice(
    state: SpriteAnimationState,
    loadedImages: Record<string, HTMLImageElement | null>,
  ): SpriteFrameSlice | null {
    const config = this.configs[state.currentAction];
    if (!config) return null;

    const img = loadedImages[config.imageUrl];
    if (!img || !img.complete || img.naturalWidth === 0) return null;

    const framesPerRow = Math.max(
      1,
      Math.floor(img.naturalWidth / config.frameWidth),
    );
    const startFrame = config.startFrame ?? 0;
    let localFrame = state.currentFrame;
    if (config.pingPong && config.totalFrames > 1) {
      const cycleLen = (config.totalFrames - 1) * 2;
      const pos = ((localFrame % cycleLen) + cycleLen) % cycleLen;
      localFrame = pos < config.totalFrames ? pos : cycleLen - pos;
    } else {
      localFrame = Math.max(
        0,
        Math.min(config.totalFrames - 1, localFrame),
      );
    }
    const sheetFrame = startFrame + localFrame;
    const sx = (sheetFrame % framesPerRow) * config.frameWidth;
    const sy = Math.floor(sheetFrame / framesPerRow) * config.frameHeight;

    return {
      img,
      sx,
      sy,
      sw: config.frameWidth,
      sh: config.frameHeight,
      actionKey: config.imageUrl,
      startFrame,
    };
  }

  /**
   * Draws the sprite to the canvas using preloaded images.
   */
  draw(
    ctx: CanvasRenderingContext2D,
    state: SpriteAnimationState,
    x: number,
    y: number,
    width: number,
    height: number,
    loadedImages: Record<string, HTMLImageElement | null>,
  ) {
    const slice = this.getFrameSlice(state, loadedImages);
    if (!slice) {
      ctx.fillStyle = '#ff6b2b';
      ctx.beginPath();
      ctx.arc(
        x + width / 2,
        y + height / 2,
        Math.max(1, Math.min(width, height) * 0.4),
        0,
        Math.PI * 2,
      );
      ctx.fill();
      return;
    }

    ctx.drawImage(
      slice.img,
      slice.sx,
      slice.sy,
      slice.sw,
      slice.sh,
      x,
      y,
      width,
      height,
    );
  }
}
