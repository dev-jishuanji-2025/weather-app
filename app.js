/**
 * 天气预报应用 - 主逻辑
 * 使用 Open-Meteo API（免费，无需 API Key）
 */

// ============================================
// 常量与配置
// ============================================
const CONFIG = {
  GEO_API: 'https://geocoding-api.open-meteo.com/v1/search',
  WEATHER_API: 'https://api.open-meteo.com/v1/forecast',
  REVERSE_GEO_API: 'https://geocoding-api.open-meteo.com/v1/reverse',
  DEFAULT_CITY: { name: '北京', latitude: 39.9042, longitude: 116.4074, country: '中国' },
  HISTORY_KEY: 'weather_search_history',
  MAX_HISTORY: 8,
  DEBOUNCE_MS: 350,
};

// WMO 天气代码映射
const WEATHER_CODES = {
  0: { desc: '晴', icon: 'clear', theme: 'sunny' },
  1: { desc: '大部晴朗', icon: 'mostly-clear', theme: 'sunny' },
  2: { desc: '多云', icon: 'partly-cloudy', theme: 'cloudy' },
  3: { desc: '阴天', icon: 'overcast', theme: 'cloudy' },
  45: { desc: '雾', icon: 'fog', theme: 'cloudy' },
  48: { desc: '冻雾', icon: 'fog', theme: 'cloudy' },
  51: { desc: '小毛毛雨', icon: 'drizzle', theme: 'rainy' },
  53: { desc: '毛毛雨', icon: 'drizzle', theme: 'rainy' },
  55: { desc: '大毛毛雨', icon: 'drizzle', theme: 'rainy' },
  56: { desc: '冻毛毛雨', icon: 'drizzle', theme: 'rainy' },
  57: { desc: '冻毛毛雨', icon: 'drizzle', theme: 'rainy' },
  61: { desc: '小雨', icon: 'rain', theme: 'rainy' },
  63: { desc: '中雨', icon: 'rain', theme: 'rainy' },
  65: { desc: '大雨', icon: 'heavy-rain', theme: 'rainy' },
  66: { desc: '冻雨', icon: 'rain', theme: 'rainy' },
  67: { desc: '大冻雨', icon: 'heavy-rain', theme: 'rainy' },
  71: { desc: '小雪', icon: 'snow', theme: 'snowy' },
  73: { desc: '中雪', icon: 'snow', theme: 'snowy' },
  75: { desc: '大雪', icon: 'heavy-snow', theme: 'snowy' },
  77: { desc: '雪粒', icon: 'snow', theme: 'snowy' },
  80: { desc: '阵雨', icon: 'rain', theme: 'rainy' },
  81: { desc: '中阵雨', icon: 'rain', theme: 'rainy' },
  82: { desc: '大阵雨', icon: 'heavy-rain', theme: 'rainy' },
  85: { desc: '阵雪', icon: 'snow', theme: 'snowy' },
  86: { desc: '大阵雪', icon: 'heavy-snow', theme: 'snowy' },
  95: { desc: '雷暴', icon: 'thunder', theme: 'stormy' },
  96: { desc: '雷暴伴冰雹', icon: 'thunder', theme: 'stormy' },
  99: { desc: '强雷暴伴冰雹', icon: 'thunder', theme: 'stormy' },
};

// 星期映射
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

