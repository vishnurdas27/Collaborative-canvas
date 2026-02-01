// setting up our connection to the server

import { io } from 'socket.io-client';  

const URL = 'https://collaborative-canvas-server-86x3.onrender.com' || 'http://localhost:3001';

export const socket = io(URL);  