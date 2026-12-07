const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 3000;
const MAX_HISTORY = 50;      // عدد الرسائل المحفوظة لكل غرفة
const MAX_MESSAGE = 500;     // أقصى طول للرسالة
const MAX_NAME = 20;

const ROOMS = [
  { id: "general", name: "عام" },
  { id: "tech", name: "تقنية وبرمجة" },
  { id: "games", name: "ألعاب" },
  { id: "free", name: "نقاش حر" },
];
const roomIds = new Set(ROOMS.map((r) => r.id));

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

// الحالة (في الذاكرة؛ تضيع عند إعادة تشغيل الخادم)
const users = new Map(); // socket.id -> { name, room, recent: [] }
const history = Object.fromEntries(ROOMS.map((r) => [r.id, []]));

function usersInRoom(room) {
  return [...users.values()].filter((u) => u.room === room).map((u) => u.name);
}

function roomCounts() {
  const counts = {};
  ROOMS.forEach((r) => (counts[r.id] = usersInRoom(r.id).length));
  return counts;
}

function nameTaken(name) {
  const n = name.toLowerCase();
  return [...users.values()].some((u) => u.name.toLowerCase() === n);
}

function pushMessage(room, msg) {
  history[room].push(msg);
  if (history[room].length > MAX_HISTORY) history[room].shift();
  io.to(room).emit("message", msg);
}

function systemMessage(room, text) {
  pushMessage(room, { type: "system", text, time: Date.now() });
}

function broadcastPresence(room) {
  io.to(room).emit("users", usersInRoom(room));
  io.emit("roomCounts", roomCounts());
}

// حد بسيط لمنع الإغراق: 5 رسائل كل 3 ثوانٍ
function rateLimited(user) {
  const now = Date.now();
  user.recent = user.recent.filter((t) => now - t < 3000);
  if (user.recent.length >= 5) return true;
  user.recent.push(now);
  return false;
}

io.on("connection", (socket) => {
  socket.on("join", (data, ack) => {
    if (typeof ack !== "function") return;
    const name = String((data && data.name) || "").trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > MAX_NAME) {
      return ack({ ok: false, error: `الاسم يجب أن يكون بين 2 و${MAX_NAME} حرفًا.` });
    }
    if (nameTaken(name)) {
      return ack({ ok: false, error: "هذا الاسم مستخدم حاليًا، جرّب اسمًا آخر." });
    }

    const room = "general";
    users.set(socket.id, { name, room, recent: [] });
    socket.join(room);
    systemMessage(room, `${name} انضمّ إلى الغرفة`);
    broadcastPresence(room);

    ack({
      ok: true,
      name,
      room,
      rooms: ROOMS,
      history: history[room],
      users: usersInRoom(room),
      counts: roomCounts(),
    });
  });

  socket.on("switchRoom", (roomId, ack) => {
    const user = users.get(socket.id);
    if (!user || typeof ack !== "function") return;
    if (!roomIds.has(roomId) || roomId === user.room) return ack({ ok: false });

    const old = user.room;
    socket.leave(old);
    socket.to(old).emit("typing", { name: user.name, isTyping: false });
    systemMessage(old, `${user.name} غادر الغرفة`);

    user.room = roomId;
    socket.join(roomId);
    systemMessage(roomId, `${user.name} انضمّ إلى الغرفة`);

    broadcastPresence(old);
    broadcastPresence(roomId);

    ack({ ok: true, room: roomId, history: history[roomId], users: usersInRoom(roomId) });
  });

  socket.on("message", (text) => {
    const user = users.get(socket.id);
    if (!user || typeof text !== "string") return;
    text = text.trim().slice(0, MAX_MESSAGE);
    if (!text) return;
    if (rateLimited(user)) {
      return socket.emit("notice", "أنت ترسل بسرعة كبيرة، تمهّل قليلًا.");
    }
    socket.to(user.room).emit("typing", { name: user.name, isTyping: false });
    pushMessage(user.room, {
      type: "user",
      name: user.name,
      text,
      time: Date.now(),
    });
  });

  socket.on("typing", (isTyping) => {
    const user = users.get(socket.id);
    if (!user) return;
    socket.to(user.room).emit("typing", { name: user.name, isTyping: !!isTyping });
  });

  socket.on("disconnect", () => {
    const user = users.get(socket.id);
    if (!user) return;
    users.delete(socket.id);
    socket.to(user.room).emit("typing", { name: user.name, isTyping: false });
    systemMessage(user.room, `${user.name} غادر الدردشة`);
    broadcastPresence(user.room);
  });
});

server.listen(PORT, () => console.log(`الخادم يعمل على http://localhost:${PORT}`));
