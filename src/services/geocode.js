import { runtimeConfig } from "@/config/runtime";

/**
 * 城市中心坐标兜底表。
 *
 * 生产环境配置 VITE_AMAP_KEY 后会优先调用高德地理编码；
 * demo 未配置 Key 时按城市中心点带出经纬度，便于院方继续手动微调。
 */
const CITY_CENTERS = {
  北京市: [39.9042, 116.4074],
  天津市: [39.0842, 117.2009],
  石家庄市: [38.0428, 114.5149],
  唐山市: [39.6305, 118.1802],
  秦皇岛市: [39.9354, 119.5996],
  太原市: [37.8706, 112.5489],
  大同市: [40.0768, 113.3001],
  长治市: [36.1954, 113.1163],
  呼和浩特市: [40.8426, 111.7492],
  包头市: [40.6574, 109.8403],
  沈阳市: [41.8057, 123.4315],
  大连市: [38.9140, 121.6147],
  长春市: [43.8171, 125.3235],
  吉林市: [43.8378, 126.5494],
  哈尔滨市: [45.8038, 126.5349],
  上海市: [31.2304, 121.4737],
  南京市: [32.0603, 118.7969],
  苏州市: [31.2989, 120.5853],
  无锡市: [31.4912, 120.3119],
  常州市: [31.8107, 119.9741],
  南通市: [31.9802, 120.8943],
  徐州市: [34.2058, 117.2841],
  杭州市: [30.2741, 120.1551],
  宁波市: [29.8683, 121.5440],
  温州市: [27.9938, 120.6994],
  嘉兴市: [30.7461, 120.7555],
  绍兴市: [30.0303, 120.5802],
  金华市: [29.0791, 119.6474],
  合肥市: [31.8206, 117.2272],
  芜湖市: [31.3525, 118.4331],
  福州市: [26.0745, 119.2965],
  厦门市: [24.4798, 118.0894],
  泉州市: [24.8741, 118.6757],
  南昌市: [28.6820, 115.8579],
  赣州市: [25.8311, 114.9350],
  济南市: [36.6512, 117.1201],
  青岛市: [36.0671, 120.3826],
  烟台市: [37.4638, 121.4479],
  潍坊市: [36.7069, 119.1618],
  淄博市: [36.8131, 118.0548],
  临沂市: [35.1047, 118.3564],
  济宁市: [35.4149, 116.5871],
  泰安市: [36.1995, 117.0879],
  郑州市: [34.7466, 113.6254],
  洛阳市: [34.6197, 112.4540],
  武汉市: [30.5928, 114.3055],
  宜昌市: [30.6919, 111.2865],
  襄阳市: [32.0090, 112.1220],
  长沙市: [28.2282, 112.9388],
  株洲市: [27.8274, 113.1340],
  岳阳市: [29.3571, 113.1292],
  广州市: [23.1291, 113.2644],
  深圳市: [22.5431, 114.0579],
  东莞市: [23.0207, 113.7518],
  佛山市: [23.0218, 113.1219],
  珠海市: [22.2707, 113.5767],
  中山市: [22.5176, 113.3928],
  惠州市: [23.1115, 114.4152],
  南宁市: [22.8170, 108.3665],
  桂林市: [25.2345, 110.1800],
  海口市: [20.0440, 110.1983],
  三亚市: [18.2528, 109.5119],
  重庆市: [29.5630, 106.5516],
  成都市: [30.5728, 104.0668],
  绵阳市: [31.4675, 104.6796],
  贵阳市: [26.6470, 106.6302],
  昆明市: [25.0389, 102.7183],
  拉萨市: [29.6520, 91.1721],
  西安市: [34.3416, 108.9398],
  宝鸡市: [34.3619, 107.2373],
  兰州市: [36.0611, 103.8343],
  西宁市: [36.6171, 101.7782],
  银川市: [38.4872, 106.2309],
  乌鲁木齐市: [43.8256, 87.6168],
  香港特别行政区: [22.3193, 114.1694],
  澳门特别行政区: [22.1987, 113.5439],
  台北市: [25.0330, 121.5654]
};

