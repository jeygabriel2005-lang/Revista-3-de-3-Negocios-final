export interface CiudadGeo {
  ciudad: string;
  estado: string;
  lat: number;
  lng: number;
  /** las 7 ciudades de la región norte de Veracruz se muestran juntas en el mapa */
  region: "norte-veracruz" | "otras";
}

/** Coordenadas aproximadas de las ciudades que aparecen en el CSV */
export const ciudades: CiudadGeo[] = [
  { ciudad: "Tuxpan", estado: "Veracruz", lat: 20.957, lng: -97.401, region: "norte-veracruz" },
  { ciudad: "Tihuatlán", estado: "Veracruz", lat: 20.717, lng: -97.534, region: "norte-veracruz" },
  { ciudad: "Álamo Temapache", estado: "Veracruz", lat: 20.917, lng: -97.683, region: "norte-veracruz" },
  { ciudad: "Poza Rica", estado: "Veracruz", lat: 20.534, lng: -97.459, region: "norte-veracruz" },
  { ciudad: "Papantla", estado: "Veracruz", lat: 20.448, lng: -97.32, region: "norte-veracruz" },
  { ciudad: "Cerro Azul", estado: "Veracruz", lat: 21.19, lng: -97.74, region: "norte-veracruz" },
  { ciudad: "Tampico Alto", estado: "Veracruz", lat: 21.033, lng: -97.783, region: "norte-veracruz" },
  { ciudad: "Tampico", estado: "Tamaulipas", lat: 22.233, lng: -97.861, region: "otras" },
  { ciudad: "Monterrey", estado: "Nuevo León", lat: 25.687, lng: -100.316, region: "otras" },
  { ciudad: "Querétaro", estado: "Querétaro", lat: 20.589, lng: -100.39, region: "otras" },
  { ciudad: "Ciudad de México", estado: "CDMX", lat: 19.433, lng: -99.133, region: "otras" },
  { ciudad: "Toluca", estado: "Estado de México", lat: 19.283, lng: -99.656, region: "otras" },
  { ciudad: "Puebla", estado: "Puebla", lat: 19.041, lng: -98.206, region: "otras" },
  { ciudad: "Guadalajara", estado: "Jalisco", lat: 20.66, lng: -103.35, region: "otras" },
];
