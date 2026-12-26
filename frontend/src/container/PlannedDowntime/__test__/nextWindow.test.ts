import type { AlertmanagertypesScheduleDTO } from 'api/generated/services/sigNoz.schemas';
import dayjs from 'dayjs';

import { getNextWindowStart } from '../PlannedDowntimeutils';

type Recurrence = NonNullable<AlertmanagertypesScheduleDTO['recurrence']>;

const nextWindow = (
	now: string,
	startTime: string,
	recurrence?: Partial<Recurrence>,
	rest: Partial<AlertmanagertypesScheduleDTO> = {},
): string | undefined =>
	getNextWindowStart(
		{
			timezone: 'UTC',
			startTime,
			recurrence: recurrence && ({ duration: '2h', ...recurrence } as Recurrence),
			...rest,
		},
		dayjs(now),
	)?.toISOString();

const daily = { repeatType: 'daily' } as Partial<Recurrence>;
const weekly = (...repeatOn: string[]): Partial<Recurrence> =>
	({ repeatType: 'weekly', repeatOn }) as Partial<Recurrence>;
const monthly = { repeatType: 'monthly' } as Partial<Recurrence>;

describe('getNextWindowStart', () => {
	it('returns the start of a downtime that does not repeat, until it has started', () => {
		const start = '2026-03-10T10:00:00.000Z';
		expect(nextWindow('2026-03-01T00:00:00Z', start)).toBe(start);
		expect(nextWindow('2026-03-10T11:00:00Z', start)).toBeUndefined();
	});

	it('returns the first window of a recurring downtime that starts later', () => {
		const start = '2026-03-10T10:00:00.000Z';
		expect(nextWindow('2026-01-01T00:00:00Z', start, daily)).toBe(start);
		// March 10th, 2026 is a Tuesday
		expect(nextWindow('2026-01-01T00:00:00Z', start, weekly('monday'))).toBe(
			'2026-03-16T10:00:00.000Z',
		);
	});

	it('returns the next day for a daily downtime once the window of today has started', () => {
		const start = '2026-01-01T10:00:00Z';
		expect(nextWindow('2026-03-10T09:00:00Z', start, daily)).toBe(
			'2026-03-10T10:00:00.000Z',
		);
		expect(nextWindow('2026-03-10T10:30:00Z', start, daily)).toBe(
			'2026-03-11T10:00:00.000Z',
		);
	});

	it('returns the closest of the selected weekdays', () => {
		const start = '2026-01-01T10:00:00Z';
		const days = weekly('monday', 'friday');
		expect(nextWindow('2026-03-10T12:00:00Z', start, days)).toBe(
			'2026-03-13T10:00:00.000Z',
		);
		expect(nextWindow('2026-03-13T12:00:00Z', start, days)).toBe(
			'2026-03-16T10:00:00.000Z',
		);
	});

	it('uses the last day of a month that is too short', () => {
		const start = '2026-01-31T10:00:00Z';
		expect(nextWindow('2026-02-01T00:00:00Z', start, monthly)).toBe(
			'2026-02-28T10:00:00.000Z',
		);
		expect(nextWindow('2026-02-28T12:00:00Z', start, monthly)).toBe(
			'2026-03-31T10:00:00.000Z',
		);
	});

	it('keeps the local time of day when daylight saving time changes', () => {
		// 10:00 in New York is 15:00 UTC in winter and 14:00 UTC from March 8th, 2026
		const inNewYork = { timezone: 'America/New_York' };
		const start = '2026-01-05T15:00:00Z';
		expect(nextWindow('2026-03-07T12:00:00Z', start, daily, inNewYork)).toBe(
			'2026-03-07T15:00:00.000Z',
		);
		expect(nextWindow('2026-03-07T16:00:00Z', start, daily, inNewYork)).toBe(
			'2026-03-08T14:00:00.000Z',
		);
	});

	it('returns nothing after the end of the schedule', () => {
		expect(
			nextWindow('2026-03-10T12:00:00Z', '2026-01-01T10:00:00Z', daily, {
				endTime: '2026-03-11T00:00:00Z',
			}),
		).toBeUndefined();
	});
});