// ============================================
// SVG 天气图标
// ============================================
const WeatherIcons = {
  clear: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="20" fill="#FFD700" opacity="0.9"/>
    <g stroke="#FFD700" stroke-width="3" stroke-linecap="round" opacity="0.7">
      <line x1="50" y1="10" x2="50" y2="20"/>
      <line x1="50" y1="80" x2="50" y2="90"/>
      <line x1="10" y1="50" x2="20" y2="50"/>
      <line x1="80" y1="50" x2="90" y2="50"/>
      <line x1="21.7" y1="21.7" x2="28.8" y2="28.8"/>
      <line x1="71.2" y1="71.2" x2="78.3" y2="78.3"/>
      <line x1="21.7" y1="78.3" x2="28.8" y2="71.2"/>
      <line x1="71.2" y1="28.8" x2="78.3" y2="21.7"/>
    </g>
  </svg>`,

  'mostly-clear': () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="42" cy="42" r="18" fill="#FFD700" opacity="0.9"/>
    <g stroke="#FFD700" stroke-width="2.5" stroke-linecap="round" opacity="0.6">
      <line x1="42" y1="12" x2="42" y2="18"/>
      <line x1="42" y1="66" x2="42" y2="72"/>
      <line x1="12" y1="42" x2="18" y2="42"/>
      <line x1="66" y1="42" x2="72" y2="42"/>
    </g>
    <path d="M55 65 Q55 52 67 52 Q72 42 82 45 Q92 48 88 58 Q92 65 85 68 L58 68 Q52 68 55 65Z" fill="white" opacity="0.6"/>
  </svg>`,

  'partly-cloudy': () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="38" cy="38" r="16" fill="#FFD700" opacity="0.8"/>
    <path d="M45 68 Q45 55 57 55 Q62 45 72 48 Q82 51 78 61 Q82 68 75 71 L48 71 Q42 71 45 68Z" fill="white" opacity="0.8"/>
    <path d="M28 75 Q28 65 38 65 Q42 58 50 60 Q58 62 55 70 Q58 75 52 77 L31 77 Q25 77 28 75Z" fill="white" opacity="0.6"/>
  </svg>`,

  overcast: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 60 Q30 48 42 48 Q46 38 56 41 Q66 44 63 54 Q68 60 60 63 L33 63 Q27 63 30 60Z" fill="white" opacity="0.7"/>
    <path d="M42 72 Q42 62 52 62 Q55 55 63 57 Q71 59 68 66 Q72 72 65 74 L45 74 Q39 74 42 72Z" fill="white" opacity="0.5"/>
  </svg>`,

  fog: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 45 Q30 33 42 33 Q46 23 56 26 Q66 29 63 39 Q68 45 60 48 L33 48 Q27 48 30 45Z" fill="white" opacity="0.6"/>
    <line x1="20" y1="58" x2="80" y2="58" stroke="white" stroke-width="3" opacity="0.4" stroke-linecap="round"/>
    <line x1="25" y1="66" x2="75" y2="66" stroke="white" stroke-width="3" opacity="0.3" stroke-linecap="round"/>
    <line x1="30" y1="74" x2="70" y2="74" stroke="white" stroke-width="3" opacity="0.2" stroke-linecap="round"/>
  </svg>`,

  drizzle: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 50 Q30 38 42 38 Q46 28 56 31 Q66 34 63 44 Q68 50 60 53 L33 53 Q27 53 30 50Z" fill="white" opacity="0.7"/>
    <line x1="38" y1="60" x2="36" y2="68" stroke="#87CEEB" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
    <line x1="50" y1="62" x2="48" y2="70" stroke="#87CEEB" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
    <line x1="62" y1="60" x2="60" y2="68" stroke="#87CEEB" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
  </svg>`,

  rain: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 48 Q30 36 42 36 Q46 26 56 29 Q66 32 63 42 Q68 48 60 51 L33 51 Q27 51 30 48Z" fill="white" opacity="0.7"/>
    <line x1="35" y1="58" x2="30" y2="72" stroke="#5B9BD5" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
    <line x1="48" y1="58" x2="43" y2="72" stroke="#5B9BD5" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
    <line x1="61" y1="58" x2="56" y2="72" stroke="#5B9BD5" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
    <line x1="41" y1="72" x2="36" y2="86" stroke="#5B9BD5" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
    <line x1="54" y1="72" x2="49" y2="86" stroke="#5B9BD5" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
  </svg>`,

  'heavy-rain': () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 45 Q30 33 42 33 Q46 23 56 26 Q66 29 63 39 Q68 45 60 48 L33 48 Q27 48 30 45Z" fill="#B0BEC5" opacity="0.8"/>
    <line x1="32" y1="55" x2="25" y2="75" stroke="#3F7CAC" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    <line x1="44" y1="55" x2="37" y2="75" stroke="#3F7CAC" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    <line x1="56" y1="55" x2="49" y2="75" stroke="#3F7CAC" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    <line x1="68" y1="55" x2="61" y2="75" stroke="#3F7CAC" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    <line x1="38" y1="75" x2="31" y2="90" stroke="#3F7CAC" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
    <line x1="50" y1="75" x2="43" y2="90" stroke="#3F7CAC" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
  </svg>`,

  snow: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 48 Q30 36 42 36 Q46 26 56 29 Q66 32 63 42 Q68 48 60 51 L33 51 Q27 51 30 48Z" fill="white" opacity="0.7"/>
    <circle cx="38" cy="64" r="3" fill="white" opacity="0.8"/>
    <circle cx="50" cy="68" r="3" fill="white" opacity="0.8"/>
    <circle cx="62" cy="62" r="3" fill="white" opacity="0.8"/>
    <circle cx="44" cy="78" r="2.5" fill="white" opacity="0.6"/>
    <circle cx="56" cy="80" r="2.5" fill="white" opacity="0.6"/>
  </svg>`,

  'heavy-snow': () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 42 Q30 30 42 30 Q46 20 56 23 Q66 26 63 36 Q68 42 60 45 L33 45 Q27 45 30 42Z" fill="#CFD8DC" opacity="0.8"/>
    <circle cx="35" cy="56" r="3.5" fill="white" opacity="0.9"/>
    <circle cx="50" cy="58" r="3.5" fill="white" opacity="0.9"/>
    <circle cx="65" cy="55" r="3.5" fill="white" opacity="0.9"/>
    <circle cx="40" cy="70" r="3" fill="white" opacity="0.7"/>
    <circle cx="55" cy="72" r="3" fill="white" opacity="0.7"/>
    <circle cx="45" cy="84" r="2.5" fill="white" opacity="0.5"/>
    <circle cx="60" cy="82" r="2.5" fill="white" opacity="0.5"/>
  </svg>`,

  thunder: () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 42 Q30 30 42 30 Q46 20 56 23 Q66 26 63 36 Q68 42 60 45 L33 45 Q27 45 30 42Z" fill="#78909C" opacity="0.85"/>
    <polygon points="52,48 42,68 50,68 44,88 62,62 54,62 60,48" fill="#FFD700" opacity="0.9"/>
  </svg>`,
};

// ============================================
// DOM 元素引用
// ============================================
const DOM = {
  bgGradient: document.getElementById('bg-gradient'),
  cityInput: document.getElementById('city-input'),
  searchBtn: document.getElementById('search-btn'),
  locationBtn: document.getElementById('location-btn'),
  suggestions: document.getElementById('search-suggestions'),
  searchHistory: document.getElementById('search-history'),
  historyList: document.getElementById('history-list'),
  clearHistoryBtn: document.getElementById('clear-history-btn'),
  loading: document.getElementById('loading'),
  errorMsg: document.getElementById('error-msg'),
  errorText: document.getElementById('error-text'),
  retryBtn: document.getElementById('retry-btn'),
  weatherContent: document.getElementById('weather-content'),
  cityName: document.getElementById('city-name'),
  currentDate: document.getElementById('current-date'),
  weatherIcon: document.getElementById('weather-icon'),
  currentTemp: document.getElementById('current-temp'),
  weatherDesc: document.getElementById('weather-desc'),
  feelsLike: document.getElementById('feels-like'),
  humidity: document.getElementById('humidity'),
  windSpeed: document.getElementById('wind-speed'),
  uvIndex: document.getElementById('uv-index'),
  forecastList: document.getElementById('forecast-list'),
};

// ============================================
// 状态管理
// ============================================
let state = {
  currentCity: null,
  searchTimeout: null,
  lastQuery: '',
};

// ============================================
// API 请求
// ============================================

/**
 * 搜索城市（地理编码）
 */
async function searchCities(query) {
  if (!query || query.trim().length < 2) return [];
  try {
    const params = new URLSearchParams({
      name: query.trim(),
      count: '6',
      language: 'zh',
      format: 'json',
    });
    const res = await fetch(`${CONFIG.GEO_API}?${params}`);
    if (!res.ok) throw new Error('地理编码请求失败');
    const data = await res.json();
    return data.results || [];
  } catch (err) {
    console.error('搜索城市失败:', err);
    return [];
  }
}

/**
 * 获取天气数据
 */
async function fetchWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: '6',
  });

  const res = await fetch(`${CONFIG.WEATHER_API}?${params}`);
  if (!res.ok) throw new Error('天气数据请求失败');
  return res.json();
}

/**
 * 反向地理编码（经纬度 -> 城市名）
 */
async function reverseGeocode(latitude, longitude) {
  try {
    const params = new URLSearchParams({
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      count: '1',
      language: 'zh',
      format: 'json',
    });
    const res = await fetch(`${CONFIG.REVERSE_GEO_API}?${params}`);
    if (!res.ok) throw new Error('反向地理编码失败');
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      return data.results[0];
    }
    return { name: '当前位置', latitude, longitude, country: '' };
  } catch (err) {
    console.error('反向地理编码失败:', err);
    return { name: '当前位置', latitude, longitude, country: '' };
  }
}

// ============================================
// UI 渲染
// ============================================

/**
 * 更新背景主题
 */
function updateBackground(weatherCode, isNight = false) {
  const weather = WEATHER_CODES[weatherCode] || WEATHER_CODES[0];
  let theme = weather.theme;
  if (isNight && (theme === 'sunny' || theme === 'cloudy')) {
    theme = 'night';
  }
  DOM.bgGradient.className = `bg-gradient ${theme}`;
}

/**
 * 显示加载状态
 */
function showLoading() {
  hideAll();
  DOM.loading.classList.remove('hidden');
}

/**
 * 显示错误
 */
function showError(message) {
  hideAll();
  DOM.errorText.textContent = message;
  DOM.errorMsg.classList.remove('hidden');
}

/**
 * 显示天气内容
 */
function showWeather() {
  hideAll();
  DOM.weatherContent.classList.remove('hidden');
}

/**
 * 隐藏所有状态容器
 */
function hideAll() {
  DOM.loading.classList.add('hidden');
  DOM.errorMsg.classList.add('hidden');
  DOM.weatherContent.classList.add('hidden');
}

/**
 * 渲染当前天气
 */
function renderCurrentWeather(data, cityInfo) {
  const { current, daily } = data;
  const weatherCode = current.weather_code;
  const weather = WEATHER_CODES[weatherCode] || WEATHER_CODES[0];

  // 判断是否夜间（简单判断：使用日出日落时间）
  const isNight = false; // Open-Meteo 的 current 不直接提供日出日落，暂不判断

  // 更新背景
  updateBackground(weatherCode, isNight);

  // 城市名和日期
  const countryText = cityInfo.country ? `${cityInfo.country}` : '';
  DOM.cityName.textContent = cityInfo.name + (countryText ? `, ${countryText}` : '');

  const now = new Date();
  const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${WEEKDAYS[now.getDay()]}`;
  DOM.currentDate.textContent = dateStr;

  // 温度和天气
  DOM.weatherIcon.innerHTML = (WeatherIcons[weather.icon] || WeatherIcons.clear)();
  DOM.currentTemp.textContent = Math.round(current.temperature_2m);
  DOM.weatherDesc.textContent = weather.desc;

  // 详情
  DOM.feelsLike.textContent = `${Math.round(current.apparent_temperature)}°C`;
  DOM.humidity.textContent = `${current.relative_humidity_2m}%`;
  DOM.windSpeed.textContent = `${Math.round(current.wind_speed_10m)} km/h`;

  // 紫外线指数
  const uv = current.uv_index ?? '--';
  const uvLevel = typeof uv === 'number' ? getUVLevel(uv) : '';
  DOM.uvIndex.textContent = typeof uv === 'number' ? `${uv} ${uvLevel}` : '--';

  // 渲染未来天气（跳过今天，取5天）
  renderForecast(daily);
}

