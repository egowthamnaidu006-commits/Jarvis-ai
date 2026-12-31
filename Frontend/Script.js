/* GEMINI CONFIGURATION */
const API_KEY = "PASTE_YOUR_GEMINI_API_KEY_HERE";
const MODEL = "gemini-3.5-flash-lite";

/* CLOCK */
function updateClock() {
  document.getElementById("clock").textContent = new Date().toLocaleTimeString();
}
setInterval(updateClock, 1000);
updateClock();

/* ORB INTERACTION */
const orb = document.getElementById("orb");
let dragging = false;
let startX = 0, startY = 0;
let x = 0, y = 0;

orb.addEventListener("pointerdown", e => {
  dragging = true;
  startX = e.clientX - x;
  startY = e.clientY - y;
  orb.setPointerCapture(e.pointerId);
  orb.style.animation = "none";
  orb.style.cursor = "grabbing";
  orb.style.filter = "brightness(1.8)";
});

orb.addEventListener("pointermove", e => {
  if (!dragging) return;
  x = Math.max(-180, Math.min(180, e.clientX - startX));
  y = Math.max(-180, Math.min(180, e.clientY - startY));
  orb.style.transform = `translate(${x}px, ${y}px) rotate(${x}deg) scale(1.12)`;
});

function releaseOrb() {
  if (!dragging) return;
  dragging = false;
  x = 0;
  y = 0;
  orb.style.transition = "transform .8s cubic-bezier(.2,1.5,.5,1)";
  orb.style.transform = "translate(0,0) scale(1)";
  orb.style.filter = "brightness(1)";
  orb.style.cursor = "grab";
  setTimeout(() => {
    orb.style.transition = "";
    orb.style.animation = "dance 3s ease-in-out infinite, glow 2s alternate infinite";
  }, 850);
}
orb.addEventListener("pointerup", releaseOrb);
orb.addEventListener("pointercancel", releaseOrb);

/* AI SPEECH */
function speak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  speechSynthesis.speak(utterance);
}

/* CHAT */
async function send() {
  const input = document.getElementById("message");
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  const reply = document.getElementById("reply");
  const state = document.getElementById("state");

  reply.textContent = "Processing command...";
  state.textContent = "THINKING";
  document.getElementById("systemStatus").textContent = "PROCESSING";

  if (API_KEY === "PASTE_YOUR_GEMINI_API_KEY_HERE") {
    reply.textContent = "Please add your Gemini API key in the code.";
    state.textContent = "API KEY REQUIRED";
    document.getElementById("systemStatus").textContent = "WAITING";
    return;
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: message }] }],
        systemInstruction: {
          parts: [{ text: "You are JARVIS, a concise, intelligent and polite AI assistant." }]
        }
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "API error");

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(p => p.text || "").join("\n") || "No response received.";

    reply.textContent = answer;
    state.textContent = "RESPONSE RECEIVED";
    document.getElementById("apiStatus").textContent = "CONNECTED";
    document.getElementById("systemStatus").textContent = "OPERATIONAL";
    speak(answer);
  } catch (error) {
    reply.textContent = "Error: " + error.message;
    state.textContent = "CONNECTION ERROR";
    document.getElementById("systemStatus").textContent = "ERROR";
  }
}

document.getElementById("message").addEventListener("keydown", e => {
  if (e.key === "Enter") send();
});

/* MICROPHONE */
function voice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    document.getElementById("reply").textContent =
      "Speech recognition is unavailable in this browser.";
    return;
  }

  const recognition = new SR();
  recognition.lang = "en-IN";
  recognition.onstart = () => {
    document.getElementById("listen").textContent = "ON";
    document.getElementById("voiceStatus").textContent = "LISTENING";
    document.getElementById("state").textContent = "LISTENING";
  };
  recognition.onresult = e => {
    document.getElementById("message").value = e.results[0][0].transcript;
    send();
  };
  recognition.onerror = e => {
    document.getElementById("reply").textContent = "Microphone error: " + e.error;
  };
  recognition.onend = () => {
    document.getElementById("listen").textContent = "OFF";
    document.getElementById("voiceStatus").textContent = "STANDBY";
    document.getElementById("state").textContent = "ARTIFICIAL INTELLIGENCE";
  };
  recognition.start();
}
