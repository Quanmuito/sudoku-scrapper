const { chromium } = require('playwright');

async function withDomPage(url, runOnPage) {
    const browser = await chromium.launch({
        headless: true
    });
    try {
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        return await runOnPage(page);
    } finally {
        await browser.close();
    }
}

function matrixFromIndexedCells(cells, fallbackSize) {
    const normalizedFallback = Number.isInteger(fallbackSize) && fallbackSize > 0 ? fallbackSize : 9;
    const list = Array.isArray(cells) ? cells : [];
    const maxIndex = list.reduce((max, cell) => {
        if (!cell || !Number.isInteger(cell.index)) {
            return max;
        }
        return Math.max(max, cell.index);
    }, -1);
    const expectedCellCount = maxIndex + 1;
    const inferredSize = Number.isInteger(Math.sqrt(expectedCellCount)) ? Math.sqrt(expectedCellCount) : normalizedFallback;
    const boardSize = Number.isInteger(inferredSize) && inferredSize > 0 ? inferredSize : normalizedFallback;
    const boardCellCount = boardSize * boardSize;
    const cellMap = new Map();

    for (const cell of list) {
        if (!cell || !Number.isInteger(cell.index)) {
            continue;
        }
        if (cell.index >= 0 && cell.index < boardCellCount && !cellMap.has(cell.index)) {
            cellMap.set(cell.index, cell);
        }
    }

    return Array.from({ length: boardSize }, (_, row) =>
        Array.from({ length: boardSize }, (_, col) => {
            const index = row * boardSize + col;
            const cell = cellMap.get(index);
            return cell && Number.isInteger(cell.value) ? cell.value : 0;
        })
    );
}

function buildBoardResult(matrix, inferSubgridDimensions) {
    const size = matrix.length;
    if (!size || !matrix.every((row) => row.length === size)) {
        throw new Error('Invalid Sudoku board dimensions.');
    }
    const subgrid = inferSubgridDimensions(size);
    return {
        board: matrix,
        size,
        boxHeight: subgrid.boxHeight,
        boxWidth: subgrid.boxWidth
    };
}

module.exports = {
    withDomPage,
    matrixFromIndexedCells,
    buildBoardResult
};
