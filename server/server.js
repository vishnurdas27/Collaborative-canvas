const express = require('express');  
const http = require("http");  
const { Server } = require("socket.io"); 
const cors = require('cors');  

const stateManager = require('./state-manager');
const rooms = require('./rooms');

console.log('rooms:', rooms);
console.log('getUser:', typeof rooms.getUser);


const app = express();
app.use(cors());  
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",  
        methods: ["GET", "POST"]  
    }
});

// Handle new socket connections
io.on("connection", (socket) => {
    console.log(`User Connected : ${socket.id}`);  

    socket.on('join', (name) => {
        rooms.addUser(socket.id, name); 
        socket.emit("history", stateManager.getHistory());
    });

    // When someone draws something
    socket.on("draw", (data) => {
        stateManager.addDrawAction(data);  
        socket.broadcast.emit("draw", data); 
    });

    // When someone clears the canvas
    socket.on("clear", () => {
        stateManager.clearHistory();  
        io.emit("clear"); 
    });

    // When someone wants to undo
    socket.on("undo", () => {
        const newHistory = stateManager.undoLastAction();  
        if (newHistory) io.emit("redraw-canvas", newHistory); 
    });

    // When someone wants to redo
    socket.on("redo", () => {
        const newHistory = stateManager.redoLastAction();  
        if (newHistory) io.emit("redraw-canvas", newHistory);
    });

    // When someone's cursor moves
    socket.on('cursor-move', (pos) => {
        const name = rooms.getUser(socket.id); 
        if (name) {
            socket.broadcast.emit('cursor-update', { userId: socket.id, name, pos });  
        }
    });

    // When someone disconnects
    socket.on("disconnect", () => {
        rooms.removeUser(socket.id);  
        io.emit('cursor-remove', { userId: socket.id }); 
    });
});


const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`SERVER RUNNING ON PORT ${PORT}`); 
});