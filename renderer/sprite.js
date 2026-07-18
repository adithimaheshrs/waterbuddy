// Procedural pixel-art droplet character.
// Drawn as vector paths on a low-resolution canvas (40x48), then scaled up
// with image-rendering: pixelated in CSS so every stroke lands on a crisp,
// blocky "pixel" grid. No external image assets.

(function () {
  const W = 40;
  const H = 48;

  const COLORS = {
    body: '#5fb0e0',
    outline: '#123a5e',
    highlight: '#d8f3ff',
    white: '#ffffff',
    pupil: '#123a5e',
    blush: '#ff9eb0',
    tear: '#9fd8f5',
    mouth: '#123a5e',
  };

  function bodyPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(20, 5);
    ctx.bezierCurveTo(11, 16, 5, 26, 5, 33);
    ctx.arc(20, 33, 15, Math.PI, 0, true);
    ctx.bezierCurveTo(35, 26, 29, 16, 20, 5);
    ctx.closePath();
  }

  function drawBody(ctx) {
    bodyPath(ctx);
    ctx.fillStyle = COLORS.body;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = COLORS.highlight;
    ctx.beginPath();
    ctx.ellipse(13, 15, 3, 5.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function strokeLimb(ctx, points, width) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = width + 2;
    ctx.stroke();
    ctx.strokeStyle = COLORS.body;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const ARM_POSES = {
    'walk-a': { left: [[9, 27], [1, 31]], right: [[31, 27], [39, 22]] },
    'walk-b': { left: [[9, 27], [1, 22]], right: [[31, 27], [39, 31]] },
    idle: { left: [[9, 27], [1, 28]], right: [[31, 27], [39, 28]] },
    droop: { left: [[9, 27], [6, 42]], right: [[31, 27], [34, 42]] },
    raised: { left: [[9, 24], [3, 5]], right: [[31, 24], [37, 5]] },
  };

  function drawArms(ctx, armPose) {
    if (armPose === 'thumbsup') {
      strokeLimb(ctx, [[9, 27], [6, 41]], 5);
      strokeLimb(ctx, [[31, 26], [33, 17], [23, 15]], 5);

      ctx.fillStyle = COLORS.body;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(22, 14, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(22, 9, 1.6, 3, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }
    const pose = ARM_POSES[armPose] || ARM_POSES.idle;
    strokeLimb(ctx, pose.left, 5);
    strokeLimb(ctx, pose.right, 5);
  }

  const LEG_POSES = {
    'walk-a': { left: [[16, 44], [10, 47]], right: [[24, 44], [22, 43]] },
    'walk-b': { left: [[16, 44], [18, 43]], right: [[24, 44], [30, 47]] },
    stand: { left: [[16, 44], [15, 47]], right: [[24, 44], [25, 47]] },
  };

  function drawLegs(ctx, legPose) {
    const pose = LEG_POSES[legPose] || LEG_POSES.stand;
    strokeLimb(ctx, pose.left, 4.5);
    strokeLimb(ctx, pose.right, 4.5);
  }

  function drawSparkles(ctx, phase) {
    const spots = [[4, 8], [36, 6], [8, 40], [33, 38]];
    spots.forEach(([x, y], i) => {
      const a = 0.35 + 0.5 * Math.abs(Math.sin(phase + i * 1.3));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = COLORS.highlight;
      ctx.beginPath();
      ctx.moveTo(x, y - 2.5);
      ctx.lineTo(x + 1, y);
      ctx.lineTo(x, y + 2.5);
      ctx.lineTo(x - 1, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  function drawFace(ctx, { expression, blink, tearPhase, sparklePhase }) {
    const leftEye = [14, 24];
    const rightEye = [26, 24];

    if (expression === 'sad') {
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(9, 18);
      ctx.lineTo(16, 21);
      ctx.moveTo(31, 18);
      ctx.lineTo(24, 21);
      ctx.stroke();

      [leftEye, rightEye].forEach(([x, y]) => {
        ctx.fillStyle = COLORS.white;
        ctx.beginPath();
        ctx.arc(x, y + 2, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLORS.pupil;
        ctx.beginPath();
        ctx.arc(x, y + 3.2, 1.3, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.strokeStyle = COLORS.mouth;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(20, 33, 3, Math.PI * 1.15, Math.PI * 1.85, true);
      ctx.stroke();

      const t = tearPhase % 1;
      const ty = 28 + t * 8;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = COLORS.tear;
      ctx.beginPath();
      ctx.moveTo(rightEye[0] + 1, ty - 2);
      ctx.quadraticCurveTo(rightEye[0] + 3, ty + 2, rightEye[0] + 1, ty + 4);
      ctx.quadraticCurveTo(rightEye[0] - 1, ty + 2, rightEye[0] + 1, ty - 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (expression === 'happy') {
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      [leftEye, rightEye].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y + 2, 3.4, Math.PI * 1.15, Math.PI * 1.85, true);
        ctx.stroke();
      });

      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = COLORS.blush;
      ctx.beginPath();
      ctx.ellipse(9, 29, 2.6, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(31, 29, 2.6, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = COLORS.mouth;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(20, 29, 5, Math.PI * 0.1, Math.PI * 0.9, false);
      ctx.stroke();

      drawSparkles(ctx, sparklePhase);
      return;
    }

    [leftEye, rightEye].forEach(([x, y]) => {
      if (blink) {
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y);
        ctx.lineTo(x + 2.6, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = COLORS.white;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLORS.pupil;
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    ctx.strokeStyle = COLORS.mouth;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(20, 28, 3.5, Math.PI * 0.15, Math.PI * 0.85, false);
    ctx.stroke();
  }

  function draw(ctx, opts) {
    const {
      armPose = 'idle',
      legPose = 'stand',
      expression = 'neutral',
      blink = false,
      tearPhase = 0,
      sparklePhase = 0,
    } = opts || {};
    ctx.clearRect(0, 0, W, H);
    drawLegs(ctx, legPose);
    drawArms(ctx, armPose);
    drawBody(ctx);
    drawFace(ctx, { expression, blink, tearPhase, sparklePhase });
  }

  window.Sprite = { draw, W, H };
})();