/**
 * 获取紫外线等级描述
 */
function getUVLevel(uv) {
  if (uv <= 2) return '低';
  if (uv <= 5) return '中等';
  if (uv <= 7) return '高';
  if (uv <= 10) return '很高';
  return '极高';
}

/**
 * 渲染未来天气预报
 */
function renderForecast(daily) {
  const { time, weather_code, temperature_2m_max, temperature_2m_min } = daily;
  // 跳过今天（index 0），取未来5天
  const days = [];
  for (let i = 1; i < Math.min(time.length, 6); i++) {
    days.push({
      date: time[i],
      code: weather_code[i],
      high: Math.round(temperature_2m_max[i]),
      low: Math.round(temperature_2m_min[i]),
    });
  }

  DOM.forecastList.innerHTML = days
    .map((day, idx) => {
      const date = new Date(day.date + 'T00:00:00');
      const dayName = WEEKDAYS[date.getDay()];
      const weather = WEATHER_CODES[day.code] || WEATHER_CODES[0];
      const iconFn = WeatherIcons[weather.icon] || WeatherIcons.clear;

      return `
        <div class="forecast-card" style="animation-delay: ${0.2 + idx * 0.1}s">
          <div class="forecast-day">${dayName}</div>
          <div class="forecast-icon">${iconFn()}</div>
          <div class="forecast-temps">
            <span class="forecast-high">${day.high}°</span>
            <span class="forecast-low">${day.low}°</span>
          </div>
          <div class="forecast-desc">${weather.desc}</div>
        </div>
      `;
    })
    .join('');
}

