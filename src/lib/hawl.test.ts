import { describe, expect, it } from 'vitest';
import { anniversaryOf, currentHawlStart, hawlAfterNisabDrop, type NisabDropReport } from './hawl';
import { gregorianToHijri } from './hijri-calendar';

const report = (o: Partial<NisabDropReport> = {}): NisabDropReport => ({
    madhab: 'Shafi',
    hawlStart: '2026-03-01',
    today: '2026-12-01',
    droppedOn: '2026-06-10',
    backAbove: 'yes',
    backAboveOn: '2026-08-20',
    ...o,
});

describe('hawl (app copy of the backend rules)', () => {
    it('continuous rule restarts the year on the recovery date', () => {
        const d = hawlAfterNisabDrop({ madhab: 'Shafi', hawlStart: '2026-03-01', today: '2026-12-01', backAbove: 'yes', backAboveOn: '2026-08-20' });
        expect(d).toMatchObject({ status: 'restarts', hawlStart: '2026-08-20' });
    });
    it('trims padded required dates instead of throwing', () => {
        // Before: ' 2026-03-01 ' threw. Now trimmed like the optional dates.
        expect(hawlAfterNisabDrop(report({ hawlStart: ' 2026-03-01 ', today: '2026-12-01 ' }))).toMatchObject({ status: 'restarts', hawlStart: '2026-08-20' });
        // Before: a start date after today was accepted. Now it asks for the date.
        expect(hawlAfterNisabDrop(report({ madhab: 'Hanafi', hawlStart: '2027-01-01' }))).toMatchObject({ status: 'needs_date', hawlStart: null });
    });
    it('Hanafi keeps the year running', () => {
        expect(hawlAfterNisabDrop({ madhab: 'Hanafi', hawlStart: '2026-03-01', today: '2026-12-01', backAbove: 'no' }).status).toBe('continues');
    });
});

describe('anniversary helpers', () => {
    it('anniversaryOf gives the Hijri month-day of a date', () => {
        const h = gregorianToHijri(new Date(2026, 7, 20));
        expect(anniversaryOf('2026-08-20')).toBe(`${h.month}-${h.day}`);
    });
    it('currentHawlStart is the last anniversary on or before today', () => {
        const today = new Date(2026, 11, 12);
        const ann = anniversaryOf('2026-08-20');
        expect(currentHawlStart(ann, today)).toBe('2026-08-20');
        // An anniversary later in the Hijri year than today falls in the previous Hijri year.
        const later = anniversaryOf('2027-01-10');
        const start = currentHawlStart(later, today)!;
        expect(start < '2026-12-12').toBe(true);
        expect(start > '2025-12-01').toBe(true);
        expect(currentHawlStart(undefined)).toBeNull();
    });

    it('treats a blank date field as not known', () => {
        expect(hawlAfterNisabDrop(report({ droppedOn: '' }))).toMatchObject({ status: 'restarts', hawlStart: '2026-08-20' });
        expect(hawlAfterNisabDrop(report({ backAboveOn: ' ' })).status).toBe('needs_date');
    });

    it('rejects dates that do not exist instead of rolling them over', () => {
        expect(hawlAfterNisabDrop(report({ droppedOn: '2026-02-30' })).status).toBe('needs_date');
        expect(hawlAfterNisabDrop(report({ backAboveOn: '2026-09-31' })).status).toBe('needs_date');
    });

    it('a recovery before the current Zakat year began leaves the year as it is', () => {
        // Before: hawlStart moved back to 2026-01-15, earlier than the running year's start.
        expect(hawlAfterNisabDrop(report({ droppedOn: undefined, backAboveOn: '2026-01-15' }))).toMatchObject({ status: 'outside_year', hawlStart: '2026-03-01' });
    });
});

describe('a drop that began before this Zakat year', () => {
    // Before: all three returned 'outside_year' with the old start.
    it('changes nothing if wealth was back above before the year began', () => {
        expect(hawlAfterNisabDrop(report({ droppedOn: '2026-01-15', backAboveOn: '2026-02-10' }))).toMatchObject({ status: 'outside_year', hawlStart: '2026-03-01' });
    });
    it('continuous rule: back above during the year restarts it then', () => {
        expect(hawlAfterNisabDrop(report({ droppedOn: '2026-01-15', backAboveOn: '2026-08-20' }))).toMatchObject({ status: 'restarts', hawlStart: '2026-08-20' });
    });
    it('continuous rule: still below pauses the year', () => {
        expect(hawlAfterNisabDrop(report({ droppedOn: '2026-01-15', backAbove: 'no', backAboveOn: undefined }))).toMatchObject({ status: 'paused', hawlStart: null });
    });
});
