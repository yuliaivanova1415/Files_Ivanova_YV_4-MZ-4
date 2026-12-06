/* =========================================================
   Каталог: фильтры, сортировка, счётчик туров
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {
  var tourList = document.querySelector('.tour-grid');
  if (!tourList) {
    return;
  }

  var tourItems = Array.prototype.slice.call(tourList.querySelectorAll('.tour-grid__item'));
  var filtersPanel = document.getElementById('catalog-filters');
  var filtersToggle = document.querySelector('.quick-filters__toggle');
  var activeFiltersCounter = document.querySelector('[data-active-filters]');
  var countTexts = document.querySelectorAll('[data-count-text]');
  var emptyMessage = document.querySelector('.catalog-empty');
  var pagination = document.querySelector('.pagination');

  var regionButtons = document.querySelectorAll('[data-region]:not(.tour-grid__item)');
  var nightsButtons = document.querySelectorAll('button[data-nights]');
  var starsButtons = document.querySelectorAll('button[data-stars]');
  var mealCheckboxes = document.querySelectorAll('input[name="meal"]');
  var budgetInputs = {
    min: document.querySelector('[data-budget="min"]'),
    max: document.querySelector('[data-budget="max"]')
  };
  var budgetRange = document.querySelector('.budget-range');
  var budgetSliders = {
    min: document.querySelector('[data-budget-range="min"]'),
    max: document.querySelector('[data-budget-range="max"]')
  };
  var BUDGET_STEP = 1000; // минимальный зазор между бегунками
  var sortButtons = document.querySelectorAll('[data-sort]');
  var sortSelect = document.querySelector('.sort-select__input');

  // границы шкалы бюджета
  var BUDGET_SCALE_MIN = 0;
  var BUDGET_SCALE_MAX = 200000;
  var DEFAULT_BUDGET = { min: 50000, max: 170000 };

  // текущее состояние фильтров
  var state = {
    region: 'all',
    sort: 'popular',
    nights: [],
    stars: [],
    meals: [],
    budget: { min: DEFAULT_BUDGET.min, max: DEFAULT_BUDGET.max }
  };

  /* ---------- вспомогательные функции ---------- */

  // «1 тур», «3 тура», «9 туров»
  function pluralizeTours(count) {
    var lastDigit = count % 10;
    var lastTwoDigits = count % 100;
    if (lastDigit === 1 && lastTwoDigits !== 11) {
      return 'тур';
    }
    if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 10 || lastTwoDigits >= 20)) {
      return 'тура';
    }
    return 'туров';
  }

  function formatPrice(number) {
    return String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function parsePrice(text) {
    var digits = String(text).replace(/\D/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  // переключает кнопку в группе «можно выбрать несколько»
  function toggleInList(list, value) {
    var index = list.indexOf(value);
    if (index === -1) {
      list.push(value);
    } else {
      list.splice(index, 1);
    }
  }

  /* ---------- проверка одного тура ---------- */
  function matchesFilters(item) {
    var data = item.dataset;
    var price = Number(data.price);
    var nights = Number(data.nights);

    if (state.region !== 'all' && data.region !== state.region) {
      return false;
    }

    if (price < state.budget.min || price > state.budget.max) {
      return false;
    }

    if (state.nights.length) {
      var nightsMatch = state.nights.some(function (range) {
        var limits = range.split('-');
        return nights >= Number(limits[0]) && nights <= Number(limits[1]);
      });
      if (!nightsMatch) {
        return false;
      }
    }

    if (state.stars.length && state.stars.indexOf(data.stars) === -1) {
      return false;
    }

    if (state.meals.length && state.meals.indexOf(data.meal) === -1) {
      return false;
    }

    return true;
  }

  /* ---------- сортировка ---------- */
  function compareTours(a, b) {
    var first = a.dataset;
    var second = b.dataset;

    switch (state.sort) {
      case 'cheap':
        return first.price - second.price;
      case 'expensive':
        return second.price - first.price;
      case 'rating':
        return second.rating - first.rating;
      default:
        return first.popularity - second.popularity;
    }
  }

  /* ---------- обновление интерфейса ---------- */
  // ставим бегунки и цветную полосу по текущему бюджету
  function updateBudgetRange() {
    var scale = BUDGET_SCALE_MAX - BUDGET_SCALE_MIN;
    var start = Math.max(0, Math.min(100, (state.budget.min - BUDGET_SCALE_MIN) / scale * 100));
    var end = Math.max(start, Math.min(100, (state.budget.max - BUDGET_SCALE_MIN) / scale * 100));
    budgetRange.style.setProperty('--range-start', start / 100);
    budgetRange.style.setProperty('--range-end', end / 100);
    budgetSliders.min.value = state.budget.min;
    budgetSliders.max.value = state.budget.max;
  }

  function updatePressedButtons() {
    regionButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.region === state.region));
    });
    nightsButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(state.nights.indexOf(button.dataset.nights) !== -1));
    });
    starsButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(state.stars.indexOf(button.dataset.stars) !== -1));
    });
    sortButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.sort === state.sort));
    });
    sortSelect.value = state.sort;
  }

  function countActiveFilters() {
    var count = state.nights.length + state.stars.length + state.meals.length;
    if (state.region !== 'all') {
      count += 1;
    }
    if (state.budget.min !== DEFAULT_BUDGET.min || state.budget.max !== DEFAULT_BUDGET.max) {
      count += 1;
    }
    return count;
  }

  function render() {
    var visibleItems = tourItems.filter(matchesFilters).sort(compareTours);

    // скрытые туры убираем, видимые переставляем в нужном порядке
    tourItems.forEach(function (item) {
      item.hidden = visibleItems.indexOf(item) === -1;
    });
    visibleItems.forEach(function (item) {
      tourList.appendChild(item);
    });

    var count = visibleItems.length;
    countTexts.forEach(function (element) {
      element.textContent = count + ' ' + pluralizeTours(count);
    });

    emptyMessage.hidden = count > 0;
    pagination.hidden = count === 0;

    var activeCount = countActiveFilters();
    activeFiltersCounter.textContent = activeCount ? String(activeCount) : '';

    updatePressedButtons();
    updateBudgetRange();
  }

  /* ---------- обработчики ---------- */
  regionButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      state.region = button.dataset.region;
      render();
    });
  });

  nightsButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      toggleInList(state.nights, button.dataset.nights);
      render();
    });
  });

  starsButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      toggleInList(state.stars, button.dataset.stars);
      render();
    });
  });

  mealCheckboxes.forEach(function (checkbox) {
    checkbox.addEventListener('change', function () {
      toggleInList(state.meals, checkbox.value);
      render();
    });
  });

  ['min', 'max'].forEach(function (key) {
    var input = budgetInputs[key];

    // пока печатают — только перерисовываем шкалу и список
    input.addEventListener('input', function () {
      state.budget[key] = parsePrice(input.value) || (key === 'min' ? 0 : BUDGET_SCALE_MAX);
      render();
    });

    // при уходе из поля — красиво форматируем число
    input.addEventListener('blur', function () {
      input.value = formatPrice(state.budget[key]);
    });
  });

  // двигаем бегунок — меняются поля «от/до» и список туров
  ['min', 'max'].forEach(function (key) {
    var slider = budgetSliders[key];

    slider.addEventListener('input', function () {
      var value = Number(slider.value);

      // бегунки не могут «перепрыгнуть» друг через друга
      if (key === 'min') {
        value = Math.min(value, state.budget.max - BUDGET_STEP);
      } else {
        value = Math.max(value, state.budget.min + BUDGET_STEP);
      }

      state.budget[key] = value;
      budgetInputs[key].value = formatPrice(value);
      render();
    });
  });

  // когда бегунки сходятся, верхним делаем тот, которым двигали последним
  ['min', 'max'].forEach(function (key) {
    budgetSliders[key].addEventListener('pointerdown', function () {
      budgetSliders.min.style.zIndex = key === 'min' ? 2 : 1;
      budgetSliders.max.style.zIndex = key === 'max' ? 2 : 1;
    });
  });

  sortButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      state.sort = button.dataset.sort;
      render();
    });
  });

  sortSelect.addEventListener('change', function () {
    state.sort = sortSelect.value;
    render();
  });

  document.querySelectorAll('[data-filter-reset]').forEach(function (button) {
    button.addEventListener('click', function () {
      state.region = 'all';
      state.nights = [];
      state.stars = [];
      state.meals = [];
      state.budget = { min: DEFAULT_BUDGET.min, max: DEFAULT_BUDGET.max };
      budgetInputs.min.value = formatPrice(DEFAULT_BUDGET.min);
      budgetInputs.max.value = formatPrice(DEFAULT_BUDGET.max);
      mealCheckboxes.forEach(function (checkbox) {
        checkbox.checked = false;
      });
      render();
    });
  });

  /* ---------- открытие фильтров на планшете и телефоне ---------- */
  function setFiltersOpen(isOpen) {
    filtersPanel.classList.toggle('catalog-filters--open', isOpen);
    filtersToggle.setAttribute('aria-expanded', String(isOpen));
  }

  filtersToggle.addEventListener('click', function () {
    setFiltersOpen(!filtersPanel.classList.contains('catalog-filters--open'));
  });

  // кнопка «Показать N туров»: закрывает панель и прокручивает к списку
  document.querySelector('.catalog-filters__apply').addEventListener('click', function () {
    setFiltersOpen(false);
    tourList.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- переносим значения из поиска на главной ---------- */
  var params = new URLSearchParams(window.location.search);
  document.querySelectorAll('.catalog-search__input').forEach(function (input) {
    var value = params.get(input.name);
    if (value) {
      input.value = value;
    }
  });

  render();
});
