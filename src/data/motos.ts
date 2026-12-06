/**
 * Marcas y modelos que se sugieren mientras se carga una moto. No es una lista
 * cerrada: se puede escribir cualquier marca o modelo.
 *
 * Orden: primero las marcas y los modelos más patentados de la Argentina
 * (rankings de ACARA publicados por La Capital, Parabrisas e iProfesional en
 * 2025), después el resto de la línea de cada marca. Ver docs/producto.md.
 */
export const CATALOGO_MOTOS: readonly { marca: string; modelos: readonly string[] }[] = [
  {
    marca: 'Honda',
    modelos: [
      'Wave 110 S',
      'GLH 150',
      'CG 150 Titan',
      'XR 150L',
      'XR 190L',
      'XR 300L Tornado',
      'CB 190R',
      'CB 250 Twister',
      'XRE 300',
      'Biz 125',
      'Navi 110',
      'PCX 160',
    ],
  },
  { marca: 'Gilera', modelos: ['Smash 110', 'VC 150', 'Sahel 150'] },
  { marca: 'Motomel', modelos: ['B110', 'S2 150', 'CX 150', 'Skua 150', 'Skua 250'] },
  { marca: 'Keller', modelos: ['KN110-8'] },
  { marca: 'Corven', modelos: ['Energy 110', 'Hunter 150', 'Triax 150', 'Triax 250'] },
  { marca: 'Mondial', modelos: ['LD 110 Max'] },
  {
    marca: 'Zanella',
    modelos: ['ZB 110', 'ZB 110 RT', 'RX 150', 'ZR 150', 'Patagonian Eagle 150'],
  },
  {
    marca: 'Yamaha',
    modelos: [
      'YBR Z 125',
      'YBR 125',
      'Crypton 110',
      'XTZ 125',
      'XTZ 150',
      'XTZ 250',
      'FZ 25',
      'MT-03',
      'R3',
    ],
  },
  {
    marca: 'Bajaj',
    modelos: [
      'Rouser 150',
      'Boxer 150',
      'Rouser NS 160',
      'Rouser NS 200',
      'Rouser RS 200',
      'Dominar 250',
      'Dominar 400',
    ],
  },
  { marca: 'Siam', modelos: ['Quirion 150'] },
  { marca: 'Suzuki', modelos: ['AX 100', 'GN 125', 'V-Strom 250', 'V-Strom 650', 'DR 650'] },
  { marca: 'Kawasaki', modelos: ['KLX 300', 'Ninja 400', 'Z400', 'Versys 650', 'Z900'] },
  {
    marca: 'Royal Enfield',
    modelos: ['Himalayan 450', 'Hunter 350', 'Classic 350', 'Meteor 350', 'Interceptor 650'],
  },
  { marca: 'CFMoto', modelos: ['450 MT', '300 NK', '800 MT'] },
  { marca: 'Benelli', modelos: ['TNT 15', 'TRK 251', 'Leoncino 250'] },
  { marca: 'KTM', modelos: ['Duke 200', 'Duke 390', '390 Adventure'] },
  { marca: 'TVS', modelos: ['Apache RTR 160', 'Apache RTR 200'] },
  { marca: 'BMW', modelos: ['G 310 R', 'G 310 GS', 'R 1250 GS'] },
  { marca: 'Beta', modelos: [] },
  { marca: 'Guerrero', modelos: [] },
  { marca: 'Harley-Davidson', modelos: [] },
  { marca: 'Kymco', modelos: [] },
  { marca: 'Voge', modelos: [] },
  { marca: 'Zontes', modelos: [] },
];
