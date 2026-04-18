require("./db");
const Message = require("./models/Message");
const Route = require("./models/Route");

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

let rooms = {};
let users = {};
let userLocations = {};

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // CREATE ROOM
  socket.on("createRoom", (username) => {
    const roomId = generateRoomCode();

    users[socket.id] = username;

    rooms[roomId] = {
      host: socket.id
    };

    socket.join(roomId);

    socket.emit("roomCreated", roomId);
    socket.emit("hostStatus", true);

    updateUsers(roomId);
  });

  // JOIN ROOM (🔥 FIXED)
  socket.on("joinRoom", async ({ roomId, username }) => {

    // ✅ CHECK FIRST
    if (!rooms[roomId]) {
      socket.emit("errorMsg", "Room does not exist");
      return;
    }

    users[socket.id] = username;

    socket.join(roomId);

    const isHost = rooms[roomId].host === socket.id;
    socket.emit("hostStatus", isHost);

    updateUsers(roomId);

    // LOAD OLD DATA
    const oldMessages = await Message.find({ roomId });
    oldMessages.forEach(msg => {
      socket.emit("receiveMessage", {
        name: msg.username,
        message: msg.message
      });
    });

    const oldRoutes = await Route.find({ roomId });
    oldRoutes.forEach(route => {
      socket.emit("receiveRoute", route.destination);
    });
  });

  function updateUsers(roomId) {
    const roomUsers = Object.entries(users)
      .filter(([id]) => io.sockets.adapter.rooms.get(roomId)?.has(id))
      .map(([id, name]) => ({
        id,
        name,
        isHost: rooms[roomId].host === id
      }));

    io.to(roomId).emit("roomUsers", roomUsers);
  }

  // CHAT
  socket.on("sendMessage", async (data) => {
    const newMsg = new Message({
      roomId: data.roomId,
      username: users[socket.id],
      message: data.message
    });

    await newMsg.save();

    io.to(data.roomId).emit("receiveMessage", {
      name: users[socket.id],
      message: data.message
    });
  });

  // LOCATION
  socket.on("sendLocation", (data) => {

  // store user location
  userLocations[socket.id] = {
    lat: data.lat,
    lng: data.lng,
    roomId: data.roomId
  };

  // get all users in this room
  const roomUsers = Object.entries(userLocations)
    .filter(([id, val]) => val.roomId === data.roomId);

  // send ALL locations
  const allLocations = roomUsers.map(([id, val]) => ({
    id,
    name: users[id],
    isHost: rooms[data.roomId]?.host === id,
    lat: val.lat,
    lng: val.lng
  }));

  io.to(data.roomId).emit("receiveLocation", allLocations);
});
  // ROUTE
  socket.on("setRoute", async (data) => {
    const newRoute = new Route({
      roomId: data.roomId,
      destination: data.destination
    });

    await newRoute.save();

    io.to(data.roomId).emit("receiveRoute", data.destination);
  });

  socket.on("disconnect", () => {
    delete users[socket.id];
    delete userLocations[socket.id];
  });

});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});