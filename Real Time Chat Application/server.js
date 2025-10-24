const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => res.json({ status: "ok" }));

const users = new Map(); 

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("join", (username) => {
    if (!username) username = "Anonymous";
    users.set(socket.id, username);
    socket.emit("joined", { socketId: socket.id, username });
    socket.broadcast.emit("user-connected", { socketId: socket.id, username });
    io.emit("users", Array.from(users.values()));
  });

  socket.on("chat-message", (payload) => {
    const username = users.get(socket.id) || "Anonymous";
    const message = {
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 9),
      text: String(payload.text || ""),
      username,
      socketId: socket.id,
      ts: new Date().toISOString(),
    };

    io.emit("chat-message", message);
  });

  socket.on("typing", (isTyping) => {
    const username = users.get(socket.id) || "Anonymous";
    socket.broadcast.emit("typing", { username, isTyping });
  });

  socket.on("disconnect", () => {
    const username = users.get(socket.id);
    users.delete(socket.id);
    console.log("Client disconnected:", socket.id, username);
    socket.broadcast.emit("user-disconnected", {
      socketId: socket.id,
      username,
    });
    io.emit("users", Array.from(users.values()));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
