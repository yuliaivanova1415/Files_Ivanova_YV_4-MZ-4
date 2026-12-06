/* =========================================================
   Бронирование: пересчёт суммы, сводка заказа, проверка формы
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('booking-form');
  if (!form) {
    return;
  }

  // выбранный тур приходит из адреса: booking.html?tour=altai&adults=2...
  var tourId = TourUtils.getTourId();
  var tour = TOURS[tourId];

  var PRICE_ADULT = tour.priceAdult;
  var PRICE_CHILD = tour.priceChild;
  var PREPAY_SHARE = 0.2;

  var summary = {};
  document.querySelectorAll('[data-summary]').forEach(function (element) {
    summary[element.dataset.summary] = element;
  });

  /* ---------- вспомогательные функции ---------- */
  var formatPrice = TourUtils.formatPrice;

  function adultsText(count) {
    return count + ' ' + (count === 1 ? 'взрослый' : 'взрослых');
  }

  function childrenText(count) {
    return count + ' ' + TourUtils.pluralize(count, 'ребёнок', 'ребёнка', 'детей');
  }

  /* ---------- данные тура: заголовок, фото, даты, номера ---------- */
  function renderTour() {
    form.elements.tour.value = tourId;
    document.title = 'Бронирование: ' + tour.shortTitle + ' — Взлётная полоса';

    summary.crumb.textContent = tour.crumb;
    summary.crumb.href = 'tour.html?tour=' + tourId;
    summary.back.href = 'tour.html?tour=' + tourId;
    summary.photo.src = tour.photos[0][0];
    summary.photo.alt = tour.photos[0][1];
    summary.title.textContent = tour.shortTitle;
    summary.hotel.textContent = tour.hotel;
    summary.code.textContent = tour.code;
    summary['code-back'].textContent = tour.code;
    summary.meal.textContent = tour.meal;

    form.elements.date.innerHTML = DEPARTURE_DATES.map(function (iso) {
      var date = TourUtils.parseDate(iso);
      var label = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' });
      // «пятница, 11 декабря» → «11 декабря, пятница»
      var parts = label.split(', ');
      return '<option value="' + iso + '">' + parts[1] + ', ' + parts[0] + '</option>';
    }).join('');

    summary.rooms.innerHTML = tour.rooms.map(function (room, index) {
      return '<label class="option-card">' +
        '<input class="option-card__input" type="radio" name="room" value="' + room[0] + '" data-extra="' + room[3] + '" data-name="' + room[1] + '"' + (index === 0 ? ' checked' : '') + '>' +
        '<span class="option-card__title">' + room[1] + '</span>' +
        '<span class="option-card__text">' + room[2] + '</span>' +
        '<span class="option-card__price">' + (room[3] ? '+ ' + formatPrice(room[3]) : 'Включено') + '</span>' +
        '</label>';
    }).join('');
  }

  /* ---------- значения, пришедшие со страницы тура ---------- */
  function applyUrlParams() {
    var params = new URLSearchParams(window.location.search);

    ['date', 'adults', 'children'].forEach(function (name) {
      var value = params.get(name);
      var select = form.elements[name];
      if (value && select.querySelector('option[value="' + value + '"]')) {
        select.value = value;
      }
    });

    var room = params.get('room');
    var roomInput = room && form.querySelector('input[name="room"][value="' + room + '"]');
    if (roomInput) {
      roomInput.checked = true;
    }
  }

  /* ---------- пересчёт ---------- */
  function updateSummary() {
    var adults = Number(form.elements.adults.value);
    var children = Number(form.elements.children.value);
    var date = form.elements.date.value;
    var roomInput = form.querySelector('input[name="room"]:checked');
    var roomExtra = Number(roomInput.dataset.extra);

    var tourSum = adults * PRICE_ADULT;
    var childrenSum = children * PRICE_CHILD;
    var total = tourSum + childrenSum + roomExtra;
    var prepay = Math.round(total * PREPAY_SHARE);
    var isFullPayment = form.querySelector('input[name="payment"]:checked').value === 'full';

    var departure = TourUtils.parseDate(date);
    summary.date.textContent = TourUtils.formatShortDate(departure);
    summary.return.textContent = TourUtils.formatShortDate(TourUtils.addDays(departure, tour.nights));
    summary.tourists.textContent = adultsText(adults) + (children ? ', ' + childrenText(children) : '');

    summary['tour-line'].textContent = 'Тур, ' + adults + ' × ' + formatPrice(PRICE_ADULT);
    summary['tour-sum'].textContent = formatPrice(tourSum);

    summary['children-row'].hidden = children === 0;
    summary['children-line'].textContent = 'Дети, ' + children + ' × ' + formatPrice(PRICE_CHILD);
    summary['children-sum'].textContent = formatPrice(childrenSum);

    summary['room-line'].textContent = 'Номер: ' + roomInput.dataset.name;
    summary['room-sum'].textContent = roomExtra ? formatPrice(roomExtra) : 'включён';

    summary.total.textContent = formatPrice(total);

    form.querySelector('[data-pay-sum="prepay"]').textContent = formatPrice(prepay);
    form.querySelector('[data-pay-sum="full"]').textContent = formatPrice(total);
    form.querySelector('[data-pay-button]').textContent = formatPrice(isFullPayment ? total : prepay);
  }

  form.addEventListener('change', updateSummary);

  /* ---------- проверка полей ---------- */
  var validators = {
    name: function (value) {
      return value.trim().split(/\s+/).length >= 2;
    },
    phone: function (value) {
      return isPhoneComplete(value); // функция из main.js
    },
    email: function (value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
    },
    birthday: function (value) {
      // поле необязательное, но если заполнено — проверяем формат
      return value.trim() === '' || /^\d{2}\.\d{2}\.\d{4}$/.test(value.trim());
    }
  };

  function checkField(name) {
    var input = form.elements[name];
    var isValid = validators[name](input.value);
    input.closest('.field').classList.toggle('field--error', !isValid);
    input.setAttribute('aria-invalid', String(!isValid));
    return isValid;
  }

  Object.keys(validators).forEach(function (name) {
    var input = form.elements[name];
    // проверяем, когда человек ушёл из поля, и снимаем ошибку при исправлении
    input.addEventListener('blur', function () {
      if (input.value) {
        checkField(name);
      }
    });
    input.addEventListener('input', function () {
      if (input.closest('.field').classList.contains('field--error')) {
        checkField(name);
      }
    });
  });

  var consentsError = form.querySelector('.consents__error');

  form.addEventListener('submit', function (event) {
    var invalidFields = Object.keys(validators).filter(function (name) {
      return !checkField(name);
    });

    var consentsGiven = form.elements.contract.checked && form.elements['personal-data'].checked;
    consentsError.hidden = consentsGiven;

    event.preventDefault();

    if (invalidFields.length || !consentsGiven) {
      if (invalidFields.length) {
        form.elements[invalidFields[0]].focus();
      } else {
        form.elements.contract.focus();
      }
      return;
    }

    goToConfirmation();
  });

  /* ---------- переход на страницу подтверждения ---------- */
  function goToConfirmation() {
    // в адрес кладём только параметры тура, личные данные туда не попадают
    var params = new URLSearchParams({
      tour: tourId,
      date: form.elements.date.value,
      adults: form.elements.adults.value,
      children: form.elements.children.value,
      room: form.querySelector('input[name="room"]:checked').value,
      payment: form.querySelector('input[name="payment"]:checked').value
    });

    // имя для посадочного талона передаём через sessionStorage (живёт до закрытия вкладки)
    try {
      sessionStorage.setItem('runway-passenger', form.elements.name.value.trim());
    } catch (error) {
      // хранилище может быть недоступно (приватный режим) — талон покажет имя по умолчанию
    }

    window.location.href = 'confirm.html?' + params.toString();
  }

  renderTour();
  applyUrlParams();
  updateSummary();
});
