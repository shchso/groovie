(() => {
  'use strict';

  if (window.grooviePhysics) return;

  const { Engine, Runner, Bodies, Composite, Body, Sleeping } = Matter;

  const art = document.querySelector('.hero-art');
  const folder = document.querySelector('.folder-top');
  const logo = document.querySelector('.hero-logo');

  if (!art || !folder || !logo) return;

  window.grooviePhysics = true;

  // =========================================
  // 1. ФИЗИЧЕСКИЙ МИР
  // =========================================

  const engine = Engine.create();

  engine.gravity.y = 1.05;
  engine.gravity.x = 0;

  engine.enableSleeping = true;

  engine.positionIterations = 12;
  engine.velocityIterations = 10;
  engine.constraintIterations = 4;

  const runner = Runner.create();

  const artRect = art.getBoundingClientRect();
  const folderRect = folder.getBoundingClientRect();
  const logoRect = logo.getBoundingClientRect();

  const width = art.clientWidth;
  const height = art.clientHeight;

  const folderLeft = folderRect.left - artRect.left;
  const folderTop = folderRect.top - artRect.top;

  // =========================================
  // 2. КОНТУР ПАПКИ
  // =========================================

  const SVG_WIDTH = 1386;
  const SVG_HEIGHT = 711;

  const folderPath = [
    'M417 0',
    'C428.046 0 437 8.95431 437 20',
    'V55.8086',
    'C437 61.3314 441.477 65.8086 447 65.8086',
    'H1350',
    'C1369.88 65.8086 1386 81.9263 1386 101.809',
    'V674.053',
    'C1386 693.935 1369.88 710.053 1350 710.053',
    'H36',
    'C16.1179 710.053 0.000196976 693.935 0 674.053',
    'V101.809',
    'C0 81.9263 16.1178 65.8086 36 65.8086',
    'H38',
    'C43.5228 65.8086 48 61.3314 48 55.8086',
    'V20',
    'C48 8.9543 56.9543 0 68 0',
    'H417 Z',
  ].join(' ');

  const svgNS = 'http://www.w3.org/2000/svg';

  const tempSvg = document.createElementNS(svgNS, 'svg');
  const path = document.createElementNS(svgNS, 'path');

  tempSvg.setAttribute('viewBox', `0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`);

  tempSvg.style.position = 'absolute';
  tempSvg.style.width = '0';
  tempSvg.style.height = '0';

  path.setAttribute('d', folderPath);

  tempSvg.appendChild(path);
  document.body.appendChild(tempSvg);

  const totalLength = path.getTotalLength();

  const scaleX = folderRect.width / SVG_WIDTH;
  const scaleY = folderRect.height / SVG_HEIGHT;

  const segmentCount = Math.ceil((totalLength * (scaleX + scaleY)) / 24);

  const polygon = [];

  for (let i = 0; i < segmentCount; i++) {
    const point = path.getPointAtLength((totalLength * i) / segmentCount);

    polygon.push({
      x: folderLeft + point.x * scaleX,
      y: folderTop + point.y * scaleY,
    });
  }

  tempSvg.remove();

  // =========================================
  // 3. СТЕНКИ ПАПКИ
  // =========================================

  const walls = [];

  const wallThickness = 38;
  const wallOverlap = 12;

  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const length = Math.hypot(dx, dy);

    if (length < 0.1) continue;

    const wall = Bodies.rectangle(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      length + wallOverlap,
      wallThickness,
      {
        isStatic: true,
        angle: Math.atan2(dy, dx),
        friction: 0.15,
        restitution: 0,
      },
    );

    walls.push(wall);
  }

  Composite.add(engine.world, walls);

  // =========================================
  // 4. ЛОМАНАЯ ГРАНИЦА НАД ЛОГОТИПОМ
  // =========================================

  const LOGO_LINE = [
    { x: 0.0, y: 0.3 },
    { x: 0.12, y: 0.3 },
    { x: 0.24, y: 0.29 },
    { x: 0.36, y: 0.28 },
    { x: 0.44, y: 0.26 },
    { x: 0.49, y: 0.22 },
    { x: 0.54, y: 0.14 },
    { x: 0.59, y: 0.1 },
    { x: 0.64, y: 0.14 },
    { x: 0.7, y: 0.2 },
    { x: 0.78, y: 0.23 },
    { x: 0.88, y: 0.24 },
    { x: 1.0, y: 0.24 },
  ];

  const logoLeft = logoRect.left - artRect.left;
  const logoTop = logoRect.top - artRect.top;

  const logoGap = 12;

  const logoPoints = LOGO_LINE.map((point) => ({
    x: logoLeft + logoRect.width * point.x,
    y: logoTop + logoRect.height * point.y - logoGap,
  }));

  const logoWalls = [];

  const logoWallThickness = 30;
  const logoWallOverlap = 18;

  for (let i = 0; i < logoPoints.length - 1; i++) {
    const a = logoPoints[i];
    const b = logoPoints[i + 1];

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const length = Math.hypot(dx, dy);

    if (length < 1) continue;

    const wall = Bodies.rectangle(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      length + logoWallOverlap,
      logoWallThickness,
      {
        isStatic: true,
        angle: Math.atan2(dy, dx),
        friction: 0.15,
        restitution: 0,
      },
    );

    logoWalls.push(wall);
  }

  Composite.add(engine.world, logoWalls);

  // =========================================
  // 5. ПРОВЕРКА ВНУТРИ ПАПКИ
  // =========================================

  function isInsidePolygon(x, y) {
    let inside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;

      const xj = polygon[j].x;
      const yj = polygon[j].y;

      const intersects =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

      if (intersects) inside = !inside;
    }

    return inside;
  }

  function isBodyInsideFolder(x, y, halfW, halfH) {
    const points = [
      [x, y],
      [x - halfW, y - halfH],
      [x + halfW, y - halfH],
      [x - halfW, y + halfH],
      [x + halfW, y + halfH],
    ];

    return points.every(([px, py]) => isInsidePolygon(px, py));
  }

  // =========================================
  // 6. ПОЛОЖЕНИЕ ГРАНИЦЫ ЛОГОТИПА
  // =========================================

  function getLogoBoundaryY(x) {
    const last = logoPoints.length - 1;

    if (x <= logoPoints[0].x) {
      return logoPoints[0].y;
    }

    if (x >= logoPoints[last].x) {
      return logoPoints[last].y;
    }

    for (let i = 0; i < last; i++) {
      const a = logoPoints[i];
      const b = logoPoints[i + 1];

      if (x >= a.x && x <= b.x) {
        const t = (x - a.x) / (b.x - a.x);

        return a.y + (b.y - a.y) * t;
      }
    }

    return logoPoints[last].y;
  }

  // =========================================
  // 7. БЕЗОПАСНЫЕ ПОЗИЦИИ ОБЪЕКТОВ
  // =========================================

  const safeCenter = {
    x: folderLeft + folderRect.width * 0.5,
    y: folderTop + folderRect.height * 0.35,
  };

  function findSafePosition(x, y, halfW, halfH) {
    const margin = 24;

    const topLimit = folderTop + margin + halfH;

    y = Math.max(y, topLimit);

    const boundary = getLogoBoundaryY(x);

    y = Math.min(y, boundary - halfH - margin);

    if (isBodyInsideFolder(x, y, halfW, halfH)) {
      return { x, y };
    }

    let low = 0;
    let high = 1;

    for (let i = 0; i < 30; i++) {
      const t = (low + high) / 2;

      const testX = safeCenter.x + (x - safeCenter.x) * t;

      const testY = safeCenter.y + (y - safeCenter.y) * t;

      if (isBodyInsideFolder(testX, testY, halfW, halfH)) {
        low = t;
      } else {
        high = t;
      }
    }

    return {
      x: safeCenter.x + (x - safeCenter.x) * low,
      y: safeCenter.y + (y - safeCenter.y) * low,
    };
  }

  // =========================================
  // 8. ИНТЕРАКТИВНЫЕ ЭЛЕМЕНТЫ
  // =========================================

  const bubbles = [...document.querySelectorAll('.bubble')];

  const decorations = [
    ...document.querySelectorAll('.hero-star, .hero-dollar, .hero-rec'),
  ];

  const interactiveElements = [...bubbles, ...decorations];

  const physicalBodies = [];

  // =========================================
  // 9. СОЗДАНИЕ ФИЗИЧЕСКИХ ОБЪЕКТОВ
  // =========================================

  interactiveElements.forEach((element) => {
    const rect = element.getBoundingClientRect();

    const elementWidth = rect.width;
    const elementHeight = rect.height;

    let x;
    let y;

    if (element.classList.contains('bubble')) {
      x = (width * Number(element.dataset.x)) / 100;
      y = (height * Number(element.dataset.y)) / 100;
    } else {
      x = rect.left - artRect.left + elementWidth / 2;
      y = rect.top - artRect.top + elementHeight / 2;
    }

    const halfW = elementWidth / 2;
    const halfH = elementHeight / 2;

    const safe = findSafePosition(x, y, halfW, halfH);

    x = safe.x;
    y = safe.y;

    element.style.left = '0px';
    element.style.top = '0px';
    element.style.position = 'absolute';

    const body = Bodies.rectangle(x, y, elementWidth, elementHeight, {
      restitution: 0.02,
      friction: 0.25,
      frictionStatic: 0.6,
      frictionAir: 0.045,
      density: 0.001,

      chamfer: {
        radius: Math.min(elementHeight / 2, 30),
      },

      sleepThreshold: 60,
    });

    body.element = element;

    physicalBodies.push(body);
  });

  Composite.add(engine.world, physicalBodies);

  // =========================================
  // 10. УПРАВЛЕНИЕ ПЕРЕТАСКИВАНИЕМ
  // =========================================

  const bodyByElement = new Map();

  physicalBodies.forEach((body) => {
    bodyByElement.set(body.element, body);
  });

  let activeDrag = null;

  // Координаты курсора относительно физического мира.

  function getPointerPosition(event) {
    const rect = art.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left) * (art.clientWidth / rect.width),

      y: (event.clientY - rect.top) * (art.clientHeight / rect.height),
    };
  }

  // Поиск тела под курсором.

  function getInteractiveBody(target) {
    if (!(target instanceof Element)) return null;

    const element = target.closest(
      '.bubble, .hero-star, .hero-dollar, .hero-rec',
    );

    if (!element) return null;

    return bodyByElement.get(element) || null;
  }

  // Проверка допустимого положения при перетаскивании.

  function isDragPositionValid(body, x, y) {
    const halfW = body.bounds.max.x - body.bounds.min.x;
    const halfH = body.bounds.max.y - body.bounds.min.y;

    const actualHalfW = halfW / 2;
    const actualHalfH = halfH / 2;

    // Объект должен оставаться внутри папки.

    if (!isBodyInsideFolder(x, y, actualHalfW, actualHalfH)) {
      return false;
    }

    // Объект не должен заходить за верхнюю границу логотипа.

    const leftBoundary = getLogoBoundaryY(x - actualHalfW);

    const rightBoundary = getLogoBoundaryY(x + actualHalfW);

    const lowestBoundary = Math.min(leftBoundary, rightBoundary);

    const margin = 12;

    if (y + actualHalfH > lowestBoundary - margin) {
      return false;
    }

    return true;
  }

  // Захват объекта.

  art.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;

    const body = getInteractiveBody(event.target);

    if (!body) return;

    event.preventDefault();

    const pointer = getPointerPosition(event);

    Sleeping.set(body, false);

    Body.setVelocity(body, {
      x: 0,
      y: 0,
    });

    Body.setAngularVelocity(body, 0);

    activeDrag = {
      body,
      pointerId: event.pointerId,

      offsetX: body.position.x - pointer.x,
      offsetY: body.position.y - pointer.y,

      lastTime: event.timeStamp,

      velocityX: 0,
      velocityY: 0,
    };

    art.setPointerCapture(event.pointerId);
  });

  // Движение объекта за курсором.

  art.addEventListener('pointermove', (event) => {
    if (!activeDrag) return;

    if (event.pointerId !== activeDrag.pointerId) return;

    const drag = activeDrag;
    const body = drag.body;

    const pointer = getPointerPosition(event);

    const targetX = pointer.x + drag.offsetX;
    const targetY = pointer.y + drag.offsetY;

    // Не выпускаем объект за границы папки и логотипа.

    if (!isDragPositionValid(body, targetX, targetY)) {
      return;
    }

    const deltaTime = Math.max(event.timeStamp - drag.lastTime, 1);

    const deltaX = targetX - body.position.x;
    const deltaY = targetY - body.position.y;

    // Сохраняем скорость движения для последующего броска.

    drag.velocityX = (deltaX / deltaTime) * 16.67;
    drag.velocityY = (deltaY / deltaTime) * 16.67;

    drag.lastTime = event.timeStamp;

    // Перемещаем физическое тело.

    Body.setPosition(body, {
      x: targetX,
      y: targetY,
    });

    Body.setVelocity(body, {
      x: 0,
      y: 0,
    });

    Body.setAngularVelocity(body, 0);

    Sleeping.set(body, false);
  });

  // Отпускание объекта.

  function releaseDraggedObject(event) {
    if (!activeDrag) return;

    if (event.pointerId !== activeDrag.pointerId) return;

    const drag = activeDrag;

    const maxVelocity = 25;

    const velocityX = Math.max(
      -maxVelocity,
      Math.min(maxVelocity, drag.velocityX),
    );

    const velocityY = Math.max(
      -maxVelocity,
      Math.min(maxVelocity, drag.velocityY),
    );

    Body.setVelocity(drag.body, {
      x: velocityX,
      y: velocityY,
    });

    Sleeping.set(drag.body, false);

    activeDrag = null;

    if (art.hasPointerCapture(event.pointerId)) {
      art.releasePointerCapture(event.pointerId);
    }
  }

  art.addEventListener('pointerup', releaseDraggedObject);

  art.addEventListener('pointercancel', releaseDraggedObject);

  art.addEventListener('lostpointercapture', (event) => {
    if (activeDrag && event.pointerId === activeDrag.pointerId) {
      activeDrag = null;
    }
  });

  // =========================================
  // 11. ЗАПУСК ФИЗИКИ
  // =========================================

  Runner.run(runner, engine);

  // =========================================
  // 12. ОБНОВЛЕНИЕ ПОЗИЦИЙ ЭЛЕМЕНТОВ
  // =========================================

  function updatePhysics() {
    physicalBodies.forEach((body) => {
      const element = body.element;

      const x = body.position.x;
      const y = body.position.y;
      const angle = body.angle;

      const w = element.offsetWidth;
      const h = element.offsetHeight;

      element.style.transform = `translate3d(${x - w / 2}px, ${y - h / 2}px, 0) rotate(${angle}rad)`;
    });

    requestAnimationFrame(updatePhysics);
  }

  updatePhysics();
})();

