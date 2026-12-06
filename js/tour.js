/* =========================================================
   Страница тура: подстановка данных выбранного тура,
   галерея Swiper, расчёт стоимости, окно «Задать вопрос»,
   кнопки «Поделиться» и «В избранное».
   Какой тур показать, берём из адреса: tour.html?tour=altai
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {
  var tourId = TourUtils.getTourId();
  var tour = TOURS[tourId];

  renderTour(tourId, tour);
  initGallery(tour.photos.length);
  initPriceCalculator(tour);
  initQuestionForm();
  initTourActions();
});

/* ---------- Подстановка данных тура в разметку ---------- */
function renderTour(tourId, tour) {
  var icon = TourUtils.icon;

  function part(name) {
    return document.querySelector('[data-tour="' + name + '"]');
  }

  document.title = tour.title + ' — Взлётная полоса';
  document.querySelector('meta[name="description"]').setAttribute('content',
    'Тур «' + tour.shortTitle + '» из Санкт-Петербурга на ' + tour.nights + ' ' +
    TourUtils.pluralize(tour.nights, 'ночь', 'ночи', 'ночей') + ': ' + tour.hotel + ', перелёт, трансфер и страховка.');

  part('id').value = tourId;
  part('crumb').textContent = tour.crumb;
  part('title').textContent = tour.title;
  part('code').textContent = tour.code;
  part('city').textContent = tour.city;
  part('modal-title').textContent = '«' + tour.shortTitle + '»';

  var nightsText = tour.nights + ' ' + TourUtils.pluralize(tour.nights, 'ночь', 'ночи', 'ночей');

  part('meta').innerHTML =
    '<li class="tour-meta__item tour-meta__rating">' + icon('star', 'icon--filled tour-meta__star') +
      '<strong>' + tour.rating + '</strong>' +
      '<a class="tour-meta__link" href="#tour-reviews">' + tour.reviewsCount + ' ' +
      TourUtils.pluralize(tour.reviewsCount, 'отзыв', 'отзыва', 'отзывов') + '</a></li>' +
    '<li class="tour-meta__item">' + tour.place + '</li>' +
    '<li class="tour-meta__item">' + nightsText + ' · вылет из Санкт-Петербурга</li>';

  /* галерея: слайды и миниатюры */
  part('slides').innerHTML = tour.photos.map(function (photo, index) {
    return '<div class="swiper-slide"><img class="gallery-slider__image" src="' + photo[0] + '" alt="' + photo[1] + '"' +
      (index ? ' loading="lazy"' : '') + '></div>';
  }).join('');

  part('thumbs').innerHTML = tour.photos.map(function (photo, index) {
    return '<div class="swiper-slide gallery-thumbs__slide"><img class="gallery-thumbs__image" src="' + photo[0] + '" alt="Фото ' + (index + 1) + '"></div>';
  }).join('');

  // если фото мало — большая картинка на всю ширину, без превью справа
  var hasPreviews = tour.photos.length >= 3;
  part('gallery-side').hidden = !hasPreviews;
  part('gallery-side').classList.toggle('d-lg-flex', hasPreviews);
  part('gallery-main').className = hasPreviews ? 'col-lg-8' : 'col-12';
  document.querySelector('.gallery-thumbs').hidden = tour.photos.length < 2;

  var allPhotosLabel = document.querySelector('.gallery-preview__label');
  if (allPhotosLabel) {
    allPhotosLabel.lastChild.textContent = 'Все фото · ' + tour.photos.length;
  }

  /* даты вылета */
  part('dates').innerHTML = DEPARTURE_DATES.map(function (iso) {
    return '<option value="' + iso + '">' + TourUtils.formatDate(TourUtils.parseDate(iso), true) + ' — ' + nightsText + '</option>';
  }).join('');

  /* типы номеров */
  part('rooms').innerHTML = tour.rooms.map(function (room) {
    var extra = room[3] ? ' (+' + TourUtils.formatPrice(room[3]) + ')' : '';
    return '<option value="' + room[0] + '" data-extra="' + room[3] + '">' + room[1] + extra + '</option>';
  }).join('');

  /* что входит */
  part('facts').innerHTML = tour.facts.map(function (fact) {
    var extraClass = fact[0] === 'plane' ? 'icon--filled fact-card__icon fact-card__icon--plane' : 'fact-card__icon';
    return '<li class="col-6 col-xl-3"><div class="fact-card glass-panel">' + icon(fact[0], extraClass) +
      '<strong class="fact-card__title">' + fact[1] + '</strong>' +
      '<span class="fact-card__text">' + fact[2] + '</span></div></li>';
  }).join('');

  part('about').textContent = tour.about;

  part('program').innerHTML = tour.program.map(function (day) {
    return '<li class="program__day"><span class="program__when">' + day[0] + '</span>' +
      '<div class="program__info"><h3 class="program__title">' + day[1] + '</h3>' +
      '<p class="program__text">' + day[2] + '</p></div></li>';
  }).join('');

  part('included').innerHTML = tour.included.map(function (item) {
    return '<li class="included-list__item">' + icon('check', 'included-list__icon') + item + '</li>';
  }).join('');

  part('excluded').innerHTML = tour.excluded.map(function (item) {
    return '<li class="included-list__item">' + icon('close', 'included-list__icon') + item + '</li>';
  }).join('');

  /* отель */
  part('hotel').textContent = tour.hotel;
  part('hotel-text').textContent = tour.hotelText;
  part('hotel-photo').src = tour.hotelPhoto[0];
  part('hotel-photo').alt = tour.hotelPhoto[1];
  part('amenities').innerHTML = tour.amenities.map(function (item) {
    return '<li class="chip chip--static">' + item + '</li>';
  }).join('');

  /* отзывы */
  part('rating').innerHTML = '<strong class="tour-rating__value">' + tour.rating + '</strong> <span class="text-muted">из 5 · ' +
    tour.reviewsCount + ' ' + TourUtils.pluralize(tour.reviewsCount, 'отзыв', 'отзыва', 'отзывов') + '</span>';
  part('reviews').innerHTML = tour.reviews.map(function (review) {
    return '<div class="col-md-6"><figure class="short-review">' +
      '<blockquote class="short-review__text">' + review[0] + '</blockquote>' +
      '<figcaption class="short-review__author"><strong>' + review[1] + '</strong> · ' + review[2] + '</figcaption>' +
      '</figure></div>';
  }).join('');

  /* похожие туры */
  part('similar').innerHTML = tour.similar.map(function (id, index) {
    var other = TOURS[id];
    var hideOnTablet = index === 2 ? ' d-none d-lg-block' : '';
    return '<li class="col-md-6 col-lg-4' + hideOnTablet + '">' +
      '<a class="tour-card" href="tour.html?tour=' + id + '">' +
        '<div class="tour-card__photo"><img class="tour-card__image" src="' + other.photos[0][0] + '" alt="' + other.photos[0][1] + '" loading="lazy"></div>' +
        '<div class="tour-card__body"><h3 class="card-title">' + other.shortTitle + '</h3>' +
        '<span class="tour-card__hotel">' + other.hotel + ' · ' + other.nights + ' ' + TourUtils.pluralize(other.nights, 'ночь', 'ночи', 'ночей') + '</span></div>' +
        '<div class="ticket-perforation"></div>' +
        '<div class="tour-card__footer"><span class="tour-card__price">от <strong>' + TourUtils.formatPrice(other.priceAdult) + '</strong></span>' +
        '<span class="arrow-badge ms-auto">' + icon('arrow-right') + '</span></div>' +
      '</a></li>';
  }).join('');
}

