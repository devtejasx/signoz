import { UseMutateAsyncFunction } from 'react-query';
import type { NotificationInstance } from 'antd/es/notification/interface';
import { convertToApiError } from 'api/ErrorResponseHandlerForGeneratedAPIs';
import type {
	DeleteDowntimeScheduleByIDPathParameters,
	RenderErrorResponseDTO,
	AlertmanagertypesPlannedMaintenanceDTO,
	AlertmanagertypesScheduleDTO,
} from 'api/generated/services/sigNoz.schemas';
import type { ErrorType } from 'api/generatedAPIInstance';
import { AxiosError } from 'axios';
import { DATE_TIME_FORMATS } from 'constants/dateTimeFormats';
import dayjs, { Dayjs } from 'dayjs';
import timezonePlugin from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import { isEmpty } from 'lodash-es';

import type { DowntimeAlertOption } from './types';
import APIError from 'types/api/error';

dayjs.extend(utc);
dayjs.extend(timezonePlugin);

type DateTimeString = string | null | undefined;

export const getDuration = (
	startTime: DateTimeString,
	endTime: DateTimeString,
): string => {
	if (!startTime || !endTime) {
		return 'N/A';
	}

	const start = dayjs(startTime);
	const end = dayjs(endTime);
	const durationMs = end.diff(start);

	const minutes = Math.floor(durationMs / (1000 * 60));
	const hours = Math.floor(durationMs / (1000 * 60 * 60));

	if (minutes < 60) {
		return `${minutes} min`;
	}
	return `${hours} hours`;
};

export const formatDateTime = (
	dateTimeString?: string | Dayjs | null,
	timezone?: string,
): string => {
	if (!dateTimeString) {
		return 'N/A';
	}

	let dt = dayjs(dateTimeString);
	if (timezone) {
		dt = dt.tz(timezone);
	}

	return dt.format(DATE_TIME_FORMATS.MONTH_DATETIME);
};

/**
 * With `shouldKeepUnknownIds`, an id the options lack stays selected under its own
 * id, so a form opened without the rule list saves the rules it was given. A
 * loaded list lacking an id means the rule is gone, so it is dropped.
 */
export const getAlertOptionsFromIds = (
	alertIds: string[],
	alertOptions: DowntimeAlertOption[],
	shouldKeepUnknownIds = false,
): DowntimeAlertOption[] => {
	const known = alertOptions.filter(
		(alert) =>
			alert !== undefined &&
			alert.value &&
			alertIds?.includes(alert.value as string),
	);
	if (!shouldKeepUnknownIds) {
		return known;
	}

	const knownIds = new Set(known.map((alert) => alert.value));
	return [
		...known,
		...alertIds
			.filter((id) => !knownIds.has(id))
			.map((id) => ({ label: id, value: id })),
	];
};

export const defaultInitialValues: Partial<AlertmanagertypesPlannedMaintenanceDTO> =
	{
		name: '',
		description: '',
		schedule: {
			timezone: '',
			endTime: undefined,
			recurrence: undefined,
			startTime: '',
		},
		alertIds: [],
		createdAt: undefined,
		createdBy: undefined,
	};

type DeleteDowntimeScheduleProps = {
	deleteDowntimeScheduleAsync: UseMutateAsyncFunction<
		void,
		ErrorType<RenderErrorResponseDTO>,
		{ pathParams: DeleteDowntimeScheduleByIDPathParameters }
	>;
	notifications: NotificationInstance;
	showErrorModal: (error: APIError) => void;
	refetchAllSchedules: VoidFunction;
	deleteId?: string;
	hideDeleteDowntimeScheduleModal: () => void;
	clearSearch: () => void;
};

export const deleteDowntimeHandler = ({
	deleteDowntimeScheduleAsync,
	refetchAllSchedules,
	deleteId,
	hideDeleteDowntimeScheduleModal,
	clearSearch,
	notifications,
	showErrorModal,
}: DeleteDowntimeScheduleProps): void => {
	if (!deleteId) {
		console.error('Unable to delete, please provide correct deleteId');
		notifications.error({ message: 'Something went wrong' });
	} else {
		void deleteDowntimeScheduleAsync(
			{ pathParams: { id: String(deleteId) } },
			{
				onSuccess: () => {
					hideDeleteDowntimeScheduleModal();
					clearSearch();
					notifications.success({
						message: 'Downtime schedule Deleted Successfully',
					});
					refetchAllSchedules();
				},
				onError: (err) => {
					showErrorModal(
						convertToApiError(err as AxiosError<RenderErrorResponseDTO>) as APIError,
					);
				},
			},
		);
	}
};

export const recurrenceOptions = {
	doesNotRepeat: {
		label: 'Does not repeat',
		value: 'does-not-repeat',
	},
	daily: { label: 'Daily', value: 'daily' },
	weekly: { label: 'Weekly', value: 'weekly' },
	monthly: { label: 'Monthly', value: 'monthly' },
};

export const recurrenceWeeklyOptions = {
	monday: { label: 'Monday', value: 'monday' },
	tuesday: { label: 'Tuesday', value: 'tuesday' },
	wednesday: { label: 'Wednesday', value: 'wednesday' },
	thursday: { label: 'Thursday', value: 'thursday' },
	friday: { label: 'Friday', value: 'friday' },
	saturday: { label: 'Saturday', value: 'saturday' },
	sunday: { label: 'Sunday', value: 'sunday' },
};
interface DurationInfo {
	value: number;
	unit: string;
}

