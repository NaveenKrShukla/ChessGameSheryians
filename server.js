const express = require("express")
const socket = require("socket.io")
const http = require("http")
const { Chess } = require("chess.js")
const path = require("path")

const app = express()
const server = http.createServer(app)
const io = socket(server)

const chess = new Chess()
let players = {}
let currentPlayer = 'w'

app.set("view engine", "ejs")
app.use(express.static(path.join(__dirname, "public")))

app.get("/", (req, res) => {
  res.render("index", { title: "Chessify" })
})

io.on("connection", socket => {
  console.log("A user connected " + socket.id)

  if (!players.white) {
    players.white = socket.id
    socket.emit("playerRole", "w")
  }
  else if (!players.black) {
    players.black = socket.id
    socket.emit("playerRole", "b")
  }
  else {
    socket.emit("playerRole", "spectator")
  }

  socket.emit("boardState", chess.fen())

  socket.on("move", move => {
    if (
      (chess.turn() === "w" && socket.id !== players.white) ||
      (chess.turn() === "b" && socket.id !== players.black)
    ) {
      socket.emit("invalidMove", "Not your turn")
      return
    }
    try {
      const result = chess.move(move)
      if (result) {
        io.emit("move", move)
        if (chess.isGameOver()) {
          io.emit("gameOver", {
            reason: chess.isCheckmate() ? "checkmate" :
              chess.isStalemate() ? "stalemate" :
                chess.isDraw() ? "draw" :
                  "game over"
          })
        }
      }
    } catch (err) {
      socket.emit("invalidMove", "Invalid move: " + err.message)
    }

  })

  socket.on("disconnect", () => {
    if (socket.id === players.white) {
      delete players.white
      chess.reset()
      io.emit("boardState", chess.fen())
    }
    else if (socket.id === players.black) {
      delete players.black
      chess.reset()
      io.emit("boardState", chess.fen())
    }
  })
})

server.listen(3000, () => console.log("Server running on port 3000"))
