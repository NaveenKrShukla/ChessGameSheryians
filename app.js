const express = require("express");
const socket = require("socket.io");
const http = require("http");
const { Chess } = require("chess.js");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = socket(server);
const chess = new Chess();
let players = {};
let currentPlayer = 'w';

app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.render('index', { title: "Online Chess Game" });
});

io.on("connection", function (socket) {
  console.log("A user connected");

  if (!players.white) {
    players.white = socket.id;
    socket.emit('playerRole', 'w');
  }
  else if (!players.black) {
    players.black = socket.id;
    socket.emit('playerRole', 'b');
  }
  else {
    socket.emit('playerRole', 'spectator');
  }

  socket.on("move", (move) => {
    try {
      if ((chess.turn() === 'w' && socket.id !== players.white) || (chess.turn() === 'b' && socket.id !== players.black)) {
        socket.emit('invalidMove', 'Not your turn');
        return;
      }
      const result = chess.move(move);
      if (result) {
        currentPlayer = chess.turn();
        io.emit('move', move);
        io.emit('boardState', chess.fen());
      } else {
        socket.emit('invalidMove', 'Invalid move');
      }
    } catch (error) {
      socket.emit('invalidMove', 'Invalid move');
    }
  });

  socket.on("disconnect", function () {
    if (socket.id === players.white) {
      delete players.white;
    }
    else if (socket.id === players.black) {
      delete players.black;
    }
  });
});

server.listen(3000, function () {
  console.log("Server is running on port 3000");
});