export function getDurationInfo(
	durationString: string | undefined | null,
): DurationInfo | null {
	if (!durationString) {
		return null;
	}

	// Regular expressions to extract hours, minutes
	const hoursRegex = /(\d+)h/;
	const minutesRegex = /(\d+)m/;

	// Extract hours, minutes from the duration string
	const hoursMatch = durationString.match(hoursRegex);
	const minutesMatch = durationString.match(minutesRegex);

	// Convert extracted values to integers, defaulting to 0 if not found
	const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
	const minutes = minutesMatch ? parseInt(minutesMatch[1], 10) : 0;

	// If there are no minutes and only hours, return the hours
	if (hours > 0 && minutes === 0) {
		return { value: hours, unit: 'h' };
	}

	// Otherwise, calculate the total duration in minutes
	const totalMinutes = hours * 60 + minutes;
	return { value: totalMinutes, unit: 'm' };
}

export interface Option {
	label: string;
	value: string;
}

export const recurrenceOptionWithSubmenu: Option[] = [
	recurrenceOptions.doesNotRepeat,
	recurrenceOptions.daily,
	recurrenceOptions.weekly,
	recurrenceOptions.monthly,
];

export const isScheduleRecurring = (
	schedule?: AlertmanagertypesPlannedMaintenanceDTO['schedule'] | null,
): boolean => (schedule ? !isEmpty(schedule?.recurrence) : false);

const REPEAT_TYPE_LABEL: Record<string, string> = {
	daily: 'Daily',
	weekly: 'Weekly',
	monthly: 'Monthly',
};

export const formatRepeats = (
	schedule: AlertmanagertypesScheduleDTO,
): string => {
	const recurrence = schedule.recurrence;
	if (!recurrence) {
		return 'Does not repeat';
	}

	const label =
		REPEAT_TYPE_LABEL[recurrence.repeatType] ?? recurrence.repeatType;
	const days = recurrence.repeatOn?.length
		? ` on ${recurrence.repeatOn
				.map((day) => day.charAt(0).toUpperCase() + day.slice(1, 3))
				.join(', ')}`
		: '';
	const duration = recurrence.duration ? ` · ${recurrence.duration}` : '';
	return `${label}${days}${duration}`;
};

export const formatWindow = (
	schedule: AlertmanagertypesScheduleDTO,
): string => {
	if (!schedule.startTime) {
		return '-';
	}
	const start = formatDateTime(schedule.startTime, schedule.timezone);
	const timezone = schedule.timezone ? ` (${schedule.timezone})` : '';
	if (!schedule.endTime) {
		return `From ${start}${timezone}`;
	}
	return `${start} ⎯ ${formatDateTime(schedule.endTime, schedule.timezone)}${timezone}`;
};

const DATE_ONLY_FORMAT = 'YYYY-MM-DD';

// A monthly window can be up to 31 days away, and a start date in the future comes on top.
const DAYS_TO_SEARCH = 32;

const isWindowDay = (
	day: Dayjs,
	start: Dayjs,
	recurrence: NonNullable<AlertmanagertypesScheduleDTO['recurrence']>,
): boolean => {
	switch (recurrence.repeatType) {
		case 'daily':
			return true;
		case 'weekly':
			return (
				!recurrence.repeatOn?.length ||
				recurrence.repeatOn.some(
					(name) => name === day.locale('en').format('dddd').toLowerCase(),
				)
			);
		case 'monthly':
			// In a month without that day, the server uses the last one
			return day.date() === Math.min(start.date(), day.daysInMonth());
		default:
			return false;
	}
};

/**
 * Returns the start of the first window after `now`, following the same rules the
 * server uses to decide whether a window is active. Undefined if there is none.
 */
export const getNextWindowStart = (
	schedule: AlertmanagertypesScheduleDTO | undefined | null,
	now: Dayjs = dayjs(),
): Dayjs | undefined => {
	if (!schedule?.startTime) {
		return undefined;
	}

	const { recurrence } = schedule;
	const timezone = schedule.timezone || 'UTC';
	const start = dayjs(schedule.startTime).tz(timezone);
	if (!recurrence) {
		return start.isAfter(now) ? start : undefined;
	}

	const searchFrom = start.isAfter(now) ? start : now.tz(timezone);
	const firstDay = searchFrom.format(DATE_ONLY_FORMAT);
	for (let offset = 0; offset < DAYS_TO_SEARCH; offset += 1) {
		// Count days in UTC, so that a change of daylight saving time doesn't move the time of day
		const day = dayjs.utc(firstDay).add(offset, 'day');
		const windowStart = dayjs.tz(
			`${day.format(DATE_ONLY_FORMAT)} ${start.format('HH:mm')}`,
			timezone,
		);
		if (
			isWindowDay(day, start, recurrence) &&
			windowStart.isAfter(now) &&
			!windowStart.isBefore(start, 'minute')
		) {
			const isPastEnd =
				schedule.endTime && windowStart.isAfter(dayjs(schedule.endTime));
			return isPastEnd ? undefined : windowStart;
		}
	}
	return undefined;
};

export const formatScheduleDuration = (
	schedule: AlertmanagertypesScheduleDTO,
): string =>
	schedule.recurrence?.duration ||
	getDuration(schedule.startTime, schedule.endTime);
