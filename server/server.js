const express = require('express');
const http = require("http");
const { Server } = require("socket.io");
const cors = require('cors');

// Import your modules
const stateManager = require('./state-manager');
const rooms = require('./rooms');

console.log('rooms:', rooms);
console.log('getUser:', typeof rooms.getUser);

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allows your Vercel app to connect
        methods: ["GET", "POST"]
    }
});

io.on("connection", (socket) => {
    console.log(`User Connected : ${socket.id}`);

    socket.on('join', (name) => {
        rooms.addUser(socket.id, name);
        // Use the module function
        socket.emit("history", stateManager.getHistory());
    });

    socket.on("draw", (data) => {
        stateManager.addDrawAction(data);
        socket.broadcast.emit("draw", data);
    });

    socket.on("clear", () => {
        stateManager.clearHistory();
        io.emit("clear");
    });

    socket.on("undo", () => {
        const newHistory = stateManager.undoLastAction();
        if (newHistory) io.emit("redraw-canvas", newHistory);
    });

    socket.on("redo", () => {
        const newHistory = stateManager.redoLastAction();
        if (newHistory) io.emit("redraw-canvas", newHistory);
    });

    socket.on('cursor-move', (pos) => {
        const name = rooms.getUser(socket.id);
        if (name) {
            socket.broadcast.emit('cursor-update', { userId: socket.id, name, pos });
        }
    });

    socket.on("disconnect", () => {
        rooms.removeUser(socket.id);
        io.emit('cursor-remove', { userId: socket.id });
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`SERVER RUNNING ON PORT ${PORT}`);
});