/* =========================================================
   Общий скрипт для всех страниц:
   мобильное меню (бургер) и маска телефона в формах
   ========================================================= */

/* ---------- Маска телефона: +7 (999) 123-45-67 ---------- */

// оставляем только 10 цифр номера (без кода страны)
function getPhoneDigits(value) {
  var digits = value.replace(/\D/g, '');
  // 8 или 7 в начале — это код страны, его не храним
  if (digits.length > 0 && (digits.charAt(0) === '7' || digits.charAt(0) === '8')) {
    digits = digits.slice(1);
  }
  // вставили «8 913…» поверх подсказки «+7 (» — убираем и вторую восьмёрку
  if (digits.length > 10 && (digits.charAt(0) === '7' || digits.charAt(0) === '8')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

function formatPhone(digits) {
  if (!digits) {
    return '';
  }
  var result = '+7 (' + digits.slice(0, 3);
  if (digits.length >= 3) {
    result += ')';
  }
  if (digits.length > 3) {
    result += ' ' + digits.slice(3, 6);
  }
  if (digits.length > 6) {
    result += '-' + digits.slice(6, 8);
  }
  if (digits.length > 8) {
    result += '-' + digits.slice(8, 10);
  }
  return result;
}

// номер введён полностью — 10 цифр после +7
function isPhoneComplete(value) {
  return getPhoneDigits(value).length === 10;
}

function initPhoneMask(input) {
  // «мягкая» маска (поле «Телефон или Telegram»): ник не трогаем
  var isSoft = input.dataset.phoneMask === 'soft';

  input.addEventListener('input', function (event) {
    var value = input.value;

    if (isSoft && /^\s*[@A-Za-zА-Яа-яЁё_]/.test(value)) {
      return;
    }

    var digits = getPhoneDigits(value);
    var previousDigits = getPhoneDigits(input.dataset.previous || '');

    // в пустом поле первой набрали 8 или 7 — это код страны, а не цифра номера
    if (previousDigits.length === 0 && (digits === '8' || digits === '7')) {
      digits = '';
    }

    // стёрли скобку или дефис — значит, хотели стереть цифру перед ним
    if (event.inputType === 'deleteContentBackward' && digits.length === previousDigits.length) {
      digits = digits.slice(0, -1);
    }

    // пока цифр нет, оставляем подсказку «+7 (»
    input.value = digits ? formatPhone(digits) : (isSoft ? '' : '+7 (');
    input.dataset.previous = input.value;
  });

  // при фокусе на пустом поле сразу подсказываем начало номера
  input.addEventListener('focus', function () {
    if (!input.value && !isSoft) {
      input.value = '+7 (';
      input.dataset.previous = input.value;
    }
  });

  input.addEventListener('blur', function () {
    if (input.value === '+7 (') {
      input.value = '';
    }
  });
}

document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('input[type="tel"], [data-phone-mask]').forEach(initPhoneMask);
});

document.addEventListener('DOMContentLoaded', function () {
  var burgerButton = document.querySelector('.burger-button');
  var mobileMenu = document.getElementById('mobile-menu');

  if (!burgerButton || !mobileMenu) {
    return;
  }

  var closeButton = mobileMenu.querySelector('.mobile-menu__close');
  var menuLinks = mobileMenu.querySelectorAll('a');

  function openMenu() {
    mobileMenu.classList.add('is-open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    burgerButton.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-menu-open');
    closeButton.focus();
  }

  function closeMenu() {
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    burgerButton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-menu-open');
  }

  burgerButton.addEventListener('click', openMenu);

  closeButton.addEventListener('click', function () {
    closeMenu();
    burgerButton.focus();
  });

  // при переходе по ссылке-якорю меню тоже закрываем
  menuLinks.forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  // закрытие по Escape
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
      closeMenu();
      burgerButton.focus();
    }
  });

  // если экран стал широким — меню больше не нужно
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1100 && mobileMenu.classList.contains('is-open')) {
      closeMenu();
    }
  });
});
