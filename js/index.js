/* =========================================================
   Главная страница: слайдер первого экрана и форма заявки
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {
  initHeroSlider();
  initCallbackForm();
});

/* ---------- Слайдер направлений на первом экране ---------- */
function initHeroSlider() {
  var hero = document.querySelector('.hero');
  if (!hero) {
    return;
  }

  // данные для мини-талона: город и код аэропорта прилёта
  var destinations = [
    { city: 'Пхукет, Таиланд', code: 'HKT' },
    { city: 'Горный Алтай', code: 'RGK' },
    { city: 'Дубай, ОАЭ', code: 'DXB' }
  ];

  var slides = hero.querySelectorAll('.hero__slide');
  var dots = hero.querySelectorAll('.hero__dot');
  var cityText = hero.querySelector('.hero-pass__city');
  var codeText = hero.querySelector('.hero-pass__code');
  var prevButton = hero.querySelector('[data-slider="prev"]');
  var nextButton = hero.querySelector('[data-slider="next"]');

  var currentIndex = 0;
  var autoplayDelay = 6000;
  var timerId = null;

  function showSlide(index) {
    // зацикливаем: после последнего — первый, перед первым — последний
    currentIndex = (index + slides.length) % slides.length;

    slides.forEach(function (slide, i) {
      slide.classList.toggle('hero__slide--active', i === currentIndex);
    });

    dots.forEach(function (dot, i) {
      var isActive = i === currentIndex;
      dot.classList.toggle('hero__dot--active', isActive);
      dot.setAttribute('aria-current', isActive ? 'true' : 'false');
    });

    cityText.textContent = destinations[currentIndex].city;
    codeText.textContent = destinations[currentIndex].code;
  }

  function restartAutoplay() {
    clearInterval(timerId);
    timerId = setInterval(function () {
      showSlide(currentIndex + 1);
    }, autoplayDelay);
  }

  prevButton.addEventListener('click', function () {
    showSlide(currentIndex - 1);
    restartAutoplay();
  });

  nextButton.addEventListener('click', function () {
    showSlide(currentIndex + 1);
    restartAutoplay();
  });

  dots.forEach(function (dot, i) {
    dot.addEventListener('click', function () {
      showSlide(i);
      restartAutoplay();
    });
  });

  // если пользователь просит меньше анимации — не листаем сами
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    restartAutoplay();
  }

  showSlide(0);
}

/* ---------- Форма «Подберём тур за вас» ---------- */
function initCallbackForm() {
  var form = document.getElementById('callback-form');
  if (!form) {
    return;
  }

  var nameInput = form.elements.name;
  var phoneInput = form.elements.phone;
  var message = form.querySelector('.callback-form__message');

  function setError(input, hasError) {
    input.classList.toggle('callback-form__input--error', hasError);
    input.setAttribute('aria-invalid', hasError ? 'true' : 'false');
  }

  // убираем подсветку ошибки, как только человек начал исправлять
  [nameInput, phoneInput].forEach(function (input) {
    input.addEventListener('input', function () {
      setError(input, false);
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var name = nameInput.value.trim();
    var isNameValid = name.length >= 2;
    var isPhoneValid = isPhoneComplete(phoneInput.value); // функция из main.js

    setError(nameInput, !isNameValid);
    setError(phoneInput, !isPhoneValid);
    message.classList.remove('callback-form__message--success');

    if (!isNameValid) {
      message.textContent = 'Напишите, как к вам обращаться.';
      nameInput.focus();
      return;
    }

    if (!isPhoneValid) {
      message.textContent = 'Введите номер полностью: +7 (999) 123-45-67.';
      phoneInput.focus();
      return;
    }

    message.textContent = name + ', спасибо! Менеджер перезвонит в течение 15 минут.';
    message.classList.add('callback-form__message--success');
    form.reset();
  });
}
