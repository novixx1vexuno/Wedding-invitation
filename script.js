
const intro = document.getElementById("intro");
const gif = document.getElementById("weddingGif");
const couple = document.getElementById("couplePhoto");
const main = document.getElementById("mainInvitation");
const music = document.getElementById("weddingMusic");
const eventContent = document.querySelector(".event-content");

let started = false;
let musicStarted = false;
let musicPlayPending = false;
let userScrolled = false;
let autoScrolling = false;

const gifSrc = gif.getAttribute("src");

/* پخش موسیقی با اولین تعامل واقعی کاربر */
function tryPlayMusic() {
  if (musicStarted || musicPlayPending) return;

  music.muted = false;
  music.volume = 1;

  const playPromise = music.play();

  if (playPromise && typeof playPromise.then === "function") {
    musicPlayPending = true;

    playPromise.then(() => {
      musicStarted = true;
      musicPlayPending = false;

      console.log("موسیقی با موفقیت پخش شد");

      removeMusicListeners();

    }).catch(error => {
      musicPlayPending = false;
      console.error("خطای پخش موسیقی:", error);
    });
  }
}

/* حذف شنونده‌ها بعد از شروع موفق موسیقی */
function removeMusicListeners() {
  document.removeEventListener("pointerdown", tryPlayMusic);
  document.removeEventListener("touchstart", tryPlayMusic);
  document.removeEventListener("click", tryPlayMusic);
  document.removeEventListener("keydown", tryPlayMusic);
}

/* تلاش برای پخش موسیقی با انواع تعامل کاربر */
document.addEventListener("pointerdown", tryPlayMusic);
document.addEventListener("touchstart", tryPlayMusic, { passive: true });
document.addEventListener("click", tryPlayMusic);
document.addEventListener("keydown", tryPlayMusic);


/* انتظار برای بارگذاری تصویر */
function waitForImage(img) {
  return new Promise((resolve, reject) => {
    if (img.complete && img.naturalWidth > 0) {
      resolve();
      return;
    }

    img.addEventListener("load", resolve, { once: true });

    img.addEventListener("error", () => {
      reject(new Error("تصویر بارگذاری نشد"));
    }, { once: true });
  });
}


/* نمایش فریم اول GIF به صورت ثابت */
async function showFirstFrame() {
  const firstFrameImage = new Image();

  firstFrameImage.src = gifSrc;

  await waitForImage(firstFrameImage);

  const canvas = document.createElement("canvas");

  canvas.width = firstFrameImage.naturalWidth;
  canvas.height = firstFrameImage.naturalHeight;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas در دسترس نیست");
  }

  context.drawImage(firstFrameImage, 0, 0);

  gif.src = canvas.toDataURL("image/png");
}


/* محاسبه مدت یک دور GIF */
async function getGifDuration(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("GIF پیدا نشد");
  }

  const bytes = new Uint8Array(await response.arrayBuffer());

  if (
    bytes.length < 20 ||
    bytes[0] !== 0x47 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46
  ) {
    throw new Error("ساختار GIF معتبر نیست");
  }

  let pos = 13;
  let total = 0;
  let delay = 100;
  let frames = 0;

  const packed = bytes[10];

  if (packed & 128) {
    pos += 3 * (1 << ((packed & 7) + 1));
  }

  while (pos < bytes.length) {
    const marker = bytes[pos++];

    if (marker === 0x3B) break;

    if (marker === 0x21) {
      const label = bytes[pos++];

      if (label === 0xF9) {
        const size = bytes[pos++];

        if (size >= 4) {
          pos++;
          const d = bytes[pos] + (bytes[pos + 1] << 8);
          pos += 2;
          pos++;
          delay = d > 0 ? d * 10 : 100;
        }

        if (bytes[pos] === 0) pos++;

      } else {
        while (pos < bytes.length) {
          const size = bytes[pos++];

          if (size === 0) break;

          pos += size;
        }
      }

    } else if (marker === 0x2C) {
      if (pos + 9 > bytes.length) break;

      const localPacked = bytes[pos + 8];

      pos += 9;

      if (localPacked & 128) {
        pos += 3 * (1 << ((localPacked & 7) + 1));
      }

      pos++;

      while (pos < bytes.length) {
        const size = bytes[pos++];

        if (size === 0) break;

        pos += size;
      }

      total += delay;
      delay = 100;
      frames++;

    } else {
      break;
    }
  }

  if (!frames || total <= 0) {
    throw new Error("مدت GIF قابل خواندن نیست");
  }

  return total;
}


