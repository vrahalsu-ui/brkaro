const socket = io();

let localStream;
let roomCode = "";
let playerName = "";

// عناصر DOM
const joinForm = document.getElementById("joinForm");
const nameInput = document.getElementById("nameInput");
const roomInput = document.getElementById("roomInput");
const joinBtn = document.getElementById("joinBtn");
const playersList = document.getElementById("playersList");
const micBtn = document.getElementById("micBtn");

const gameBoard = document.getElementById("gameBoard");
const blueCountEl = document.getElementById("blueCount");
const redCountEl = document.getElementById("redCount");
const wordsBoard = document.getElementById("wordsBoard");

// الانضمام للغرفة
joinBtn.addEventListener("click", async () => {
    playerName = nameInput.value.trim();
    roomCode = roomInput.value.trim();
    if (!playerName || !roomCode) return alert("اكتب اسمك ورقم الغرفة");

    localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    socket.emit("joinRoom", { roomCode, name: playerName });
    joinForm.style.display = "none";
    gameBoard.style.display = "flex";
});

// تحديث قائمة اللاعبين
socket.on("updatePlayers", (players) => {
    playersList.innerHTML = "";
    players.forEach(p => {
        const li = document.createElement("li");
        li.textContent = p.name;
        playersList.appendChild(li);
    });
});

// زر تشغيل/ايقاف المايك
micBtn.addEventListener("click", () => {
    if (!localStream) return;
    localStream.getAudioTracks()[0].enabled = !localStream.getAudioTracks()[0].enabled;
    micBtn.textContent = localStream.getAudioTracks()[0].enabled ? "ميك مفتوح" : "ميك مغلق";
});

// استقبال الصوت
socket.on("receive-audio", (data) => {
    const existingAudio = document.getElementById(data.id);
    if (existingAudio) return;
    const audioEl = document.createElement("audio");
    audioEl.id = data.id;
    audioEl.autoplay = true;
    audioEl.srcObject = data.audio;
    document.body.appendChild(audioEl);
});

// تهيئة اللعبة عند الانضمام
socket.on("initGame", (room) => {
    blueCountEl.textContent = room.blueCount;
    redCountEl.textContent = room.redCount;
    wordsBoard.innerHTML = "";

    room.words.forEach(w => {
        const div = document.createElement("div");
        div.textContent = w.text;
        div.classList.add("wordCard");
        div.addEventListener("click", () => {
            if (!w.picked) socket.emit("pickWord", { roomCode, word: w.text });
        });
        wordsBoard.appendChild(div);
    });
});

// تحديث الكلمات والعدادات
socket.on("updateWords", (room) => {
    blueCountEl.textContent = room.blueCount;
    redCountEl.textContent = room.redCount;
    room.words.forEach((w, i) => {
        const div = wordsBoard.children[i];
        if (w.picked) div.style.opacity = "0.5";
    });
});