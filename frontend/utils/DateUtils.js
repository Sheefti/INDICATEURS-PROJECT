import { isBefore, addDays, getDay, differenceInCalendarDays } from 'date-fns';
import { millisecondsInDay } from 'date-fns/constants';

export const getMillisecondsForOneDay = () => {
    return millisecondsInDay;
}

export const getNumberDayWorkedBetweenTwoDates = (dateBefore, dateAfter, withWeekEnd = false) => {
    let nbWorkDays = 0;
    var currentDate = new Date(dateBefore);
    while (isBefore(currentDate, dateAfter)) {
        const day = getDay(currentDate); // 0 = dimanche, 6 = samedi
        if (withWeekEnd || (day !== 0 && day !== 6)) {
            nbWorkDays++;
        }
        currentDate = addDays(currentDate, 1); // date-fns est immutable
    }
    return nbWorkDays;
}

export const getNumberDayOffWorkBetweenTwoDates = (start, end) => {
    const nbDays = differenceInCalendarDays(end, start) + 1;
    const completeWeeks = Math.floor(nbDays / 7);
    let weekends = completeWeeks * 2;
    const remainingDays = nbDays % 7;
    for (let i = 0; i < remainingDays; i++) {
        const day = (getDay(start) + i) % 7;
        if (day === 0 || day === 6) {
            weekends++;
        }
    }
    return weekends;
}

export const isDateMoreRecent = (date1, date2) => {
    return new Date(date1) > new Date(date2);
}

export const convertMillisecondToDay = (milliseconds) => {
    return milliseconds / millisecondsInDay;
}