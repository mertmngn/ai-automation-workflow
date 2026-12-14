import type { BikeSegment, MotorcycleModel } from '../types/motorota';

export const STUDIO_IMAGES: Record<'naked' | 'adventure' | 'supersport', string> = {
  naked: '/src/assets/images/moto_naked_studio_1796654022857.jpg',
  adventure: '/src/assets/images/moto_adventure_studio_1796654023100.jpg',
  supersport: '/src/assets/images/moto_supersport_studio_1796654021841.jpg',
};

export const RIDE_IMAGES = {
  aegeanCoast: '/src/assets/images/ride_aegean_coast_1796654024336.jpg',
  mountainPass: '/src/assets/images/ride_mountain_pass_1796654026139.jpg',
  cafeMeet: '/src/assets/images/ride_cafe_meet_1796654025160.jpg',
};

function imageForSegment(segment: BikeSegment): string {
  if (segment === 'Adventure' || segment === 'Touring') {
    return STUDIO_IMAGES.adventure;
  }
  if (segment === 'Supersport') {
    return STUDIO_IMAGES.supersport;
  }
  return STUDIO_IMAGES.naked;
}

type RawBike = Omit<MotorcycleModel, 'id' | 'imageUrl'>;

const RAW_CATALOG: RawBike[] = [
  // YAMAHA
  { brand: 'Yamaha', model: 'MT-07', segment: 'Naked', cc: 689, hp: 73, torqueNm: 67, weightKg: 184, engineType: 'CP2 Çift Silindir' },
  { brand: 'Yamaha', model: 'MT-09', segment: 'Naked', cc: 890, hp: 119, torqueNm: 93, weightKg: 193, engineType: 'CP3 Üç Silindir' },
  { brand: 'Yamaha', model: 'MT-10', segment: 'Naked', cc: 998, hp: 166, torqueNm: 112, weightKg: 212, engineType: 'CP4 Dört Silindir' },
  { brand: 'Yamaha', model: 'MT-25', segment: 'Naked', cc: 250, hp: 36, torqueNm: 23, weightKg: 169, engineType: 'Çift Silindir' },
  { brand: 'Yamaha', model: 'YZF-R25', segment: 'Supersport', cc: 250, hp: 36, torqueNm: 23, weightKg: 169, engineType: 'Çift Silindir' },
  { brand: 'Yamaha', model: 'YZF-R7', segment: 'Supersport', cc: 689, hp: 73, torqueNm: 67, weightKg: 188, engineType: 'CP2 Çift Silindir' },
  { brand: 'Yamaha', model: 'YZF-R1', segment: 'Supersport', cc: 998, hp: 200, torqueNm: 113, weightKg: 201, engineType: 'CP4 Crossplane' },
  { brand: 'Yamaha', model: 'Ténéré 700', segment: 'Adventure', cc: 689, hp: 73, torqueNm: 68, weightKg: 204, engineType: 'CP2 Çift Silindir' },
  { brand: 'Yamaha', model: 'Tracer 9 GT', segment: 'Touring', cc: 890, hp: 119, torqueNm: 93, weightKg: 220, engineType: 'CP3 Üç Silindir' },
  { brand: 'Yamaha', model: 'XMAX 250', segment: 'Scooter', cc: 250, hp: 23, torqueNm: 21, weightKg: 181, engineType: 'Blue Core Tek Silindir' },

  // HONDA
  { brand: 'Honda', model: 'CB650R', segment: 'Naked', cc: 649, hp: 95, torqueNm: 63, weightKg: 205, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Honda', model: 'CB750 Hornet', segment: 'Naked', cc: 755, hp: 92, torqueNm: 75, weightKg: 190, engineType: 'Paralel Çift Silindir' },
  { brand: 'Honda', model: 'CBR650R', segment: 'Supersport', cc: 649, hp: 95, torqueNm: 63, weightKg: 209, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Honda', model: 'CBR1000RR-R Fireblade', segment: 'Supersport', cc: 999, hp: 217, torqueNm: 113, weightKg: 201, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Honda', model: 'CRF1100L Africa Twin', segment: 'Adventure', cc: 1084, hp: 102, torqueNm: 112, weightKg: 231, engineType: 'Paralel Çift Silindir' },
  { brand: 'Honda', model: 'XL750 Transalp', segment: 'Adventure', cc: 755, hp: 92, torqueNm: 75, weightKg: 208, engineType: 'Paralel Çift Silindir' },
  { brand: 'Honda', model: 'NC750X DCT', segment: 'Touring', cc: 745, hp: 59, torqueNm: 69, weightKg: 224, engineType: 'Çift Silindir DCT' },
  { brand: 'Honda', model: 'Forza 250', segment: 'Scooter', cc: 249, hp: 24, torqueNm: 24, weightKg: 186, engineType: 'eSP+ Tek Silindir' },
  { brand: 'Honda', model: 'PCX 125', segment: 'Scooter', cc: 125, hp: 13, torqueNm: 12, weightKg: 130, engineType: 'eSP+ Tek Silindir' },

  // BMW MOTORRAD
  { brand: 'BMW Motorrad', model: 'R 1300 GS', segment: 'Adventure', cc: 1300, hp: 145, torqueNm: 149, weightKg: 237, engineType: 'ShiftCam Boxer' },
  { brand: 'BMW Motorrad', model: 'R 1250 GS Adventure', segment: 'Adventure', cc: 1254, hp: 136, torqueNm: 143, weightKg: 268, engineType: 'ShiftCam Boxer' },
  { brand: 'BMW Motorrad', model: 'F 900 GS', segment: 'Adventure', cc: 895, hp: 105, torqueNm: 93, weightKg: 219, engineType: 'Paralel Çift Silindir' },
  { brand: 'BMW Motorrad', model: 'S 1000 RR', segment: 'Supersport', cc: 999, hp: 210, torqueNm: 113, weightKg: 197, engineType: 'ShiftCam 4 Silindir' },
  { brand: 'BMW Motorrad', model: 'S 1000 R', segment: 'Naked', cc: 999, hp: 165, torqueNm: 114, weightKg: 199, engineType: 'Sıralı 4 Silindir' },
  { brand: 'BMW Motorrad', model: 'F 900 R', segment: 'Naked', cc: 895, hp: 105, torqueNm: 92, weightKg: 211, engineType: 'Paralel Çift Silindir' },
  { brand: 'BMW Motorrad', model: 'R nineT', segment: 'Retro', cc: 1170, hp: 109, torqueNm: 116, weightKg: 221, engineType: 'Hava/Yağ Boxer' },

  // DUCATI
  { brand: 'Ducati', model: 'Monster', segment: 'Naked', cc: 937, hp: 111, torqueNm: 93, weightKg: 188, engineType: 'Testastretta L-Twin' },
  { brand: 'Ducati', model: 'Streetfighter V4 S', segment: 'Naked', cc: 1103, hp: 208, torqueNm: 123, weightKg: 197, engineType: 'Desmosedici Stradale V4' },
  { brand: 'Ducati', model: 'Panigale V4', segment: 'Supersport', cc: 1103, hp: 215, torqueNm: 124, weightKg: 198, engineType: 'Desmosedici Stradale V4' },
  { brand: 'Ducati', model: 'Panigale V2', segment: 'Supersport', cc: 955, hp: 155, torqueNm: 104, weightKg: 200, engineType: 'Superquadro L-Twin' },
  { brand: 'Ducati', model: 'Multistrada V4 S', segment: 'Adventure', cc: 1158, hp: 170, torqueNm: 125, weightKg: 243, engineType: 'V4 Granturismo' },
  { brand: 'Ducati', model: 'DesertX', segment: 'Adventure', cc: 937, hp: 110, torqueNm: 92, weightKg: 223, engineType: 'Testastretta 11°' },
  { brand: 'Ducati', model: 'Scrambler Icon', segment: 'Retro', cc: 803, hp: 73, torqueNm: 65, weightKg: 185, engineType: 'Desmodue L-Twin' },

  // KAWASAKI
  { brand: 'Kawasaki', model: 'Z900', segment: 'Naked', cc: 948, hp: 125, torqueNm: 99, weightKg: 212, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Kawasaki', model: 'Z650', segment: 'Naked', cc: 649, hp: 68, torqueNm: 64, weightKg: 187, engineType: 'Paralel Çift Silindir' },
  { brand: 'Kawasaki', model: 'Ninja ZX-6R', segment: 'Supersport', cc: 636, hp: 124, torqueNm: 69, weightKg: 198, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Kawasaki', model: 'Ninja ZX-10R', segment: 'Supersport', cc: 998, hp: 203, torqueNm: 115, weightKg: 207, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Kawasaki', model: 'Ninja 400', segment: 'Supersport', cc: 399, hp: 45, torqueNm: 38, weightKg: 168, engineType: 'Paralel Çift Silindir' },
  { brand: 'Kawasaki', model: 'Versys 650', segment: 'Touring', cc: 649, hp: 67, torqueNm: 61, weightKg: 219, engineType: 'Paralel Çift Silindir' },
  { brand: 'Kawasaki', model: 'Z900RS', segment: 'Retro', cc: 948, hp: 111, torqueNm: 98, weightKg: 215, engineType: 'Sıralı 4 Silindir' },

  // KTM
  { brand: 'KTM', model: '390 Duke', segment: 'Naked', cc: 399, hp: 45, torqueNm: 39, weightKg: 165, engineType: 'LC4c Tek Silindir' },
  { brand: 'KTM', model: '790 Duke', segment: 'Naked', cc: 799, hp: 105, torqueNm: 87, weightKg: 174, engineType: 'LC8c Çift Silindir' },
  { brand: 'KTM', model: '890 Duke R', segment: 'Naked', cc: 889, hp: 121, torqueNm: 99, weightKg: 166, engineType: 'LC8c Çift Silindir' },
  { brand: 'KTM', model: '1390 Super Duke R', segment: 'Naked', cc: 1350, hp: 190, torqueNm: 145, weightKg: 200, engineType: 'LC8 V-Twin' },
  { brand: 'KTM', model: '890 Adventure R', segment: 'Adventure', cc: 889, hp: 105, torqueNm: 100, weightKg: 200, engineType: 'LC8c Çift Silindir' },
  { brand: 'KTM', model: '1290 Super Adventure S', segment: 'Adventure', cc: 1301, hp: 160, torqueNm: 138, weightKg: 220, engineType: 'LC8 V-Twin' },

  // SUZUKI
  { brand: 'Suzuki', model: 'GSX-8S', segment: 'Naked', cc: 776, hp: 83, torqueNm: 78, weightKg: 202, engineType: 'Paralel Çift Silindir' },
  { brand: 'Suzuki', model: 'GSX-S1000', segment: 'Naked', cc: 999, hp: 152, torqueNm: 106, weightKg: 214, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Suzuki', model: 'GSX-R1000R', segment: 'Supersport', cc: 999, hp: 202, torqueNm: 118, weightKg: 203, engineType: 'VVT 4 Silindir' },
  { brand: 'Suzuki', model: 'Hayabusa', segment: 'Supersport', cc: 1340, hp: 190, torqueNm: 150, weightKg: 264, engineType: 'Sıralı 4 Silindir' },
  { brand: 'Suzuki', model: 'V-Strom 650 XT', segment: 'Adventure', cc: 645, hp: 71, torqueNm: 62, weightKg: 216, engineType: '90° V-Twin' },
  { brand: 'Suzuki', model: 'V-Strom 800DE', segment: 'Adventure', cc: 776, hp: 84, torqueNm: 78, weightKg: 230, engineType: 'Paralel Çift Silindir' },

  // TRIUMPH
  { brand: 'Triumph', model: 'Trident 660', segment: 'Naked', cc: 660, hp: 81, torqueNm: 64, weightKg: 189, engineType: 'Sıralı 3 Silindir' },
  { brand: 'Triumph', model: 'Street Triple 765 RS', segment: 'Naked', cc: 765, hp: 130, torqueNm: 80, weightKg: 188, engineType: 'Sıralı 3 Silindir' },
  { brand: 'Triumph', model: 'Tiger 900 Rally Pro', segment: 'Adventure', cc: 888, hp: 108, torqueNm: 90, weightKg: 228, engineType: 'T-Plane 3 Silindir' },
  { brand: 'Triumph', model: 'Bonneville T120', segment: 'Retro', cc: 1200, hp: 80, torqueNm: 105, weightKg: 236, engineType: 'Paralel Çift Silindir' },
  { brand: 'Triumph', model: 'Speed 400', segment: 'Retro', cc: 398, hp: 40, torqueNm: 38, weightKg: 170, engineType: 'TR-Series Tek Silindir' },

  // HARLEY-DAVIDSON
  { brand: 'Harley-Davidson', model: 'Iron 883', segment: 'Cruiser', cc: 883, hp: 51, torqueNm: 73, weightKg: 256, engineType: 'Evolution V-Twin' },
  { brand: 'Harley-Davidson', model: 'Sportster S', segment: 'Cruiser', cc: 1252, hp: 121, torqueNm: 125, weightKg: 228, engineType: 'Revolution Max 1250T' },
  { brand: 'Harley-Davidson', model: 'Fat Bob 114', segment: 'Cruiser', cc: 1868, hp: 94, torqueNm: 155, weightKg: 306, engineType: 'Milwaukee-Eight 114' },
  { brand: 'Harley-Davidson', model: 'Pan America 1250 Special', segment: 'Adventure', cc: 1252, hp: 150, torqueNm: 128, weightKg: 258, engineType: 'Revolution Max 1250' },

  // APRILIA
  { brand: 'Aprilia', model: 'RS 660', segment: 'Supersport', cc: 659, hp: 100, torqueNm: 67, weightKg: 183, engineType: 'Paralel Çift Silindir' },
  { brand: 'Aprilia', model: 'Tuono 660', segment: 'Naked', cc: 659, hp: 95, torqueNm: 67, weightKg: 183, engineType: 'Paralel Çift Silindir' },
  { brand: 'Aprilia', model: 'RSV4 Factory', segment: 'Supersport', cc: 1099, hp: 217, torqueNm: 125, weightKg: 202, engineType: '65° V4' },
  { brand: 'Aprilia', model: 'Tuareg 660', segment: 'Adventure', cc: 659, hp: 80, torqueNm: 70, weightKg: 204, engineType: 'Paralel Çift Silindir' },

  // CFMOTO
  { brand: 'CFMoto', model: '250NK', segment: 'Naked', cc: 249, hp: 28, torqueNm: 22, weightKg: 158, engineType: 'Tek Silindir' },
  { brand: 'CFMoto', model: '450NK', segment: 'Naked', cc: 449, hp: 47, torqueNm: 39, weightKg: 165, engineType: '270° Çift Silindir' },
  { brand: 'CFMoto', model: '450SR', segment: 'Supersport', cc: 449, hp: 47, torqueNm: 39, weightKg: 179, engineType: '270° Çift Silindir' },
  { brand: 'CFMoto', model: '450MT', segment: 'Adventure', cc: 449, hp: 44, torqueNm: 44, weightKg: 175, engineType: '270° Çift Silindir' },
  { brand: 'CFMoto', model: '800MT Explore', segment: 'Adventure', cc: 799, hp: 91, torqueNm: 75, weightKg: 231, engineType: 'Paralel Çift Silindir' },

  // VESPA
  { brand: 'Vespa', model: 'GTS 300 Super Sport', segment: 'Scooter', cc: 278, hp: 24, torqueNm: 26, weightKg: 160, engineType: 'HPE Tek Silindir' },
  { brand: 'Vespa', model: 'Primavera 150', segment: 'Scooter', cc: 155, hp: 13, torqueNm: 13, weightKg: 130, engineType: 'i-get Tek Silindir' },
  { brand: 'Vespa', model: 'Sprint S 150', segment: 'Scooter', cc: 155, hp: 13, torqueNm: 13, weightKg: 130, engineType: 'i-get Tek Silindir' },

  // BAJAJ
  { brand: 'Bajaj', model: 'Dominar 400 UG', segment: 'Touring', cc: 373, hp: 40, torqueNm: 35, weightKg: 193, engineType: 'DTS-i Tek Silindir' },
  { brand: 'Bajaj', model: 'Dominar 250', segment: 'Naked', cc: 249, hp: 27, torqueNm: 24, weightKg: 180, engineType: 'Twin Spark Tek Silindir' },
  { brand: 'Bajaj', model: 'Pulsar NS200 UG', segment: 'Naked', cc: 199, hp: 24, torqueNm: 19, weightKg: 158, engineType: 'Triple Spark Tek Silindir' },

  // ROYAL ENFIELD
  { brand: 'Royal Enfield', model: 'Himalayan 450', segment: 'Adventure', cc: 452, hp: 40, torqueNm: 40, weightKg: 196, engineType: 'Sherpa 450 Tek Silindir' },
  { brand: 'Royal Enfield', model: 'Interceptor 650', segment: 'Retro', cc: 648, hp: 47, torqueNm: 52, weightKg: 218, engineType: 'Paralel Çift Silindir' },
  { brand: 'Royal Enfield', model: 'Classic 350', segment: 'Retro', cc: 349, hp: 20, torqueNm: 27, weightKg: 195, engineType: 'J-Series Tek Silindir' },
  { brand: 'Royal Enfield', model: 'Super Meteor 650', segment: 'Cruiser', cc: 648, hp: 47, torqueNm: 52, weightKg: 241, engineType: 'Paralel Çift Silindir' },

  // BENELLI
  { brand: 'Benelli', model: 'TRK 502 X', segment: 'Adventure', cc: 500, hp: 48, torqueNm: 46, weightKg: 235, engineType: 'Paralel Çift Silindir' },
  { brand: 'Benelli', model: 'TRK 702 X', segment: 'Adventure', cc: 698, hp: 70, torqueNm: 70, weightKg: 235, engineType: 'Paralel Çift Silindir' },
  { brand: 'Benelli', model: 'Leoncino 500', segment: 'Retro', cc: 500, hp: 48, torqueNm: 46, weightKg: 207, engineType: 'Paralel Çift Silindir' },
  { brand: 'Benelli', model: 'TNT 249S', segment: 'Naked', cc: 249, hp: 26, torqueNm: 21, weightKg: 204, engineType: 'Paralel Çift Silindir' },

  // HUSQVARNA
  { brand: 'Husqvarna', model: 'Svartpilen 401', segment: 'Retro', cc: 399, hp: 45, torqueNm: 39, weightKg: 159, engineType: 'Tek Silindir' },
  { brand: 'Husqvarna', model: 'Norden 901', segment: 'Adventure', cc: 889, hp: 105, torqueNm: 100, weightKg: 204, engineType: 'Paralel Çift Silindir' },
];

export const MOTORCYCLE_CATALOG: MotorcycleModel[] = RAW_CATALOG.map((item) => {
  const slug = `${item.brand}-${item.model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return {
    ...item,
    id: slug,
    imageUrl: imageForSegment(item.segment),
  };
});

export const MOTORCYCLE_BRANDS: string[] = Array.from(
  new Set(MOTORCYCLE_CATALOG.map((b) => b.brand))
);

export const MODEL_YEARS: number[] = Array.from({ length: 17 }, (_, i) => 2026 - i);

export function getBikeById(bikeId: string): MotorcycleModel {
  return (
    MOTORCYCLE_CATALOG.find((b) => b.id === bikeId) ??
    MOTORCYCLE_CATALOG.find((b) => b.id === 'yamaha-mt-09') ??
    MOTORCYCLE_CATALOG[0]
  );
}
