// server/rooms.js
const users = {};

const addUser = (socketId, name) => {
    users[socketId] = name;
    return name;
};

const removeUser = (socketId) => {
    const name = users[socketId];
    delete users[socketId];
    return name; // Return name so we can log who left
};

const getUser = (socketId) => users[socketId];

module.exports = {
    addUser,
    removeUser,
    getUser
};