const LinkedInProvider = require('./providers/LinkedIn');
const NYTimesProvider = require('./providers/NYTimes');
const SudokuWikiProvider = require('./providers/SudokuWiki');
const BostonGlobeProvider = require('./providers/BostonGlobe');
const solveSudoku = require('./sudoku');

function createBoardProvider() {
    return {
        linkedInProvider: new LinkedInProvider(),
        nyTimesProvider: new NYTimesProvider(),
        sudokuWikiProvider: new SudokuWikiProvider(),
        bostonGlobeProvider: new BostonGlobeProvider(),
    };
}

async function main() {
    const boardProvider = createBoardProvider();
    const { board, size, boxHeight, boxWidth } = await boardProvider.bostonGlobeProvider.getBoard('medium');
    const solvable = solveSudoku(board, size, boxHeight, boxWidth);
    if (!solvable) {
        console.log('Board is unsolvable');
        return;
    }
    const solution = board.map(row => row.join(' ')).join('\n');
    console.log(solution);
}

main().catch((error) => {
    console.error(error.message);
    process.exit(1);
});
