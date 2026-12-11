const weatherBlock = document.getElementById("weather");
const formSection = document.getElementById("form-section");
const formMessage = document.getElementById("form-message");
const cityForm = document.getElementById("city-form");
const cityInput = document.getElementById("city-input");
const formError = document.getElementById("form-error");
const suggestionsList = document.getElementById("suggestions");
const cityTabs = document.getElementById("city-tabs");
const refreshBtn = document.getElementById("refresh-btn");

let cities = [];
let activeIndex = 0;
let selectedCity = null;

function saveCities() {
  localStorage.setItem("cities", JSON.stringify(cities));
  localStorage.setItem("activeIndex", activeIndex);
}

function loadCities() {
  const savedCities = localStorage.getItem("cities");
  if (savedCities) {
    cities = JSON.parse(savedCities);
  }

  const savedIndex = localStorage.getItem("activeIndex");
  if (savedIndex) {
    activeIndex = Number(savedIndex);
  }

  if (activeIndex >= cities.length) {
    activeIndex = 0;
  }
}

function getWeatherText(code) {
  if (code === 0) return "Ясно";
  if (code <= 3) return "Облачно";
  if (code === 45 || code === 48) return "Туман";
  if (code >= 51 && code <= 57) return "Морось";
  if (code >= 61 && code <= 67) return "Дождь";
  if (code >= 71 && code <= 77) return "Снег";
  if (code >= 80 && code <= 82) return "Ливень";
  if (code >= 85 && code <= 86) return "Снегопад";
  if (code >= 95) return "Гроза";
  return "Неизвестно";
}

function getWeatherIcon(code) {
  if (code === 0) return "☀️";
  if (code <= 3) return "⛅";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 51 && code <= 67) return "🌧️";
  if (code >= 71 && code <= 77) return "❄️";
  if (code >= 80 && code <= 82) return "🌦️";
  if (code >= 85 && code <= 86) return "🌨️";
  if (code >= 95) return "⛈️";
  return "🌡️";
}

function getDayName(dateString, index) {
  if (index === 0) return "Сегодня";
  if (index === 1) return "Завтра";
  const date = new Date(dateString + "T12:00:00");
  return date.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
}

async function getWeather(city) {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + city.lat +
    "&longitude=" + city.lon +
    "&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
    "&timezone=auto&forecast_days=3";
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Ошибка сервера " + response.status);
  }
  const data = await response.json();
  return data;
}

async function findCities(name) {
  const url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(name) +
    "&count=5&language=ru&format=json";
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Ошибка сервера " + response.status);
  }
  const data = await response.json();
  if (!data.results) {
    return [];
  }
  return data.results;
}

function renderWeather(city, data) {
  let html = '<h2 class="weather-title">' + city.name + '</h2>';

  html += '<div class="current">';
  html += '<div class="current-icon">' + getWeatherIcon(data.current.weather_code) + '</div>';
  html += '<div class="current-temp">' + Math.round(data.current.temperature_2m) + '°C</div>';
  html += '<div class="current-info">';
  html += '<p>' + getWeatherText(data.current.weather_code) + '</p>';
  html += '<p>Ветер: ' + data.current.wind_speed_10m + ' км/ч</p>';
  html += '<p>Влажность: ' + data.current.relative_humidity_2m + '%</p>';
  html += '</div>';
  html += '</div>';

  html += '<div class="days">';
  for (let i = 0; i < data.daily.time.length; i++) {
    html += '<div class="day">';
    html += '<p class="day-name">' + getDayName(data.daily.time[i], i) + '</p>';
    html += '<p class="day-icon">' + getWeatherIcon(data.daily.weather_code[i]) + '</p>';
    html += '<p>' + getWeatherText(data.daily.weather_code[i]) + '</p>';
    html += '<p class="day-temp">' + Math.round(data.daily.temperature_2m_max[i]) + '° / ' + Math.round(data.daily.temperature_2m_min[i]) + '°</p>';
    html += '</div>';
  }
  html += '</div>';

  weatherBlock.innerHTML = html;
}

function renderTabs() {
  cityTabs.innerHTML = "";
  for (let i = 0; i < cities.length; i++) {
    const item = document.createElement("li");
    item.className = "city-tab";
    if (i === activeIndex) {
      item.classList.add("active");
    }

    const tabButton = document.createElement("button");
    tabButton.className = "tab-btn";
    tabButton.textContent = cities[i].name;
    tabButton.addEventListener("click", function () {
      activeIndex = i;
      saveCities();
      renderTabs();
      showWeather();
    });

    const removeButton = document.createElement("button");
    removeButton.className = "remove-btn";
    removeButton.textContent = "×";
    removeButton.title = "Удалить город";
    removeButton.addEventListener("click", function () {
      removeCity(i);
    });

    item.appendChild(tabButton);
    item.appendChild(removeButton);
    cityTabs.appendChild(item);
  }
}