const KNOWN_ADDRESSES = [
  { keyword: "中关村生命科学园生命园路1号", lat: 40.100755, lng: 116.263899 },
  { keyword: "生命园路8号院7号楼", lat: 40.099286, lng: 116.271888 },
  { keyword: "滨海新区渤海石油路10号", lat: 38.9901477, lng: 117.6961912 },
  { keyword: "淄博市经开区西山五街2号", lat: 36.7543005, lng: 118.0387482 },
  { keyword: "临淄区太公路65号", lat: 36.811226, lng: 118.3035278 },
  { keyword: "襄垣县侯堡镇潞安大街", lat: 36.4411801, lng: 112.9766991 },
  { keyword: "荷塘区茨菇塘恺德路99号", lat: 27.8518326, lng: 113.1556979 },
  { keyword: "宝安区宝田一路369号", lat: 22.606223, lng: 113.896158 }
];

function normalizeCity(city) {
  const text = String(city || "").trim();
  if (!text) return "";
  if (CITY_CENTERS[text]) return text;
  const withSuffix = /[市]$/.test(text) ? text : `${text}市`;
  if (CITY_CENTERS[withSuffix]) return withSuffix;
  return Object.keys(CITY_CENTERS).find((name) =>
    name.replace(/[市]$/, "").includes(text.replace(/[市]$/, ""))
  ) || "";
}

export function cityCenterCoordinates(city, province = "") {
  const cityText = normalizeCity(city) || normalizeCity(province);
  const center = CITY_CENTERS[cityText];
  if (!center) return null;
  return { lat: center[0], lng: center[1] };
}

export function hasAmapKey() {
  return Boolean(runtimeConfig.amapKey);
}

export function amapMarkerUrl(lat, lng, name = "履约医院") {
  if (!lat || !lng) return "";
  return `https://uri.amap.com/marker?position=${lng},${lat}&name=${encodeURIComponent(name)}&src=pkuih&coordinate=gaode`;
}

/**
 * 地址转经纬度。
 * @returns {Promise<{ok:boolean, lat:number, lng:number, source?:string, message?:string}>}
 */
export async function geocodeAddress({ address, city, province } = {}) {
  const detail = String(address || "").trim();
  if (!detail) {
    return { ok: false, message: "请先填写详细地址。" };
  }
  const cityText = normalizeCity(city) || normalizeCity(province);
  if (hasAmapKey()) {
    try {
      const params = new URLSearchParams({
        key: runtimeConfig.amapKey,
        address: detail,
        output: "JSON"
      });
      if (cityText) params.set("city", cityText);
      const response = await fetch(
        `https://restapi.amap.com/v3/geocode/geo?${params.toString()}`
      );
      const data = await response.json();
      const item = data?.geocodes?.[0];
      const [lng, lat] = String(item?.location || "").split(",").map(Number);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat && lng) {
        return {
          ok: true,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          formattedAddress: item.formatted_address || detail,
          source: "amap"
        };
      }
      return {
        ok: false,
        message: data?.info && data.info !== "OK" ? `高德定位失败：${data.info}` : "高德未找到该地址，请补充更完整的门牌信息。"
      };
    } catch (error) {
      return { ok: false, message: "高德定位请求失败，请检查网络或稍后重试。" };
    }
  }
  const center = CITY_CENTERS[cityText];
  const known = KNOWN_ADDRESSES.find((item) => detail.includes(item.keyword));
  if (known) {
    return {
      ok: true,
      lat: known.lat,
      lng: known.lng,
      source: "known-address",
      message: "未配置高德 Key，已按内置地址坐标带出，可手动微调。"
    };
  }
  if (!center) {
    return {
      ok: false,
      message: "未配置高德 Key，且内置坐标表没有该城市，请手动填写经纬度。"
    };
  }
  return {
    ok: true,
    lat: center[0],
    lng: center[1],
    source: "city-center",
    message: "未配置高德 Key，已按城市中心点带出坐标，可手动微调。"
  };
}
