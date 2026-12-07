import { differenceInCalendarDays, getDay } from 'date-fns';
import { millisecondsInDay } from 'date-fns/constants';

function  getMillisecondsForOneDay() {
  return millisecondsInDay;
}

function getNumberDayOffWorkBetweenTwoDates(start, end) {
    const nbDays = differenceInCalendarDays(end, start) + 1;
    const completeWeeks = Math.floor(nbDays / 7);
    let weekends = completeWeeks * 2;
    const remainingDays = nbDays % 7;
    for (let i = 0; i < remainingDays; i++) {
        const day = getDay(start) + i % 7;
        if (day === 0 || day === 6) {
            weekends++;
        }
    }
    return weekends;
}

export { getMillisecondsForOneDay, getNumberDayOffWorkBetweenTwoDates };