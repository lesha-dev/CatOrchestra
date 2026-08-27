// Animation playback + state machine, extracted from whiskas/index.html and
// generalized so each character on screen can own its own independent instance.

class AnimatedSprite {
  constructor(imgEl, animations, basePath) {
    this.imgEl = imgEl;
    this.animations = animations;
    this.basePath = basePath || '';
    this.currentAnimation = null;
    this.frameIndex = 0;
    this.onAnimationEnd = null;
    this.onAnimationLoop = null;
  }

  setAnimation(name, onEnd) {
    this.currentAnimation = this.animations.find(a => a.name === name);
    if (!this.currentAnimation) throw new Error('Unknown animation: ' + name);
    this.frameIndex = 0;
    this.onAnimationEnd = onEnd || null;
  }

  tick() {
    const anim = this.currentAnimation;
    if (!anim) return;
    const frame = anim.frames[this.frameIndex];
    this.imgEl.src = this.basePath + frame.url;
    this.imgEl.style.transform = 'translate(' + (-frame.pivot.x) + 'px, ' + (-frame.pivot.y) + 'px)';

    this.frameIndex++;
    if (this.frameIndex >= anim.frames.length) {
      if (this.onAnimationEnd) {
        const callback = this.onAnimationEnd;
        this.onAnimationEnd = null;
        callback();
      } else {
        this.frameIndex = 0;
        if (this.onAnimationLoop) this.onAnimationLoop();
      }
    }
  }
}

// Same shape as the state objects in whiskas/index.html: activate/deactivate,
// transitions triggered by animation-end callbacks.
const SleepState = {
  activate(ctx) { ctx.sprite.setAnimation('sleep'); },
  deactivate() {}
};

const WakingState = {
  activate(ctx) { ctx.sprite.setAnimation('sleep_to_sit', () => ctx.transitionTo(IdleState)); },
  deactivate() {}
};

// whiskas has no animation literally named "Idle" - "sit" is the awake/idle loop.
const IdleState = {
  activate(ctx) { ctx.sprite.setAnimation('sit'); },
  deactivate() {}
};

const GoingToSleepState = {
  activate(ctx) { ctx.sprite.setAnimation('sit_to_sleep', () => ctx.transitionTo(SleepState)); },
  deactivate() {}
};

class Character {
  constructor(imgEl, animations, basePath) {
    this.sprite = new AnimatedSprite(imgEl, animations, basePath);
    this.state = null;
    this.transitionTo(SleepState);
  }

  transitionTo(state) {
    if (this.state && this.state.deactivate) this.state.deactivate(this);
    this.state = state;
    state.activate(this);
  }

  wake() {
    if (this.state === SleepState) this.transitionTo(WakingState);
  }

  sleep() {
    if (this.state === IdleState || this.state === WakingState) this.transitionTo(GoingToSleepState);
  }

  tick() {
    this.sprite.tick();
  }
}