// =========================================
// 13. ВЫДВИЖЕНИЕ ЗАДНИХ ПАПОК
// =========================================

const backFolders = [
  document.querySelector('.folder-back-2'),
  document.querySelector('.folder-back-3'),
].filter(Boolean);

const folderArt = document.querySelector('.hero-art');

backFolders.forEach((folder) => {
  folder.style.transition = 'transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)';

  folder.style.transform = 'translateY(0)';
});

if (folderArt) {
  folderArt.addEventListener('pointerover', (event) => {
    if (!(event.target instanceof Element)) return;

    const folder = event.target.closest('.folder-back-2, .folder-back-3');

    if (!folder) return;

    folder.style.transform = 'translateY(-1.5vw)';
  });

  folderArt.addEventListener('pointerout', (event) => {
    if (!(event.target instanceof Element)) return;

    const folder = event.target.closest('.folder-back-2, .folder-back-3');

    if (!folder) return;

    if (folder.contains(event.relatedTarget)) return;

    folder.style.transform = 'translateY(0)';
  });
}

// =========================================
// 14. HOVER-АНИМАЦИЯ ЗАДНИХ ПАПОК
// =========================================

(() => {
  const initFolderHover = () => {
    const pairs = [
      {
        zone: document.querySelector('.folder-hover-zone-3'),
        folder: document.querySelector('.folder-back-3'),
      },
      {
        zone: document.querySelector('.folder-hover-zone-2'),
        folder: document.querySelector('.folder-back-2'),
      },
    ];

    pairs.forEach(({ zone, folder }) => {
      if (!zone || !folder) return;

      zone.addEventListener('mouseenter', () => {
        folder.classList.add('folder-lifted');
      });

      zone.addEventListener('mouseleave', () => {
        folder.classList.remove('folder-lifted');
      });
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFolderHover);
  } else {
    initFolderHover();
  }
})();
(() => {
  'use strict';

  const second = document.querySelector('.second');

  if (!second || second.dataset.animationReady === 'true') return;

  second.dataset.animationReady = 'true';

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          second.classList.add('is-visible');
        } else {
          second.classList.remove('is-visible');
        }
      });
    },
    {
      threshold: 0.2,
    },
  );

  observer.observe(second);
})();
(() => {
  const third = document.querySelector('.third');

  if (!third) return;

  if (third.dataset.animationReady) return;
  third.dataset.animationReady = 'true';

  let wasVisible = false;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !wasVisible) {
          third.classList.add('is-visible');
          wasVisible = true;
        }

        if (!entry.isIntersecting && wasVisible) {
          third.classList.remove('is-visible');
          wasVisible = false;
        }
      });
    },
    {
      threshold: 0.15,
    },
  );

  observer.observe(third);
})();
(() => {
  'use strict';

  const last = document.querySelector('.last');

  if (!last || last.dataset.finalReady === 'true') return;

  last.dataset.finalReady = 'true';

  const envelope = last.querySelector('.final-envelope-position');

  if (!envelope) return;

  let animationStarted = false;
  let previousScrollY = window.scrollY;
  let ticking = false;
  let flipTimer = null;

  // Насколько заранее начинается притяжение
  const startPoint = window.innerHeight * 1.15;

  // Точка, в которой конверт полностью на месте
  const endPoint = window.innerHeight * 0.35;

  function smoothStep(value) {
    return value * value * (3 - 2 * value);
  }

  function updateEnvelope() {
    const currentScrollY = window.scrollY;
    const scrollingDown = currentScrollY > previousScrollY;

    previousScrollY = currentScrollY;

    if (animationStarted || !scrollingDown) {
      ticking = false;
      return;
    }

    const top = last.getBoundingClientRect().top;

    // Прогресс притяжения от 0 до 1
    let progress = (startPoint - top) / (startPoint - endPoint);

    progress = Math.max(0, Math.min(1, progress));

    const eased = smoothStep(progress);

    const translateY = 15 * (1 - eased);
    const scale = 0.94 + 0.06 * eased;
    const opacity = eased;

    envelope.style.opacity = opacity;
    envelope.style.transform = `translate(-50%, calc(-50% + ${translateY}vw)) scale(${scale})`;

    // Когда конверт полностью притянулся,
    // запускаем переворот.
    if (progress >= 1) {
      animationStarted = true;

      envelope.style.opacity = '1';
      envelope.style.transform = 'translate(-50%, -50%) scale(1)';

      flipTimer = setTimeout(() => {
        last.classList.add('is-flipped');
      }, 350);
    }

    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateEnvelope);
        ticking = true;
      }
    },
    { passive: true },
  );
})();
(() => {
  'use strict';

  const second = document.querySelector('.second');
  const motion = second?.querySelector('.second-motion');

  if (!second || !motion || motion.dataset.ready === 'true') return;

  motion.dataset.ready = 'true';

  const word = motion.querySelector('.motion-word');

  const phrases = [
    'ВЕСТИ БЛОГ',
    'МОНЕТИЗИРОВАТЬ ТВОРЧЕСТВО',
    'НЕ БОЯТЬСЯ КАМЕРЫ',
  ];

  let index = 0;
  let timers = [];
  let running = false;

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function later(callback, delay) {
    timers.push(setTimeout(callback, delay));
  }

  function reset() {
    motion.className = 'second-motion';
  }

  function play() {
    if (!running) return;

    reset();

    word.textContent = phrases[index];

    // Появляется крест и надпись
    later(() => {
      if (!running) return;
      motion.classList.add('motion-cross');
    }, 50);

    // Крест расширяется в прямоугольник
    later(() => {
      if (!running) return;
      motion.classList.add('motion-rectangle');
    }, 700);

    // Появляется слово
    later(() => {
      if (!running) return;
      motion.classList.add('motion-word-visible');
    }, 1250);

    // Прямоугольник исчезает
    later(() => {
      if (!running) return;
      motion.classList.add('motion-reset');
    }, 3000);

    // Переход к следующей фразе
    later(() => {
      if (!running) return;

      index = (index + 1) % phrases.length;
      play();
    }, 3600);
  }

  function start() {
    if (running) return;

    running = true;
    index = 0;
    play();
  }

  function stop() {
    running = false;
    clearTimers();
    reset();
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          start();
        } else {
          stop();
        }
      });
    },
    {
      threshold: 0.2,
    },
  );

  observer.observe(second);
})();

