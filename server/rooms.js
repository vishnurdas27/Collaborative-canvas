const users = {}; 

// Add a new user to the room
const addUser = (socketId, name) => {
    users[socketId] = name;  
    return name;  
};

// Remove a user when they leave
const removeUser = (socketId) => {
    const name = users[socketId];  
    delete users[socketId];  
    return name;  
};

// Get a user's name by their socket ID
const getUser = (socketId) => users[socketId]; 

module.exports = {
    addUser,
    removeUser,
    getUser
};