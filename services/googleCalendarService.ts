import { getAccessToken } from './googleAuthService';
import { CreateCalendarEventAction, FindCalendarEventsAction } from '../types';

const CALENDAR_API_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

interface CalendarEvent {
    summary: string;
    description?: string;
    start: {
        dateTime: string;
        timeZone: string;
    };
    end: {
        dateTime: string;
        timeZone: string;
    };
}

/**
 * Creates a new event in the user's primary Google Calendar.
 * @param {CreateCalendarEventAction} eventDetails - Details of the event to create.
 */
export async function createEvent(eventDetails: CreateCalendarEventAction): Promise<any> {
    const token = getAccessToken();
    if (!token) throw new Error('Not authenticated');

    const event: CalendarEvent = {
        summary: eventDetails.title,
        description: eventDetails.description,
        start: {
            dateTime: eventDetails.startDateTime,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        end: {
            dateTime: eventDetails.endDateTime,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
    };

    const response = await fetch(CALENDAR_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token.access_token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(`Google Calendar API error: ${error.error.message}`);
    }

    return response.json();
}

/**
 * Finds events from the user's primary Google Calendar within a date range.
 * @param {FindCalendarEventsAction} dateRange - The start and end dates for the query.
 */
export async function findEvents(dateRange: FindCalendarEventsAction): Promise<any[]> {
    const token = getAccessToken();
    if (!token) throw new Error('Not authenticated');
    
    const params = new URLSearchParams({
        timeMin: dateRange.startDate,
        timeMax: dateRange.endDate,
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '10',
    });

    const response = await fetch(`${CALENDAR_API_URL}?${params.toString()}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token.access_token}`,
        },
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(`Google Calendar API error: ${error.error.message}`);
    }

    const data = await response.json();
    return data.items || [];
}

/**
 * Deletes an event from the user's primary Google Calendar.
 * @param {string} eventId - The ID of the event to delete.
 */
export async function deleteEvent(eventId: string): Promise<void> {
    const token = getAccessToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${CALENDAR_API_URL}/${eventId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token.access_token}`,
        },
    });
    
    // FIX: Corrected status code check from 24 to 204 for successful deletion.
    if (!response.ok && response.status !== 204) { // 204 No Content is a success status for DELETE
        const error = await response.json();
        throw new Error(`Google Calendar API error: ${error.error.message}`);
    }
}