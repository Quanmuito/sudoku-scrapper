function inRowOrCol(board, size, row, col, num) {
    for (let index = 0; index < size; index++) {
        if (board[row][index] === num || board[index][col] === num) {
            return true;
        }
    }
    return false;
}

function inBox(board, boxHeight, boxWidth, row, col, num) {
    const boxStartRow = Math.floor(row / boxHeight) * boxHeight;
    const boxStartCol = Math.floor(col / boxWidth) * boxWidth;
    for (let rowOffset = 0; rowOffset < boxHeight; rowOffset++) {
        for (let colOffset = 0; colOffset < boxWidth; colOffset++) {
            if (board[boxStartRow + rowOffset][boxStartCol + colOffset] === num) {
                return true;
            }
        }
    }
    return false;
}

function isValid(board, size, boxHeight, boxWidth, row, col, num) {
    return !inRowOrCol(board, size, row, col, num) && !inBox(board, boxHeight, boxWidth, row, col, num);
}

function findEmptyCell(board, size) {
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            if (board[row][col] === 0) {
                return { row, col };
            }
        }
    }
    return null;
}

function solveSudoku(board, size, boxHeight, boxWidth) {
    const emptyCell = findEmptyCell(board, size);
    if (!emptyCell) {
        return true;
    }

    const { row, col } = emptyCell;
    // Try each candidate and backtrack if it leads to a dead end.
    for (let candidate = 1; candidate <= size; candidate++) {
        if (!isValid(board, size, boxHeight, boxWidth, row, col, candidate)) {
            continue;
        }
        board[row][col] = candidate;
        if (solveSudoku(board, size, boxHeight, boxWidth)) {
            return true;
        }
        board[row][col] = 0;
    }
    return false;
}

module.exports = solveSudoku;