// =========================================
// 15. ОТПРАВКА ФОРМЫ + ЯНДЕКС МЕТРИКА
// =========================================

(() => {
  'use strict';

  const form = document.querySelector('.final-form-fields');
  const message = document.querySelector('.final-form-message');

  if (!form || !message || form.dataset.submitReady === 'true') {
    return;
  }

  form.dataset.submitReady = 'true';

  const button = form.querySelector('button[type="submit"]');
  const originalButtonText = button.textContent;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (button.disabled) return;

    button.disabled = true;
    button.textContent = 'ОТПРАВЛЯЕМ...';
    message.textContent = '';

    try {
      const endpoint = form.action.replace(
        'https://formsubmit.co/',
        'https://formsubmit.co/ajax/',
      );

      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok || result.success !== 'true') {
        throw new Error(result.message || 'Ошибка отправки');
      }

      // Успешная заявка — фиксируем цель в Метрике.
      if (typeof window.ym === 'function') {
        window.ym(115289985, 'reachGoal', 'form_submit');
      }

      message.textContent = 'ЗАЯВКА УСПЕШНО ОТПРАВЛЕНА!';
      form.reset();
    } catch (error) {
      console.error('Ошибка отправки формы:', error);

      message.textContent = 'НЕ УДАЛОСЬ ОТПРАВИТЬ ЗАЯВКУ. ПОПРОБУЙТЕ ЕЩЁ РАЗ.';
    } finally {
      button.disabled = false;
      button.textContent = originalButtonText;
    }
  });
})();
