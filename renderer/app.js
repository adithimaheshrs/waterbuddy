(function () {
  const wrap = document.getElementById('character-wrap');
  const characterImg = document.getElementById('character-img');
  const canvas = document.getElementById('character-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const moodBadge = document.getElementById('mood-badge');
  const sparkles = document.getElementById('sparkles');

  const bubble = document.getElementById('bubble');
  const bubbleText = document.getElementById('bubble-text');
  const btnDrank = document.getElementById('btn-drank');
  const btnSnooze = document.getElementById('btn-snooze');

  const WALK_STEP_MS = 160;
  const WALK_TRAVEL_MS = 900;
  const SAD_HOLD_MS = 1400;
  const HAPPY_HOLD_MS = 1700;
  const THUMBSUP_AT_MS = 700;

  // Optimistically assume the custom photo will load; fall back to the
  // procedural droplet if it 404s or fails to decode.
  let imageMode = true;
  characterImg.addEventListener('error', () => {
    imageMode = false;
    characterImg.classList.add('hidden');
    canvas.classList.add('active');
  });
  characterImg.src = '../assets/buddy.png'; 

  let currentState = 'hidden';
  let walkTimer = null;
  let blinkTimer = null;
  let blinkResetTimer = null;

  function renderCanvas(opts) {
    if (!imageMode) Sprite.draw(ctx, opts);
  }

  function startWalkCycle() {
    wrap.classList.add('walking');
    let phase = 0;
    renderCanvas({ armPose: 'walk-a', legPose: 'walk-a' });
    stopWalkCycle();
    walkTimer = setInterval(() => {
      phase = 1 - phase;
      renderCanvas({ armPose: phase ? 'walk-b' : 'walk-a', legPose: phase ? 'walk-b' : 'walk-a' });
    }, WALK_STEP_MS);
  }

  function stopWalkCycle() {
    wrap.classList.remove('walking');
    if (walkTimer) {
      clearInterval(walkTimer);
      walkTimer = null;
    }
  }

  function stopIdleBlink() {
    if (blinkTimer) {
      clearInterval(blinkTimer);
      blinkTimer = null;
    }
    if (blinkResetTimer) {
      clearTimeout(blinkResetTimer);
      blinkResetTimer = null;
    }
  }

  function startIdleBlink() {
    stopIdleBlink();
    if (imageMode) return; // the photo doesn't need a synthetic blink
    blinkTimer = setInterval(() => {
      if (currentState !== 'idle') return;
      renderCanvas({ armPose: 'idle', legPose: 'stand', blink: true });
      blinkResetTimer = setTimeout(() => {
        if (currentState === 'idle') renderCanvas({ armPose: 'idle', legPose: 'stand', blink: false });
      }, 150);
    }, 2600 + Math.random() * 1800);
  }

  function clearMood() {
    characterImg.classList.remove('mood-sad', 'mood-happy');
    moodBadge.classList.remove('visible');
    sparkles.classList.remove('visible');
  }

  function walkIn() {
    currentState = 'walking-in';
    bubble.classList.remove('visible');
    wrap.classList.remove('walk-out-anim');
    wrap.classList.remove('bob');
    clearMood();
    startWalkCycle();

    wrap.offsetHeight; // force reflow so the transition reliably plays
    wrap.classList.add('walk-in-anim');

    setTimeout(() => {
      stopWalkCycle();
      enterIdle();
    }, WALK_TRAVEL_MS);
  }

  function enterIdle() {
    currentState = 'idle';
    wrap.classList.add('bob');
    renderCanvas({ armPose: 'idle', legPose: 'stand' });
    bubbleText.textContent = 'Time to hydrate! 💧';
    bubble.classList.add('visible');
    startIdleBlink();
  }

  function playSadThenOut() {
    currentState = 'sad';
    stopIdleBlink();
    wrap.classList.remove('bob');
    bubble.classList.remove('visible');
    characterImg.classList.add('mood-sad');
    moodBadge.textContent = '😢';
    moodBadge.classList.add('visible');

    let tearPhase = 0;
    renderCanvas({ armPose: 'droop', legPose: 'stand', expression: 'sad', tearPhase });
    const sadTimer = setInterval(() => {
      tearPhase += 0.12;
      renderCanvas({ armPose: 'droop', legPose: 'stand', expression: 'sad', tearPhase });
    }, 60);

    setTimeout(() => {
      clearInterval(sadTimer);
      walkOut();
    }, SAD_HOLD_MS);
  }

  function playHappyThenOut() {
    currentState = 'happy';
    stopIdleBlink();
    wrap.classList.remove('bob');
    bubble.classList.remove('visible');
    characterImg.classList.add('mood-happy');
    sparkles.classList.add('visible');

    let sparklePhase = 0;
    renderCanvas({ armPose: 'raised', legPose: 'stand', expression: 'happy', sparklePhase });
    const happyTimer = setInterval(() => {
      sparklePhase += 0.25;
      const armPose = currentState === 'happy-thumbsup' ? 'thumbsup' : 'raised';
      renderCanvas({ armPose, legPose: 'stand', expression: 'happy', sparklePhase });
    }, 80);

    setTimeout(() => {
      currentState = 'happy-thumbsup';
      moodBadge.textContent = '👍';
      moodBadge.classList.add('visible');
    }, THUMBSUP_AT_MS);

    setTimeout(() => {
      clearInterval(happyTimer);
      walkOut();
    }, HAPPY_HOLD_MS);
  }

  function walkOut() {
    currentState = 'walking-out';
    startWalkCycle();
    wrap.classList.remove('walk-in-anim');
    wrap.classList.add('walk-out-anim');

    setTimeout(() => {
      stopWalkCycle();
      currentState = 'hidden';
      wrap.classList.remove('walk-out-anim');
      clearMood();
      window.waterbuddy.animationDone();
    }, WALK_TRAVEL_MS);
  }

  btnDrank.addEventListener('click', () => {
    if (currentState !== 'idle') return;
    window.waterbuddy.drankWater();
    playHappyThenOut();
  });

  btnSnooze.addEventListener('click', () => {
    if (currentState !== 'idle') return;
    window.waterbuddy.snooze();
    playSadThenOut();
  });

  window.waterbuddy.onShow(() => {
    walkIn();
  });

  window.waterbuddy.onAutoTimeout(() => {
    if (currentState === 'idle') {
      playSadThenOut();
    }
  });

  window.waterbuddy.onForceState((state) => {
    if (state === 'idle') {
      walkIn();
    } else if (state === 'sad') {
      wrap.classList.add('walk-in-anim');
      enterIdle();
      setTimeout(playSadThenOut, 50);
    } else if (state === 'happy') {
      wrap.classList.add('walk-in-anim');
      enterIdle();
      setTimeout(playHappyThenOut, 50);
    }
  });

  renderCanvas({ armPose: 'idle', legPose: 'stand' });
})();