function removeCity(index) {
  cities.splice(index, 1);
  if (index < activeIndex) {
    activeIndex = activeIndex - 1;
  }
  if (activeIndex >= cities.length) {
    activeIndex = cities.length - 1;
  }
  if (activeIndex < 0) {
    activeIndex = 0;
  }
  saveCities();
  renderTabs();
  showWeather();
}

async function showWeather() {
  if (cities.length === 0) {
    weatherBlock.innerHTML = '<p class="info">Добавьте город, чтобы увидеть прогноз погоды</p>';
    return;
  }

  const city = cities[activeIndex];
  weatherBlock.innerHTML = '<div class="loader"></div><p class="info">Загрузка прогноза...</p>';
  try {
    const data = await getWeather(city);
    if (city !== cities[activeIndex]) {
      return;
    }
    renderWeather(city, data);
  } catch (error) {
    if (city !== cities[activeIndex]) {
      return;
    }
    weatherBlock.innerHTML = '<p class="error">Не удалось загрузить прогноз погоды. ' + error.message + '</p>';
  }
}

function showForm(message) {
  formMessage.textContent = message;
  formSection.classList.remove("hidden");
}

function requestLocation() {
  if (!navigator.geolocation) {
    weatherBlock.innerHTML = '<p class="info">Браузер не поддерживает геолокацию</p>';
    showForm("Введите город, чтобы увидеть прогноз погоды");
    return;
  }

  weatherBlock.innerHTML = '<p class="info">Запрашиваем доступ к геопозиции...</p>';

  navigator.geolocation.getCurrentPosition(function (position) {
    const city = {
      name: "Текущее местоположение",
      lat: position.coords.latitude,
      lon: position.coords.longitude
    };
    cities.push(city);
    activeIndex = cities.length - 1;
    saveCities();
    renderTabs();
    showWeather();
    showForm("Вы можете добавить другие города");
  }, function () {
    weatherBlock.innerHTML = '<p class="info">Нет доступа к геопозиции</p>';
    showForm("Доступ к геопозиции запрещён. Введите город вручную");
  });
}

function renderSuggestions(results) {
  suggestionsList.innerHTML = "";
  for (let i = 0; i < results.length; i++) {
    const item = document.createElement("li");
    let text = results[i].name;
    if (results[i].admin1) {
      text += ", " + results[i].admin1;
    }
    if (results[i].country) {
      text += ", " + results[i].country;
    }
    item.textContent = text;
    item.addEventListener("click", function () {
      selectedCity = results[i];
      cityInput.value = results[i].name;
      suggestionsList.innerHTML = "";
      formError.textContent = "";
    });
    suggestionsList.appendChild(item);
  }
}

cityInput.addEventListener("input", async function () {
  selectedCity = null;
  formError.textContent = "";
  const query = cityInput.value.trim();

  if (query.length < 2) {
    suggestionsList.innerHTML = "";
    return;
  }

  try {
    const results = await findCities(query);
    if (cityInput.value.trim() !== query) {
      return;
    }
    renderSuggestions(results);
  } catch (error) {
    suggestionsList.innerHTML = "";
  }
});

document.addEventListener("click", function (event) {
  if (event.target !== cityInput) {
    suggestionsList.innerHTML = "";
  }
});

cityForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  formError.textContent = "";
  suggestionsList.innerHTML = "";

  const name = cityInput.value.trim();
  if (name === "") {
    formError.textContent = "Введите название города";
    return;
  }

  try {
    let found = null;
    if (selectedCity !== null && selectedCity.name === name) {
      found = selectedCity;
    }

    if (found === null) {
      const results = await findCities(name);
      for (let i = 0; i < results.length; i++) {
        if (results[i].name.toLowerCase() === name.toLowerCase()) {
          found = results[i];
          break;
        }
      }
    }

    if (found === null) {
      formError.textContent = "Такой город не найден";
      return;
    }

    const city = {
      name: found.name,
      lat: found.latitude,
      lon: found.longitude
    };

    for (let i = 0; i < cities.length; i++) {
      if (cities[i].lat === city.lat && cities[i].lon === city.lon) {
        formError.textContent = "Этот город уже добавлен";
        return;
      }
    }

    cities.push(city);
    activeIndex = cities.length - 1;
    saveCities();
    renderTabs();
    showWeather();
    cityInput.value = "";
    selectedCity = null;
  } catch (error) {
    formError.textContent = "Не удалось проверить город, попробуйте ещё раз";
  }
});

refreshBtn.addEventListener("click", function () {
  showWeather();
});

function start() {
  loadCities();
  if (cities.length > 0) {
    renderTabs();
    showWeather();
    showForm("Вы можете добавить другие города");
  } else {
    requestLocation();
  }
}

start();