/* شروع دعوت‌نامه با اولین لمس */
async function startWedding() {
  if (started) return;

  started = true;

  try {
    /* اگر مدت GIF خوانده نشد، زمان جایگزین */
    let duration = 8000;

    try {
      duration = await getGifDuration(gifSrc);
    } catch (error) {
      console.error("خطا در خواندن مدت GIF:", error);
    }

    /* شروع GIF از ابتدا */
    await new Promise((resolve, reject) => {
      gif.addEventListener("load", resolve, { once: true });
      gif.addEventListener("error", reject, { once: true });
      gif.src = gifSrc;
    });

    await waitForImage(couple);

    /* بزرگ شدن عکس در دو ثانیه پایانی */
    setTimeout(() => {
      couple.classList.add("expand");

      /* دو ثانیه انیمیشن و چهار ثانیه مکث */
      setTimeout(() => {
        intro.style.display = "none";
        main.style.display = "block";

        window.scrollTo(0, 0);

        /* حرکت به قاب دوم بعد از ۱۷ ثانیه */
        /* حرکت آرام از قاب اول به قاب دوم طی ۵ ثانیه */
setTimeout(() => {
  const target = document.querySelector(".second-frame");

  const startPosition = window.scrollY;
  const targetPosition =
    target.getBoundingClientRect().top + window.scrollY;

  const duration = 5000;
  const startTime = performance.now();

  function smoothScroll(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);

    /* حرکت آرام با شتاب ملایم */
    const ease = progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;

    window.scrollTo(
      0,
      startPosition + (targetPosition - startPosition) * ease
    );

    if (progress < 1) {
      requestAnimationFrame(smoothScroll);
    }
  }

  requestAnimationFrame(smoothScroll);

}, 17000);

        /* شروع اسکرول خودکار بعد از ۲۰ ثانیه */
        setTimeout(startAutoScroll, 20000);

      }, 6000);

    }, Math.max(0, duration - 2000));

  } catch (error) {
    console.error("خطا در اجرای دعوت‌نامه:", error);

    alert("بارگذاری تصاویر با مشکل مواجه شد. صفحه را دوباره باز کنید.");

    started = false;
  }
}


/* آماده‌سازی فریم اول */
showFirstFrame().catch(error => {
  console.error("خطا در نمایش فریم اول:", error);
});


/* شروع با اولین لمس */
document.addEventListener("pointerdown", startWedding, {
  once: true
});


/* شمارش معکوس */
const weddingDate = new Date("2027-01-05T19:30:00").getTime();

function updateCountdown() {
  const distance = weddingDate - Date.now();

  if (distance <= 0) {
    document.getElementById("countdown").textContent =
      "جشن ما آغاز شده است ❤️";
    return;
  }

  document.getElementById("days").textContent =
    Math.floor(distance / 86400000);

  document.getElementById("hours").textContent =
    Math.floor((distance % 86400000) / 3600000);

  document.getElementById("minutes").textContent =
    Math.floor((distance % 3600000) / 60000);

  document.getElementById("seconds").textContent =
    Math.floor((distance % 60000) / 1000);
}

updateCountdown();

setInterval(updateCountdown, 1000);


/* تشخیص اسکرول دستی کاربر */
eventContent.addEventListener("touchstart", () => {
  userScrolled = true;
});

eventContent.addEventListener("wheel", () => {
  userScrolled = true;
});

eventContent.addEventListener("pointerdown", () => {
  userScrolled = true;
});


/* اسکرول خودکار فریم دوم */
function startAutoScroll() {
  if (userScrolled) return;

  autoScrolling = true;

  const start = eventContent.scrollTop;
  const end = eventContent.scrollHeight - eventContent.clientHeight;

  const duration = 20000;
  const startTime = performance.now();

  function scrollStep(now) {
    if (userScrolled) {
      autoScrolling = false;
      return;
    }

    const progress = Math.min(
      (now - startTime) / duration,
      1
    );

    eventContent.scrollTop =
      start + (end - start) * progress;

    if (progress < 1) {
      requestAnimationFrame(scrollStep);
    } else {
      autoScrolling = false;
    }
  }

  requestAnimationFrame(scrollStep);
}