/* ---------- Галерея на готовой библиотеке Swiper ---------- */
function initGallery(photosCount) {
  if (typeof Swiper === 'undefined') {
    return;
  }

  var counter = document.querySelector('.gallery-slider__counter');
  var previews = document.querySelectorAll('[data-preview]');
  var navButtons = document.querySelectorAll('.gallery-slider__button');

  // запоминаем адреса фото до запуска слайдера:
  // в режиме loop Swiper переставляет слайды местами
  var photoSources = Array.prototype.map.call(
    document.querySelectorAll('.gallery-slider__image'),
    function (image) { return image.getAttribute('src'); }
  );

  // с одним фото листать нечего — прячем стрелки
  navButtons.forEach(function (button) {
    button.hidden = photosCount < 2;
  });

  // полоска миниатюр
  var thumbsSlider = new Swiper('.gallery-thumbs', {
    slidesPerView: 4.5,
    spaceBetween: 8,
    watchSlidesProgress: true,
    breakpoints: {
      641: { slidesPerView: 7 }
    }
  });

  // большой слайдер связан с миниатюрами через модуль thumbs
  var mainSlider = new Swiper('.gallery-slider', {
    loop: photosCount >= 3,
    speed: 500,
    keyboard: { enabled: true },
    navigation: {
      prevEl: '.gallery-slider__button--prev',
      nextEl: '.gallery-slider__button--next'
    },
    thumbs: { swiper: thumbsSlider },
    on: {
      init: updateGalleryInfo,
      slideChange: updateGalleryInfo
    }
  });

  // счётчик «3 / 7» и две картинки-превью справа
  function updateGalleryInfo(swiper) {
    var total = photoSources.length;
    var current = swiper.realIndex;

    counter.textContent = (current + 1) + ' / ' + total;

    previews.forEach(function (preview) {
      var shift = Number(preview.dataset.preview);
      preview.querySelector('img').src = photoSources[(current + shift) % total];
    });
  }

  previews.forEach(function (preview) {
    preview.addEventListener('click', function () {
      var shift = Number(preview.dataset.preview);
      mainSlider.slideToLoop((mainSlider.realIndex + shift) % photoSources.length);
    });
  });
}

