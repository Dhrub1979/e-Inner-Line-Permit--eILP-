export type GateStatus = "online" | "offline" | "alert";

export interface Gate {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  status: GateStatus;
}

/** The 25 Inner Line Permit check gates of Arunachal Pradesh (approx. coords). */
export const GATES: Gate[] = [
  { id: "hollongi", name: "Hollongi (Itanagar)", district: "Papum Pare", lat: 27.16, lng: 93.77, status: "online" },
  { id: "banderdewa", name: "Banderdewa", district: "Papum Pare", lat: 27.09, lng: 93.69, status: "online" },
  { id: "bhalukpong", name: "Bhalukpong", district: "West Kameng", lat: 27.01, lng: 92.63, status: "online" },
  { id: "ruksin", name: "Ruksin", district: "East Siang", lat: 27.95, lng: 95.1, status: "online" },
  { id: "bomdila", name: "Bomdila", district: "West Kameng", lat: 27.26, lng: 92.42, status: "offline" },
  { id: "tezu", name: "Tezu", district: "Lohit", lat: 27.92, lng: 96.17, status: "online" },
  { id: "roing", name: "Roing", district: "Lower Dibang Valley", lat: 28.13, lng: 95.84, status: "online" },
  { id: "pasighat", name: "Pasighat", district: "East Siang", lat: 28.07, lng: 95.33, status: "alert" },
  { id: "seppa", name: "Seppa", district: "East Kameng", lat: 27.29, lng: 92.91, status: "online" },
  { id: "daporijo", name: "Daporijo", district: "Upper Subansiri", lat: 27.98, lng: 94.22, status: "online" },
  { id: "aalo", name: "Aalo", district: "West Siang", lat: 28.17, lng: 94.8, status: "online" },
  { id: "khonsa", name: "Khonsa", district: "Tirap", lat: 27.0, lng: 95.57, status: "offline" },
  { id: "changlang", name: "Changlang", district: "Changlang", lat: 27.13, lng: 95.73, status: "online" },
  { id: "namsai", name: "Namsai", district: "Namsai", lat: 27.66, lng: 95.86, status: "online" },
  { id: "tawang", name: "Tawang", district: "Tawang", lat: 27.59, lng: 91.86, status: "online" },
  { id: "anini", name: "Anini", district: "Dibang Valley", lat: 28.8, lng: 95.9, status: "online" },
  { id: "yingkiong", name: "Yingkiong", district: "Upper Siang", lat: 28.63, lng: 95.02, status: "online" },
  { id: "koloriang", name: "Koloriang", district: "Kurung Kumey", lat: 27.84, lng: 93.42, status: "online" },
  { id: "hawai", name: "Hawai", district: "Anjaw", lat: 28.07, lng: 96.97, status: "offline" },
  { id: "longding", name: "Longding", district: "Longding", lat: 26.88, lng: 95.32, status: "online" },
  { id: "sagalee", name: "Sagalee", district: "Papum Pare", lat: 27.27, lng: 93.6, status: "online" },
  { id: "kalaktang", name: "Kalaktang", district: "West Kameng", lat: 27.18, lng: 92.13, status: "online" },
  { id: "jairampur", name: "Jairampur", district: "Changlang", lat: 27.32, lng: 96.99, status: "alert" },
  { id: "miao", name: "Miao", district: "Changlang", lat: 27.49, lng: 96.25, status: "online" },
  { id: "naharlagun", name: "Naharlagun", district: "Papum Pare", lat: 27.1, lng: 93.69, status: "online" },
];
