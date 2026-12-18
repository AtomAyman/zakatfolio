import { describe, expect, it } from 'vitest';
import { HELP_TOPICS } from './help-articles';

describe('help articles', () => {
    const ids = HELP_TOPICS.flatMap((t) => t.articles.map((a) => a.id));

    it('hides the shared-sheet article when Google’s file picker is not configured', () => {
        // The test environment has no picker key, like production today.
        expect(ids).not.toContain('shared-sheet');
        expect(ids).toContain('cant-reach-sheets');
    });

    it('has unique ids and no empty topics', () => {
        expect(new Set(ids).size).toBe(ids.length);
        for (const t of HELP_TOPICS) expect(t.articles.length).toBeGreaterThan(0);
    });

    it('uses the app’s own label for the retirement difference', () => {
        const text = HELP_TOPICS.flatMap((t) => t.articles).find((a) => a.id === 'retirement')!.a.join(' ');
        expect(text).toContain('“Not zakatable”');
    });
});
