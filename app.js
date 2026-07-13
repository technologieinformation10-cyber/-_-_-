// ==========================
// app.js - التطبيق الرئيسي
// ==========================

let athman = [];
let currentThumn = null;
let repeatCount = 0;
let recorder = null;
let audioChunks = [];
let isTestMode = false;
let currentTestQuestion = null;

// تهيئة البيانات
function initAthman() {
  for (let i = 1; i <= 39; i++) {
    athman.push({
      id: i,
      done: false,
      testPassed: false,
      repeatCount: 0,
      voiceRecorded: false,
    });
  }
}

// تشغيل التطبيق
function startApp() {
  let saved = localStorage.getItem("baqara_progress");
  if (saved) {
    athman = JSON.parse(saved);
  } else {
    initAthman();
  }

  displayAthman();
  updateProgress();
  attachEventListeners();
}

// إرفاق المستمعين
function attachEventListeners() {
  const plusBtn = document.getElementById("plus");
  if (plusBtn) {
    plusBtn.onclick = () => {
      repeatCount++;
      document.getElementById("count").textContent = repeatCount;
    };
  }

  const minusBtn = document.getElementById("minus");
  if (minusBtn) {
    minusBtn.onclick = () => {
      if (repeatCount > 0) {
        repeatCount--;
      }
      document.getElementById("count").textContent = repeatCount;
    };
  }

  const testBtn = document.getElementById("testBtn");
  if (testBtn) {
    testBtn.onclick = () => startTest();
  }

  const recordBtn = document.getElementById("recordBtn");
  if (recordBtn) {
    recordBtn.onclick = () => startRecording();
  }

  const stopBtn = document.getElementById("stopBtn");
  if (stopBtn) {
    stopBtn.onclick = () => stopRecording();
  }

  const deleteVoiceBtn = document.getElementById("deleteVoice");
  if (deleteVoiceBtn) {
    deleteVoiceBtn.onclick = () => deleteVoiceRecording();
  }

  const saveBtn = document.getElementById("saveBtn");
  if (saveBtn) {
    saveBtn.onclick = () => saveThumn();
  }

  const closeBtn = document.getElementById("closeBtn");
  if (closeBtn) {
    closeBtn.onclick = () => closePopup();
  }

  const submitTestBtn = document.getElementById("submitTest");
  if (submitTestBtn) {
    submitTestBtn.onclick = () => checkAnswer();
  }

  const skipTestBtn = document.getElementById("skipTest");
  if (skipTestBtn) {
    skipTestBtn.onclick = () => skipTest();
  }
}

// عرض الأثمان
function displayAthman() {
  const container = document.getElementById("athman");
  if (!container) return;

  container.innerHTML = "";

  athman.forEach((thumn) => {
    const card = document.createElement("div");
    card.className = "card";

    if (thumn.done) {
      card.classList.add("done");
    }

    if (thumn.testPassed) {
      card.classList.add("test-passed");
    }

    let badge = "";
    if (thumn.done && thumn.testPassed) {
      badge = "✅";
    } else if (thumn.voiceRecorded) {
      badge = "🎙️";
    }

    card.innerHTML = `
      <div class="card-number">الثمن ${thumn.id}</div>
      <div class="card-badge">${badge}</div>
    `;

    card.onclick = () => openThumn(thumn);

    container.appendChild(card);
  });
}

// فتح الثمن
function openThumn(thumn) {
  currentThumn = thumn;
  repeatCount = thumn.repeatCount || 0;
  isTestMode = false;

  const data = surahData.find((s) => s.id === thumn.id);
  if (!data) return;

  document.getElementById("title").innerHTML = `${data.num}`;

  document.getElementById("info").innerHTML = `
    📖 <strong>سورة البقرة - رواية ورش</strong><br>
    <br>
    📍 <strong>من آية ${data.startAya} إلى آية ${data.endAya}</strong><br>
    🏷️ <strong>الحزب:</strong> ${data.hizb}<br>
    🔲 <strong>الربع:</strong> ${data.quarter}<br>
    📄 <strong>الجزء:</strong> ${data.jozaa}
  `;

  const oldAudio = localStorage.getItem("voice_" + thumn.id);
  const player = document.getElementById("audioPlayer");

  if (oldAudio) {
    player.src = oldAudio;
    thumn.voiceRecorded = true;
    document.getElementById("status").innerHTML = "✅ يوجد تسجيل محفوظ";
  } else {
    player.removeAttribute("src");
    thumn.voiceRecorded = false;
    document.getElementById("status").innerHTML = "جاهز للتسجيل";
  }

  document.getElementById("count").textContent = repeatCount;
  document.getElementById("popup").style.display = "flex";
  showRecordingMode();
}

