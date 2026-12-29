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

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function showMessage(className, text) {
  weatherBlock.textContent = "";
  weatherBlock.appendChild(createElement("p", className, text));
}

function showLoader() {
  weatherBlock.textContent = "";
  weatherBlock.appendChild(createElement("div", "loader"));
  weatherBlock.appendChild(createElement("p", "info", "Загрузка прогноза..."));
}

function renderWeather(city, data) {
  weatherBlock.textContent = "";

  const title = createElement("h2", "weather-title", city.name);

  const current = createElement("div", "current");
  const currentIcon = createElement("div", "current-icon", getWeatherIcon(data.current.weather_code));
  const currentTemp = createElement("div", "current-temp", Math.round(data.current.temperature_2m) + "°C");
  const currentInfo = createElement("div", "current-info");
  currentInfo.appendChild(createElement("p", "", getWeatherText(data.current.weather_code)));
  currentInfo.appendChild(createElement("p", "", "Ветер: " + data.current.wind_speed_10m + " км/ч"));
  currentInfo.appendChild(createElement("p", "", "Влажность: " + data.current.relative_humidity_2m + "%"));
  current.appendChild(currentIcon);
  current.appendChild(currentTemp);
  current.appendChild(currentInfo);

  const days = createElement("div", "days");
  for (let i = 0; i < data.daily.time.length; i++) {
    const day = createElement("div", "day");
    const maxTemp = Math.round(data.daily.temperature_2m_max[i]);
    const minTemp = Math.round(data.daily.temperature_2m_min[i]);
    day.appendChild(createElement("p", "day-name", getDayName(data.daily.time[i], i)));
    day.appendChild(createElement("p", "day-icon", getWeatherIcon(data.daily.weather_code[i])));
    day.appendChild(createElement("p", "", getWeatherText(data.daily.weather_code[i])));
    day.appendChild(createElement("p", "day-temp", maxTemp + "° / " + minTemp + "°"));
    days.appendChild(day);
  }

  weatherBlock.appendChild(title);
  weatherBlock.appendChild(current);
  weatherBlock.appendChild(days);
}

function renderTabs() {
  cityTabs.textContent = "";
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

function addCity(city) {
  cities.push(city);
  activeIndex = cities.length - 1;
  saveCities();
  renderTabs();
  showWeather();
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
    showMessage("info", "Добавьте город, чтобы увидеть прогноз погоды");
    return;
  }

  const city = cities[activeIndex];
  showLoader();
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
    showMessage("error", "Не удалось загрузить прогноз погоды. " + error.message);
  }
}

function showForm(message) {
  formMessage.textContent = message;
  formSection.classList.remove("hidden");
}

function requestLocation() {
  if (!navigator.geolocation) {
    showMessage("info", "Браузер не поддерживает геолокацию");
    showForm("Введите город, чтобы увидеть прогноз погоды");
    return;
  }

  showMessage("info", "Запрашиваем доступ к геопозиции...");

  navigator.geolocation.getCurrentPosition(function (position) {
    const city = {
      name: "Текущее местоположение",
      lat: position.coords.latitude,
      lon: position.coords.longitude
    };
    addCity(city);
    showForm("Вы можете добавить другие города");
  }, function () {
    showMessage("info", "Нет доступа к геопозиции");
    showForm("Доступ к геопозиции запрещён. Введите город вручную");
  });
}

function renderSuggestions(results) {
  suggestionsList.textContent = "";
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
      suggestionsList.textContent = "";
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
    suggestionsList.textContent = "";
    return;
  }

  try {
    const results = await findCities(query);
    if (cityInput.value.trim() !== query) {
      return;
    }
    renderSuggestions(results);
  } catch (error) {
    suggestionsList.textContent = "";
  }
});

document.addEventListener("click", function (event) {
  if (event.target !== cityInput) {
    suggestionsList.textContent = "";
  }
});

cityForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  formError.textContent = "";
  suggestionsList.textContent = "";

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

    addCity(city);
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