/* ---------- Калькулятор стоимости в карточке брони ---------- */
function initPriceCalculator(tour) {
  var form = document.getElementById('booking-widget-form');
  if (!form) {
    return;
  }

  var PRICE_ADULT = tour.priceAdult;
  var PRICE_CHILD = tour.priceChild;
  var PREPAY_SHARE = 0.2;

  var roomSelect = form.querySelector('[data-room-select]');
  var roomRow = form.querySelector('[data-room-row]');
  var counters = form.querySelectorAll('.counter');

  var tourists = { adults: 2, children: 0 };
  var formatPrice = TourUtils.formatPrice;

  function adultsWord(count) {
    return count === 1 ? 'взрослый' : 'взрослых';
  }

  function childrenWord(count) {
    return TourUtils.pluralize(count, 'ребёнок', 'ребёнка', 'детей');
  }

  function setText(selector, text) {
    form.querySelector(selector).textContent = text;
  }

  function updatePrice() {
    var roomExtra = Number(roomSelect.selectedOptions[0].dataset.extra);
    var adultsSum = tourists.adults * PRICE_ADULT;
    var childrenSum = tourists.children * PRICE_CHILD;
    var total = adultsSum + childrenSum + roomExtra;

    setText('[data-line="adults"]', tourists.adults + ' ' + adultsWord(tourists.adults) + ' × ' + formatPrice(PRICE_ADULT));
    setText('[data-sum="adults"]', formatPrice(adultsSum));
    setText('[data-line="children"]', tourists.children + ' ' + childrenWord(tourists.children) + ' × ' + formatPrice(PRICE_CHILD));
    setText('[data-sum="children"]', formatPrice(childrenSum));
    setText('[data-sum="room"]', formatPrice(roomExtra));
    roomRow.hidden = roomExtra === 0;

    setText('[data-total]', formatPrice(total));
    setText('[data-prepay]', formatPrice(Math.round(total * PREPAY_SHARE)));
  }

  counters.forEach(function (counter) {
    var key = counter.dataset.counter;
    var min = Number(counter.dataset.min);
    var max = Number(counter.dataset.max);
    var output = counter.querySelector('.counter__value');
    var hiddenInput = counter.querySelector('input[type="hidden"]');
    var minusButton = counter.querySelector('[data-step="-1"]');
    var plusButton = counter.querySelector('[data-step="1"]');

    function render() {
      output.textContent = tourists[key];
      hiddenInput.value = tourists[key];
      minusButton.disabled = tourists[key] <= min;
      plusButton.disabled = tourists[key] >= max;
      updatePrice();
    }

    counter.querySelectorAll('[data-step]').forEach(function (button) {
      button.addEventListener('click', function () {
        var nextValue = tourists[key] + Number(button.dataset.step);
        tourists[key] = Math.min(max, Math.max(min, nextValue));
        render();
      });
    });

    render();
  });

  roomSelect.addEventListener('change', updatePrice);
}