// نظام الاختبار
function startTest() {
  const verses = testVerses.filter((v) => v.thumn === currentThumn.id);

  if (verses.length === 0) {
    alert("لا توجد أسئلة اختبار لهذا الثمن");
    return;
  }

  currentTestQuestion = verses[Math.floor(Math.random() * verses.length)];
  isTestMode = true;

  showTestMode();
}

function showTestMode() {
  document.getElementById("recordingSection").style.display = "none";
  document.getElementById("testSection").style.display = "block";

  if (currentTestQuestion) {
    document.getElementById("testQuestion").textContent =
      currentTestQuestion.question;
    document.getElementById("testInput").value = "";
    document.getElementById("testResult").innerHTML = "";
    document.getElementById("testResult").className = "test-result";
    document.getElementById("submitTest").style.display = "block";
    document.getElementById("skipTest").style.display = "none";
    document.getElementById("testInput").focus();
  }
}

function showRecordingMode() {
  document.getElementById("testSection").style.display = "none";
  document.getElementById("recordingSection").style.display = "block";
}

// فحص الإجابة
function checkAnswer() {
  const userAnswer = document
    .getElementById("testInput")
    .value.trim()
    .replace(/\s+/g, " ");
  const correctAnswer = currentTestQuestion.answer
    .trim()
    .replace(/\s+/g, " ");

  const similarity = calculateSimilarity(userAnswer, correctAnswer);

  const resultDiv = document.getElementById("testResult");

  if (similarity > 60) {
    resultDiv.innerHTML = "✅ إجابة صحيحة! ممتاز 🎉";
    resultDiv.className = "test-result correct";
    currentThumn.testPassed = true;
    document.getElementById("submitTest").style.display = "none";
    document.getElementById("skipTest").style.display = "block";
    document.getElementById("skipTest").textContent = "➡️ متابعة التسجيل";
  } else {
    resultDiv.innerHTML = `<strong>الإجابة الصحيحة:</strong><br><br> "${currentTestQuestion.answer}"`;
    resultDiv.className = "test-result incorrect";
    document.getElementById("submitTest").style.display = "none";
    document.getElementById("skipTest").style.display = "block";
  }
}

function skipTest() {
  showRecordingMode();
}

// حساب التشابه
function calculateSimilarity(a, b) {
  a = a.toLowerCase();
  b = b.toLowerCase();

  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;

  if (longer.length === 0) return 100;

  const editDistance = levenshteinDistance(longer, shorter);
  return ((longer.length - editDistance) / longer.length) * 100;
}

function levenshteinDistance(a, b) {
  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// التسجيل الصوتي
async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
    });

    recorder = new MediaRecorder(stream);
    audioChunks = [];

    recorder.ondataavailable = (event) => {
      audioChunks.push(event.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(audioChunks, { type: "audio/webm" });
      const reader = new FileReader();

      reader.onloadend = () => {
        const audioData = reader.result;
        localStorage.setItem("voice_" + currentThumn.id, audioData);
        document.getElementById("audioPlayer").src = audioData;
        document.getElementById("status").innerHTML = "✅ تم حفظ التسجيل";
        currentThumn.voiceRecorded = true;
      };

      reader.readAsDataURL(blob);
    };

    recorder.start();

    document.getElementById("status").innerHTML = "🔴 جاري التسجيل...";
    document.getElementById("recordBtn").disabled = true;
    document.getElementById("stopBtn").disabled = false;
  } catch (error) {
    alert("خطأ: تأكد من السماح بالوصول للميكروفون");
  }
}

function stopRecording() {
  if (recorder) {
    recorder.stop();
  }

  document.getElementById("recordBtn").disabled = false;
  document.getElementById("stopBtn").disabled = true;
}

function deleteVoiceRecording() {
  if (currentThumn) {
    localStorage.removeItem("voice_" + currentThumn.id);
    document.getElementById("audioPlayer").removeAttribute("src");
    document.getElementById("status").innerHTML = "تم حذف التسجيل";
    currentThumn.voiceRecorded = false;
  }
}

// حفظ الثمن
function saveThumn() {
  currentThumn.done = true;
  currentThumn.repeatCount = repeatCount;

  localStorage.setItem("baqara_progress", JSON.stringify(athman));

  closePopup();
  displayAthman();
  updateProgress();
  alert("✅ تم حفظ الثمن بنجاح!");
}

// تحديث التقدم
function updateProgress() {
  const finished = athman.filter((x) => x.done).length;
  const percent = (finished / 39) * 100;

  const bar = document.getElementById("bar");
  const text = document.getElementById("progressText");

  if (bar) bar.style.width = percent + "%";
  if (text) text.innerHTML = `${finished} / 39 ثمن`;
}

// إغلاق النافذة
function closePopup() {
  document.getElementById("popup").style.display = "none";
  showRecordingMode();
}

// تشغيل التطبيق
startApp();