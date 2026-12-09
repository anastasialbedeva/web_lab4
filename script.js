const weatherBlock = document.getElementById("weather");

let currentCity = null;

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

async function showWeather(city) {
  weatherBlock.innerHTML = '<div class="loader"></div><p class="info">Загрузка прогноза...</p>';
  try {
    const data = await getWeather(city);
    renderWeather(city, data);
  } catch (error) {
    weatherBlock.innerHTML = '<p class="error">Не удалось загрузить прогноз погоды. ' + error.message + '</p>';
  }
}

function requestLocation() {
  if (!navigator.geolocation) {
    weatherBlock.innerHTML = '<p class="info">Браузер не поддерживает геолокацию</p>';
    return;
  }

  weatherBlock.innerHTML = '<p class="info">Запрашиваем доступ к геопозиции...</p>';

  navigator.geolocation.getCurrentPosition(function (position) {
    currentCity = {
      name: "Текущее местоположение",
      lat: position.coords.latitude,
      lon: position.coords.longitude
    };
    showWeather(currentCity);
  }, function () {
    weatherBlock.innerHTML = '<p class="info">Нет доступа к геопозиции</p>';
  });
}

requestLocation();
