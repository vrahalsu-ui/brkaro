const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static(__dirname));

let rooms = {};

io.on('connection', (socket) => {
    console.log('لاعب متصل: ' + socket.id);

    socket.on('joinRoom', (data) => {
        const { roomCode, name } = data;
        if (!rooms[roomCode]) rooms[roomCode] = { players: [], words: [], blueCount: 0, redCount: 0, blackWord: "" };
        rooms[roomCode].players.push({ id: socket.id, name: name, role: 'player' });
        socket.join(roomCode);
        io.to(roomCode).emit('updatePlayers', rooms[roomCode].players);
        io.to(socket.id).emit('initGame', rooms[roomCode]);
    });

    socket.on('startGame', (data) => {
        const room = rooms[data.roomCode];
        if (!room) return;
        room.words = data.words;
        room.blueCount = data.blueCount;
        room.redCount = data.redCount;
        room.blackWord = data.blackWord;
        io.to(data.roomCode).emit('gameStarted', room);
    });

    socket.on('pickWord', (data) => {
        const room = rooms[data.roomCode];
        if (!room) return;
        const wordIndex = room.words.findIndex(w => w.text === data.word);
        if (wordIndex === -1) return;
        room.words[wordIndex].picked = true;
        if (room.words[wordIndex].color === 'blue') room.blueCount--;
        else if (room.words[wordIndex].color === 'red') room.redCount--;
        io.to(data.roomCode).emit('updateWords', room);
    });

    socket.on('send-audio', (data) => {
        socket.broadcast.to(data.roomCode).emit('receive-audio', { id: socket.id, audio: data.audio });
    });

    socket.on('disconnect', () => {
        for (let roomCode in rooms) {
            rooms[roomCode].players = rooms[roomCode].players.filter(p => p.id !== socket.id);
            io.to(roomCode).emit('updatePlayers', rooms[roomCode].players);
        }
    });
});

http.listen(3000, () => console.log('Server running on http://localhost:3000'));