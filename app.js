(() => {
  "use strict";

  const MIN_START_MIN = 18 * 60; // 18:00
  const LATE_THRESHOLD_MIN = 21 * 60; // Sau 21:00 là sát giờ xem phim 23:00
  const MAX_START_MIN = 22 * 60; // 22:00 (ăn 1 tiếng là vừa kịp phim 23:00)
  const MOVIE_TIME_MIN = 23 * 60; // Cố định 23:00
  const DINNER_DURATION_MIN = 60; // Thời gian ăn 1 tiếng

  const QUICK_TIME_SLOTS = [
    18 * 60,
    18 * 60 + 30,
    19 * 60,
    19 * 60 + 30,
    20 * 60,
    20 * 60 + 30,
    21 * 60,
    21 * 60 + 30,
    22 * 60,
  ];

  const PART2_OPTIONS = [
    { category: "cafe", type: "Đi cafe", place: "Tiny Cafe" },
    { category: "cafe", type: "Đi cafe", place: "Nhà Gỗ" },
    { category: "walk", type: "Đi dạo", place: "Công viên Thiên văn học" },
    { category: "walk", type: "Đi dạo", place: "Hồ Văn Quán" },
  ];

  const DODGE_MESSAGES = [
    "Ơ kìa, chị bấm nhầm nút hả? 😜",
    "Nút hồng bên kia dễ thương hơn nhiều đó chị ơi!",
    "Nút này biết chạy trốn nè, không bấm được đâu ạ~ 💨",
    "Đừng chê em mà, em buồn thật đấy 🥺",
    "Không bấm từ chối được đâu chị ơi, đi với em nhé 💖",
  ];

  const state = {
    currentStepId: "step-intro",
    food: null,
    foodWasRandom: false,
    startTimeMin: null,
    part2Category: null,
    part2Type: null,
    part2Place: null,
    part2WasRandom: false,
    dodgeCount: 0,
    isSpinning: false,
    fireworksRafId: null,
    fireworksIntervalId: null,
  };

  // DOM helpers
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const els = {
    progressWrap: $("#progress-wrap"),
    progressFill: $("#progress-fill"),
    progressLabel: $("#progress-label"),
    floatingParticles: $("#floating-particles"),
    confettiCanvas: $("#confetti-canvas"),

    btnAcceptInvite: $("#btn-accept-invite"),
    btnDodgeInvite: $("#btn-dodge-invite"),
    introActions: $("#intro-actions"),
    dodgeHint: $("#dodge-hint"),

    foodCards: $$("#food-grid .option-card"),
    btnRandomFood: $("#btn-random-food"),
    foodFeedback: $("#food-feedback"),
    btnNextFromFood: $("#btn-next-from-food"),

    timePills: $("#time-pills"),
    customTimeInput: $("#custom-time-input"),
    timeError: $("#time-error"),
    previewModeBadge: $("#preview-mode-badge"),
    liveTimeline: $("#live-timeline"),
    lateNotice: $("#late-notice"),
    btnNextFromTime: $("#btn-next-from-time"),

    part2Kicker: $("#part2-kicker"),
    part2Desc: $("#part2-desc"),
    tabCafe: $("#tab-cafe"),
    tabWalk: $("#tab-walk"),
    suboptionsCafe: $("#suboptions-cafe"),
    suboptionsWalk: $("#suboptions-walk"),
    part2Cards: $$("#step-part2 .option-card"),
    btnRandomCafe: $("#btn-random-cafe"),
    btnRandomWalk: $("#btn-random-walk"),
    btnRandomPart2All: $("#btn-random-part2-all"),
    part2Feedback: $("#part2-feedback"),
    btnNextFromPart2: $("#btn-next-from-part2"),

    finalTimeline: $("#final-timeline"),
    finalNote: $("#final-note"),
    btnCopyPlan: $("#btn-copy-plan"),
    btnRestart: $("#btn-restart"),
    copyStatus: $("#copy-status"),
  };

  function formatMinutes(totalMin) {
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  }

  function parseTimeString(value) {
    if (!value || !value.includes(":")) return null;
    const [hStr, mStr] = value.split(":");
    const hours = Number(hStr);
    const mins = Number(mStr);
    if (!Number.isInteger(hours) || !Number.isInteger(mins)) return null;
    return hours * 60 + mins;
  }

  function isLateSlot(startMin) {
    return typeof startMin === "number" && startMin > LATE_THRESHOLD_MIN;
  }

  function initFloatingParticles() {
    const symbols = ["✨", "💖", "🌸", "💫", "🍿"];
    const count = 14;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const span = document.createElement("span");
      span.className = "particle";
      span.textContent = symbols[i % symbols.length];
      span.style.left = `${Math.round(Math.random() * 94) + 3}%`;
      span.style.animationDuration = `${11 + Math.random() * 10}s`;
      span.style.animationDelay = `${-Math.random() * 14}s`;
      span.style.fontSize = `${13 + Math.round(Math.random() * 7)}px`;
      fragment.appendChild(span);
    }

    els.floatingParticles.appendChild(fragment);
  }

  function updateProgress() {
    const step = state.currentStepId;
    if (step === "step-intro") {
      els.progressWrap.classList.add("is-hidden");
      return;
    }

    els.progressWrap.classList.remove("is-hidden");
    const skipPart2 = isLateSlot(state.startTimeMin);
    const totalSteps = skipPart2 ? 2 : 3;

    if (step === "step-food") {
      els.progressFill.style.width = `${Math.round((1 / totalSteps) * 100)}%`;
      els.progressLabel.textContent = `Bước 1/${totalSteps}`;
    } else if (step === "step-time") {
      els.progressFill.style.width = `${Math.round((2 / totalSteps) * 100)}%`;
      els.progressLabel.textContent = `Bước 2/${totalSteps}`;
    } else if (step === "step-part2") {
      els.progressFill.style.width = "100%";
      els.progressLabel.textContent = "Bước 3/3";
    } else if (step === "step-summary") {
      els.progressFill.style.width = "100%";
      els.progressLabel.textContent = "Hoàn tất ✨";
    }
  }

  function goToStep(stepId) {
    if (state.isSpinning) return;

    $$(".step").forEach((el) => {
      el.classList.toggle("is-active", el.id === stepId);
    });
    state.currentStepId = stepId;
    updateProgress();

    if (stepId === "step-time") {
      renderTimePreview();
    } else if (stepId === "step-part2") {
      updatePart2Header();
    }

    if (stepId === "step-summary") {
      renderFinalSummary();
      startContinuousFireworks();
    } else {
      stopFireworks();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Playful dodging button in Intro — bounded inside introActions so it never clips
  function handleDodgeButton() {
    const container = els.introActions;
    const btn = els.btnDodgeInvite;
    const containerRect = container.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();

    const maxLeft = Math.max(8, containerRect.width - btnRect.width - 8);
    const maxTop = Math.max(8, containerRect.height - btnRect.height - 8);

    const currentLeft = btn.style.position === "absolute"
      ? parseFloat(btn.style.left) || 0
      : btnRect.left - containerRect.left;
    const currentTop = btn.style.position === "absolute"
      ? parseFloat(btn.style.top) || 0
      : btnRect.top - containerRect.top;

    if (btn.style.position !== "absolute") {
      btn.style.position = "absolute";
      btn.style.left = `${Math.round(currentLeft)}px`;
      btn.style.top = `${Math.round(currentTop)}px`;
      btn.style.zIndex = "5";
    }

    let nextLeft = Math.random() * maxLeft;
    let nextTop = Math.random() * maxTop;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const candidateLeft = 6 + Math.random() * Math.max(0, maxLeft - 6);
      const candidateTop = 4 + Math.random() * Math.max(0, maxTop - 4);
      const dist = Math.hypot(candidateLeft - currentLeft, candidateTop - currentTop);
      if (dist >= 75 || attempt === 7) {
        nextLeft = candidateLeft;
        nextTop = candidateTop;
        break;
      }
    }

    window.requestAnimationFrame(() => {
      btn.style.left = `${Math.round(nextLeft)}px`;
      btn.style.top = `${Math.round(nextTop)}px`;
    });

    const msgIndex = state.dodgeCount % DODGE_MESSAGES.length;
    els.dodgeHint.textContent = DODGE_MESSAGES[msgIndex];
    state.dodgeCount += 1;
  }

  // Roulette helper for random options
  function runRoulette(cards, buttonEl, onComplete) {
    if (state.isSpinning || cards.length === 0) return;
    state.isSpinning = true;
    buttonEl.classList.add("is-spinning");
    buttonEl.disabled = true;

    const totalTicks = 12;
    let tick = 0;
    let currentIdx = Math.floor(Math.random() * cards.length);

    const timer = window.setInterval(() => {
      cards.forEach((c) => c.classList.remove("is-roulette"));
      currentIdx = (currentIdx + 1 + Math.floor(Math.random() * (cards.length - 1))) % cards.length;
      cards[currentIdx].classList.add("is-roulette");
      tick += 1;

      if (tick >= totalTicks) {
        window.clearInterval(timer);
        cards.forEach((c) => c.classList.remove("is-roulette"));
        const chosenCard = cards[Math.floor(Math.random() * cards.length)];
        state.isSpinning = false;
        buttonEl.classList.remove("is-spinning");
        buttonEl.disabled = false;
        onComplete(chosenCard);
      }
    }, 80);
  }

  // Step 1: Food
  function selectFood(foodName, wasRandom) {
    state.food = foodName;
    state.foodWasRandom = wasRandom;

    els.foodCards.forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.food === foodName);
    });

    els.foodFeedback.classList.remove("is-hidden");
    els.foodFeedback.textContent = wasRandom
      ? `🎲 Vũ trụ đã chốt giúp chị món: ${foodName}! (Chị chưa ưng có thể chọn lại nha)`
      : `💖 Chị đã chọn món: ${foodName}`;

    els.btnNextFromFood.disabled = false;
    renderTimePreview();
  }

  // Step 2: Time & Live Schedule
  function buildTimePills() {
    const fragment = document.createDocumentFragment();
    QUICK_TIME_SLOTS.forEach((minutes) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "time-pill";
      btn.dataset.minutes = String(minutes);
      btn.textContent = formatMinutes(minutes);
      btn.addEventListener("click", () => selectStartTime(minutes, true));
      fragment.appendChild(btn);
    });

    els.timePills.appendChild(fragment);
  }

  function selectStartTime(minutes, syncInput) {
    state.startTimeMin = minutes;
    els.timeError.classList.add("is-hidden");

    $$("#time-pills .time-pill").forEach((pill) => {
      pill.classList.toggle("is-selected", Number(pill.dataset.minutes) === minutes);
    });

    if (syncInput) {
      els.customTimeInput.value = formatMinutes(minutes);
    }

    // If user changes from <= 21:00 to > 21:00, clear part 2 selection cleanly
    if (isLateSlot(minutes)) {
      resetPart2Selection();
      els.btnNextFromTime.textContent = "Xem lịch trình chốt kèo ✨";
    } else {
      els.btnNextFromTime.textContent = "Tiếp theo: Chọn Phần 2 →";
    }

    els.btnNextFromTime.disabled = false;
    updateProgress();
    renderTimePreview();
  }

  function renderTimePreview() {
    const start = state.startTimeMin;
    const foodLabel = state.food || "Món đã chọn";

    if (start === null) {
      els.previewModeBadge.classList.add("is-hidden");
      els.lateNotice.classList.add("is-hidden");
      els.liveTimeline.innerHTML = `
        <li class="timeline-item">
          <span class="timeline-time">--:--</span>
          <div>
            <div class="timeline-body-title">Chị chọn giờ ở trên để xem lịch trình tự động nha</div>
            <div class="timeline-body-sub">Ăn tối 1 tiếng • Phần 2 linh hoạt • Phim cố định 23:00</div>
          </div>
        </li>
      `;
      return;
    }

    const dinnerEnd = start + DINNER_DURATION_MIN;
    const late = isLateSlot(start);

    els.previewModeBadge.classList.toggle("is-hidden", !late);
    els.previewModeBadge.classList.toggle("is-compact", late);
    els.previewModeBadge.textContent = late ? "Bỏ Phần 2 (sát giờ)" : "";

    const part2TimeText = `${formatMinutes(dinnerEnd)} – 23:00`;
    const part2ChoiceText = state.part2Place
      ? `${state.part2Type}: ${state.part2Place}`
      : "Đi cafe hoặc đi dạo (chọn ở bước sau)";

    const itemsHtml = [
      `
        <li class="timeline-item">
          <span class="timeline-time">${formatMinutes(start)} – ${formatMinutes(dinnerEnd)}</span>
          <div>
            <div class="timeline-body-title">Phần 1: Đi ăn ${foodLabel}</div>
            <div class="timeline-body-sub">Thời gian ăn 1 tiếng (${formatMinutes(start)} + 1 tiếng)</div>
          </div>
        </li>
      `,
      late
        ? `
          <li class="timeline-item is-skipped">
            <span class="timeline-time">Đã bỏ qua</span>
            <div>
              <div class="timeline-body-title">Phần 2: Đi cafe / Đi dạo</div>
              <div class="timeline-body-sub">Bỏ qua vì xuất phát sau 21:00 khá sát giờ phim</div>
            </div>
          </li>
        `
        : `
          <li class="timeline-item">
            <span class="timeline-time">${part2TimeText}</span>
            <div>
              <div class="timeline-body-title">Phần 2: ${part2ChoiceText}</div>
              <div class="timeline-body-sub">Thong thả chill trước khi vào rạp</div>
            </div>
          </li>
        `,
      `
        <li class="timeline-item">
          <span class="timeline-time">${formatMinutes(MOVIE_TIME_MIN)}</span>
          <div>
            <div class="timeline-body-title">Phần 3: Xem phim đêm 🎬</div>
            <div class="timeline-body-sub">Lịch cố định lúc 23:00</div>
          </div>
        </li>
      `,
    ];

    els.liveTimeline.innerHTML = itemsHtml.join("");

    if (late) {
      els.lateNotice.textContent =
        "💡 Vì chị chọn sau 21:00 (sát giờ xem phim 23:00), tụi mình sẽ bỏ Phần 2 để ăn uống thong thả và di chuyển vừa kịp giờ chiếu nhé ạ!";
      els.lateNotice.classList.remove("is-hidden");
    } else {
      els.lateNotice.classList.add("is-hidden");
    }
  }

  // Step 3: Part 2
  function updatePart2Header() {
    if (state.startTimeMin === null) return;
    const dinnerEnd = formatMinutes(state.startTimeMin + DINNER_DURATION_MIN);
    els.part2Kicker.textContent = `Phần 2 • ${dinnerEnd} – 23:00`;
    els.part2Desc.textContent = `Ăn xong lúc ${dinnerEnd} vẫn còn thời gian chill trước giờ phim 23:00 — chị thích đi đâu nè?`;
  }

  function showPart2Category(category) {
    state.part2Category = category;
    const isCafe = category === "cafe";

    els.tabCafe.classList.toggle("is-active", isCafe);
    els.tabCafe.setAttribute("aria-selected", String(isCafe));

    els.tabWalk.classList.toggle("is-active", !isCafe);
    els.tabWalk.setAttribute("aria-selected", String(!isCafe));

    els.suboptionsCafe.classList.toggle("is-hidden", !isCafe);
    els.suboptionsWalk.classList.toggle("is-hidden", isCafe);
  }

  function selectPart2Place(category, type, place, wasRandom) {
    showPart2Category(category);
    state.part2Type = type;
    state.part2Place = place;
    state.part2WasRandom = wasRandom;

    els.part2Cards.forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.place === place);
    });

    els.part2Feedback.classList.remove("is-hidden");
    els.part2Feedback.textContent = wasRandom
      ? `🎲 Random chốt Phần 2: ${type} tại ${place} nè chị!`
      : `✨ Chị đã chọn Phần 2: ${type} tại ${place}`;

    els.btnNextFromPart2.disabled = false;
  }

  // Step 4: Final Summary
  function renderFinalSummary() {
    const start = state.startTimeMin ?? 19 * 60;
    const dinnerEnd = start + DINNER_DURATION_MIN;
    const late = isLateSlot(start);

    const foodBadge = state.foodWasRandom ? " (random vũ trụ 🎲)" : "";
    const part2Badge = state.part2WasRandom ? " (random 🎲)" : "";

    const rows = [
      `
        <li class="final-item">
          <span class="final-time-badge">${formatMinutes(start)} – ${formatMinutes(dinnerEnd)}</span>
          <div>
            <div class="final-title">Phần 1: Đi ăn ${state.food}${foodBadge}</div>
            <div class="final-sub">Dành trọn 1 tiếng nạp năng lượng và nói chuyện</div>
          </div>
        </li>
      `,
    ];

    if (late) {
      rows.push(`
        <li class="final-item is-skipped">
          <span class="final-time-badge">Bỏ qua</span>
          <div>
            <div class="final-title">Phần 2: Không đi cafe / đi dạo</div>
            <div class="final-sub">Do xuất phát sau 21:00 sát giờ chiếu phim 23:00</div>
          </div>
        </li>
      `);
    } else {
      rows.push(`
        <li class="final-item">
          <span class="final-time-badge">${formatMinutes(dinnerEnd)} – 23:00</span>
          <div>
            <div class="final-title">Phần 2: ${state.part2Type} ở ${state.part2Place}${part2Badge}</div>
            <div class="final-sub">Chill nhẹ nhàng trước giờ vào rạp</div>
          </div>
        </li>
      `);
    }

    rows.push(`
      <li class="final-item is-movie">
        <span class="final-time-badge">23:00</span>
        <div>
          <div class="final-title">Phần 3: Xem phim đêm lúc 23:00 🎬🍿</div>
          <div class="final-sub">Chốt hạ buổi tối siêu lãng mạn!</div>
        </div>
      </li>
    `);

    els.finalTimeline.innerHTML = rows.join("");

    els.finalNote.textContent = late
      ? "💌 Lưu ý nhỏ: Tụi mình xuất phát sau 21:00 nên sẽ đi thẳng từ quán ăn sang rạp cho thật thoải mái nha chị!"
      : "💌 Lưu ý nhỏ: Chị nhớ mang áo khoác mỏng nếu tối có gió nhé, mọi thứ còn lại cứ để em lo ạ!";

    els.copyStatus.textContent = "";
  }

  function buildShareText() {
    const start = state.startTimeMin ?? 19 * 60;
    const dinnerEnd = start + DINNER_DURATION_MIN;
    const late = isLateSlot(start);

    const lines = [
      "🎟️ CHỐT KÈO DATE NÈ!",
      `• Bắt đầu lúc: ${formatMinutes(start)}`,
      `• Phần 1 (${formatMinutes(start)} - ${formatMinutes(dinnerEnd)}): Đi ăn ${state.food}`,
    ];

    if (late) {
      lines.push("• Phần 2: Bỏ qua (do chọn sau 21:00 sát giờ phim)");
    } else {
      lines.push(
        `• Phần 2 (${formatMinutes(dinnerEnd)} - 23:00): ${state.part2Type} tại ${state.part2Place}`
      );
    }

    lines.push("• Phần 3 (23:00): Xem phim đêm 🎬");
    lines.push("Em chờ tới lúc gặp chị nha 💖");

    return lines.join("\n");
  }

  async function copyScheduleToClipboard() {
    const text = buildShareText();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const temp = document.createElement("textarea");
        temp.value = text;
        temp.setAttribute("readonly", "");
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      }
      els.copyStatus.textContent = "Đã copy lịch trình! Chị paste gửi lại qua tin nhắn cho em nhé 💖";
    } catch {
      els.copyStatus.textContent = "Không tự copy được, chị chụp màn hình tấm vé này gửi em nha 📸";
    }
  }

  function resetPart2Selection() {
    state.part2Category = null;
    state.part2Type = null;
    state.part2Place = null;
    state.part2WasRandom = false;

    els.tabCafe.classList.remove("is-active");
    els.tabCafe.setAttribute("aria-selected", "false");
    els.tabWalk.classList.remove("is-active");
    els.tabWalk.setAttribute("aria-selected", "false");
    els.suboptionsCafe.classList.add("is-hidden");
    els.suboptionsWalk.classList.add("is-hidden");
    els.part2Cards.forEach((c) => c.classList.remove("is-selected"));
    els.part2Feedback.classList.add("is-hidden");
    els.btnNextFromPart2.disabled = true;
  }

  function resetAll() {
    stopFireworks();
    state.food = null;
    state.foodWasRandom = false;
    state.startTimeMin = null;
    state.dodgeCount = 0;

    els.btnDodgeInvite.style.position = "";
    els.btnDodgeInvite.style.left = "";
    els.btnDodgeInvite.style.top = "";
    els.btnDodgeInvite.style.zIndex = "";
    els.btnDodgeInvite.style.transform = "";
    els.btnDodgeInvite.textContent = "Chị chê (em buồn lắm) 🥺";
    els.dodgeHint.textContent = "";

    els.foodCards.forEach((c) => c.classList.remove("is-selected"));
    els.foodFeedback.classList.add("is-hidden");
    els.btnNextFromFood.disabled = true;

    $$("#time-pills .time-pill").forEach((p) => p.classList.remove("is-selected"));
    els.customTimeInput.value = "";
    els.timeError.classList.add("is-hidden");
    els.btnNextFromTime.disabled = true;
    els.btnNextFromTime.textContent = "Tiếp theo →";

    resetPart2Selection();
    goToStep("step-intro");
  }

  // Continuous celebratory fireworks on final step
  function stopFireworks() {
    if (state.fireworksRafId !== null) {
      window.cancelAnimationFrame(state.fireworksRafId);
      state.fireworksRafId = null;
    }
    if (state.fireworksIntervalId !== null) {
      window.clearInterval(state.fireworksIntervalId);
      state.fireworksIntervalId = null;
    }
    const canvas = els.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function startContinuousFireworks() {
    stopFireworks();

    const canvas = els.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function syncSize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    syncSize();

    const palette = [
      "#ff4d79",
      "#ff85a1",
      "#ffb347",
      "#ffd166",
      "#a084e8",
      "#5ce1e6",
      "#ff6b6b",
      "#ffffff",
    ];
    const rockets = [];
    const sparks = [];

    function createBurst(cx, cy, baseColor) {
      const count = 42;
      const secondaryColor = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 2.2 + Math.random() * 5.2;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.8 + Math.random() * 2.2,
          color: i % 3 === 0 ? secondaryColor : baseColor,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.01,
          twinkle: Math.random() > 0.45,
        });
      }
    }

    function launchRocket(immediateBurst) {
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        syncSize();
      }
      const x = canvas.width * (0.12 + Math.random() * 0.76);
      const targetY = canvas.height * (0.14 + Math.random() * 0.42);
      const color = palette[Math.floor(Math.random() * palette.length)];

      if (immediateBurst) {
        createBurst(x, targetY, color);
        return;
      }

      rockets.push({
        x,
        y: canvas.height + 10,
        targetY,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -(8.5 + Math.random() * 4.5),
        color,
      });
    }

    // Initial celebratory volley
    launchRocket(true);
    window.setTimeout(() => {
      if (state.currentStepId === "step-summary") launchRocket(true);
    }, 220);
    window.setTimeout(() => {
      if (state.currentStepId === "step-summary") launchRocket(true);
    }, 450);

    state.fireworksIntervalId = window.setInterval(() => {
      if (state.currentStepId !== "step-summary") {
        stopFireworks();
        return;
      }
      launchRocket(false);
      if (Math.random() > 0.45) {
        launchRocket(false);
      }
    }, 680);

    function frame() {
      if (state.currentStepId !== "step-summary") {
        stopFireworks();
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        const prevX = r.x;
        const prevY = r.y;
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.14;

        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -1.2) {
          createBurst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.prevX = s.x;
        s.prevY = s.y;
        s.vx *= 0.97;
        s.vy *= 0.97;
        s.vy += 0.065;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        const drawAlpha = s.twinkle && Math.random() > 0.72 ? s.alpha * 0.4 : s.alpha;
        ctx.save();
        ctx.globalAlpha = drawAlpha;
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;
        ctx.lineWidth = s.radius;
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      state.fireworksRafId = window.requestAnimationFrame(frame);
    }

    state.fireworksRafId = window.requestAnimationFrame(frame);
  }

  function bindEvents() {
    // Intro
    els.btnAcceptInvite.addEventListener("click", () => goToStep("step-food"));

    const triggerDodge = (event) => {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      handleDodgeButton();
    };
    els.btnDodgeInvite.addEventListener("mouseenter", triggerDodge);
    els.btnDodgeInvite.addEventListener("pointerdown", triggerDodge);
    els.btnDodgeInvite.addEventListener("touchstart", triggerDodge, { passive: false });
    els.btnDodgeInvite.addEventListener("click", triggerDodge);

    // Back buttons
    $$("[data-back]").forEach((btn) => {
      btn.addEventListener("click", () => goToStep(btn.dataset.back));
    });

    // Step 1: Food
    els.foodCards.forEach((card) => {
      card.addEventListener("click", () => {
        if (state.isSpinning) return;
        selectFood(card.dataset.food, false);
      });
    });

    els.btnRandomFood.addEventListener("click", () => {
      runRoulette(els.foodCards, els.btnRandomFood, (chosenCard) => {
        selectFood(chosenCard.dataset.food, true);
      });
    });

    els.btnNextFromFood.addEventListener("click", () => goToStep("step-time"));

    // Step 2: Time
    els.customTimeInput.addEventListener("change", () => {
      const parsed = parseTimeString(els.customTimeInput.value);
      if (parsed === null) return;

      if (parsed < MIN_START_MIN || parsed > MAX_START_MIN) {
        state.startTimeMin = null;
        $$("#time-pills .time-pill").forEach((p) => p.classList.remove("is-selected"));
        els.timeError.textContent =
          "Khung giờ hợp lệ là từ 18:00 đến 22:00 nha chị (vì ăn mất 1 tiếng và 23:00 xem phim rồi ạ)!";
        els.timeError.classList.remove("is-hidden");
        els.btnNextFromTime.disabled = true;
        renderTimePreview();
        return;
      }

      selectStartTime(parsed, false);
    });

    els.btnNextFromTime.addEventListener("click", () => {
      if (state.startTimeMin === null) return;
      if (isLateSlot(state.startTimeMin)) {
        goToStep("step-summary");
      } else {
        goToStep("step-part2");
      }
    });

    // Step 3: Part 2
    els.tabCafe.addEventListener("click", () => showPart2Category("cafe"));
    els.tabWalk.addEventListener("click", () => showPart2Category("walk"));

    els.part2Cards.forEach((card) => {
      card.addEventListener("click", () => {
        if (state.isSpinning) return;
        const type = card.dataset.part2Type;
        const category = type === "Đi cafe" ? "cafe" : "walk";
        selectPart2Place(category, type, card.dataset.place, false);
      });
    });

    els.btnRandomCafe.addEventListener("click", () => {
      showPart2Category("cafe");
      const cafeCards = $$("#suboptions-cafe .option-card");
      runRoulette(cafeCards, els.btnRandomCafe, (chosenCard) => {
        selectPart2Place("cafe", "Đi cafe", chosenCard.dataset.place, true);
      });
    });

    els.btnRandomWalk.addEventListener("click", () => {
      showPart2Category("walk");
      const walkCards = $$("#suboptions-walk .option-card");
      runRoulette(walkCards, els.btnRandomWalk, (chosenCard) => {
        selectPart2Place("walk", "Đi dạo", chosenCard.dataset.place, true);
      });
    });

    els.btnRandomPart2All.addEventListener("click", () => {
      if (state.isSpinning) return;
      state.isSpinning = true;
      els.btnRandomPart2All.classList.add("is-spinning");
      els.btnRandomPart2All.disabled = true;

      let step = 0;
      const timer = window.setInterval(() => {
        const previewOpt = PART2_OPTIONS[step % PART2_OPTIONS.length];
        showPart2Category(previewOpt.category);
        els.part2Cards.forEach((c) => {
          c.classList.toggle("is-roulette", c.dataset.place === previewOpt.place);
        });
        step += 1;

        if (step >= 10) {
          window.clearInterval(timer);
          els.part2Cards.forEach((c) => c.classList.remove("is-roulette"));
          const finalOpt = PART2_OPTIONS[Math.floor(Math.random() * PART2_OPTIONS.length)];
          state.isSpinning = false;
          els.btnRandomPart2All.classList.remove("is-spinning");
          els.btnRandomPart2All.disabled = false;
          selectPart2Place(finalOpt.category, finalOpt.type, finalOpt.place, true);
        }
      }, 95);
    });

    els.btnNextFromPart2.addEventListener("click", () => goToStep("step-summary"));

    // Step 4: Summary
    els.btnCopyPlan.addEventListener("click", copyScheduleToClipboard);
    els.btnRestart.addEventListener("click", resetAll);
  }

  // Initialize
  initFloatingParticles();
  buildTimePills();
  bindEvents();
  updateProgress();
})();
