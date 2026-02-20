const SudokuBoardProvider = require('../SudokuBoardProvider');
const { withDomPage, matrixFromIndexedCells, buildBoardResult } = require('./helper');

const URL = 'https://www.linkedin.com/games/view/mini-sudoku/desktop';

class LinkedInProvider extends SudokuBoardProvider {
    async getBoard() {
        return withDomPage(URL, async (page) => {
            const solveNow = page.getByRole('button', { name: /solve now/i });
            await solveNow.waitFor({ state: 'visible' });
            await solveNow.click();
            await page.waitForTimeout(1000);
            const html = await page.content();
            const cellTagPattern = /<div\s+class="sudoku-cell\b[^"]*"\s+data-cell-idx="(\d+)"[^>]*>/g;
            const uniqueCellIndices = [...new Set(Array.from(html.matchAll(cellTagPattern), (match) => Number(match[1])))];
            const expectedCellCount = uniqueCellIndices.length > 0 ? uniqueCellIndices[uniqueCellIndices.length - 1] + 1 : 0;
            const inferredGridSize = Number.isInteger(Math.sqrt(expectedCellCount)) ? Math.sqrt(expectedCellCount) : 9;

            const cells = await page.evaluate(({ indices, expectedCount, gridSize }) => {
                const nodeByIndex = indices
                    .map((idx) => document.querySelector(`.sudoku-cell[data-cell-idx="${idx}"]`))
                    .filter(Boolean);
                const fallbackCount = document.querySelectorAll('.sudoku-cell[data-cell-idx]').length;
                const targetCount = expectedCount > 0 ? expectedCount : fallbackCount;
                const inferredSize = Number.isInteger(Math.sqrt(targetCount)) ? Math.sqrt(targetCount) : gridSize;
                const selectors = [
                    '[role="grid"] [role="gridcell"]',
                    '.sudoku-cell',
                    '[data-test-id*="sudoku-cell"]',
                    '[class*="sudoku"] [class*="cell"]'
                ];
                let cellNodes = nodeByIndex;
                const seenIndices = new Set(indices);
                const seenElements = new Set(nodeByIndex);
                for (const selector of selectors) {
                    const nodes = Array.from(document.querySelectorAll(selector)).filter((el) => {
                        if (seenElements.has(el)) {
                            return false;
                        }
                        const attr = el.getAttribute('data-cell-idx');
                        if (attr !== null) {
                            const idx = Number(attr);
                            if (seenIndices.has(idx)) {
                                return false;
                            }
                            seenIndices.add(idx);
                        }
                        seenElements.add(el);
                        return true;
                    });
                    cellNodes = cellNodes.concat(nodes);
                    if (cellNodes.length >= targetCount) {
                        break;
                    }
                }

                return cellNodes.slice(0, targetCount).map((el, index) => {
                    const attr = Number(el.getAttribute('data-cell-idx'));
                    const cellIndex = Number.isFinite(attr) ? attr : index;
                    const rawText = (el.textContent || '').trim();
                    const parsedValue = Number(rawText);
                    const value = Number.isInteger(parsedValue) && parsedValue >= 1 && parsedValue <= inferredSize ? parsedValue : null;

                    return {
                        index: cellIndex,
                        value
                    };
                });
            }, {
                indices: uniqueCellIndices,
                expectedCount: expectedCellCount,
                gridSize: inferredGridSize
            });

            const matrix = matrixFromIndexedCells(cells, inferredGridSize);
            return buildBoardResult(matrix, this.inferSubgridDimensions.bind(this));
        });
    }
}

module.exports = LinkedInProvider;