/* ---------- Окно «Задать вопрос менеджеру» (Bootstrap Modal) ---------- */
function initQuestionForm() {
  var modal = document.getElementById('question-modal');
  var form = document.getElementById('question-form');
  if (!modal || !form) {
    return;
  }

  var successBlock = modal.querySelector('.question-success');

  function setFieldError(input, hasError) {
    input.closest('.field').classList.toggle('field--error', hasError);
    input.setAttribute('aria-invalid', String(hasError));
  }

  function isNameValid(value) {
    return value.trim().length >= 2;
  }

  // телефон (10–11 цифр) или ник в Telegram (@ник)
  function isContactValid(value) {
    var trimmed = value.trim();
    if (trimmed.charAt(0) === '@') {
      return /^@[A-Za-z0-9_]{4,}$/.test(trimmed);
    }
    return isPhoneComplete(trimmed);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var nameOk = isNameValid(form.elements.name.value);
    var contactOk = isContactValid(form.elements.contact.value);
    setFieldError(form.elements.name, !nameOk);
    setFieldError(form.elements.contact, !contactOk);

    if (!nameOk || !contactOk) {
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }

    if (!form.elements.agree.checked) {
      form.elements.agree.focus();
      return;
    }

    form.hidden = true;
    successBlock.hidden = false;
    // переводим фокус на кнопку «Хорошо», чтобы окно закрывалось и по Escape
    successBlock.querySelector('button').focus();
  });

  form.querySelectorAll('.field__input').forEach(function (input) {
    input.addEventListener('input', function () {
      input.closest('.field').classList.remove('field--error');
    });
  });

  // при следующем открытии — снова чистая форма
  modal.addEventListener('hidden.bs.modal', function () {
    form.reset();
    form.hidden = false;
    successBlock.hidden = true;
    form.querySelectorAll('.field--error').forEach(function (field) {
      field.classList.remove('field--error');
    });
  });

  // фокус в первое поле, когда окно открылось
  modal.addEventListener('shown.bs.modal', function () {
    form.elements.name.focus();
  });
}

/* ---------- «Поделиться» и «В избранное» ---------- */
function initTourActions() {
  var shareButton = document.querySelector('[data-share]');
  var favoriteButton = document.querySelector('[data-favorite]');

  if (shareButton) {
    shareButton.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: document.title, url: window.location.href }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(function () {
          shareButton.lastChild.textContent = 'Ссылка скопирована';
        });
      }
    });
  }

  if (favoriteButton) {
    var favoriteText = favoriteButton.querySelector('[data-favorite-text]');
    favoriteButton.addEventListener('click', function () {
      var isFavorite = favoriteButton.getAttribute('aria-pressed') !== 'true';
      favoriteButton.setAttribute('aria-pressed', String(isFavorite));
      favoriteText.textContent = isFavorite ? 'В избранном' : 'В избранное';
    });
  }
}
