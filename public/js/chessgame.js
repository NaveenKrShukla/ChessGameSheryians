const socket = io()
const chess = new Chess()
const boardElement = document.querySelector('.chessboard')
let draggedPiece = null
let sourceSquare = null
let playerRole = null

const renderBoard = () => {
  const board = chess.board()
  boardElement.innerHTML = ''
  boardElement.className = 'grid grid-cols-8 grid-rows-8 gap-0 w-[512px] h-[512px] rounded-md shadow-lg border-4 border-gray-800 overflow-hidden'
  board.forEach((row, rowindex) => {
    row.forEach((square, squareindex) => {
      const squareElement = document.createElement('div')
      const isLight = (rowindex + squareindex) % 2 === 0
      squareElement.className = `flex items-center justify-center w-full h-full transition-colors duration-300 ${isLight ? 'bg-[#f0d9b5]' : 'bg-[#b58863]'} hover:ring-2 hover:ring-yellow-400`
      squareElement.dataset.row = rowindex
      squareElement.dataset.col = squareindex
      if (square) {
        const pieceElement = document.createElement('div')
        pieceElement.className = `text-[44px] select-none cursor-grab active:cursor-grabbing drop-shadow-lg ${square.color === 'w' ? 'text-white' : 'text-black'}`
        pieceElement.innerText = getPieceUnicode(square)
        pieceElement.draggable = playerRole && square.color === playerRole
        pieceElement.addEventListener('dragstart', e => {
          draggedPiece = pieceElement
          sourceSquare = { row: rowindex, col: squareindex }
          e.dataTransfer.setData('text/plain', '')
        })
        pieceElement.addEventListener('dragend', () => {
          draggedPiece = null
          sourceSquare = null
        })
        squareElement.appendChild(pieceElement)
      }
      squareElement.addEventListener('dragover', e => {
        e.preventDefault()
        squareElement.classList.add('ring-4', 'ring-yellow-400')
      })
      squareElement.addEventListener('dragleave', () => {
        squareElement.classList.remove('ring-4', 'ring-yellow-400')
      })
      squareElement.addEventListener('drop', e => {
        e.preventDefault()
        squareElement.classList.remove('ring-4', 'ring-yellow-400')
        if (draggedPiece) {
          const targetSquare = {
            row: parseInt(squareElement.dataset.row),
            col: parseInt(squareElement.dataset.col)
          }
          handleMove(sourceSquare, targetSquare)
        }
      })
      boardElement.appendChild(squareElement)
    })
  })
}

const handleMove = (source, target) => {
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const from = files[source.col] + (8 - source.row)
  const to = files[target.col] + (8 - target.row)
  const move = { from, to }
  socket.emit('move', move)
}

const getPieceUnicode = piece => {
  const symbols = {
    p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚',
    P: '♙', R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔'
  }
  const code = piece.color === 'w' ? piece.type.toUpperCase() : piece.type
  return symbols[code] || ''
}

socket.on('playerRole', role => {
  playerRole = role
  const display = document.getElementById('roleDisplay')
  if (display) {
    if (role === 'w') display.textContent = 'You are playing as White ♔'
    else if (role === 'b') display.textContent = 'You are playing as Black ♚'
    else display.textContent = 'You are a Spectator 👁'
  }
})

socket.on('move', move => {
  chess.move(move)
  renderBoard()
})

socket.on('invalidMove', msg => {
  alert(msg)
})

socket.on('boardState', fen => {
  chess.load(fen)
  renderBoard()
})

socket.on('gameOver', data => {
  alert("Game over: " + data.reason)
})

renderBoard()
