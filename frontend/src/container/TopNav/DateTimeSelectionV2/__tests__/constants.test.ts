import ROUTES from 'constants/routes';

import { getDefaultOption } from '../constants';

describe('getDefaultOption', () => {
	it('starts with the last 5 minutes when creating an alert', () => {
		expect(getDefaultOption(ROUTES.ALERTS_NEW)).toBe('5m');
	});

	it('starts with the last 30 minutes on other pages', () => {
		expect(getDefaultOption(ROUTES.LOGS_EXPLORER)).toBe('30m');
	});
});
