/* =========================================================
   Подтверждение брони: данные талона, суммы, календарь, печать
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {
  var tourId = TourUtils.getTourId();
  var tour = TOURS[tourId];
  var PREPAY_SHARE = 0.2;

  var params = new URLSearchParams(window.location.search);

  // дата вылета: из адреса, если она есть в списке, иначе первая
  var dateValue = DEPARTURE_DATES.indexOf(params.get('date')) !== -1 ? params.get('date') : DEPARTURE_DATES[0];
  var departure = TourUtils.parseDate(dateValue);
  var returnDate = TourUtils.addDays(departure, tour.nights);

  // номер: ищем в списке номеров тура, по умолчанию — первый
  var roomData = tour.rooms.filter(function (item) { return item[0] === params.get('room'); })[0] || tour.rooms[0];
  var room = { name: roomData[1], extra: roomData[3] };

  var adults = Number(params.get('adults')) || 2;
  var children = Number(params.get('children')) || 0;
  var isFullPayment = params.get('payment') === 'full';

  var formatPrice = TourUtils.formatPrice;

  // дата для календаря в формате 20261211
  function calendarDate(date) {
    return date.getFullYear() + String(date.getMonth() + 1).padStart(2, '0') + String(date.getDate()).padStart(2, '0');
  }

  var trip = {
    departure: TourUtils.formatDate(departure, true),
    back: TourUtils.formatDate(returnDate, true),
    start: calendarDate(departure),
    end: calendarDate(returnDate)
  };

  function setText(key, text) {
    var element = document.querySelector('[data-pass="' + key + '"]');
    if (element) {
      element.textContent = text;
    }
  }

  /* ---------- имя пассажира (сохранили на странице брони) ---------- */
  var passenger = '';
  try {
    passenger = sessionStorage.getItem('runway-passenger') || '';
  } catch (error) {
    passenger = '';
  }

  if (passenger) {
    // в форме «Фамилия Имя» — для приветствия берём имя
    var nameParts = passenger.split(/\s+/);
    var firstName = nameParts.length > 1 ? nameParts[1] : nameParts[0];
    document.querySelector('[data-passenger-greeting]').textContent = ', ' + firstName;
    setText('passengers', nameParts.slice(1).concat(nameParts[0]).join(' ') + (adults + children > 1 ? ' + ' + (adults + children - 1) : ''));
  } else {
    setText('passengers', 'Анна Смирнова' + (adults + children > 1 ? ' + ' + (adults + children - 1) : ''));
  }

  /* ---------- тур, даты, номер и суммы ---------- */
  document.title = 'Бронирование подтверждено: ' + tour.shortTitle + ' — Взлётная полоса';
  setText('code', tour.code);
  setText('city', tour.city);
  setText('hotel', tour.hotel);
  setText('meal', tour.meal);

  var total = adults * tour.priceAdult + children * tour.priceChild + room.extra;
  var paid = isFullPayment ? total : Math.round(total * PREPAY_SHARE);
  var rest = total - paid;

  setText('departure', trip.departure);
  setText('return', trip.back);
  setText('room', room.name);
  setText('paid', formatPrice(paid));
  setText('rest', formatPrice(rest));
  setText('rest-text', formatPrice(rest));

  // при полной оплате блоки про доплату не нужны
  document.querySelector('[data-pass="rest-row"]').hidden = rest === 0;
  document.querySelector('[data-pass="rest-step"]').hidden = rest === 0;

  /* ---------- «Сохранить талон в PDF» — через печать браузера ---------- */
  document.querySelector('[data-print]').addEventListener('click', function () {
    window.print();
  });

  /* ---------- «Добавить в календарь» — скачиваем файл .ics ---------- */
  document.querySelector('[data-calendar]').addEventListener('click', function () {
    var calendarFile = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Vzletnaya polosa//Tour//RU',
      'BEGIN:VEVENT',
      'UID:VP-48213@runway-tour',
      'DTSTART;VALUE=DATE:' + trip.start,
      'DTEND;VALUE=DATE:' + trip.end,
      'SUMMARY:Тур «' + tour.shortTitle + '» — бронь VP-48213',
      'DESCRIPTION:' + tour.hotel.replace('★', '*') + '\\, ' + room.name,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    var file = new Blob([calendarFile], { type: 'text/calendar;charset=utf-8' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = tourId + '-VP-48213.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  });
});
