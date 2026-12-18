// Hand-edited Google Sheet cells: read what can be read, never blank what can't,
// and tell the user. Before this, "$1,000" read as 0 with no warning, and a
// layout upgrade or Repair overwrote it with an empty cell.
import { describe, it, expect } from 'vitest';
import { cellProblem, mapHeaders, parseCell, parseNumberText, recordToRow, tabFor, type Column } from './schema';
import { normalizeRows } from './google/requests';
import { findCellIssues } from './google/provider';

const assets = tabFor('assets');
const col = (key: string): Column => assets.columns.find((c) => c.key === key)!;

describe('numbers typed as text', () => {
    it('reads common money formats (before: all NaN, so 0)', () => {
        expect(parseNumberText('$1,250.50')).toBe(1250.5);
        expect(parseNumberText('CAD 1250')).toBe(1250);
        expect(parseNumberText('1250 GBP')).toBe(1250);
        expect(parseNumberText('£ 3,000')).toBe(3000);
        expect(parseNumberText('₹1,00,000')).toBeNaN(); // lakh grouping: ambiguous, not guessed
        expect(parseNumberText('-500')).toBe(-500);
        expect(parseNumberText('.5')).toBe(0.5);
    });
    it('refuses anything ambiguous', () => {
        expect(parseNumberText('1.250,50')).toBeNaN();
        expect(parseNumberText('about 500')).toBeNaN();
        expect(parseNumberText('1,2')).toBeNaN();
        expect(parseNumberText('12 approx')).toBeNaN();
        expect(parseNumberText('40%')).toBeNaN(); // % only in percent columns
        expect(parseNumberText('40%', true)).toBe(40);
    });
    it('money and percent cells use it', () => {
        expect(parseCell(col('grossValue'), '$1,000')).toBe(1000);
        expect(parseCell(col('valuationPercent'), '40%')).toBe(40);
        expect(parseCell(col('grossValue'), 1000)).toBe(1000);
    });
});

describe('yes/no cells', () => {
    it('reads yes/no words, and refuses the rest instead of saying no (before: "yes" read as false)', () => {
        for (const t of ['TRUE', 'yes', 'Y', '1', 'x', '✓']) expect(parseCell(col('isJewelry'), t)).toBe(true);
        for (const f of ['FALSE', 'no', 'N', '0']) expect(parseCell(col('isJewelry'), f)).toBe(false);
        expect(parseCell(col('isJewelry'), 'maybe')).toBeUndefined();
        expect(parseCell(col('isJewelry'), true)).toBe(true);
        expect(parseCell(col('isJewelry'), 1)).toBe(true);
    });
});

describe('problems', () => {
    it('flags unreadable cells and percent fractions, not blanks', () => {
        expect(cellProblem(col('grossValue'), 'about 500')).toBe('unreadable');
        expect(cellProblem(col('grossValue'), '')).toBeNull();
        expect(cellProblem(col('grossValue'), null)).toBeNull();
        expect(cellProblem(col('grossValue'), '$500')).toBeNull();
        // Google Sheets stores "40%" typed into a cell as 0.4.
        expect(cellProblem(col('valuationPercent'), 0.4)).toBe('fraction_percent');
        expect(cellProblem(col('valuationPercent'), 40)).toBeNull();
        expect(cellProblem(col('valuationPercent'), 0)).toBeNull();
        expect(cellProblem(col('valuationPercent'), 1)).toBeNull();
    });
});

describe('the sheet is never blanked', () => {
    const headers = ['ID', 'Year', 'Type', 'Name', 'Currency', 'Value', 'Jewelry'];
    const map = mapHeaders(assets, headers);

    it('a layout upgrade keeps unreadable cells as typed and tidies readable ones', () => {
        const rows = [['a1', 2026, 'Cash', 'Wallet', 'USD', 'about 500', 'maybe'], ['a2', 2026, 'Cash', 'Bank', 'USD', '$1,000', 'yes']];
        const out = normalizeRows(assets, map, rows, () => 'new').rows;
        // Before: both 'about 500' and 'maybe' became null.
        expect(out[0][map.indexByKey.grossValue]).toBe('about 500');
        expect(out[0][map.indexByKey.isJewelry]).toBe('maybe');
        expect(out[1][map.indexByKey.grossValue]).toBe(1000);
        expect(out[1][map.indexByKey.isJewelry]).toBe(true);
    });

    it('saving another field of the row keeps an unreadable cell the app has no value for', () => {
        const existing = ['a1', 2026, 'Cash', 'Wallet', 'USD', 1000, 'maybe'];
        const row = recordToRow(assets, map, { id: 'a1', zakatYear: '2026', type: 'Cash', name: 'Wallet', currency: 'USD', grossValue: 1200 }, existing);
        expect(row[map.indexByKey.grossValue]).toBe(1200);
        expect(row[map.indexByKey.isJewelry]).toBe('maybe');
        // A readable cell with no value in the app is still cleared, as before.
        const cleared = recordToRow(assets, map, { id: 'a1', zakatYear: '2026', type: 'Cash', name: 'Wallet', currency: 'USD', grossValue: 1200 }, [...existing.slice(0, 6), 'yes']);
        expect(cleared[map.indexByKey.isJewelry] ?? null).toBeNull();
    });

    it('lists the issues with sheet row numbers', () => {
        const rows = [['a1', 2026, 'Cash', 'Wallet', 'USD', 'about 500', 'no'], [], ['a3', 2026, 'Cash', 'Bank', 'USD', 10, 'maybe']];
        const issues = findCellIssues({ assets: { sheetId: 1, map, rows } });
        expect(issues).toEqual([
            { tab: assets.title, row: 2, column: 'Value', value: 'about 500', problem: 'unreadable' },
            { tab: assets.title, row: 4, column: 'Jewelry', value: 'maybe', problem: 'unreadable' },
        ]);
    });
});
