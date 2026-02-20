const SudokuBoardProvider = require('../SudokuBoardProvider');
const { withDomPage, matrixFromIndexedCells, buildBoardResult } = require('./helper');

const URL = 'https://www.sudokuwiki.org/daily_sudoku';

class SudokuWikiProvider extends SudokuBoardProvider {
    async getBoard(level = 4) {
        return withDomPage(URL, async (page) => {
            const parsedLevel = Number(level);
            const selectedLevel = Number.isInteger(parsedLevel) && parsedLevel >= 1 && parsedLevel <= 4 ? parsedLevel : 4;

            // const consentButton = page.locator('button[aria-label="Consent"]:visible').first();
            // if (await consentButton.count()) {
            //     await consentButton.click();
            // }
            const levelButton = page.locator(`#gradeselection #btn_grade${selectedLevel}`);
            await levelButton.waitFor({ state: 'visible' });
            await levelButton.click();
            await page.waitForTimeout(1000);

            const timeoutMs = 30000;
            const pollIntervalMs = 250;
            const startTime = Date.now();
            let boardFrame = null;

            while (!boardFrame && Date.now() - startTime < timeoutMs) {
                const frames = page.frames();
                for (const frame of frames) {
                    try {
                        const hasBoardTable = await frame.locator('table#boardtable').count();
                        if (hasBoardTable > 0) {
                            boardFrame = frame;
                            break;
                        }
                    } catch (error) {
                        continue;
                    }
                }
                if (!boardFrame) {
                    await page.waitForTimeout(pollIntervalMs);
                }
            }
            if (!boardFrame) {
                throw new Error('Sudoku board table not found.');
            }

            const cells = await boardFrame.evaluate(() => {
                const table = document.querySelector('#boardtable');
                if (!table) {
                    throw new Error('Sudoku board table not found.');
                }
                const cellNodes = Array.from(table.querySelectorAll('td[id^="C"]'));
                return cellNodes
                    .map((cell) => {
                        const id = String(cell.id || '');
                        const match = /^C(\d)(\d)$/.exec(id);
                        if (!match) {
                            return null;
                        }
                        const row = Number(match[1]);
                        const col = Number(match[2]);
                        const rawValue = (cell.textContent || '').replace(/\u00a0/g, '').trim();
                        const parsedValue = Number(rawValue);
                        const value = Number.isInteger(parsedValue) && parsedValue >= 1 && parsedValue <= 9 ? parsedValue : 0;
                        return {
                            index: row * 9 + col,
                            value
                        };
                    })
                    .filter(Boolean);
            });
            const matrix = matrixFromIndexedCells(cells, 9);
            return buildBoardResult(matrix, this.inferSubgridDimensions.bind(this));
        });
    }
}

module.exports = SudokuWikiProvider;