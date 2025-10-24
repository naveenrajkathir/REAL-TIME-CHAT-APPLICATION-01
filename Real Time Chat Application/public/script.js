const socket = io(); 
const statusEl = document.getElementById("status");
const joinBtn = document.getElementById("joinBtn");
const usernameInput = document.getElementById("usernameInput");
const usersList = document.getElementById("usersList");
const messagesEl = document.getElementById("messages");
const messageForm = document.getElementById("messageForm");
const messageInput = document.getElementById("messageInput");
const typingIndicator = document.getElementById("typingIndicator");

let myUsername = null;
let isTyping = false;
let typingTimeout = null;
socket.on("connect", () => {
  statusEl.textContent = "Connected";
  statusEl.style.color = "#10b981";
});

socket.on("disconnect", () => {
  statusEl.textContent = "Disconnected";
  statusEl.style.color = "#ef4444";
});

socket.on("joined", ({ socketId, username }) => {
  myUsername = username;
  addSystemMessage(`You joined as "${username}"`);
});

socket.on("user-connected", ({ username }) => {
  if (username) addSystemMessage(`${username} joined the chat`);
});
socket.on("user-disconnected", ({ username }) => {
  if (username) addSystemMessage(`${username} left the chat`);
});

socket.on("users", (usernames) => {
  usersList.innerHTML = "";
  usernames.forEach((u) => {
    const li = document.createElement("li");
    li.textContent = u;
    usersList.appendChild(li);
  });
});

socket.on("chat-message", (message) => {
  appendMessage(message, message.username === myUsername);
  scrollToBottom();
});

socket.on("typing", ({ username, isTyping }) => {
  if (isTyping) {
    typingIndicator.textContent = `${username} is typing...`;
  } else {
    typingIndicator.textContent = "";
  }
});
joinBtn.addEventListener("click", () => {
  const username = (usernameInput.value || "").trim();
  if (!username) {
    alert("Please enter a username");
    return;
  }
  socket.emit("join", username);
  usernameInput.disabled = true;
  joinBtn.disabled = true;
});

messageForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = (messageInput.value || "").trim();
  if (!text) return;
  socket.emit("chat-message", { text });
  appendMessage(
    {
      id: "local-" + Date.now(),
      text,
      username: myUsername || "Me",
      ts: new Date().toISOString(),
    },
    true
  );
  messageInput.value = "";
  scrollToBottom();
  stopTyping();
});

messageInput.addEventListener("input", () => {
  if (!isTyping) {
    isTyping = true;
    socket.emit("typing", true);
  }
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    stopTyping();
  }, 900);
});

function stopTyping() {
  if (isTyping) {
    isTyping = false;
    socket.emit("typing", false);
  }
}

function appendMessage(message, isMine = false) {
  const div = document.createElement("div");
  div.className = "msg" + (isMine ? " me" : "");
  const meta = document.createElement("span");
  meta.className = "meta";
  const time = new Date(message.ts).toLocaleTimeString();
  meta.textContent = `${message.username} • ${time}`;
  const text = document.createElement("div");
  text.className = "text";
  text.textContent = message.text;
  div.appendChild(meta);
  div.appendChild(text);
  messagesEl.appendChild(div);
}

function addSystemMessage(text) {
  const div = document.createElement("div");
  div.className = "msg";
  div.style.background = "#f1f5f9";
  div.style.alignSelf = "center";
  div.style.maxWidth = "100%";
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = "System";
  const body = document.createElement("div");
  body.className = "text";
  body.textContent = text;
  div.appendChild(meta);
  div.appendChild(body);
  messagesEl.appendChild(div);
  scrollToBottom();
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