// ============================================
// 搜索历史
// ============================================

/**
 * 获取搜索历史
 */
function getHistory() {
  try {
    const data = localStorage.getItem(CONFIG.HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

/**
 * 保存搜索历史
 */
function saveHistory(city) {
  let history = getHistory();
  // 去重
  history = history.filter(
    (item) => !(item.name === city.name && item.latitude === city.latitude)
  );
  // 添加到头部
  history.unshift({
    name: city.name,
    latitude: city.latitude,
    longitude: city.longitude,
    country: city.country || '',
  });
  // 限制数量
  if (history.length > CONFIG.MAX_HISTORY) {
    history = history.slice(0, CONFIG.MAX_HISTORY);
  }
  localStorage.setItem(CONFIG.HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}

/**
 * 渲染搜索历史
 */
function renderHistory() {
  const history = getHistory();
  if (history.length === 0) {
    DOM.searchHistory.classList.add('hidden');
    return;
  }

  DOM.searchHistory.classList.remove('hidden');
  DOM.historyList.innerHTML = history
    .map(
      (item) =>
        `<span class="history-tag" data-lat="${item.latitude}" data-lon="${item.longitude}" data-name="${item.name}" data-country="${item.country || ''}">${item.name}</span>`
    )
    .join('');
}

/**
 * 清除搜索历史
 */
function clearHistory() {
  localStorage.removeItem(CONFIG.HISTORY_KEY);
  DOM.searchHistory.classList.add('hidden');
  DOM.historyList.innerHTML = '';
}

// ============================================
// 搜索建议
// ============================================

/**
 * 显示搜索建议
 */
function showSuggestions(cities) {
  if (cities.length === 0) {
    DOM.suggestions.classList.add('hidden');
    return;
  }

  DOM.suggestions.classList.remove('hidden');
  DOM.suggestions.innerHTML = cities
    .map((city) => {
      const region = [city.admin1, city.country].filter(Boolean).join(', ');
      return `
        <div class="suggestion-item" data-lat="${city.latitude}" data-lon="${city.longitude}" data-name="${city.name}" data-country="${city.country || ''}">
          <span class="suggestion-name">${city.name}</span>
          <span class="suggestion-region">${region}</span>
        </div>
      `;
    })
    .join('');
}

/**
 * 隐藏搜索建议
 */
function hideSuggestions() {
  DOM.suggestions.classList.add('hidden');
}

// ============================================
// 核心逻辑
// ============================================

/**
 * 加载城市天气
 */
async function loadWeather(cityInfo) {
  showLoading();
  try {
    const weatherData = await fetchWeather(cityInfo.latitude, cityInfo.longitude);
    state.currentCity = cityInfo;
    renderCurrentWeather(weatherData, cityInfo);
    showWeather();
    saveHistory(cityInfo);
  } catch (err) {
    console.error('加载天气失败:', err);
    showError('获取天气数据失败，请稍后重试');
  }
}

/**
 * 处理城市搜索
 */
async function handleSearch(query) {
  if (!query || !query.trim()) {
    showError('请输入城市名称');
    return;
  }

  const cities = await searchCities(query);
  if (cities.length === 0) {
    showError(`未找到城市"${query}"，请检查输入`);
    return;
  }

  // 自动选择第一个结果
  const city = cities[0];
  hideSuggestions();
  DOM.cityInput.value = city.name;
  await loadWeather({
    name: city.name,
    latitude: city.latitude,
    longitude: city.longitude,
    country: city.country || '',
  });
}

/**
 * 处理地理位置定位
 */
async function handleGeolocation() {
  if (!navigator.geolocation) {
    showError('您的浏览器不支持地理定位功能');
    return;
  }

  DOM.locationBtn.classList.add('loading');
  showLoading();

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        const cityInfo = await reverseGeocode(latitude, longitude);
        DOM.locationBtn.classList.remove('loading');
        await loadWeather({
          name: cityInfo.name,
          latitude,
          longitude,
          country: cityInfo.country || '',
        });
      } catch (err) {
        DOM.locationBtn.classList.remove('loading');
        showError('获取位置信息失败');
      }
    },
    (err) => {
      DOM.locationBtn.classList.remove('loading');
      const messages = {
        1: '定位权限被拒绝，请在浏览器设置中允许定位',
        2: '无法获取位置信息',
        3: '定位请求超时，请重试',
      };
      showError(messages[err.code] || '定位失败，请重试');
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
}

// ============================================
// 事件绑定
// ============================================

/**
 * 初始化事件监听
 */
function initEvents() {
  // 搜索按钮点击
  DOM.searchBtn.addEventListener('click', () => {
    handleSearch(DOM.cityInput.value);
    hideSuggestions();
  });

  // 回车搜索
  DOM.cityInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch(DOM.cityInput.value);
      hideSuggestions();
    }
  });

  // 输入防抖搜索建议
  DOM.cityInput.addEventListener('input', async (e) => {
    const query = e.target.value.trim();
    if (query.length < 2) {
      hideSuggestions();
      return;
    }

    clearTimeout(state.searchTimeout);
    state.searchTimeout = setTimeout(async () => {
      if (query === state.lastQuery) return;
      state.lastQuery = query;
      const cities = await searchCities(query);
      showSuggestions(cities);
    }, CONFIG.DEBOUNCE_MS);
  });

  // 点击搜索建议
  DOM.suggestions.addEventListener('click', (e) => {
    const item = e.target.closest('.suggestion-item');
    if (!item) return;

    const { lat, lon, name, country } = item.dataset;
    DOM.cityInput.value = name;
    hideSuggestions();
    loadWeather({
      name,
      latitude: parseFloat(lat),
      longitude: parseFloat(lon),
      country,
    });
  });

  // 点击历史标签
  DOM.historyList.addEventListener('click', (e) => {
    const tag = e.target.closest('.history-tag');
    if (!tag) return;

    const { lat, lon, name, country } = tag.dataset;
    DOM.cityInput.value = name;
    loadWeather({
      name,
      latitude: parseFloat(lat),
      longitude: parseFloat(lon),
      country,
    });
  });

  // 清除历史
  DOM.clearHistoryBtn.addEventListener('click', clearHistory);

  // 定位按钮
  DOM.locationBtn.addEventListener('click', handleGeolocation);

  // 重试按钮
  DOM.retryBtn.addEventListener('click', () => {
    if (state.currentCity) {
      loadWeather(state.currentCity);
    } else {
      loadWeather(CONFIG.DEFAULT_CITY);
    }
  });

  // 点击外部关闭建议
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-header')) {
      hideSuggestions();
    }
  });

  // 聚焦输入框时显示历史
  DOM.cityInput.addEventListener('focus', () => {
    if (!DOM.cityInput.value.trim()) {
      renderHistory();
    }
  });
}

// ============================================
// 初始化
// ============================================

/**
 * 应用初始化
 */
function init() {
  initEvents();
  renderHistory();

  // 检查是否有上次搜索的城市
  const history = getHistory();
  if (history.length > 0) {
    const lastCity = history[0];
    DOM.cityInput.value = lastCity.name;
    loadWeather(lastCity);
  } else {
    // 默认加载北京天气
    DOM.cityInput.value = CONFIG.DEFAULT_CITY.name;
    loadWeather(CONFIG.DEFAULT_CITY);
  }
}

// 启动应用
document.addEventListener('DOMContentLoaded', init);
