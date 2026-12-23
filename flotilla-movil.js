// ══════════════════════════════════════════════════════════════
// flotilla-movil.js — App móvil técnicos Tecnocontrol
// Peso: ~40KB · Sin imágenes base64 · Offline ready
// Vistas: Mi Vehículo · Nueva Solicitud · Mis Tareas · Notificaciones
// ══════════════════════════════════════════════════════════════
(function(){
'use strict';

// ── CATÁLOGO LOCAL (49 vehículos) ──
window.CAT_FL=[
  {eco:'01',unidad:'NISSAN NP100',     año:2000,plaza:'CHIHUAHUA',    responsable:'GLEN PRECIADO',   placas:'DU0101A',serie:'3N6AD33A3H46544',rend:'7 KM/L',   pv:'2026-09-24',pol:'794B05035M-17',tipo:'auto',color:'Blanco',nip:'OXXO GAS',km:0,status:'activo'},
  {eco:'15',unidad:'NISSAN NP300',     año:2017,plaza:'JUAREZ',    responsable:'JORGE GUERRERO',   placas:'DU6478A',serie:'3N6AD33A3HK869708',rend:'7 KM/L',   pv:'2026-09-24',pol:'794B05035M-17',tipo:'camioneta',color:'Blanco',nip:'OXXO GAS',km:0,status:'activo'},
  {eco:'16',unidad:'GRUA F-350',       año:2010,plaza:'CHIHUAHUA', responsable:'CHIHUAHUA',        placas:'DU6497A',serie:'1FDEF3G59AEB23674', rend:'5 KM/L',   pv:'2026-09-24',pol:'794B05035M-10',tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'17',unidad:'MARCH ACTIVE',     año:2017,plaza:'CHIHUAHUA', responsable:'GUILLERMO',        placas:'EMB313A',serie:'3N1CK3CD5HL248558', rend:'14.5 KM/L',pv:'2026-09-24',pol:'794B05035M-23',tipo:'auto',     color:'Blanco',nip:'1713',km:0,status:'activo'},
  {eco:'19',unidad:'RAM 700',          año:2017,plaza:'CHIHUAHUA', responsable:'ROBERTO MUÑOZ',    placas:'DU6471A',serie:'9BD578458HY162606', rend:'—',        pv:'2026-09-24',pol:'794B05035M-20',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'21',unidad:'RAM 700',          año:2018,plaza:'JUAREZ',    responsable:'BENITO SOTO',      placas:'DU6470A',serie:'9BD578452JY210560', rend:'—',        pv:'2026-09-24',pol:'794B05035M-12',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'22',unidad:'RAM 700',          año:2018,plaza:'CHIHUAHUA', responsable:'CHIHUAHUA',        placas:'DU6751A',serie:'9BD578456JY208715', rend:'9 KM/L',   pv:'2026-09-24',pol:'794B05035M-13',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'23',unidad:'RAM 700',          año:2018,plaza:'CHIHUAHUA', responsable:'SERGIO CARMONA',   placas:'DU6752A',serie:'9BD578454JY209023', rend:'—',        pv:'2026-09-24',pol:'794B05035M-14',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'26',unidad:'SEAT IBIZA',       año:2018,plaza:'CHIHUAHUA', responsable:'MARTIN DE LA O',   placas:'EMB314A',serie:'VSBB2KJ1JR017261',  rend:'13 KM/L',  pv:'2026-09-24',pol:'794B05035M-19',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'31',unidad:'NP300 KANGOO',     año:2012,plaza:'CHIHUAHUA', responsable:'DESARROLLOS',      placas:'DU6754A',serie:'3N6DD25T5CK018279', rend:'8 KM/L',   pv:'2026-09-24',pol:'794B05035M-6', tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'35',unidad:'ISUZU',            año:2019,plaza:'CHIHUAHUA', responsable:'ALMACEN',          placas:'DU6495A',serie:'JAANPR755K7000178', rend:'3.5 KM/L', pv:'2026-09-24',pol:'794B05035M-9', tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'36',unidad:'CAMION NISSAN CS', año:2014,plaza:'CHIHUAHUA', responsable:'LUIS LOPEZ',       placas:'DU6494A',serie:'3N6DD25T9EK019471', rend:'8 KM/L',   pv:'2026-09-24',pol:'794B05035M-18',tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'37',unidad:'RAM 700',          año:2019,plaza:'JUAREZ',    responsable:'JUAREZ',           placas:'DU6493A',serie:'9BD578458KY323611', rend:'—',        pv:'2026-09-24',pol:'794B05035M-21',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'38',unidad:'RAM 700',          año:2019,plaza:'CHIHUAHUA', responsable:'DIONICIO',         placas:'DU6492A',serie:'9BD578455KY324652', rend:'—',        pv:'2026-09-24',pol:'794B05035M-22',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'39',unidad:'L200',             año:2019,plaza:'CHIHUAHUA', responsable:'SERGIO MENDOZA',   placas:'DU6491A',serie:'MMBL45G1KH043444',  rend:'10 KM/L',  pv:'2026-09-24',pol:'794B05035M-30',tipo:'camioneta',color:'Blanco',nip:'1339',km:0,status:'activo'},
  {eco:'40',unidad:'MARCH ACTIVE',     año:2019,plaza:'MONTERREY', responsable:'IVAN SEPULVEDA',   placas:'DU6490A',serie:'3N6CK34N2KL230477', rend:'10.5 KM/L',pv:'2026-09-24',pol:'794B05035M-2', tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'43',unidad:'F-150 PICK-UP',    año:2012,plaza:'CHIHUAHUA', responsable:'—',                placas:'DU6488A',serie:'1FTMF1CM1CKD41243', rend:'5.6 KM/L', pv:'2026-09-24',pol:'794B05035M-5', tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'47',unidad:'MARCH ACTIVE L4',  año:2019,plaza:'CHIHUAHUA', responsable:'IDALY RUIZ',       placas:'EMB308A',serie:'3N1CK3CD5KL232108', rend:'—',        pv:'2026-09-24',pol:'794B05035M-24',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'48',unidad:'MARCH ACTIVE L4',  año:2019,plaza:'CHIHUAHUA', responsable:'IVAN ARGENIS',     placas:'EMB309A',serie:'3N1CK3CD4KL232066', rend:'—',        pv:'2026-09-24',pol:'794B05035M-8', tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'50',unidad:'FIESTA',           año:2018,plaza:'MONTERREY', responsable:'IRVING SAUCEDO',   placas:'EMB310A',serie:'3FADP4BJ1JM128469', rend:'11.3 KM/L',pv:'2026-09-24',pol:'794B05035M-11',tipo:'auto',     color:'Plata', nip:'',km:0,status:'activo'},
  {eco:'52',unidad:'MARCH',            año:2020,plaza:'MONTERREY', responsable:'MONTERREY',        placas:'DU6486A',serie:'3N6CK34N3LL243692', rend:'—',        pv:'2026-09-24',pol:'794B05035M-26',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'54',unidad:'RAM 700 SLT',      año:2020,plaza:'CHIHUAHUA', responsable:'RICARDO GONZALEZ', placas:'DU6485A',serie:'9BD578452LY411572', rend:'17.5 KM/L',pv:'2026-09-24',pol:'794B05035M-33',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'55',unidad:'MARCH',            año:2020,plaza:'MONTERREY', responsable:'ROQUE LEAL',       placas:'DU6484A',serie:'3N6CK34N3LL248469', rend:'11.7 KM/L',pv:'2026-09-24',pol:'794B05035M-27',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'56',unidad:'RAM 700 SLT',      año:2020,plaza:'PARRAL',    responsable:'PLAZA PARRAL',     placas:'DU6483A',serie:'9BD578451LY423955', rend:'14.5 KM/L',pv:'2026-09-24',pol:'794B05035M-34',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'58',unidad:'RAM 700',          año:2021,plaza:'CHIHUAHUA', responsable:'ISMAEL BARRAZA',   placas:'DU6482A',serie:'9BD281G50MYV59661', rend:'12.7 KM/L',pv:'2026-09-24',pol:'794B05035M-35',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'59',unidad:'RAM 700',          año:2021,plaza:'CHIHUAHUA', responsable:'ALAN ESTRADA',     placas:'DU6481A',serie:'9BD281G56MYV59423', rend:'13.5 KM/L',pv:'2026-09-24',pol:'794B05035M-36',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'60',unidad:'MARCH',            año:2020,plaza:'CAMARGO',   responsable:'RAMON HERNANDEZ',  placas:'DU6480A',serie:'3N6CK34N9LL254065', rend:'11.6 KM/L',pv:'2026-09-24',pol:'794B05035M-28',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'61',unidad:'MARCH',            año:2020,plaza:'PARRAL',    responsable:'RICARDO MORIEL',   placas:'DU6479A',serie:'3N6CK34N2LL254229', rend:'13.9 KM/L',pv:'2026-09-24',pol:'794B05035M-29',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'62',unidad:'NP300',            año:2019,plaza:'MONTERREY', responsable:'JULIO DE LA CRUZ', placas:'DU6472A',serie:'3N6AD33A1KK838707', rend:'7.5 KM/L', pv:'2026-09-24',pol:'794B05035M-31',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'63',unidad:'SILVERADO 1500',   año:2013,plaza:'CHIHUAHUA', responsable:'BODEGA',           placas:'DU6473A',serie:'3GCNC9CX6DG343777', rend:'5.5 KM/L', pv:'2026-09-24',pol:'794B05035M-25',tipo:'camioneta',color:'Plata', nip:'',km:0,status:'activo'},
  {eco:'64',unidad:'MARCH ACTIVE',     año:2017,plaza:'CHIHUAHUA', responsable:'VERONICA GARCIA',  placas:'DU6474A',serie:'3N6CK34N4HL242297', rend:'10.6 KM/L',pv:'2026-09-24',pol:'794B05035M-32',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'66',unidad:'AVEO',             año:2018,plaza:'CHIHUAHUA', responsable:'CARMEN HERNANDEZ', placas:'EMB311A',serie:'LSGHD52H6JD239610', rend:'11.3 KM/L',pv:'2026-09-24',pol:'794B05035M-37',tipo:'auto',     color:'Gris',  nip:'',km:0,status:'activo'},
  {eco:'69',unidad:'NISSAN NP300',     año:2017,plaza:'CHIHUAHUA', responsable:'LUIS LOPEZ',       placas:'DU6499A',serie:'3N6AD33A6HK837318', rend:'—',        pv:'2026-09-24',pol:'794B05035M-38',tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'71',unidad:'YUKON',            año:2023,plaza:'CHIHUAHUA', responsable:'PALOMA PINEDO',    placas:'DYY416B',serie:'1GKS28KL1PR236241', rend:'—',        pv:'—',         pol:'—',            tipo:'camioneta',color:'Negro', nip:'',km:0,status:'activo'},
  {eco:'72',unidad:'RAM RAPID',        año:2023,plaza:'CHIHUAHUA', responsable:'JORGE URIBE',      placas:'DG7445B',serie:'9BD2657RIP9233026',  rend:'14 KM/L',  pv:'—',         pol:'—',            tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'73',unidad:'DODGE ATTITUDE',   año:2023,plaza:'CHIHUAHUA', responsable:'DENISSE GUTIERREZ',placas:'MKL325A',serie:'ML3ABT6J4PH004521', rend:'—',        pv:'—',         pol:'—',            tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'74',unidad:'DODGE ATTITUDE',   año:2023,plaza:'CHIHUAHUA', responsable:'FATIMA SAUZAMEDA', placas:'MKL317A',serie:'ML3ABT6J4PH004552', rend:'15.8 KM/L',pv:'—',         pol:'—',            tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'75',unidad:'AVEO',             año:2019,plaza:'CHIHUAHUA', responsable:'PALOMA PINEDO',    placas:'DUJ454B',serie:'LSGHD52H8KD130423', rend:'—',        pv:'2027-02-14',pol:'29113016152002',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'76',unidad:'NISSAN VERSA',     año:2024,plaza:'MONTERREY', responsable:'LUIS GARZA',       placas:'ESU908B',serie:'3N1CN7AE7RK398169', rend:'16 KM/L',  pv:'—',         pol:'—',            tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'77',unidad:'BMW X6',           año:2025,plaza:'CHIHUAHUA', responsable:'MARTIN DE LA O',   placas:'EKM897B',serie:'WBA41EX06S9W75509', rend:'—',        pv:'—',         pol:'—',            tipo:'auto',     color:'Negro', nip:'',km:0,status:'activo'},
  {eco:'79',unidad:'CHANGAN HUNTER',   año:2025,plaza:'CHIHUAHUA', responsable:'SERGIO MENDOZA',   placas:'337217', serie:'LSCBBZ2A1SG803364', rend:'—',        pv:'2029-02-27',pol:'4056350008',    tipo:'camioneta',color:'Blanco',nip:'7925',km:0,status:'activo'},
  {eco:'80',unidad:'CHANGAN HUNTER',   año:2025,plaza:'CHIHUAHUA', responsable:'ULISES NUÑEZ',     placas:'337218', serie:'LSCBBZ2A3SG803365', rend:'—',        pv:'2029-02-27',pol:'4056347985',    tipo:'camioneta',color:'Blanco',nip:'8025',km:0,status:'activo'},
  {eco:'81',unidad:'CHANGAN HUNTER',   año:2025,plaza:'DESARROLLOS',responsable:'LUIS LOPEZ',      placas:'337219', serie:'LSCBB72A8SG803376', rend:'—',        pv:'2029-02-27',pol:'4056350016',    tipo:'camioneta',color:'Blanco',nip:'8125',km:0,status:'activo'},
  {eco:'82',unidad:'VAN DONGFENG',     año:2026,plaza:'CHIHUAHUA', responsable:'TOMAS',            placas:'DZ9769B',serie:'LGFP541E6TA603994',  rend:'—',        pv:'2029-03-17',pol:'4056530506',    tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'83',unidad:'CHASIS DONGFENG',  año:2025,plaza:'CHIHUAHUA', responsable:'—',                placas:'DZ9767B',serie:'LGDND41EXSA202059',  rend:'—',        pv:'2029-03-17',pol:'4056530481',    tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'84',unidad:'CHASIS DONGFENG',  año:2025,plaza:'CHIHUAHUA', responsable:'—',                placas:'DZ9766B',serie:'LGDND41E6SA202057',  rend:'—',        pv:'2029-03-17',pol:'4056530495',    tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'85',unidad:'PICKUP DONGFENG',  año:2025,plaza:'CHIHUAHUA', responsable:'—',                placas:'DZ9768B',serie:'LGDCMA1L5SA204421',  rend:'—',        pv:'2029-03-20',pol:'3200970801',    tipo:'camioneta',color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'86',unidad:'CAMION VOLVO VNM', año:2006,plaza:'CHIHUAHUA', responsable:'—',               placas:'FV8403D',serie:'4V4MC9GF36N405891',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'87',unidad:'CASCADIA FREIGHTLINER',año:2010,plaza:'CHIHUAHUA',responsable:'—',             placas:'FV8404D',serie:'1FUJGEDR3ASAV2763',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'88',unidad:'REMOLQUE GR TRAILERS',año:2025,plaza:'CHIHUAHUA',responsable:'—',              placas:'7CF406A',serie:'3BZFP2026SC007714',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'89',unidad:'REMOLQUE GR TRAILERS',año:2026,plaza:'CHIHUAHUA',responsable:'—',              placas:'7CF407A',serie:'3BZBN1427TC001477',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'90',unidad:'CHANGAN STAR',     año:2026,plaza:'CHIHUAHUA', responsable:'—',                placas:'DZ9853B',serie:'LSCAB12E7TG800860',  rend:'—',        pv:'2026-11-01',pol:'1950290311',    tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'91',unidad:'CHANGAN STAR DC',  año:2026,plaza:'CHIHUAHUA', responsable:'—',                placas:'DZ9855B',serie:'LSCAB22E6TG800256',  rend:'—',        pv:'2026-11-01',pol:'1950290357',    tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'92',unidad:'CHANGAN STAR DC',  año:2026,plaza:'CHIHUAHUA', responsable:'—',                placas:'DZ9854B',serie:'LSCAB22E5TG800295',  rend:'—',        pv:'2026-11-01',pol:'1950290361',    tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'32',unidad:'REMOLQUE CAMA BAJA',año:2013,plaza:'CHIHUAHUA',responsable:'—',               placas:'5CA683A',serie:'3BZBN1621DC000632',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Rojo',  nip:'',km:0,status:'activo'},
  {eco:'45',unidad:'REMOLQUE CAJA SECA',año:2018,plaza:'MONTERREY',responsable:'—',               placas:'5CA686A',serie:'3BZES1014JC010105',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'46',unidad:'COMPRESOR DE AIRE REMOLCABLE',año:2011,plaza:'CHIHUAHUA',responsable:'—',     placas:'5CA685A',serie:'4500A1012BR037356',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Negro', nip:'',km:0,status:'activo'},
  {eco:'53',unidad:'REMOLQUE CAJA SECA',año:2020,plaza:'CHIHUAHUA',responsable:'—',               placas:'5CA684A',serie:'3BZES1015LC003795',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'67',unidad:'REMOLQUE DOLLY',  año:2021,plaza:'CHIHUAHUA', responsable:'—',                placas:'5CA681A',serie:'REM21V0976467',     rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Azul',  nip:'',km:0,status:'activo'},
  {eco:'70',unidad:'REMOLQUE CAJA SECA',año:2019,plaza:'MONTERREY',responsable:'—',               placas:'5CD149A',serie:'3BZES1623KC001025',  rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'78',unidad:'REMOLQUE PLANTA DE LUZ',año:0,plaza:'CHIHUAHUA',responsable:'MARTIN DE LA O', placas:'SIN PLACAS',serie:'',                 rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'—',     nip:'',km:0,status:'activo'},
  {eco:'93',unidad:'VIBROCOMPACTADOR DYNAPAC CA250D',año:0,plaza:'CHIHUAHUA',responsable:'—',     placas:'6582US5266',serie:'',                 rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'—',     nip:'',km:0,status:'activo'},
  {eco:'94',unidad:'SEMIRREMOLQUE PLATAFORMA INTERSTATE',año:2019,plaza:'CHIHUAHUA',responsable:'—',placas:'—',serie:'1JK0DT200KM016992',       rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'—',     nip:'',km:0,status:'activo'},
  {eco:'95',unidad:'COROLLA TOYOTA',  año:2026,plaza:'CHIHUAHUA', responsable:'PALOMA PINEDO',    placas:'DXS674C',serie:'JTDBCRFE1T3149317',  rend:'—',        pv:'2029-05-14',pol:'TFSM0003120678',tipo:'auto',     color:'Blanco',nip:'',km:0,status:'activo'},
  {eco:'96',unidad:'NIVELADORA AUTOPROPULSADA JOHN DEERE 772B',año:0,plaza:'CHIHUAHUA',responsable:'—',placas:'—',serie:'DW772BX511428',       rend:'—',        pv:'—',         pol:'—',            tipo:'camion',   color:'—',     nip:'',km:0,status:'activo'},
];

const C={
  VEHS:'flotilla_vehiculos',
  SOLS:'flotilla_solicitudes',
  TAREAS:'flotilla_tareas',
  USUARIOS:'fl_usuarios',
  CHKSEM:'flotilla_checklist_semanal',
  CFG:'flotilla_config',
  USOS:'flotilla_usos',
  EVENTOS:'flotilla_eventos',
  OFFLINE_KEY:'tcn_offline_queue',
  // Colecciones de Operaciones (sistema de herramientas) — se leen/escriben
  // desde aquí también, con las mismas reglas que ya usa opsHerramientasStaff()
  // en firestore.rules más una excepción acotada para transferencia técnico-a-técnico.
  OPS_HERR:'ops_herramientas',
  OPS_MOV:'ops_movimientos',
  OPS_TEC:'ops_tecnicos',
  OPS_TRASP:'ops_herramienta_traspasos',
  OPS_ALMACENES:'ops_almacenes',
  OPS_REVISIONES:'ops_revisiones_herramienta',
};

// Operaciones vive en Supabase (operaciones-supabase.js, cargado en flotilla-app.html):
// todo lo "ops_*" (herramientas, movimientos, técnicos, traspasos, almacenes, revisiones)
// pasa por este adaptador con la misma forma del SDK compat; lo demás sigue en db.
function opsDb(){
  if(!window.tcOpsCompat) return db;
  return window.__opsDbCompat || (window.__opsDbCompat = window.tcOpsCompat(db));
}

const TIPOS_SOL=[
  'Mantenimiento preventivo','Mantenimiento correctivo','Siniestro / Accidente',
  'Batería','Motor','Llantas','Frenos','Suspensión','Dirección','Transmisión',
  'Aceite y lubricación','Sistema de enfriamiento','Alternador y sistema de carga',
  'Iluminación','Limpiaparabrisas','Aire acondicionado','Sistema de combustible',
  'Sensores y diagnóstico electrónico',
];

const CHK_CATS_GENERICO={
  Cristales:  ['vidrio delantero','Vidrio trasero','Lat. der. delantero','Lat. der. trasero','Lat. izq. delantero','Lat. izq. trasero'],
  Espejos:    ['Retrovisor izquierdo','Retrovisor derecho','Espejo central'],
  Neumáticos: ['Llanta del. der.','Llanta del. izq.','Llanta tra. der.','Llanta tra. izq.','Refacción'],
  Interiores: ['Póliza / Manual','Radio','Pantallas','Asientos','Tablero','Tapetes'],
  Motor:      ['Batería','Tapón agua','Tapón radiador','Tapón dirección'],
  Cajuela:    ['Herramienta','Cables arranque','Extintor','Llave L','Llave cruz'],
  Legal:      ['Tarjeta circulación'],
};
// CHK_CATS ahora es mutable: se reasigna en renderChkSemanal() según la
// categoría de checklist adaptativo asignada al vehículo en el portal
// (Administración → Checklist adaptativo). Si el vehículo no tiene
// categoría asignada, o la config no cargó, se usa el genérico de siempre.
let CHK_CATS=CHK_CATS_GENERICO;

// ── CHECKLIST ADAPTATIVO — leído desde la config del portal, EN VIVO ──
// Antes se leía una sola vez con .get(), así que un cambio guardado en el
// portal (Administración → Checklist adaptativo) solo llegaba a la app la
// próxima vez que el técnico cerraba y volvía a abrir la app — podía tardar
// hasta el día siguiente. Con onSnapshot, Firestore empuja el cambio al
// instante a cualquier sesión con la app abierta.
// Cuidado importante: si el técnico YA está a mitad de un checklist cuando
// tú guardas un cambio, NO le reescribimos el formulario debajo de las manos
// (perdería lo que llevaba, o se desalinearía). Solo se refresca en vivo la
// pantalla si todavía no ha respondido ningún ítem; si ya empezó, el cambio
// se aplicará limpio la próxima vez que abra un checklist nuevo.
window._chkAdaptCfg=null; // cache: {categorias,asignaciones} o null si no cargado
let _chkAdaptUnsub=null; // desuscriptor, evita registrar el listener más de una vez
function cargarChkAdaptCfg(){
  if(window._chkAdaptCfg!==null&&_chkAdaptUnsub)return Promise.resolve();
  if(_chkAdaptUnsub){_chkAdaptUnsub();_chkAdaptUnsub=null;}
  return new Promise(resolve=>{
    let primeraCarga=true;
    _chkAdaptUnsub=db.collection(C.CFG).doc('checklist_adaptativo').onSnapshot(d=>{
      window._chkAdaptCfg=d.exists?d.data():{categorias:{},asignaciones:{}};
      if(primeraCarga){primeraCarga=false;resolve();return;}
      const sinRespuestasAun=!semState.chk||Object.keys(semState.chk).length===0;
      if(vistaAct==='chksemanal'&&sinRespuestasAun&&miVeh){
        fijarChkCatsParaVehiculo(miVeh);
        const wrap=document.getElementById('fm-sem-chk-list');
        if(wrap)wrap.innerHTML=renderChkSemanalList();
      }
    },()=>{
      window._chkAdaptCfg={categorias:{},asignaciones:{}};
      if(primeraCarga){primeraCarga=false;resolve();}
    });
  });
}
// Decide qué CHK_CATS usar para un vehículo dado, y lo deja asignado en la
// variable global CHK_CATS antes de construir el formulario.
function fijarChkCatsParaVehiculo(veh){
  const cfg=window._chkAdaptCfg;
  if(!cfg){CHK_CATS=CHK_CATS_GENERICO;return;}
  const unidad=(veh?.unidad||'').toUpperCase().trim();
  const catKey=cfg.asignaciones&&cfg.asignaciones[unidad];
  const cat=catKey&&cfg.categorias&&cfg.categorias[catKey];
  CHK_CATS=(cat&&cat.items&&cat.items.length)?{Checklist:cat.items}:CHK_CATS_GENERICO;
}

// ── MAQUINARIA: 4 fotos obligatorias en lugar del checklist ──
const MAQ_FOTOS=['Vista general','Placa / N° de serie','Horómetro o tablero','Estado / detalle'];
const esMaquinaria=v=>!!v&&v.tipo==='maquinaria';

// ── ESTADO ──
let miVeh=null, misSols=[], misTareas=[], misNotif=[], misPipelineNotif=[];
let misOpsMovidos=[]; // servicios que me quitaron/reprogramaron a otro técnico (tarjeta gris, 21-oct-2026)
let misOpsServ=[], _opsServTecId=null, _unsubOpsServ=null, _unsubOpsAvisos=null; // servicios de Operaciones (ver bloque al final)
let miPerfil=null; // {email, nombre, ecoVinculado, rol}
let _unsubNotif=null; // listener en tiempo real de flotilla_notificaciones
let _unsubRecibirPendiente=null; // listener en tiempo real: transferencias donde soy el receptor designado
let _unsubRespChk=null; // listener en tiempo real: respuestas del admin a mis check lists semanales
let vistaAct='vehiculo';
let solState={modo:'entrada',tipo:'',prior:'Normal',desc:'',km:'',taller:'',gasolina:50,chk:{},chkFotos:{},evFotos:[],dmg:{}};
let semState={km:'',gasolina:50,chk:{},chkFotos:{},evFotos:[],observaciones:'',firma:null,yaExiste:false};

// ── AUTOGUARDADO EN localStorage — persiste aunque se cierre la app ──
// Keys de draft incluyen email del usuario — cada usuario tiene su propio borrador
function _draftKeys(){
  const email=(window.auth?.currentUser?.email||'anonimo').replace(/[^a-z0-9]/gi,'_');
  return {
    SOL:'fl_draft_sol_'+email,
    SEM:'fl_draft_sem_'+email,
    UTIL:'fl_draft_util_'+email,
    MAT:'fl_draft_mat_'+email,
    REQ:'fl_draft_req_'+email,
  };
}
// _DRAFT se resuelve dinámicamente en cada llamada
const _DRAFT={
  get SOL(){return _draftKeys().SOL;},
  get SEM(){return _draftKeys().SEM;},
  get UTIL(){return _draftKeys().UTIL;},
  get MAT(){return _draftKeys().MAT;},
  get REQ(){return _draftKeys().REQ;},
};
function _draftSave(key,state){
  try{
    const s=Object.assign({},state);
    // evFotos: en Solicitud y Semanal son evidencia SUPLEMENTARIA (muy pesadas,
    // no vale la pena arriesgar la cuota de localStorage por ellas) — se
    // siguen excluyendo igual que siempre. En Transferencia, en cambio, las 7
    // fotos de ángulo SON el contenido principal del proceso, así que aquí sí
    // se guardan; si no caben (cuota excedida), el catch de abajo las quita y
    // reintenta sin ellas, igual que ya protege a fotoKm/chkFotos/firma.
    if(key!==_DRAFT.UTIL)s.evFotos=[];
    s.videos=[];
    try{
      localStorage.setItem(key,JSON.stringify(s));
    }catch(e){
      // Si no caben con fotos, guardar sin fotos pero avisar
      s.fotoKm=null;s.chkFotos={};s.firma=null;s.evFotos=[];s.fotos=[];
      try{localStorage.setItem(key,JSON.stringify(s));}catch{}
    }
  }catch(e){/* error inesperado — ignorar */}
}
function _draftLoad(key){
  try{const r=localStorage.getItem(key);return r?JSON.parse(r):null;}catch{return null;}
}
function _draftClear(key){
  try{localStorage.removeItem(key);}catch{}
}
// Usado por los formularios flotantes (Solicitud de material / Requisición de compra)
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function _draftBanner(tipo,onRestaurar,onDescartar){
  const id='fl-draft-banner-'+tipo;
  if(document.getElementById(id))return;
  // Guardar callbacks en window para evitar que toString() se renderice como HTML
  const cbKey='_draftCb_'+tipo;
  window[cbKey+'_ok']=function(){
    const el=document.getElementById(id);if(el)el.remove();
    delete window[cbKey+'_ok'];delete window[cbKey+'_no'];
    onRestaurar();
  };
  window[cbKey+'_no']=function(){
    const el=document.getElementById(id);if(el)el.remove();
    delete window[cbKey+'_ok'];delete window[cbKey+'_no'];
    onDescartar();
  };
  const b=document.createElement('div');
  b.id=id;
  b.style.cssText='position:fixed;bottom:76px;left:0;right:0;margin:0 12px;background:#1E3A5F;color:#fff;border-radius:12px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,.35);font-size:13px;gap:8px';
  b.innerHTML=`<span style="flex:1">Tienes un borrador guardado.<br><span style="font-size:11px;opacity:.8">¿Deseas continuar donde lo dejaste?</span></span>
    <button onclick="window['${cbKey}_no']()" style="background:rgba(255,255,255,.15);border:none;color:#fff;padding:6px 10px;border-radius:8px;font-size:12px;cursor:pointer">Descartar</button>
    <button onclick="window['${cbKey}_ok']()" style="background:#2563EB;border:none;color:#fff;padding:6px 12px;border-radius:8px;font-size:12px;cursor:pointer;font-weight:700">Continuar</button>`;
  document.body.appendChild(b);
}
let onlineStatus=navigator.onLine;

// ── Emails con acceso de administrador/flotilla ──
const ADMINS_FLOTILLA=[
  'rh@tecnocontrol.com.mx',
  'c.acosta@tecnocontrol.com.mx',
  'mercadotecniatecnocontrol@gmail.com.mx',
  'mercadotecnia@tecnocontrol.com.mx',
  'p.pinedo@tecnocontrol.com.mx',
  'm.delao@tecnocontrol.com.mx',
  'i.saucedo@tecnocontrol.com.mx',
  'v.garcia@tecnocontrol.com.mx',
  'nicolas@tecnocontrol.com.mx',
  'flotilla@tecnocontrol.com.mx',
  'ricardo.t@tecnocontrol.com.mx', // 02-dic-2026: Ricardo Torres, Gerente de Operaciones — acceso total en la app
];

// ── Helper: el usuario tiene acceso libre a toda la flota ──
function esRolLibre(){
  const email=(window.auth?.currentUser?.email||'').toLowerCase();
  const rol=(miPerfil?.rol||'').toLowerCase();
  return ADMINS_FLOTILLA.includes(email)||rol==='admin'||rol==='flotilla'||rol==='encargado';
}

// Quién puede revisar CUALQUIER almacén de herramienta (no solo el propio) — lista
// configurable desde el Portal (Operaciones > Herramientas > candado de config),
// no hardcodeada aquí, a petición de Glen (sep-2026). esRolLibre() se mantiene
// como respaldo (administradores de Flotilla también pueden, por si acaso).
let revisoresPermitidos=null; // null = todavía no se cargó
// 14-nov-2026 (Glen / Ricardo Torres): los ADMINISTRATIVOS DE OPERACIONES (rol Administrador o Coordinador
// en la matriz de permisos de Operaciones, sin solo lectura) también pueden revisar y TRASPASAR herramienta
// de cualquier almacén o técnico desde la app. Se lee de la misma matriz del portal (ops_config_permisos),
// así que dar o quitar a alguien se hace allá, sin tocar código.
let opsAdminsApp=null, _revProm=null;
function revCargarPermisoRevision(){
  if(!_revProm)_revProm=_revCargar().finally(()=>{_revProm=null;});
  return _revProm;
}
async function _revCargar(){
  try{
    const snap=await opsDb().collection('ops_config_revision').doc('general').get();
    revisoresPermitidos=snap.exists?(snap.data().revisores||[]):[];
  }catch(e){
    console.warn('[REV] no se pudo cargar la config de revisión',e);
    revisoresPermitidos=[];
  }
  try{
    const s2=await opsDb().collection('ops_config_permisos').doc('general').get();
    const d=s2.exists?(s2.data()||{}):{}, us=d.usuarios||{}, roles=d.roles||{};
    opsAdminsApp=Object.keys(us).filter(c=>{const u=us[c]||{};return (u.rol==='administrador'||u.rol==='coordinador')&&!u.soloLectura&&!(roles[u.rol]||{}).soloLectura;}).map(c=>c.toLowerCase().trim());
  }catch(e){
    console.warn('[REV] no se pudo cargar la matriz de Operaciones',e);
    opsAdminsApp=[];
  }
  if(vistaAct==='util'&&!herrState.activo)renderUtil();
}
function herrEsAdminOps(){
  const email=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase().trim();
  return !!email&&(opsAdminsApp||[]).includes(email);
}
function revPuedeRevisar(){
  if(revisoresPermitidos===null){ revCargarPermisoRevision(); return esRolLibre(); }
  const email=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
  return esRolLibre()||herrEsAdminOps()||revisoresPermitidos.some(r=>(r.email||'').toLowerCase()===email);
}

// ── ECOS VINCULADOS (1 o varios vehículos/maquinaria por usuario) ──
// Compatibilidad: si solo existe ecoVinculado (string), se trata como array de 1.
function getEcosVinculados(){
  if(!miPerfil)return[];
  const arr=Array.isArray(miPerfil.ecosVinculados)?miPerfil.ecosVinculados.map(String):[];
  const simple=(miPerfil.ecoVinculado!=null&&miPerfil.ecoVinculado!=='')?[String(miPerfil.ecoVinculado)]:[];
  return [...arr,...simple].filter((e,i,a)=>e&&e!=='null'&&e!=='undefined'&&a.indexOf(e)===i);
}

// ── PERSISTENCIA LOCAL: última unidad usada (sobrevive a refresh) ──
const LS_ULTIMO_ECO='fl_ultimo_eco';
function guardarUltimoEco(eco){
  try{
    const email=window.auth?.currentUser?.email||'';
    localStorage.setItem(LS_ULTIMO_ECO,JSON.stringify({email,eco:String(eco),ts:Date.now()}));
  }catch{}
}
function leerUltimoEco(){
  try{
    const data=JSON.parse(localStorage.getItem(LS_ULTIMO_ECO)||'null');
    const email=window.auth?.currentUser?.email||'';
    if(data&&data.email===email&&data.eco)return String(data.eco);
  }catch{}
  return null;
}

// ── HELPERS ──
const hF=iso=>iso&&iso!=='—'?String(iso).substring(0,10):'—';
const hD=f=>(!f||f==='—')?null:Math.round((new Date(f)-new Date())/864e5);

function badge(e){
  const m={Solicitud:'#6D28D9',Validada:'#1D4ED8',Cotización:'#B45309',Aprobada:'#15803D',Rechazada:'#B91C1C',Cierre:'#7C3AED',Cerrada:'#475569','En proceso':'#0369A1',Pendiente:'#B45309',Completada:'#15803D'};
  const bg={Solicitud:'#EDE9FE',Validada:'#DBEAFE',Cotización:'#FEF3C7',Aprobada:'#DCFCE7',Rechazada:'#FEE2E2',Cierre:'#F3E8FF',Cerrada:'#F1F5F9','En proceso':'#E0F2FE',Pendiente:'#FEF3C7',Completada:'#DCFCE7'};
  return`<span style="font-size:10px;font-weight:700;padding:3px 8px;border-radius:100px;background:${bg[e]||'#F1F5F9'};color:${m[e]||'#475569'}">${e||'—'}</span>`;
}

// ── GENERAR CÓDIGO EVIDENCIA ──
// ── LISTA DE COLABORADORES (fallback si Firestore no disponible) ──
const FL_COLABORADORES = ["Aceves Ivan Argenis","Acosta Bustillos Francisca","Acosta Chavira Carlos","Acosta Contreras Cristina Judith","Barraza Luya Saúl Ismael","Calixto Sánchez Rafael","Carmona Lagunas Sergio","Castro Muñoz Saúl","Chacón Terrazas Lucero","Chávez Alvarez Ruth Yadira","Chávez Barraza Oscar Iván","Chávez Chávez Iván","Contreras Morales Elva Nidia","Coronado Valenzuela Socorro Annet","De La Cruz Emilio Julio César","De La O Maese Martín","Durstewitz Maese Guillermo","Enríquez Gallardo Jorge Alberto","Escalante Jaramillo Ana Karen","Estrada Gómez Alan Alberto","García Ledezma Jesús Alvaro","García Montemayor Veronica Janeth","Garza González Luis Enrique","González Babonoyaba Ricardo Antonio","González Delgado Ericka Idaly","Guerrero Gómez Jorge","Gutiérrez Alvarado Nayra Didi","Gutiérrez Villarreal Denisse","Guzmán Morales Flor Idalia","Guzmán Neave Kenia Yadira","Hernández Pérez Rubén Alberto","Hernández Prieto Josué","Hernández Ríos Jesús Ramón","Leal Martínez Roque Manuel","López Ávila Sandra Lucero","Lopez Chavez Guillermo","López Delgado Luis Humberto","Luna Espinoza Jaime Roel","Medina Contreras Giovanni Israel","Mendoza Becerra Sergio","Minjarez Ochoa Alberto Alan","Morales Cruz Gabriel Gael","Morales Mendoza Tomás","Moreno Molina Reyes","Moriel Sáenz Ricardo Salvador","Muñoz Avila Roberto","Muñoz Blanco Lizeth Cristina","Nuñez Alatorre Ulises","Orozco Miranda Ana Cristina","Parra Blanco Zaira Sibel","Pérez Espíndola Rita Isabel","Perez Garcia Martha Aracely","Pinedo Paloma","Portillo Portillo José Luis","Preciado Grijalva Glen Iván","Reyes González Pedro","Ríos Salcido Joon Omaira","Ruiz Olmedo Norma Idaly","Salcedo Gardea Filiberto Isai","Salmon Rivas Fabricio Abundio","Saucedo Martínez Irving Abraham","Sepúlveda Mendoza Iván Roberto","Soto González Benito","Terrazas Serrano Fernando","Uribe Maese Jorge Alberto","Valencia Barraza Jesus Bersain","Valencia Meza Luis Miguel","Valenzuela López José Luis","Nicolas","Luis Lopez","Cano Corral Adrian","Ricardo Gonzalez"];

// Cargar colaboradores: Firestore primero, fallback a lista hardcodeada
async function cargarColaboradores(){
  if(window._flColab&&window._flColab.length>0) return window._flColab;
  try{
    const snap=await db.collection('fl_colaboradores').orderBy('nombre').get();
    if(!snap.empty){
      window._flColab=snap.docs.map(d=>d.data().nombre).filter(Boolean);
      return window._flColab;
    }
  }catch{}
  window._flColab=[...FL_COLABORADORES];
  return window._flColab;
}

function genCod(){
  const d=new Date();
  const dd=String(d.getFullYear())+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r='';for(let i=0;i<4;i++)r+=chars[Math.floor(Math.random()*chars.length)];
  return`TCN-EV-${dd}-${r}`;
}

// ── SEMANA ISO (ej. "2026-W25") ──
function getSemanaISO(d){
  d=d||new Date();
  const dt=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const dayNum=(dt.getUTCDay()+6)%7;
  dt.setUTCDate(dt.getUTCDate()-dayNum+3);
  const firstThursday=new Date(Date.UTC(dt.getUTCFullYear(),0,4));
  const week=1+Math.round(((dt-firstThursday)/86400000-3+((firstThursday.getUTCDay()+6)%7))/7);
  return`${dt.getUTCFullYear()}-W${String(week).padStart(2,'0')}`;
}
function esLunes(){return new Date().getDay()===1;}
function esLunesAViernes(){const d=new Date().getDay();return d>=1&&d<=5;}
// Lunes(1)/Martes(2)/Miércoles(3) → si el checklist semanal ya está hecho, se confirma en vez de repetirlo
function esLunesAMiercoles(){const d=new Date().getDay();return d>=1&&d<=3;}
// Sábado(6)/Domingo(0)/Lunes(1) — única ventana en la que se puede llenar el
// check list semanal (ya no viernes, y ya no de forma automática).
function esSabDomLun(){const d=new Date().getDay();return d===6||d===0||d===1;}

// ── CONFIG CHECK LIST SEMANAL ──
window._cfgSem=null; // cache: {activo, semana, ...} o null si no cargado
function cargarCfgSem(){
  if(window._cfgSem!==null)return Promise.resolve();
  return db.collection(C.CFG).doc('checklist_semanal').get()
    .then(d=>{window._cfgSem=d.exists?d.data():{activo:false};})
    .catch(()=>{window._cfgSem={activo:false};});
}
function chkSemPermitido(semana){
  // Regla de negocio vigente: el check list SOLO se puede llenar sábado,
  // domingo o lunes, y SOLO cuando un administrador activó esa semana desde
  // el portal — ya no hay excepción automática (antes cualquier lunes se
  // permitía aunque nadie lo hubiera activado).
  const cfg=window._cfgSem||{};
  return !!(cfg.activo&&cfg.semana===semana&&(cfg.manualEstaSemana||esSabDomLun()));
}

// ── CHECK LIST SEMANAL — BANNER ──
window._semChkCache={};
window._semChkDocCache={}; // guarda el doc completo (para poder mostrar respuestaAdmin, no solo si existe)
function semChkBanner(){
  const eco=miVeh?.eco;if(!eco)return'';
  if(miVeh?.requiereChecklist===false)return''; // vehículo marcado por un admin como "no requiere check list semanal"
  const semana=getSemanaISO();
  const cacheKey=`${eco}_${semana}`;
  const yaExiste=window._semChkCache[cacheKey];

  // Cargar config si no está en cache
  if(window._cfgSem===null){
    cargarCfgSem().then(()=>{if(vistaAct==='vehiculo')renderVehiculo();});
    return`<div class="fm-card" style="background:#F8FAFD;display:flex;align-items:center;gap:10px;margin-bottom:12px">
      <div style="width:20px;height:20px;border:2px solid #CBD5E1;border-top-color:#2563EB;border-radius:50%;animation:fmspin .7s linear infinite"></div>
      <div style="font-size:12px;color:#64748B">Verificando check list semanal…</div>
    </div>`;
  }

  if(yaExiste===undefined){
    db.collection(C.CHKSEM).where('vehiculoEco','==',String(eco)).where('semana','==',semana).limit(1).get()
      .then(snap=>{
        window._semChkCache[cacheKey]=!snap.empty;
        window._semChkDocCache[cacheKey]=snap.empty?null:snap.docs[0].data();
        if(vistaAct==='vehiculo')renderVehiculo();
      })
      .catch(()=>{window._semChkCache[cacheKey]=false;});
    return`<div class="fm-card" style="background:#F8FAFD;display:flex;align-items:center;gap:10px;margin-bottom:12px">
      <div style="width:20px;height:20px;border:2px solid #CBD5E1;border-top-color:#2563EB;border-radius:50%;animation:fmspin .7s linear infinite"></div>
      <div style="font-size:12px;color:#64748B">Verificando check list semanal…</div>
    </div>`;
  }
  if(yaExiste){
    // Si el admin dejó un comentario/respuesta sobre ESTE check list, se muestra
    // debajo de la confirmación de "completado" — así el técnico lo ve sin que
    // exista todavía una pantalla dedicada de historial.
    const doc=window._semChkDocCache[cacheKey];
    const resp=doc?.respuestaAdmin;
    return`<div class="fm-card" style="background:#DCFCE7;border:1px solid #BBF7D0;display:flex;align-items:center;gap:10px;margin-bottom:${resp?'0':'12px'}">
      <span style="color:#15803D;flex-shrink:0">${IC.check}</span>
      <div><div style="font-size:13px;font-weight:800;color:#15803D">Check list semanal completado</div>
      <div style="font-size:11px;color:#166534;margin-top:2px">Semana ${semana} · Ya se registró la inspección de esta semana</div></div>
    </div>
    ${resp?`<div class="fm-card" style="background:#EFF6FF;border:1px solid #BFDBFE;margin-top:8px;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
        <span style="color:#1D4ED8">${IC.bell}</span>
        <span style="font-size:11px;font-weight:800;color:#1D4ED8;text-transform:uppercase;letter-spacing:.3px">Respuesta del admin</span>
      </div>
      <div style="font-size:12.5px;color:#1E3A5F;line-height:1.4">${resp}</div>
    </div>`:''}`;
  }
  if(chkSemPermitido(semana)){
    return`<div class="fm-card" style="background:#EFF6FF;border:1.5px solid #BFDBFE;margin-bottom:12px;cursor:pointer" onclick="fmVista('chksemanal')">
      <div style="display:flex;align-items:center;gap:10px">
        <span style="color:#1D4ED8;flex-shrink:0">${IC.tasks}</span>
        <div style="flex:1"><div style="font-size:13px;font-weight:800;color:#1D4ED8">Check list semanal pendiente</div>
        <div style="font-size:11px;color:#1E40AF;margin-top:2px">Habilitado por admin · Semana ${semana} · Toca para llenarlo</div></div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2.5" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>
      </div>
    </div>`;
  }
  return`<div class="fm-card" style="background:#F8FAFD;display:flex;align-items:center;gap:10px;margin-bottom:12px;opacity:.7">
    <span style="color:#94A3B8;flex-shrink:0">${IC.tasks}</span>
    <div><div style="font-size:12.5px;font-weight:700;color:#64748B">Check list semanal</div>
    <div style="font-size:11px;color:#94A3B8;margin-top:2px">Disponible sábado, domingo y lunes, cuando lo active un administrador · Semana ${semana}</div></div>
  </div>`;
}

// ── ¿Ya se completó el check list semanal de esta semana para mi vehículo? ──
// true / false = respuesta conocida · null = aún consultando (se re-renderiza al resolver)
function chkSemCompletadoActual(onListo){
  const eco=miVeh?.eco;if(!eco)return false;
  const semana=getSemanaISO();
  const cacheKey=`${eco}_${semana}`;
  const yaExiste=window._semChkCache[cacheKey];
  if(yaExiste===undefined){
    db.collection(C.CHKSEM).where('vehiculoEco','==',String(eco)).where('semana','==',semana).limit(1).get()
      .then(snap=>{window._semChkCache[cacheKey]=!snap.empty;if(typeof onListo==='function')onListo();})
      .catch(()=>{window._semChkCache[cacheKey]=false;if(typeof onListo==='function')onListo();});
    return null;
  }
  return yaExiste;
}
function getGPS(){
  return new Promise(res=>{
    if(!navigator.geolocation){res(null);return;}
    // Timeout de 5s — si no responde continúa sin GPS
    const timer=setTimeout(()=>res(null),5000);
    navigator.geolocation.getCurrentPosition(
      p=>{clearTimeout(timer);res({lat:p.coords.latitude.toFixed(6),lng:p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy)});},
      ()=>{clearTimeout(timer);res(null);},
      {timeout:5000,maximumAge:30000,enableHighAccuracy:false}
    );
  });
}

// ── PREPARAR IMAGEN DE EVIDENCIA ──
// Antes se "sellaba" una franja con código/fecha/GPS encima de la foto, lo que
// tapaba parte de la evidencia. Ahora la foto queda limpia y esos datos se
// guardan en meta y se muestran en el visor DEBAJO de la imagen.
// (Se conserva el nombre sellarImg para no tocar los demás formularios.)
function sellarImg(src,meta,maxW,calidad){
  maxW=maxW||1024;calidad=calidad||0.75;
  return new Promise(res=>{
    const img=new Image();
    img.onload=function(){
      const c=document.createElement('canvas');
      const ratio=Math.min(1,maxW/img.width);
      c.width=Math.round(img.width*ratio);
      c.height=Math.round(img.height*ratio);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      res(c.toDataURL('image/jpeg',calidad));
    };
    img.onerror=function(){res(src);};
    img.src=src;
  });
}

// ── DEBUG (solo consola) ──
function dbg(msg, tipo='info'){
  console.log('[FL-MOVIL]',msg);
}

// ── TOAST ──
function toast(txt,tipo='info'){
  // Mismo diseño de tarjeta que el portal (notificaciones.js); si no cargó, el estilo de antes.
  if(window.tcNotif&&window.tcNotif.aviso){ window.tcNotif.aviso(txt, tipo==='ok'?'ok':tipo==='err'?'error':'info'); return; }
  const col={info:'#1E3A5F',ok:'#15803D',err:'#B91C1C'}[tipo]||'#1E3A5F';
  const t=document.createElement('div');
  t.style.cssText=`position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:${col};color:#fff;padding:10px 20px;border-radius:100px;font-size:13px;font-weight:700;z-index:9999;font-family:inherit;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:88vw;text-align:center;white-space:normal;line-height:1.35`;
  t.textContent=txt;
  document.body.appendChild(t);
  setTimeout(()=>{t.style.opacity='0';t.style.transition='opacity .3s';setTimeout(()=>t.remove(),300)},txt.length>70?6000:2500);
}

// ── OFFLINE QUEUE ──
// Índice ligero en localStorage (tipo, ECO, fecha). Las fotos y videos de las
// solicitudes nuevas se guardan en IndexedDB (sí acepta archivos grandes);
// localStorage solo aguanta unos pocos MB y no puede guardar videos.
const _FM_IDB='fl_sol_cola';
function _idbAbrir(){
  return new Promise((res,rej)=>{
    if(!window.indexedDB){rej(new Error('Este teléfono no permite guardar archivos sin conexión'));return;}
    const r=indexedDB.open(_FM_IDB,1);
    r.onupgradeneeded=()=>{ if(!r.result.objectStoreNames.contains('items')) r.result.createObjectStore('items',{keyPath:'id'}); };
    r.onsuccess=()=>res(r.result);
    r.onerror=()=>rej(r.error||new Error('IndexedDB no disponible'));
  });
}
async function _idbOp(modo,fn){
  const db_=await _idbAbrir();
  return new Promise((res,rej)=>{
    const tx=db_.transaction('items',modo);
    const st=tx.objectStore('items');
    let out;
    const req=fn(st);
    if(req)req.onsuccess=()=>{out=req.result;};
    tx.oncomplete=()=>{db_.close();res(out);};
    tx.onerror=()=>{db_.close();rej(tx.error);};
    tx.onabort=()=>{db_.close();rej(tx.error||new Error('Operación cancelada'));};
  });
}
const _idbPut=(obj)=>_idbOp('readwrite',st=>st.put(obj));
const _idbGet=(id)=>_idbOp('readonly',st=>st.get(id));
const _idbDel=(id)=>_idbOp('readwrite',st=>st.delete(id));
const _idbClear=()=>_idbOp('readwrite',st=>st.clear());

// Encola una solicitud nueva (Supabase) para enviarla después
async function _solEncolar(item){
  const d=item.docObj;
  // Las fotos se guardan como dataURL; los videos como archivo (Blob)
  const limpio={
    id:d.solicitudId,
    docObj:d,
    fotos:(item.fotos||[]).map(f=>{const c=Object.assign({},f);delete c._blob;return c;}),
    videos:(item.videos||[]).map(v=>Object.assign({},v)),
  };
  try{
    await _idbPut(limpio);
  }catch(e){
    if(e&&(e.name==='QuotaExceededError'||/quota/i.test(e.message||'')))
      throw new Error('No hay espacio en el teléfono para guardar esta solicitud'+(limpio.videos.length?' (los videos pesan mucho)':'')+'. Libera espacio o envíala cuando tengas señal.');
    throw new Error('No se pudo guardar en el teléfono: '+(e&&e.message||e));
  }
  // Verificación: volver a leer lo guardado y confirmar que fotos y videos se pueden abrir.
  // Si algo falla, el técnico se entera AHORA (frente al vehículo) y no horas después.
  await _solVerificarGuardado(limpio);
  _fmPedirPersistencia();
  const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
  if(!q.some(x=>x._idb===d.solicitudId)){
    q.push({tipo:d.tipo,vehiculoEco:d.vehiculoEco,creadoEn:d.creadoEn,prioridad:d.prioridad,
      numFotos:limpio.fotos.length,numVideos:limpio.videos.length,
      _idb:d.solicitudId,_offlineId:Date.now(),_pendiente:true});
    localStorage.setItem(C.OFFLINE_KEY,JSON.stringify(q));
  }
}

async function _solVerificarGuardado(limpio){
  let back=null;
  try{ back=await _idbGet(limpio.id); }catch(e){}
  const falla=(m)=>{ _idbDel(limpio.id).catch(()=>{}); throw new Error('No se pudo guardar en el teléfono ('+m+'). NO cierres esta pantalla: busca señal y vuelve a tocar Crear solicitud.'); };
  if(!back)falla('no quedó registrada');
  const fs=back.fotos||[], vs=back.videos||[];
  if(fs.length!==limpio.fotos.length)falla('faltan fotos');
  if(vs.length!==limpio.videos.length)falla('faltan videos');
  for(const f of fs){ if(!f.ruta&&!(typeof f.dataUrl==='string'&&f.dataUrl.length>100))falla('una foto quedó vacía'); }
  for(const v of vs){
    if(v.ruta)continue;
    if(!v.blob||!v.blob.size)falla('un video quedó vacío');
    try{ await v.blob.slice(0,64).arrayBuffer(); }catch(e){ falla('un video no se puede leer'); }
  }
}

// ── Almacenamiento persistente + detección de app instalada ──
function _fmPedirPersistencia(){
  try{
    if(navigator.storage&&navigator.storage.persist){
      navigator.storage.persisted().then(p=>{ if(!p)return navigator.storage.persist(); }).catch(()=>{});
    }
  }catch(e){}
}
function _fmEsInstalada(){
  try{
    if(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())return true;
    if(window.navigator.standalone===true)return true;
    if(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)return true;
  }catch(e){}
  return false;
}
function _fmEsIOS(){ return /iPhone|iPad|iPod/i.test(navigator.userAgent||''); }
const _FM_INSTALAR_KEY='fm_aviso_instalar_oculto';
window.fmOcultarAvisoInstalar=function(){
  try{localStorage.setItem(_FM_INSTALAR_KEY,String(Date.now()));}catch(e){}
  if(vistaAct==='vehiculo')renderVehiculo();
};
function _fmAvisoInstalarHTML(){
  if(_fmEsInstalada())return '';
  try{ const t=Number(localStorage.getItem(_FM_INSTALAR_KEY)||0); if(t&&Date.now()-t<3*864e5)return ''; }catch(e){}
  const pasos=_fmEsIOS()
    ?'En Safari toca <b>Compartir</b> (cuadro con flecha) → <b>Agregar a inicio</b>, y abre la app desde ese ícono.'
    :'En el menú del navegador (⋮) toca <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.';
  return `<div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:10px 12px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
      <div style="font-size:12px;font-weight:800;color:#1D4ED8">Instala la app en tu pantalla de inicio</div>
      <button onclick="fmOcultarAvisoInstalar()" style="background:none;border:none;color:#64748B;font-size:15px;cursor:pointer;padding:0 2px;line-height:1">×</button>
    </div>
    <div style="font-size:11.5px;color:#1E3A8A;margin-top:3px;line-height:1.4">Así el teléfono no borra las solicitudes que guardas sin señal. ${pasos}</div>
  </div>`;
}

// ── Reporte de la cola pendiente a Supabase (para verla desde administración) ──
function _fmDispositivoId(){
  let id='';
  try{ id=localStorage.getItem('fm_dispositivo_id')||''; }catch(e){}
  if(!id){
    id='dev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
    try{localStorage.setItem('fm_dispositivo_id',id);}catch(e){}
  }
  return id;
}
let _fmReportando=false;
async function _fmReportarCola(){
  const tc=window.tcFlSb;
  if(!tc||!tc._rest||!onlineStatus||_fmReportando)return;
  _fmReportando=true;
  try{
    const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
    const dev=_fmDispositivoId();
    const u=window.auth?.currentUser;
    const ahora=new Date().toISOString();
    const ids=[];
    const rows=q.map(doc=>{
      const id=(dev+'_'+String(doc._idb||doc.solicitudId||doc._offlineId||'x')).replace(/[^A-Za-z0-9_\-]/g,'');
      ids.push(id);
      return {
        id, dispositivo:dev,
        usuario_email:u?.email||doc.creadoPor||null,
        usuario_nombre:u?.displayName||doc.solicitante||null,
        eco:doc.vehiculoEco!=null?String(doc.vehiculoEco):null,
        tipo:doc.tipo||null,
        creado_en:doc.creadoEn||null,
        num_fotos:Number(doc.numFotos!=null?doc.numFotos:(doc.evidencias||[]).length)||0,
        num_videos:Number(doc.numVideos||0)||0,
        ultimo_error:doc._error||null,
        error_en:doc._errorEn||null,
        app_instalada:_fmEsInstalada(),
        user_agent:String(navigator.userAgent||'').slice(0,250),
        reportado_en:ahora,
      };
    });
    if(rows.length){
      await tc._rest('flotilla_cola_pendiente?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:rows});
    }
    // Quitar del reporte lo que este teléfono ya no tiene pendiente (enviado o borrado)
    const filtro='dispositivo=eq.'+encodeURIComponent(dev)+(ids.length?'&id=not.in.('+ids.map(x=>'"'+x+'"').join(',')+')':'');
    await tc._rest('flotilla_cola_pendiente?'+filtro,{method:'DELETE',headers:{Prefer:'return=minimal'}});
  }catch(e){
    console.warn('[MOVIL cola→supabase]',e.message||e);
  }finally{
    _fmReportando=false;
  }
}

// Envía a Supabase un elemento de la cola (nuevo o del formato anterior)
async function _solSincronizarItem(doc){
  if(doc._idb){
    const item=await _idbGet(doc._idb);
    if(!item)throw new Error('Los archivos de esta solicitud ya no están en el teléfono');
    try{
      await _solSubir(item);
    }catch(e){
      // Guardar lo que sí alcanzó a subir para no repetirlo
      try{await _idbPut({id:item.id,docObj:item.docObj,fotos:(item.fotos||[]).map(f=>{const c=Object.assign({},f);delete c._blob;return c;}),videos:item.videos});}catch(e2){}
      throw e;
    }
    await _idbDel(doc._idb).catch(()=>{});
    return;
  }
  // Formato anterior (fotos base64 dentro del propio registro): se convierte
  if(!doc.solicitudId)doc.solicitudId=_fmNuevoId(); // se conserva en la cola si falla → no se duplica
  const {_offlineId,_pendiente,evidencias,evidenciasMeta,chkFotos,...resto}=doc;
  const fotos=(evidencias||[]).map((src,i)=>{
    const m=(evidenciasMeta||[])[i]||{};
    const ang=m.angulo||null;
    return {dataUrl:src,meta:m,nota:'',categoria:ang?'principal':'adicional',posicion:ang?_FM_POS_ANGULO[ang]||null:null};
  });
  Object.entries(chkFotos||{}).forEach(([k,src])=>{ if(src)fotos.push({dataUrl:src,meta:{codigo:_fmLimpiaNombre(k)},nota:k,categoria:'adicional',posicion:null}); });
  const docObj=Object.assign({},resto,{solicitudId:doc.solicitudId,almacenamiento:'supabase',sincronizadoOffline:true,numFotos:fotos.length,numVideos:0});
  await _solSubir({docObj,fotos,videos:[]});
}

function offlineGuardar(doc){
  const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
  q.push({...doc,_offlineId:Date.now(),_pendiente:true});
  localStorage.setItem(C.OFFLINE_KEY,JSON.stringify(q));
  toast('Sin conexión — guardado localmente',  'info');
}
let _fmSincronizando=false;
async function offlineSync(){
  if(_fmSincronizando)return;
  const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
  if(!q.length){_fmReportarCola();return;}
  _fmSincronizando=true;
  let synced=0;
  const pendientes=[];
  for(const doc of q){
    try{
      await _solSincronizarItem(doc);
      synced++;
    }catch(e){
      console.warn('[MOVIL offline]',doc.tipo,e.message||e);
      doc._error=String(e&&e.message||e||'Error desconocido').slice(0,240);doc._errorEn=new Date().toISOString();
      pendientes.push(doc); // se conserva en la cola para reintentar — nunca se borra sola
    }
  }
  localStorage.setItem(C.OFFLINE_KEY,JSON.stringify(pendientes));
  _fmSincronizando=false;
  _fmReportarCola();
  if(synced>0){
    toast(`${synced} solicitud(es) sincronizada(s)`, 'ok');
    await cargarMisSols();
    if(vistaAct==='vehiculo')renderVehiculo();
  }
}
window.fmSyncOffline=async function(){
  const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
  if(!q.length){toast('No hay solicitudes pendientes','info');return;}
  if(!onlineStatus){toast('Sin conexión — intenta más tarde','err');return;}
  if(_fmSincronizando){toast('Ya se está sincronizando…','info');return;}
  _fmSincronizando=true;
  toast('Sincronizando…','info');
  let ok=0,fail=0,ultErr='';
  const pendientes=[];
  for(const doc of q){
    try{
      await _solSincronizarItem(doc);
      ok++;
    }catch(e){
      console.warn('[MOVIL syncOffline]',doc.tipo,e.message||e);
      doc._error=String(e&&e.message||e||'Error desconocido').slice(0,240);doc._errorEn=new Date().toISOString();
      ultErr=doc._error;
      fail++;
      pendientes.push(doc); // se conserva en la cola — nunca se borra sola
    }
  }
  localStorage.setItem(C.OFFLINE_KEY,JSON.stringify(pendientes));
  _fmSincronizando=false;
  _fmReportarCola();
  toast(ok+' sincronizada(s)'+(fail?' · '+fail+' sin poder sincronizar. Motivo: '+ultErr:''),ok>0?'ok':'err');
  await cargarMisSols();
  if(vistaAct==='vehiculo')renderVehiculo();
};

window.fmVerOffline=function(){
  const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
  const ov=document.createElement('div');
  ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:flex-end;justify-content:center;padding:0';
  const panel=document.createElement('div');
  panel.style.cssText='background:#fff;width:100%;max-width:480px;border-radius:16px 16px 0 0;padding:20px;max-height:80vh;overflow-y:auto';
  const cerrar=()=>ov.remove();
  const hdr=document.createElement('div');
  hdr.style.cssText='display:flex;align-items:center;justify-content:space-between;margin-bottom:14px';
  const tit=document.createElement('div');tit.style.cssText='font-size:15px;font-weight:900';tit.textContent='Solicitudes pendientes';
  const bX=document.createElement('button');bX.style.cssText='background:none;border:none;font-size:18px;cursor:pointer;color:#64748B';bX.textContent='x';bX.onclick=cerrar;
  hdr.appendChild(tit);hdr.appendChild(bX);panel.appendChild(hdr);
  if(q.length===0){
    const v=document.createElement('div');v.style.cssText='text-align:center;padding:20px;color:#94A3B8;font-size:13px';v.textContent='No hay solicitudes pendientes';panel.appendChild(v);
  } else {
    q.forEach(function(doc,i){
      const card=document.createElement('div');card.style.cssText='border:1px solid #E2E8F0;border-radius:10px;padding:12px;margin-bottom:8px';
      const row=document.createElement('div');row.style.cssText='display:flex;align-items:flex-start;justify-content:space-between;gap:8px';
      const info=document.createElement('div');
      info.innerHTML='<div style="font-size:12px;font-weight:700">'+(doc.tipo||'—')+'</div><div style="font-size:10.5px;color:#64748B;margin-top:2px">ECO '+(doc.vehiculoEco||'—')+' · '+(doc.creadoEn?doc.creadoEn.substring(0,10):'—')+'</div><div style="font-size:10.5px;color:#94A3B8;margin-top:1px">'+(doc.descripcion||'')+(doc._idb?(' · '+(doc.numFotos||0)+' foto(s), '+(doc.numVideos||0)+' video(s)'):'')+'</div>'
        +(doc._error?'<div style="font-size:11px;color:#B91C1C;font-weight:700;margin-top:6px;background:#FEF2F2;border-radius:6px;padding:6px 8px">⚠ '+String(doc._error).replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]))+'</div>':'');
      const bD=document.createElement('button');bD.style.cssText='padding:4px 10px;background:#FEE2E2;color:#B91C1C;border:none;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0';bD.textContent='Borrar';
      bD.dataset.idx=i;bD.onclick=function(){fmBorrarOffline(Number(this.dataset.idx),this);};
      row.appendChild(info);row.appendChild(bD);card.appendChild(row);panel.appendChild(card);
    });
  }
  const footer=document.createElement('div');footer.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px';
  const bS=document.createElement('button');bS.style.cssText='padding:10px;background:#0A1628;color:#fff;border:none;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer';bS.textContent='Sincronizar todo';bS.onclick=function(){fmSyncOffline();cerrar();};
  const bB=document.createElement('button');bB.style.cssText='padding:10px;background:#FEE2E2;color:#B91C1C;border:none;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer';bB.textContent='Borrar todas';bB.onclick=function(){if(confirm('Borrar todas las solicitudes pendientes?')){localStorage.setItem(C.OFFLINE_KEY,'[]');_idbClear().catch(()=>{});cerrar();renderVehiculo();_fmReportarCola();}};
  footer.appendChild(bS);footer.appendChild(bB);panel.appendChild(footer);
  ov.appendChild(panel);ov.addEventListener('click',function(e){if(e.target===ov)cerrar();});
  document.body.appendChild(ov);
};

window.fmBorrarOffline=function(idx,btn){
  if(!confirm('Borrar esta solicitud pendiente?'))return;
  const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
  const quitado=q.splice(idx,1)[0];
  if(quitado&&quitado._idb)_idbDel(quitado._idb).catch(()=>{});
  localStorage.setItem(C.OFFLINE_KEY,JSON.stringify(q));
  btn.closest('div').parentElement.remove();
  toast('Solicitud eliminada','ok');
  _fmReportarCola();
  if(vistaAct==='vehiculo')renderVehiculo();
};



// ── CSS MÓVIL ──
function injectCSS(){
  if(document.getElementById('fl-m-css'))return;
  const s=document.createElement('style');s.id='fl-m-css';
  s.textContent=`
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap');
body{margin:0;padding:0;background:#F0F2F7;font-family:'Plus Jakarta Sans',-apple-system,sans-serif;color:#0A0F1E;overscroll-behavior:none;}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}

/* STATUS BAR AREA */
#fl-m-root{display:flex;flex-direction:column;height:100dvh;max-width:430px;margin:0 auto;background:#F0F2F7;position:relative;}

/* HEADER */
.fm-header{background:#0A1628;padding:env(safe-area-inset-top,0) 16px 0;position:sticky;top:0;z-index:100;}
.fm-header-inner{display:flex;align-items:center;justify-content:space-between;padding:12px 0 10px;}
.fm-header-brand{display:flex;align-items:center;gap:8px;}
.fm-header-brand-txt{font-size:14px;font-weight:900;color:#fff;letter-spacing:-.3px;}
.fm-header-brand-txt em{color:#3B82F6;font-style:normal;}
.fm-status{display:flex;align-items:center;gap:6px;}
.fm-online-dot{width:7px;height:7px;border-radius:50%;background:#22C55E;box-shadow:0 0 0 2px rgba(34,197,94,.25);}
.fm-online-dot.off{background:#EF4444;box-shadow:0 0 0 2px rgba(239,68,68,.25);}
.fm-checador-btn{height:32px;padding:0 11px;border-radius:16px;background:#10B981;color:#fff;font-weight:800;font-size:12px;text-decoration:none;display:flex;align-items:center;gap:5px;font-family:inherit;}
.fm-checador-btn svg{width:15px;height:15px;}
.fm-user-btn{width:32px;height:32px;border-radius:50%;background:#2563EB;border:none;color:#fff;font-weight:800;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:inherit;}

/* CONTENT */
.fm-content{flex:1;overflow-y:auto;padding:16px 14px 0;-webkit-overflow-scrolling:touch;}

/* BOTTOM NAV */
.fm-nav{background:#0A1628;padding:0 0 env(safe-area-inset-bottom,0);border-top:1px solid rgba(255,255,255,.08);}
.fm-nav-inner{display:grid;grid-template-columns:repeat(5,1fr);height:56px;}
.fm-nav-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:none;background:transparent;color:rgba(255,255,255,.45);cursor:pointer;font-family:inherit;padding:6px 4px;position:relative;transition:color .15s;}
.fm-nav-btn.on{color:#3B82F6;}
.fm-nav-btn svg{width:22px;height:22px;display:block;}
.fm-nav-lbl{font-size:9px;font-weight:700;letter-spacing:.3px;text-transform:uppercase;}
.fm-nav-badge{position:absolute;top:6px;right:calc(50% - 14px);background:#EF4444;color:#fff;font-size:8px;font-weight:800;min-width:16px;height:16px;border-radius:100px;display:flex;align-items:center;justify-content:center;padding:0 4px;}

/* CARDS */
.fm-card{background:#fff;border-radius:16px;padding:16px;margin-bottom:12px;border:1px solid #E8EDF5;}
.fm-card-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;}
.fm-card-t{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:#94A3B8;}
.fm-veh-eco{font-size:42px;font-weight:900;font-family:'JetBrains Mono',monospace;color:#fff;line-height:1;opacity:.9;}
.fm-veh-name{font-size:18px;font-weight:800;color:#fff;margin-top:2px;letter-spacing:-.3px;}
.fm-veh-sub{font-size:12px;color:#64748B;margin-top:3px;}
.fm-data-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;}
.fm-data-item{background:#F8FAFD;border-radius:10px;padding:10px 12px;}
.fm-data-item dt{font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:3px;}
.fm-data-item dd{font-size:13px;font-weight:700;color:#0A0F1E;}
.fm-data-item dd.mono{font-family:'JetBrains Mono',monospace;font-size:11.5px;}
.fm-data-item dd.green{color:#15803D;}
.fm-data-item dd.red{color:#B91C1C;}
.fm-data-item dd.amber{color:#B45309;}

/* BOTONES */
.fm-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:14px;border-radius:12px;border:none;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;transition:all .15s;letter-spacing:.2px;}
.fm-btn svg{width:18px;height:18px;flex-shrink:0;display:block;}
.fm-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:none;border-radius:12px;padding:14px 8px;font-family:inherit;cursor:pointer;transition:all .15s;text-align:center;}
.fm-tile svg{width:20px;height:20px;flex-shrink:0;display:block;}
.fm-tile span{font-size:11.5px;font-weight:700;line-height:1.25;}
.fm-btn.primary{background:#1E3A5F;color:#fff;}
.fm-btn.primary:active{background:#142a47;transform:scale(.98);}
.fm-btn.green{background:#15803D;color:#fff;}
.fm-btn.green:active{background:#14532d;}
.fm-btn.ghost{background:#F1F5F9;color:#374151;}
.fm-btn.ghost:active{background:#E2E8F0;}
.fm-btn.danger{background:#FEF2F2;color:#B91C1C;}
.fm-btn-sm{padding:8px 16px;border-radius:8px;font-size:12px;width:auto;}

/* FORM */
.fm-fld{margin-bottom:12px;}
.fm-fld label{display:block;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#1E3A5F;margin-bottom:6px;}
.fm-fld input,.fm-fld select,.fm-fld textarea{width:100%;padding:12px 14px;border:2px solid #CBD5E1;border-radius:10px;font-family:inherit;font-size:14px;color:#0A0F1E;background:#fff;outline:none;-webkit-appearance:none;appearance:none;font-weight:500;}
.fm-fld input[type=checkbox]{width:24px;height:24px;min-width:24px;padding:0;border:2px solid #94A3B8;border-radius:6px;background:#fff center/16px 16px no-repeat;cursor:pointer;transition:all .12s;}
.fm-fld input[type=checkbox]:checked{background-color:#15803D;border-color:#15803D;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E");}
.fm-fld input:focus,.fm-fld select:focus,.fm-fld textarea:focus{border-color:#2563EB;background:#fff;}
.fm-fld textarea{min-height:80px;resize:none;}
.fm-select-wrap{position:relative;}
.fm-select-wrap::after{content:'▼';position:absolute;right:14px;top:50%;transform:translateY(-50%);font-size:10px;color:#94A3B8;pointer-events:none;}

/* MODO TOGGLE */

/* CHECKLIST */
.fm-chk-cat{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.6px;color:#1E3A5F;padding:12px 0 6px;border-bottom:2px solid #E2E8F0;margin-bottom:4px;}
.fm-chk-row{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid #F8FAFD;}
.fm-chk-name{flex:1;font-size:13.5px;color:#0A0F1E;font-weight:500;}
.fm-chk-si,.fm-chk-no{padding:6px 14px;border-radius:7px;border:2px solid #CBD5E1;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;background:#fff;color:#374151;transition:all .12s;}
.fm-chk-si:hover{border-color:#22C55E;color:#15803D;}
.fm-chk-no:hover{border-color:#EF4444;color:#B91C1C;}
.fm-chk-si.on{background:#15803D;border-color:#15803D;color:#fff;}
.fm-chk-no.on{background:#B91C1C;border-color:#B91C1C;color:#fff;}
.fm-chk-cam{width:34px;height:34px;border-radius:8px;border:1.5px solid #E2E8F0;background:#F8FAFD;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:all .12s;}
.fm-chk-cam.has{border-color:#22C55E;background:#DCFCE7;}
.fm-chk-cam.has img{width:26px;height:26px;object-fit:cover;border-radius:5px;}

/* SOL CARDS */
.fm-sol-card{background:#fff;border-radius:14px;padding:14px;margin-bottom:10px;border:1px solid #E8EDF5;cursor:pointer;transition:all .15s;}
.fm-sol-card:active{background:#F8FAFD;}
.fm-sol-tipo{font-size:14px;font-weight:700;color:#0A0F1E;margin-bottom:4px;}
.fm-sol-meta{font-size:11.5px;color:#64748B;}

/* TAREA CARDS */
.fm-tarea-card{background:#fff;border-radius:14px;padding:14px;margin-bottom:10px;border:1px solid #E8EDF5;}
.fm-tarea-title{font-size:14px;font-weight:700;color:#0A0F1E;margin-bottom:4px;}
.fm-tarea-meta{font-size:11.5px;color:#64748B;margin-bottom:8px;}
.fm-tarea-prior{font-size:10px;font-weight:800;padding:2px 8px;border-radius:100px;}

/* GAUGE */
.fm-gauge-wrap{display:flex;flex-direction:column;align-items:center;padding:10px 0 6px;}
.fm-gauge-labels{display:flex;justify-content:space-between;width:200px;font-size:10px;font-weight:700;color:#64748B;margin-top:4px;}

/* NOTIF */
.fm-notif{display:flex;gap:10px;padding:12px;background:#fff;border-radius:12px;margin-bottom:8px;border:1px solid #E8EDF5;}
.fm-notif-ico{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px;}
.fm-notif-body{flex:1;min-width:0;}
.fm-notif-t{font-size:13px;font-weight:700;color:#0A0F1E;}
.fm-notif-s{font-size:11.5px;color:#64748B;margin-top:2px;line-height:1.4;}
.fm-notif-time{font-size:10px;color:#94A3B8;margin-top:3px;}
.fm-notif.unread{border-left:3px solid #2563EB;background:#FAFBFF;}

/* VINCULACIÓN */
.fm-vincular{background:#fff;border-radius:16px;padding:24px 20px;text-align:center;}
.fm-vincular-ico{font-size:48px;margin-bottom:12px;}
.fm-vincular h2{font-size:18px;font-weight:800;margin-bottom:6px;}
.fm-vincular p{font-size:13px;color:#64748B;line-height:1.5;margin-bottom:16px;}

/* OFFLINE BANNER */
.fm-offline-bar{background:#B45309;color:#fff;text-align:center;padding:6px 14px;font-size:11.5px;font-weight:700;display:none;}
.fm-offline-bar.show{display:block;}
.fm-offline-bar svg{width:13px;height:13px;vertical-align:-2px;margin-right:3px;display:inline-block;}
@keyframes fmspin{to{transform:rotate(360deg);}}

/* EMPTY */
.fm-empty{text-align:center;padding:32px 20px;color:#64748B;}
.fm-empty-ico{font-size:40px;opacity:.35;margin-bottom:10px;display:flex;align-items:center;justify-content:center;}
.fm-empty-ico svg{width:48px;height:48px;}
.fm-empty h3{font-size:14px;font-weight:700;color:#0A0F1E;margin-bottom:4px;}
.fm-empty p{font-size:12.5px;line-height:1.5;}

/* SECCIÓN HEADER */
.fm-sec-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;}
.fm-sec-t{font-size:18px;font-weight:900;letter-spacing:-.4px;}
.fm-sec-s{font-size:11.5px;color:#64748B;margin-top:2px;}

/* PILL EVIDENCIA */
.fm-ev-pill{display:inline-flex;align-items:center;gap:6px;background:#F1F5F9;border-radius:8px;padding:5px 8px;margin:3px;cursor:pointer;border:1px solid #E2E8F0;}
.fm-ev-pill img{width:24px;height:24px;object-fit:cover;border-radius:4px;}
.fm-ev-pill span{font-size:10px;font-weight:600;font-family:'JetBrains Mono',monospace;color:#374151;}
.fm-ev-pill-lg{display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;background:#fff;border:1.5px solid #E2E8F0;border-radius:10px;padding:6px;transition:border-color .12s;}
.fm-ev-pill-lg:active{border-color:#2563EB;}
.fm-ev-pill-lg img{width:60px;height:60px;object-fit:cover;border-radius:7px;display:block;}

/* MODAL */
.fm-ov{position:fixed;inset:0;background:rgba(10,15,30,.75);z-index:3000;display:flex;align-items:flex-end;justify-content:center;padding:0;backdrop-filter:blur(6px);}
.fm-sheet{background:#fff;border-radius:20px 20px 0 0;width:100%;max-width:430px;max-height:92vh;overflow-y:auto;padding:0 0 env(safe-area-inset-bottom,0);}
.fm-sheet-hd{padding:16px 18px 12px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #F1F5F9;position:sticky;top:0;background:#fff;z-index:2;}
.fm-sheet-hd h3{font-size:16px;font-weight:800;}
.fm-sheet-x{width:28px;height:28px;border:none;background:#F1F5F9;border-radius:8px;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;}
.fm-sheet-body{padding:14px 18px 20px;}
`;
  document.head.appendChild(s);
}

// ── SVG ÍCONOS ──
const IC={
  car:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-3h12l3 3h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>`,
  plus:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  tasks:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>`,
  bell:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg>`,
  camera:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  check:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  alert:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  wrench:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>`,
  wifi:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88M8.53 16.11a6 6 0 016.95 0M12 20h.01"/></svg>`,
  user:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  shield:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  link:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>`,
  swap:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>`,
  sign:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
  doc:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  car:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-3h12l3 3h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>`,
};

// Checador de campo: en iPhone/iPad se usa la web (en Android ya tienen la APK)
function fmEsIOS(){
  const ua=navigator.userAgent||'';
  return /iPhone|iPad|iPod/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
}

// ── HTML BASE ──
function buildHTML(){
  const el=document.getElementById('fl-movil-root')||document.body;
  const div=document.createElement('div');div.id='fl-m-root';
  div.innerHTML=`
    <!-- OFFLINE BANNER -->
    <div class="fm-offline-bar" id="fm-offline-bar">
      ${IC.wifi} Sin conexión — trabajando offline
    </div>
    <!-- HEADER -->
    <div class="fm-header">
      <div class="fm-header-inner">
        <div class="fm-header-brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="#fff" stroke-width="1.5"/>
            <circle cx="12" cy="12" r="6" stroke="#3B82F6" stroke-width="1.5"/>
            <circle cx="12" cy="12" r="2.5" fill="#3B82F6"/>
          </svg>
          <span class="fm-header-brand-txt">TECNO<em>CONTROL</em></span>
        </div>
        <div class="fm-status">
          <div class="fm-online-dot" id="fm-dot"></div>
          ${fmEsIOS()?`<a class="fm-checador-btn" href="https://checadorapp.vercel.app" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>Checar</a>`:''}
          <button class="fm-user-btn" id="fm-user-btn" onclick="abrirPerfil()">?</button>
        </div>
      </div>
    </div>
    <!-- CONTENIDO -->
    <div class="fm-content" id="fm-content">
      <div class="fm-empty"><div class="fm-empty-ico" style="color:var(--color-text-secondary,#94A3B8)">${IC.car}</div><h3>Cargando…</h3></div>
    </div>
    <!-- NAV BOTTOM -->
    <div class="fm-nav">
      <div class="fm-nav-inner">
        <button class="fm-nav-btn on" id="fm-nb-vehiculo" onclick="fmVista('vehiculo')">
          ${IC.car}<span class="fm-nav-lbl">Vehículo</span>
        </button>
        <button class="fm-nav-btn" id="fm-nb-solicitud" onclick="fmVista('solicitud')">
          ${IC.plus}<span class="fm-nav-lbl">Solicitud</span>
        </button>
        <button class="fm-nav-btn" id="fm-nb-tareas" onclick="fmVista('tareas')">
          ${IC.tasks}<span class="fm-nav-lbl">Tareas</span>
          <span class="fm-nav-badge" id="fm-badge-tareas" style="display:none">0</span>
        </button>
        <button class="fm-nav-btn" id="fm-nb-util" onclick="fmVista('util')">
          ${IC.swap}<span class="fm-nav-lbl">Utilitario</span>
        </button>
        <button class="fm-nav-btn" id="fm-nb-notif" onclick="fmVista('notif')">
          ${IC.bell}<span class="fm-nav-lbl">Avisos</span>
          <span class="fm-nav-badge" id="fm-badge-notif" style="display:none">0</span>
        </button>
      </div>
    </div>`;
  if(el===document.body){document.body.innerHTML='';document.body.appendChild(div);}
  else el.appendChild(div);
}

function setContent(h){
  const c=document.getElementById('fm-content'); if(!c)return;
  // Candado de evidencias: fuera de Tareas y Avisos, la app muestra los servicios pendientes de cerrar.
  if(typeof OPS_CANDADO_ACTIVO!=='undefined'&&OPS_CANDADO_ACTIVO&&OPS_CANDADO_VISTAS_LIBRES.indexOf(vistaAct)<0&&typeof misOpsServ!=='undefined'&&misOpsServ.length){
    const p=fmOpsPendientesCierre(); if(p.length){c.innerHTML=fmOpsCandadoHTML(p);return;}
  }
  c.innerHTML=h;
}

// ── INIT ──
// ── Registro de actividad y errores (diagnóstico) ──
// Nunca debe romper la app: si falla el propio guardado, se ignora en silencio.
function flRegistrarEvento(tipo,extra){
  try{
    const user=window.auth?.currentUser;
    db.collection(C.EVENTOS).add({
      tipo,
      email:user?.email||'',
      nombre:user?.displayName||user?.email||'',
      vista:(typeof vistaAct!=='undefined'?vistaAct:'')||'',
      dispositivo:navigator.userAgent||'',
      online:navigator.onLine,
      creadoEn:new Date().toISOString(),
      ...extra,
    }).catch(()=>{});
  }catch(e){}
}

window.addEventListener('error',(e)=>{
  flRegistrarEvento('error',{mensaje:String(e.message||'').slice(0,300),stack:String(e.error?.stack||'').slice(0,600)});
});
window.addEventListener('unhandledrejection',(e)=>{
  const r=e.reason;
  flRegistrarEvento('error',{mensaje:('Promise rechazada: '+(r?.message||r||'')).slice(0,300),stack:String(r?.stack||'').slice(0,600)});
});

window.initFlotillaMovil=async function(){
  injectCSS();buildHTML();
  _fmPedirPersistencia();
  // Detectar online/offline
  window.addEventListener('online',()=>{
    onlineStatus=true;
    document.getElementById('fm-dot')?.classList.remove('off');
    document.getElementById('fm-offline-bar')?.classList.remove('show');
    offlineSync();
  });
  window.addEventListener('offline',()=>{
    onlineStatus=false;
    document.getElementById('fm-dot')?.classList.add('off');
    document.getElementById('fm-offline-bar')?.classList.add('show');
  });
  if(!onlineStatus){
    document.getElementById('fm-dot')?.classList.add('off');
    document.getElementById('fm-offline-bar')?.classList.add('show');
  }

  // Cargar perfil del usuario
  const user=window.auth?.currentUser;
  if(user){
    const inicial=(user.displayName||user.email||'?').charAt(0).toUpperCase();
    const btn=document.getElementById('fm-user-btn');
    if(btn)btn.textContent=inicial;
    await cargarPerfil(user);
    flRegistrarEvento('sesion_abierta');
  }

  dbg('Iniciando app móvil…','info');
  dbg('Usuario: '+(window.auth?.currentUser?.email||'sin sesión'),'info');
  dbg('Online: '+navigator.onLine,'info');
  await Promise.all([cargarMiVeh(),cargarMisSols(),cargarMisTareas()]);
  fmOpsServCargar().catch(e=>console.warn('[OPS servicios] arranque',e));
  fmRepObraCargar();
  fmViaArranque();
  dbg('Datos cargados. Vehículo: '+(miVeh?'ECO '+miVeh.eco:'ninguno'),'ok');
  if(miVeh)flReportarUbicacion(miVeh.eco);
  actualizarBadges();
  fmVista('vehiculo');

  // Sincronizar offline queue si hay conexión
  if(onlineStatus)await offlineSync();
  setInterval(()=>{
    try{
      const q=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
      if(q.length&&navigator.onLine&&!_fmSincronizando)offlineSync();
    }catch(e){}
  },10*60*1000);

  // Registrar Service Worker
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw-flotilla.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const newSW = reg.installing;
        if(!newSW) return;
        newSW.addEventListener('statechange', () => {
          if(newSW.state === 'installed' && navigator.serviceWorker.controller){
            recargarSiSeguro();
          }
        });
      });
      document.addEventListener('visibilitychange', () => {
        if(document.visibilityState === 'visible') reg.update().catch(()=>{});
      });
    }).catch(()=>{});
    navigator.serviceWorker.addEventListener('message', e => {
      if(e.data?.type === 'SW_UPDATED') recargarSiSeguro();
    });
  }
};

// ── Ubicación en tiempo real ──
// Solo se captura al abrir la app o al vincularse a un vehículo (no hay
// rastreo continuo en segundo plano — limitación real de las PWA en el
// navegador). Si el técnico niega el permiso, falla en silencio.
function flReportarUbicacion(eco){
  if(!eco||!navigator.geolocation)return;
  try{
    navigator.geolocation.getCurrentPosition(async(pos)=>{
      try{
        const user=window.auth?.currentUser;
        await db.collection('flotilla_ubicaciones').doc(String(eco)).set({
          eco:String(eco),
          lat:pos.coords.latitude,
          lng:pos.coords.longitude,
          precision:pos.coords.accuracy||null,
          email:user?.email||'',
          nombre:user?.displayName||user?.email||'',
          capturadoEn:new Date().toISOString(),
        });
      }catch(e){console.warn('[FL] guardar ubicación',e);}
    },(err)=>{console.warn('[FL] geolocalización no disponible',err.message);},{enableHighAccuracy:false,timeout:8000,maximumAge:60000});
  }catch(e){console.warn('[FL] flReportarUbicacion',e);}
}

// ── CARGAR DATOS ──
async function cargarPerfil(user){
  try{
    // Usar SDK compat directamente
    const snap=await db.collection(C.USUARIOS).where('email','==',user.email).get();
    if(!snap.empty){
      miPerfil={...snap.docs[0].data(),uid:snap.docs[0].id};
    } else {
      miPerfil={email:user.email,nombre:user.displayName||user.email,ecoVinculado:null};
    }
  }catch(e){
    console.error('[MOVIL perfil]',e);
    miPerfil={email:user?.email||'',nombre:user?.displayName||user?.email||'',ecoVinculado:null};
  }
}

async function cargarVehiculoPorEco(eco){
  try{
    const snap=await db.collection(C.VEHS).where('eco','==',String(eco)).get();
    if(!snap.empty)return{id:snap.docs[0].id,...snap.docs[0].data()};
  }catch{}
  const found=window.CAT_FL?.find(v=>String(v.eco)===String(eco));
  return found?{id:'eco-'+found.eco,...found}:null;
}

async function cargarMiVeh(){
  // Rol libre (admin/flotilla): puede elegir cualquier vehículo
  if(esRolLibre()){
    if(!miVeh){
      // Restaurar la última unidad usada en este dispositivo (sobrevive a refresh)
      const ultimo=leerUltimoEco();
      if(ultimo)miVeh=await cargarVehiculoPorEco(ultimo);
    }
    return;
  }
  const ecos=getEcosVinculados();
  if(!ecos.length){miVeh=null;return;}
  if(ecos.length===1){
    miVeh=await cargarVehiculoPorEco(ecos[0]);
    return;
  }
  // Varios vehículos/maquinaria asignados: restaurar la última unidad elegida
  // (debe seguir estando en su lista asignada; si no, usar la primera)
  let eco=leerUltimoEco();
  if(!eco||!ecos.includes(eco))eco=ecos[0];
  miVeh=await cargarVehiculoPorEco(eco);
}

async function cargarMisSols(){
  if(!miVeh&&!miPerfil?.email){misSols=[];return;}
  // Todas las solicitudes (nuevas e históricas) viven en Supabase.
  try{
    if(!window.tcFlSb){misSols=[];return;}
    const [sols,est]=await Promise.all([
      window.tcFlSb.misSolicitudes(miVeh?.eco?{eco:miVeh.eco,limit:30}:{email:miPerfil?.email||'',limit:30}),
      miVeh?.eco?window.tcFlSb.estadoVehiculo(miVeh.eco).catch(()=>null):Promise.resolve(null),
    ]);
    misSols=(sols||[]).sort((a,b)=>String(b.creadoEn||'').localeCompare(String(a.creadoEn||'')));
    miVehEstado=est;
  }catch(e){console.warn('[FL] solicitudes Supabase',e);}
}
let miVehEstado=null; // {estado:'activo'|'en_taller', solicitud_id, desde} desde Supabase

let _unsubTareas=null; // listener en tiempo real de flotilla_tareas
let _unsubVehs=null; // listener en tiempo real de flotilla_vehiculos (lista completa)
let _unsubMiUsuario=null; // listener en tiempo real del propio doc en fl_usuarios (detecta desvinculación forzada)

async function cargarMisTareas(){
  if(!miPerfil?.email){misTareas=[];return;}

  // ── Listener en tiempo real para TAREAS ──
  if(!_unsubTareas){
    try{
      _unsubTareas = db.collection(C.TAREAS)
        .where('asignadoA','==',miPerfil.email)
        .onSnapshot(snap=>{
          misTareas=snap.docs.map(d=>({id:d.id,...d.data()}))
            .filter(t=>t.estatus!=='Completada'&&t.estatus!=='Cancelada')
            .sort((a,b)=>(a.creadoEn||'').localeCompare(b.creadoEn||''));
          actualizarBadges();
          if(vistaAct==='tareas') renderTareas();
        }, err=>{console.warn('[MOVIL tareas onSnapshot]',err);misTareas=[];});
    }catch(e){console.error('[MOVIL tareas]',e);misTareas=[];}
  }

  misNotif=[]; // unificado: avisos vienen solo de flotilla_notificaciones

  // ── Listener en tiempo real para la lista completa de VEHÍCULOS ──
  if(!_unsubVehs){
    try{
      _unsubVehs = db.collection(C.VEHS).onSnapshot(snap=>{
        window._fmAllVehs = snap.docs.map(d=>({id:d.id,...d.data()}));
        if(esRolLibre()&&!miVeh&&vistaAct==='vehiculo'){
          renderSelectorFlota();
        } else if(miVeh){
          const actualizado=window._fmAllVehs.find(v=>String(v.eco)===String(miVeh.eco));
          if(actualizado){ miVeh={...miVeh,...actualizado}; if(vistaAct==='vehiculo')renderVehiculo(); }
        }
      }, err=>{console.warn('[MOVIL vehs onSnapshot]',err);});
    }catch(e){console.error('[MOVIL vehs]',e);}
  }

  // ── Listener en tiempo real del propio doc en fl_usuarios ──
  // Si el administrador reasigna el ECO desde el portal, aquí se detecta
  // de inmediato y se libera al técnico sin esperar a que recargue la app.
  if(miPerfil?.email && !_unsubMiUsuario){
    try{
      _unsubMiUsuario = db.collection(C.USUARIOS)
        .where('email','==',miPerfil.email)
        .onSnapshot(snap=>{
          if(snap.empty)return;
          const u={...snap.docs[0].data(),uid:snap.docs[0].id};
          const ecosAntes=getEcosVinculados();
          const teniaEsteEco=miVeh && ecosAntes.includes(String(miVeh.eco));
          miPerfil=u;
          const ecosDespues=getEcosVinculados();
          if(teniaEsteEco && miVeh && !ecosDespues.includes(String(miVeh.eco))){
            toast('Tu ECO '+miVeh.eco+' fue reasignado por el administrador','err');
            miVeh=null;
            try{localStorage.removeItem(LS_ULTIMO_ECO);}catch{}
            if(vistaAct==='vehiculo')renderVehiculo();
          }
        }, err=>{console.warn('[MOVIL miUsuario onSnapshot]',err);});
    }catch(e){console.error('[MOVIL miUsuario]',e);}
  }

  // ── Listener en tiempo real para notificaciones (onSnapshot) ──
  // Se llama una vez al iniciar sesión; si ya existe se reutiliza
  if(miPerfil?.email && !_unsubNotif){
    try {
      const qNotif = db.collection('flotilla_notificaciones')
        .where('para','==',(miPerfil.email||'').toLowerCase().trim())
        .orderBy('creadaEn','desc')
        .limit(30);

      _unsubNotif = qNotif.onSnapshot(snap => {
        const anterior = misPipelineNotif.length;
        misPipelineNotif = snap.docs.map(d=>({id:d.id,...d.data()}));

        // Detectar notificaciones nuevas (no leídas) vs las que ya había
        const nuevas = snap.docChanges().filter(ch=>ch.type==='added' && !ch.doc.data().leido);
        if(nuevas.length > 0 && anterior > 0){
          // Solo mostrar push si ya habíamos cargado antes (no en la carga inicial)
          nuevas.forEach(ch => {
            const n = ch.doc.data();
            const titulo = 'Tecnocontrol · Flotilla';
            const cuerpo = n.mensaje || 'Tu solicitud cambió de estatus';
            // 1) Notificación nativa via Service Worker
            if(navigator.serviceWorker?.controller){
              navigator.serviceWorker.controller.postMessage({
                type:'SHOW_NOTIF',
                title: titulo,
                body:  cuerpo,
                tag:   'fl-notif-'+ch.doc.id,
                notifTipo: n.tipo||'msg',
              });
            }
            // 2) Tarjeta dentro de la app (mismo diseño que el portal); al tocarla abre Avisos
            if(window.tcNotif) window.tcNotif.agregar({titulo:'Flotilla', texto:cuerpo, nivel:n.tipo?.includes('rechazada')?'urgente':'normal', modulo:'Flotilla', grupo:'Flotilla', ir:{tipo:'fn',fn:'fmVista',args:['notif']}});
            else toast(cuerpo, n.tipo?.includes('rechazada')?'err':'ok');
          });
        }
        actualizarBadges();
        // Si el técnico está viendo la vista de notificaciones, refrescarla
        if(vistaAct==='notif') renderNotif();
      }, err => {
        console.warn('[MOVIL notif onSnapshot]', err);
        misPipelineNotif = [];
      });
    } catch(e){ misPipelineNotif=[]; }
  } else if(!miPerfil?.email){
    // Sin sesión — limpiar listener si existía
    if(_unsubNotif){ _unsubNotif(); _unsubNotif=null; }
    misPipelineNotif=[];
  }

  // ── Listener en tiempo real: transferencias donde SOY el receptor designado ──
  // 19-nov-2026: ya no abre una ventana que interrumpe; alimenta la tarjeta
  // "Por aceptar" (fmPendRefrescar), que se vuelve más insistente con el tiempo.
  if(miPerfil?.email && !_unsubRecibirPendiente){
    try{
      _unsubRecibirPendiente = db.collection('flotilla_transferencias')
        .where('receptorEmail','==',miPerfil.email.toLowerCase())
        .where('estatus','==','Pendiente recepción')
        .onSnapshot(snap=>{
          window._fmPendVeh = snap.docs.map(d=>({id:d.id,...d.data()}));
          fmPendRefrescar();
        }, err=>{console.warn('[MOVIL recibirPendiente onSnapshot]',err);});
    }catch(e){console.error('[MOVIL recibirPendiente]',e);}
  }

  // Traspasos de herramienta donde soy el receptor — misma tarjeta "Por aceptar".
  herrEscucharPendientes();

  // ── Listener en tiempo real: respuestas del admin a MIS check lists ──
  // Mismo trato "invasivo" que el de recibir vehículo: modal encima de todo,
  // no solo una notificación discreta en la campanita.
  if(miPerfil?.email && !_unsubRespChk){
    try{
      _unsubRespChk = db.collection(C.CHKSEM)
        .where('tecnico','==',miPerfil.email)
        .onSnapshot(snap=>{
          const conRespuesta = snap.docs
            .map(d=>({id:d.id,...d.data()}))
            .filter(r=>r.respuestaAdmin);
          const nueva = conRespuesta.find(r=>!window._recibirModalVistos.has('chk_'+r.id+'_'+(r.respuestaAdminEn||'')));
          if(nueva) mostrarModalRespuestaChk(nueva);
        }, err=>{console.warn('[MOVIL respChk onSnapshot]',err);});
    }catch(e){console.error('[MOVIL respChk]',e);}
  }
}

window._recibirModalVistos = window._recibirModalVistos || new Set();

// ══ POR ACEPTAR (19-nov-2026) ═══════════════════════════════════════════
// Traspasos de herramienta y transferencias de vehículo donde YO soy el receptor.
// Ya NO vencen ni se ocultan: siguen pendientes hasta que se aceptan, se rechazan
// o quien los envió los cancela. En vez de una ventana que interrumpe, una tarjeta
// flotante que se vuelve más insistente mientras más tiempo pasa:
//   · menos de 2 h → pastilla azul discreta "Por aceptar (n)"
//   · de 2 a 8 h   → tarjeta ámbar; "Más tarde" la oculta 30 min; aviso al abrir la app
//   · 8 h o más    → tarjeta roja fija (ya no se puede ocultar) y vibración cada hora
// Nunca tapa la pantalla completa: el técnico sigue trabajando y acepta cuando pueda.
window._fmPendVeh=window._fmPendVeh||[];
window._fmPendHerr=window._fmPendHerr||[];
let _fmPendTimer=null,_fmPendOcultoHasta=0,_fmPendAvisoAbrir=false,_fmPendUltVibra=0;
const FM_PEND_ICO='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>';
const FM_PEND_COL={1:{bg:'#1D2E73',sub:'#C7D2FE'},2:{bg:'#B45309',sub:'#FEF3C7'},3:{bg:'#B91C1C',sub:'#FEE2E2'}};
function fmPendItems(){
  const v=(window._fmPendVeh||[]).map(t=>({tipo:'veh',id:t.id,codigo:t.codigo,titulo:'Vehículo ECO '+(t.vehiculoEco||'—')+(t.vehiculoUnidad?' · '+t.vehiculoUnidad:''),de:t.entregaNombre||t.entregaEmail||'Alguien',desde:t.reactivadaEn||t.creadoEn}));
  const h=(window._fmPendHerr||[]).map(t=>({tipo:'herr',id:t.id,titulo:'Herramienta '+(t.folio||'—')+(t.descripcion?' · '+t.descripcion:''),de:t.entregaNombre||t.entregaEmail||'Almacén',desde:t.creadoEn}));
  return v.concat(h).sort((a,b)=>String(a.desde||'').localeCompare(String(b.desde||''))); // el más viejo primero
}
function fmPendHoras(it){ const t=new Date(it.desde||Date.now()).getTime(); return isNaN(t)?0:Math.max(0,(Date.now()-t)/3600000); }
function fmPendHaceTxt(it){ const h=fmPendHoras(it); if(h<1) return 'hace '+Math.max(1,Math.round(h*60))+' min'; if(h<24) return 'hace '+Math.floor(h)+' h'; const d=Math.floor(h/24); return 'hace '+d+' día'+(d===1?'':'s'); }
function fmPendNivel(items){ if(!items.length) return 0; const h=fmPendHoras(items[0]); return h>=8?3:h>=2?2:1; }
function fmPendFilasHTML(items){
  return items.map(it=>{
    const h=fmPendHoras(it), col=h>=8?'#B91C1C':h>=2?'#B45309':'#1D2E73';
    const botones=it.tipo==='herr'
      ?`<button onclick="document.getElementById('fm-pend-hoja')?.remove();herrAceptarTraspaso('${it.id}')" style="flex:1;padding:10px;border:none;border-radius:9px;background:#15803D;color:#fff;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer">Aceptar</button>
        <button onclick="document.getElementById('fm-pend-hoja')?.remove();herrRechazarTraspaso('${it.id}')" style="padding:10px 12px;border:1.5px solid #FECACA;border-radius:9px;background:#fff;color:#B91C1C;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer">Rechazar</button>`
      :`<button onclick="document.getElementById('fm-pend-hoja')?.remove();utilIrARecibirCodigo('${esc(it.codigo)}')" style="flex:1;padding:10px;border:none;border-radius:9px;background:#15803D;color:#fff;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer">Recibir vehículo</button>`;
    return `<div style="border:1.5px solid #E2E8F0;border-left:4px solid ${col};border-radius:12px;padding:11px 12px;margin-bottom:8px;background:#fff">
      <div style="font-size:13px;font-weight:800;color:#0A1628">${esc(it.titulo)}</div>
      <div style="font-size:11.5px;color:#64748B;margin:2px 0 9px">Te lo envía <b>${esc(it.de)}</b> · <span style="color:${col};font-weight:800">${fmPendHaceTxt(it)}</span></div>
      <div style="display:flex;gap:8px">${botones}</div>
    </div>`;
  }).join('');
}
// Sección fija en Utilitarios (siempre a la mano, aunque se haya ocultado la tarjeta).
function fmPendSeccionHTML(){
  const items=fmPendItems();
  if(!items.length) return '<div id="fm-pend-sec"></div>';
  return `<div id="fm-pend-sec" class="fm-card" style="margin-bottom:14px">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;color:#0A1628">${FM_PEND_ICO}<div style="font-size:14px;font-weight:900">Por aceptar (${items.length})</div></div>
    <div style="font-size:11.5px;color:#64748B;margin-bottom:10px">Mientras no lo aceptes, sigue a nombre de quien te lo envía.</div>
    ${fmPendFilasHTML(items)}
  </div>`;
}
window.fmPendAbrir=function(){
  const items=fmPendItems();
  if(!items.length){ toast('No tienes nada por aceptar','ok'); return; }
  fmHojaModal('fm-pend-hoja','Por aceptar ('+items.length+')','<div style="font-size:12px;color:#475569;margin-bottom:10px">Revisa y acepta lo que te enviaron. Mientras no lo aceptes, sigue a nombre de quien te lo envía.</div>'+fmPendFilasHTML(items));
};
window.fmPendMasTarde=function(){ _fmPendOcultoHasta=Date.now()+30*60000; fmPendRefrescar(); };
function fmPendRefrescar(){
  const items=fmPendItems(), nivel=fmPendNivel(items);
  const sec=document.getElementById('fm-pend-sec'); if(sec) sec.outerHTML=fmPendSeccionHTML();
  let el=document.getElementById('fm-pend-flot');
  if(!nivel){ el?.remove(); if(_fmPendTimer){ clearInterval(_fmPendTimer); _fmPendTimer=null; } return; }
  if(!_fmPendTimer) _fmPendTimer=setInterval(fmPendRefrescar,60000); // sube de nivel solo con el tiempo
  if(nivel>=2&&!_fmPendAvisoAbrir){ _fmPendAvisoAbrir=true; toast(items.length===1?'Tienes algo por aceptar desde '+fmPendHaceTxt(items[0]):'Tienes '+items.length+' cosas por aceptar','err'); }
  if(nivel===3&&Date.now()-_fmPendUltVibra>3600000){ _fmPendUltVibra=Date.now(); try{ if(navigator.vibrate) navigator.vibrate([200,100,200]); }catch(e){} }
  if(nivel<3&&Date.now()<_fmPendOcultoHasta){ el?.remove(); return; }
  if(!el){ el=document.createElement('div'); el.id='fm-pend-flot'; document.body.appendChild(el); }
  const c=FM_PEND_COL[nivel], n=items.length, it=items[0];
  if(nivel===1){
    el.style.cssText='position:fixed;right:12px;bottom:calc(70px + env(safe-area-inset-bottom,0px));z-index:9000';
    el.innerHTML=`<button onclick="fmPendAbrir()" title="Ver lo que tienes por aceptar" style="display:flex;align-items:center;gap:6px;background:${c.bg};color:#fff;border:none;border-radius:99px;padding:9px 14px;font-family:inherit;font-size:12.5px;font-weight:800;box-shadow:0 6px 18px rgba(10,22,40,.3);cursor:pointer">${FM_PEND_ICO}Por aceptar (${n})</button>`;
    return;
  }
  el.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(70px + env(safe-area-inset-bottom,0px));z-index:9000;max-width:420px;margin:0 auto';
  el.innerHTML=`<div style="background:${c.bg};color:#fff;border-radius:14px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(10,22,40,.35)">
    <div style="flex:1;min-width:0;cursor:pointer" onclick="fmPendAbrir()">
      <div style="font-size:13px;font-weight:900">${n===1?'Tienes algo por aceptar':'Tienes '+n+' cosas por aceptar'}</div>
      <div style="font-size:11.5px;color:${c.sub};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.titulo)} · ${fmPendHaceTxt(it)}</div>
    </div>
    <button onclick="fmPendAbrir()" style="background:#fff;color:${c.bg};border:none;border-radius:9px;padding:8px 11px;font-family:inherit;font-size:12px;font-weight:900;cursor:pointer;flex-shrink:0">Aceptar ahora</button>
    ${nivel===2?`<button onclick="fmPendMasTarde()" title="Ocultar 30 minutos" style="background:none;border:none;color:${c.sub};font-family:inherit;font-size:11px;font-weight:800;cursor:pointer;flex-shrink:0;padding:4px">Más tarde</button>`:''}
  </div>`;
}

// Atajo directo desde "Por aceptar": valida el código y salta al paso de
// firma, sin que el técnico tenga que volver a escribirlo a mano.
window.utilIrARecibirCodigo=async function(codigo){
  try{
    const snap=await db.collection('flotilla_transferencias').where('codigo','==',codigo).where('estatus','==','Pendiente recepción').get();
    if(snap.empty){toast('Esta transferencia ya no está disponible (se canceló o ya se recibió)','err');fmVista('util');return;}
    const t={id:snap.docs[0].id,...snap.docs[0].data()};
    utilState.modo='recibir';
    utilState.transferenciaId=t.id;
    utilState.transferenciaData=t;
    utilState.datosEntrega={
      vehiculo:t.vehiculoUnidad,eco:t.vehiculoEco,
      km:t.entregaKm||'',
      receptor:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
      nombre:t.entregaNombre,
      entregaEmail:t.entregaEmail||'',
    };
    utilState.paso=3;
    fmVista('util');
    setTimeout(()=>renderUtil(),50);
  }catch(e){toast('Error: '+(e.message||e),'err');fmVista('util');}
};

// Modal invasivo para la respuesta del admin a un check list semanal —
// mismo look&feel que el de "vehículo por recibir".
function mostrarModalRespuestaChk(r){
  if(document.getElementById('fm-modal-resp-chk'))return;
  window._recibirModalVistos.add('chk_'+r.id+'_'+(r.respuestaAdminEn||''));
  const fechaTxt = r.respuestaAdminEn ? new Date(r.respuestaAdminEn).toLocaleString('es-MX',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
  const ov=document.createElement('div');
  ov.id='fm-modal-resp-chk';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,15,30,.72);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px';
  ov.innerHTML=`
    <div style="background:#fff;border-radius:18px;max-width:340px;width:100%;padding:24px 22px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.4)">
      <div style="width:52px;height:52px;border-radius:50%;background:#EFF6FF;display:flex;align-items:center;justify-content:center;margin:0 auto 14px">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2" stroke-linecap="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg>
      </div>
      <div style="font-size:16px;font-weight:800;color:#0A0F1E;margin-bottom:6px">Respuesta del admin</div>
      <div style="font-size:12px;color:#94A3B8;margin-bottom:10px">Sobre tu check list del ECO ${r.vehiculoEco||'—'} · Semana ${r.semana||'—'} · ${fechaTxt}</div>
      <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#1E3A5F;line-height:1.5;text-align:left">${r.respuestaAdmin}</div>
      <button onclick="document.getElementById('fm-modal-resp-chk').remove()" style="width:100%;padding:12px;background:#0A1628;color:#fff;border:none;border-radius:10px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer">Entendido</button>
    </div>`;
  document.body.appendChild(ov);
}

function actualizarBadges(){
  const bt=document.getElementById('fm-badge-tareas');
  const bn=document.getElementById('fm-badge-notif');
  const pend=misTareas.filter(t=>t.estatus==='Pendiente'||t.estatus==='En proceso').length+misOpsServ.length;
  const notif=misPipelineNotif.filter(n=>!n.leido).length+(window.fmViaNumAvisos?window.fmViaNumAvisos():0);
  if(bt){bt.textContent=pend;bt.style.display=pend?'flex':'none';}
  if(bn){bn.textContent=notif;bn.style.display=notif?'flex':'none';}
}

// ── NAVEGACIÓN ──
window.fmVista=function(v){
  vistaAct=v;
  document.querySelectorAll('.fm-nav-btn').forEach(b=>b.classList.remove('on'));
  document.getElementById('fm-nb-'+v)?.classList.add('on');
  if(v==='vehiculo')renderVehiculo();
  else if(v==='solicitud')renderNuevaSol();
  else if(v==='tareas')renderTareas();
  else if(v==='notif')renderNotif();
  else if(v==='util')renderUtil();
  else if(v==='chksemanal')renderChkSemanal();
};

// ══════════════════════════════════════════════════════════
// SELECTOR DE FLOTA — solo para admin / encargado de flotilla
// ══════════════════════════════════════════════════════════
function _tarjetaVeh(v){
  const oc=(window._fmEcosOcupados||{})[String(v.eco)];
  const transf=(window._fmEcosEnTransferencia||{})[String(v.eco)];
  if(transf&&!oc){
    // Vehículo en proceso de transferencia — pendiente de recepción
    return `<div style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:11px;border:1.5px solid #FED7AA;background:#FFF7ED;margin-bottom:6px;opacity:.85">
      <div style="width:36px;height:36px;border-radius:9px;background:#FB923C;display:flex;align-items:center;justify-content:center;flex-shrink:0">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:800;color:#9A3412">${v.unidad||'—'} — En transferencia</div>
        <div style="font-size:10.5px;color:#C2410C;margin-top:1px">ECO ${v.eco} · Pendiente de recepción por ${transf.nombre}</div>
      </div>
      <div style="font-size:9px;font-weight:700;color:#EA580C;background:#FFEDD5;border-radius:6px;padding:3px 7px">Pendiente</div>
    </div>`;
  }
  if(oc){
    return `<div style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:11px;border:1.5px solid #FECACA;background:#FEF2F2;margin-bottom:6px;opacity:.85">
      <div style="width:36px;height:36px;border-radius:9px;background:#FCA5A5;display:flex;align-items:center;justify-content:center;flex-shrink:0">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B91C1C" stroke-width="2" stroke-linecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:800;color:#B91C1C">${v.unidad||'—'} — Ocupado</div>
        <div style="font-size:10.5px;color:#DC2626;margin-top:1px">ECO ${v.eco} · En uso por: ${oc.nombre}</div>
      </div>
      <div style="font-size:9px;font-weight:700;color:#EF4444;background:#FEE2E2;border-radius:6px;padding:3px 7px">En uso</div>
    </div>`;
  }
  return `<div onclick="fmSeleccionarVeh('${v.eco}')" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:11px;border:1.5px solid #E8EDF5;background:#fff;cursor:pointer;transition:.12s;margin-bottom:6px" onmouseover="this.style.borderColor='#2563EB';this.style.background='#EFF6FF'" onmouseout="this.style.borderColor='#E8EDF5';this.style.background='#fff'">
    <div style="width:36px;height:36px;border-radius:9px;background:linear-gradient(135deg,#0A1628,#1E3A5F);display:flex;align-items:center;justify-content:center;flex-shrink:0">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="1.8" stroke-linecap="round"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h11a2 2 0 012 2v6h-2"/><path d="M7 9l2-4h6l2 4"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
    </div>
    <div style="flex:1;min-width:0">
      <div style="font-size:13px;font-weight:800;color:#0A0F1E">${v.unidad||'—'}</div>
      <div style="font-size:10.5px;color:#64748B;margin-top:1px">ECO ${v.eco} · ${v.placas||'—'} · ${v.plaza||'—'}</div>
    </div>
    <div style="font-size:10px;font-weight:700;color:#94A3B8">${v.responsable||'Sin asignar'}</div>
  </div>`;
}

function _renderSelectorLista(todos){
  const lista=document.getElementById('fm-selector-lista');
  if(!lista)return;
  const autos=todos.filter(v=>v.tipo==='auto');
  const camionetas=todos.filter(v=>v.tipo==='camioneta');
  const camiones=todos.filter(v=>v.tipo==='camion');
  const grp=(label,lst)=>lst.length?`<div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:#94A3B8;padding:8px 0 4px">${label}</div>`+lst.map(_tarjetaVeh).join(''):'';
  lista.innerHTML=(grp('Autos',autos)+grp('Camionetas',camionetas)+grp('Camiones / Grúas',camiones))||'<div style="text-align:center;padding:40px;color:#94A3B8;font-size:13px">Sin vehículos en catálogo</div>';
}

function renderSelectorFlota(){
  const todos=(window._fmAllVehs?.length?window._fmAllVehs:window.CAT_FL)||[];
  setContent(`
    <div class="fm-sec-hd">
      <div>
        <div class="fm-sec-t">Seleccionar vehículo</div>
        <div class="fm-sec-s">${miPerfil?.rol==='flotilla'||miPerfil?.rol==='encargado'?'Encargado de Flotilla':'Administrador'} · ${todos.length} unidades</div>
      </div>
    </div>
    <div style="margin-bottom:12px">
      <input id="fm-selector-q" type="search" placeholder="Buscar ECO, unidad, placas, responsable..." style="width:100%;padding:11px 14px;border:1.5px solid #E2E8F0;border-radius:11px;font-size:13px;background:#fff;outline:none;box-sizing:border-box" oninput="fmFiltrarSelector(this.value)">
    </div>
    <div id="fm-selector-lista"><div style="text-align:center;padding:30px;color:#94A3B8;font-size:13px">Verificando disponibilidad…</div></div>
  `);
  db.collection(C.USUARIOS).get().then(snapU=>{
    const ocupados={};
    // Marcar ECOs que están en proceso de transferencia pendiente
    const enTransferencia={};
    snapU.docs.forEach(d=>{
      const u=d.data();
      if(u.transferenciaPendienteEco){
        enTransferencia[String(u.transferenciaPendienteEco)]={nombre:u.nombre||u.email||'otro técnico'};
      }
      // Leer ecosVinculados (array) Y ecoVinculado (campo simple) — ambos formatos
      const ecos=[
        ...(Array.isArray(u.ecosVinculados)?u.ecosVinculados.map(String):[]),
        ...(u.ecoVinculado?[String(u.ecoVinculado)]:[]),
        ...(u.ecoActual?[String(u.ecoActual)]:[]),
      ].filter((e,i,a)=>e&&a.indexOf(e)===i); // únicos
      ecos.forEach(e=>{ if(e&&u.email!==miPerfil?.email) ocupados[e]={nombre:u.nombre||u.displayName||u.email||'Otro usuario'}; });
    });
    window._fmEcosOcupados=ocupados;
    window._fmEcosEnTransferencia=enTransferencia;
    _renderSelectorLista(todos);
  }).catch(()=>{ window._fmEcosOcupados={}; window._fmEcosEnTransferencia={}; _renderSelectorLista(todos); });
}

window.fmFiltrarSelector = function(q){
  const todos=(window._fmAllVehs?.length?window._fmAllVehs:window.CAT_FL)||[];
  const qn=q.toLowerCase();
  const filtrados=q?todos.filter(v=>
    String(v.eco).includes(qn)||
    (v.unidad||'').toLowerCase().includes(qn)||
    (v.placas||'').toLowerCase().includes(qn)||
    (v.responsable||'').toLowerCase().includes(qn)||
    (v.plaza||'').toLowerCase().includes(qn)
  ):todos;
  const lista=document.getElementById('fm-selector-lista');
  if(!lista)return;
  if(!filtrados.length){lista.innerHTML='<div style="text-align:center;padding:30px;color:#94A3B8;font-size:13px">Sin resultados</div>';return;}
  lista.innerHTML=filtrados.map(_tarjetaVeh).join('');
};

window.fmSeleccionarVeh = async function(eco){
  // Verificar si está en proceso de transferencia pendiente
  const transf=(window._fmEcosEnTransferencia||{})[String(eco)];
  if(transf){toast(`ECO ${eco} tiene una transferencia pendiente de recepción`,'err');return;}
  // Verificar si está ocupado por otro usuario
  const oc=(window._fmEcosOcupados||{})[String(eco)];
  if(oc){toast(`ECO ${eco} está en uso por ${oc.nombre}`,'err');return;}
  // Buscar en Firestore primero, luego catálogo local
  try{
    const snap=await db.collection(C.VEHS).where('eco','==',String(eco)).get();
    if(!snap.empty){miVeh={id:snap.docs[0].id,...snap.docs[0].data()};}
    else{
      const found=window.CAT_FL?.find(v=>String(v.eco)===String(eco));
      miVeh=found?{id:'eco-'+found.eco,...found}:null;
    }
  }catch{
    const found=window.CAT_FL?.find(v=>String(v.eco)===String(eco));
    miVeh=found?{id:'eco-'+found.eco,...found}:null;
  }
  if(!miVeh){toast('Vehículo no encontrado','err');return;}
  guardarUltimoEco(miVeh.eco);
  // Cargar solicitudes de ese vehículo
  await cargarMisSols();
  renderVehiculo();
};

// ══════════════════════════════════════════
// VISTA 1 — MI VEHÍCULO
// ══════════════════════════════════════════
// ── Vista principal: acciones con nombre y documentos del vehículo (19-dic-2026) ──
// Antes las acciones eran 5 íconos sin texto en el encabezado y no había forma de ver los
// documentos del vehículo. Ahora son botones grandes con nombre y una explicación corta.
function fmAccionesHTML(){
  const ic=function(p){return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';};
  const A=[
    {on:"fmVista('solicitud')",t:'Reportar falla o servicio',s:'Del vehículo: falla, llantas, mantenimiento',c:'#fff',bg:'#1D2E73',i:ic('<path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>')},
    {on:"fmAbrirFlotante('material')",t:'Pedir material',s:'A Almacén, para un servicio',i:ic('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>')},
    {on:"fmAbrirFlotante('viaticos')",t:'Comprobar viáticos',s:'Sube tus tickets y facturas',i:ic('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>')},
    {on:"fmAbrirFlotante('cotizacion')",t:'Pedir cotización',s:'A Compras',i:ic('<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>')},
    {on:"fmAbrirFlotante('requisicion')",t:'Requisición de compra',s:'Algo que hay que comprar',i:ic('<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/>')}
  ];
  if(typeof window.flOsMiAlmacen==='function'&&document.getElementById('fos-app-btn'))A.splice(1,0,{on:'flOsMiAlmacen()',t:'Mi almacén',s:'Las piezas que tienes',i:ic('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>')});
  if(typeof window.flOsAbrir==='function'&&document.getElementById('fos-app-btn'))A.push({on:'flOsAbrir()',t:'Mis hojas CHH',s:'Talonarios y órdenes de servicio',i:ic('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5"/>')});
  return '<div style="font-size:14px;font-weight:800;margin:4px 0 8px">¿Qué necesitas hacer?</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">'+A.map(function(a,i){
      const prim=!!a.bg;
      return '<button type="button" onclick="'+a.on+'" style="'+(i===0?'grid-column:1/-1;flex-direction:row;justify-content:flex-start;':'flex-direction:column;align-items:flex-start;')+'display:flex;gap:10px;min-height:'+(i===0?'62':'92')+'px;padding:12px;border-radius:14px;border:'+(prim?'none':'1.5px solid #E2E8F0')+';background:'+(a.bg||'#fff')+';color:'+(a.c||'#1D2E73')+';font-family:inherit;text-align:left;cursor:pointer;align-items:'+(i===0?'center':'flex-start')+'">'+
        '<span style="display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:11px;flex-shrink:0;background:'+(prim?'rgba(255,255,255,.14)':'#EEF2FF')+'">'+a.i+'</span>'+
        '<span><span style="display:block;font-size:13.5px;font-weight:800;line-height:1.2">'+a.t+'</span><span style="display:block;font-size:11px;font-weight:600;opacity:.7;margin-top:2px;line-height:1.3">'+a.s+'</span></span></button>';
    }).join('')+'</div>';
}
const FM_DOCS_VEH=[['tarjeta','Tarjeta de circulación'],['poliza','Póliza de seguro'],['verificacion','Verificación ambiental']];
function fmDocsVehHTML(v){
  const filas=FM_DOCS_VEH.map(function(d){
    const hay=!!(v&&v['doc_'+d[0]]);
    return '<button type="button" '+(hay?'onclick="fmVerDocVeh(\''+d[0]+'\')"':'disabled')+' style="display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;margin-bottom:6px;border:1.5px solid '+(hay?'#C7D2FE':'#E2E8F0')+';border-radius:12px;background:'+(hay?'#fff':'#F8FAFC')+';font-family:inherit;text-align:left;cursor:'+(hay?'pointer':'default')+'">'+
      '<span style="color:'+(hay?'#1D2E73':'#94A3B8')+';display:flex">'+IC.doc+'</span>'+
      '<span style="flex:1;font-size:13.5px;font-weight:800;color:'+(hay?'#0A1628':'#94A3B8')+'">'+d[1]+'</span>'+
      (hay?'<span style="font-size:11.5px;font-weight:800;color:#1D2E73;background:#EEF2FF;border-radius:100px;padding:4px 10px">Ver</span>':'<span style="font-size:11px;font-weight:700;color:#94A3B8">No está cargada</span>')+'</button>';
  }).join('');
  const falta=FM_DOCS_VEH.some(function(d){return !(v&&v['doc_'+d[0]]);});
  return '<div class="fm-card"><div class="fm-card-hd"><div class="fm-card-t">Documentos del vehículo</div></div>'+filas+
    (falta?'<div style="font-size:11.5px;color:#64748B;margin-top:4px;line-height:1.4">Si te falta un documento, pídeselo a Flotilla: ellos lo suben desde el portal.</div>':'')+'</div>';
}
window.fmVerDocVeh=async function(tipo){
  const d=FM_DOCS_VEH.find(function(x){return x[0]===tipo;}); const src=miVeh&&miVeh['doc_'+tipo]; if(!d||!src)return;
  const esPDF=/^data:application\/pdf/.test(src)||/\.pdf(\?|$)/i.test(src);
  let url=src; try{if(/^data:/.test(src)){url=URL.createObjectURL(await (await fetch(src)).blob());}}catch(e){}
  const ov=document.createElement('div'); ov.className='fm-ov';
  ov.innerHTML='<div class="fm-sheet" style="max-width:640px;height:92vh;display:flex;flex-direction:column;overflow:hidden">'+
    '<div class="fm-sheet-hd"><h3>'+d[1]+' · ECO '+esc(miVeh.eco)+'</h3><button class="fm-sheet-x" title="Cerrar" aria-label="Cerrar">✕</button></div>'+
    (esPDF?'<iframe src="'+url+'" style="flex:1;border:none;width:100%"></iframe>':'<div style="flex:1;overflow:auto;padding:12px;text-align:center;background:#F1F5F9"><img src="'+url+'" style="max-width:100%;border-radius:8px"></div>')+
    '<div style="padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 10px);border-top:1px solid #E2E8F0"><a href="'+url+'" download="'+tipo+'-eco-'+esc(miVeh.eco)+(esPDF?'.pdf':'.jpg')+'" class="fm-btn primary" style="text-decoration:none">Descargar</a></div></div>';
  const cerrar=function(){ov.remove();if(url!==src){try{URL.revokeObjectURL(url);}catch(e){}}};
  ov.querySelector('.fm-sheet-x').onclick=cerrar; ov.addEventListener('click',function(e){if(e.target===ov)cerrar();});
  document.body.appendChild(ov);
};

function renderVehiculo(){
  // Rol libre sin vehículo seleccionado → mostrar selector
  if(esRolLibre()&&!miVeh){
    renderSelectorFlota();return;
  }
  // Técnico normal sin vehículo(s) vinculado(s) → mostrar vinculación
  // (puede llegar aquí después de completar una transferencia de entrega)
  if(!esRolLibre()&&(!getEcosVinculados().length||!miVeh)){
    // Cargar vehículos automáticamente si aún no están en memoria
    if(!window._fmAllVehs||window._fmAllVehs.length===0){
      renderVincular(); // muestra pantalla de espera
      fmCargarVehs();  // carga en background y vuelve a renderizar
    } else {
      renderVincular();
    }
    return;
  }
  const v=miVeh;
  const d=hD(v.pv);
  const pvOk=d===null||d>=90;
  const offline=JSON.parse(localStorage.getItem(C.OFFLINE_KEY)||'[]');
  const solsPend=misSols.filter(s=>['Solicitud','Validada','Cotización'].includes(s.estatus));
  setContent(`
    <div class="fm-sec-hd">
      <div>
        <div class="fm-sec-t">${esRolLibre()?'Vehículo seleccionado':'Mi vehículo'}</div>
        <div class="fm-sec-s">ECO ${v.eco} · ${new Date().toLocaleDateString('es-MX',{weekday:'short',day:'numeric',month:'short'})}</div>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        ${esRolLibre()?`<button onclick="adminCambiarVehiculo()" style="padding:7px 11px;border:1.5px solid #CBD5E1;border-radius:9px;background:#F1F5F9;color:#475569;font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>Cambiar</button>`:''}
        ${!esRolLibre()&&getEcosVinculados().length>1?`<button onclick="fmCambiarUnidad()" style="padding:7px 11px;border:1.5px solid #CBD5E1;border-radius:9px;background:#F1F5F9;color:#475569;font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>Mis unidades</button>`:''}
      </div>
    </div>

    ${semChkBanner()}

    ${miVehEstado&&miVehEstado.estado==='en_taller'&&String(miVehEstado.eco)===String(v.eco)?`<div style="background:#FEF9C3;border:1.5px solid #FACC15;border-radius:12px;padding:12px 14px;margin-bottom:12px">
      <div style="font-size:13px;font-weight:900;color:#854D0E">Vehículo en taller</div>
      <div style="font-size:12px;color:#854D0E;margin-top:2px">Desde ${hF(miVehEstado.desde)}${(()=>{const s=(misSols||[]).find(x=>x.id===miVehEstado.solicitud_id);return s?` · ${esc(s.folio||'')} ${esc(s.tipo||'')}`:'';})()}. Vuelve a quedar activo al cerrarse la solicitud.</div>
    </div>`:''}

    ${_fmAvisoInstalarHTML()}
    ${(()=>{
      if(!offline.length)return '';
      const masVieja=offline.reduce((m,d)=>{const t=Date.parse(d.creadoEn||'')||d._offlineId||Date.now();return Math.min(m,t);},Date.now());
      const horas=(Date.now()-masVieja)/36e5;
      if(horas<2)return '';
      const conErr=offline.find(d=>d._error);
      const txtH=horas>=48?Math.floor(horas/24)+' días':Math.floor(horas)+' h';
      return `<div style="background:#FEE2E2;border:2px solid #EF4444;border-radius:12px;padding:12px 14px;margin-bottom:10px">
        <div style="font-size:13px;font-weight:900;color:#991B1B">⚠ Tienes una solicitud sin enviar desde hace ${txtH}</div>
        <div style="font-size:11.5px;color:#991B1B;margin-top:3px;line-height:1.4">Conéctate a una red con buena señal y toca <b>Sincronizar</b>. Si sigue fallando, avisa a Flotilla. No la borres.</div>
        ${conErr?`<div style="font-size:11px;color:#7F1D1D;margin-top:6px;background:#FEF2F2;border-radius:6px;padding:6px 8px"><b>Motivo:</b> ${esc(conErr._error)}</div>`:''}
      </div>`;
    })()}
    ${offline.length?`<div style="background:#FEF3C7;border:1px solid #FDE68A;border-radius:10px;padding:10px 12px;margin-bottom:12px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#B45309">${IC.wifi} ${offline.length} solicitud(es) sin sincronizar</div>
        <div style="display:flex;gap:6px">
          <button onclick="fmSyncOffline()" style="padding:5px 10px;background:#B45309;color:#fff;border:none;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer">Sincronizar</button>
          <button onclick="fmVerOffline()" style="padding:5px 10px;background:rgba(180,83,9,.15);color:#B45309;border:1px solid #FDE68A;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer">Ver / Borrar</button>
        </div>
      </div>
    </div>`:''}

    <!-- ACCIONES primero: lo que más se usa, con botones grandes y con nombre (19-dic-2026) -->
    ${fmAccionesHTML()}

    <!-- CARD VEHÍCULO -->
    <div class="fm-card" style="background:linear-gradient(135deg,#0A1628,#1E3A5F);color:#fff;border:none">
      <div style="display:flex;align-items:flex-start;justify-content:space-between">
        <div>
          <div class="fm-veh-eco">${v.eco}</div>
          <div class="fm-veh-name" style="color:#fff">${v.unidad||'—'}</div>
          <div class="fm-veh-sub" style="color:rgba(255,255,255,.55)">${v.placas||'—'} · ${v.año||'—'}</div>
        </div>
        <div style="background:rgba(255,255,255,.1);border-radius:10px;padding:8px 12px;text-align:center">
          <div style="display:flex;justify-content:center;align-items:center;height:32px">${IC.car}</div>
          <div style="font-size:9px;font-weight:700;color:rgba(255,255,255,.5);margin-top:2px;text-transform:uppercase">${v.tipo||'—'}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px">
        ${[['Plaza',v.plaza||'—'],['Color',v.color||'—'],['KM',`${v.km||0}`]].map(([l,val])=>`
        <div style="background:rgba(255,255,255,.08);border-radius:8px;padding:8px 10px">
          <div style="font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:rgba(255,255,255,.4);margin-bottom:2px">${l}</div>
          <div style="font-size:12.5px;font-weight:700;color:#fff">${val}</div>
        </div>`).join('')}
      </div>
    </div>

    <!-- ALERTAS -->
    ${!pvOk?`<div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:12px;padding:12px 14px;margin-bottom:12px;display:flex;align-items:center;gap:10px">
      <div style="color:#B91C1C;flex-shrink:0">${IC.alert}</div>
      <div><div style="font-size:13px;font-weight:700;color:#B91C1C">Póliza de seguro ${d<0?'VENCIDA':'próxima a vencer'}</div>
      <div style="font-size:11.5px;color:#991B1B;margin-top:2px">${hF(v.pv)}${d!==null?` · ${d<0?Math.abs(d)+' días vencida':d+' días restantes'}`:''}</div></div>
    </div>`:''  }

    <!-- DOCUMENTOS DEL VEHÍCULO (los sube Flotilla en el portal) -->
    ${fmDocsVehHTML(v)}

    <!-- DATOS TÉCNICOS -->
    <div class="fm-card">
      <div class="fm-card-hd"><div class="fm-card-t">Datos del vehículo</div></div>
      <div class="fm-data-grid">
        <div class="fm-data-item"><dt>Serie / VIN</dt><dd class="mono" style="font-size:10px">${v.serie||'—'}</dd></div>
        <div class="fm-data-item"><dt>No. de póliza de seguro</dt><dd class="mono" style="font-size:10px">${v.pol||'—'}</dd></div>
        <div class="fm-data-item"><dt>Vence la póliza</dt><dd class="${pvOk?'green':'red'}">${hF(v.pv)}</dd></div>
        <div class="fm-data-item"><dt>Rendimiento</dt><dd>${v.rend||'—'}</dd></div>
        <div class="fm-data-item"><dt>Estatus</dt><dd class="${v.status==='activo'?'green':v.status==='taller'?'amber':'red'}">${v.status||'activo'}</dd></div>
        ${v.nip?`<div class="fm-data-item"><dt>NIP</dt><dd>${v.nip}</dd></div>`:'<div></div>'}
      </div>
    </div>

    <!-- MIS SOLICITUDES RECIENTES -->
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <div style="font-size:14px;font-weight:800">Mis solicitudes</div>
      ${solsPend.length?`<span style="font-size:10px;font-weight:700;background:#EDE9FE;color:#6D28D9;padding:3px 9px;border-radius:100px">${solsPend.length} activa(s)</span>`:''}
    </div>
    ${misSols.length?misSols.slice(0,5).map(s=>`
      <div class="fm-sol-card" onclick="fmVerSol('${s.id}')">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
          <div class="fm-sol-tipo">${s.tipo||'—'}</div>
          ${badge(s.estatus)}
        </div>
        <div class="fm-sol-meta">${hF(s.creadoEn)} · ${s.prioridad||'Normal'}</div>
      </div>`).join('')
    :`<div class="fm-empty" style="padding:20px"><div class="fm-empty-ico">${IC.doc}</div><p style="font-size:13px;color:#94A3B8">Sin solicitudes registradas</p></div>`}
    <div style="height:20px"></div>
  `);
}

// MODAL — CAMBIAR UNIDAD (técnicos con varios vehículos/maquinaria asignados)
window.fmCambiarUnidad=async function(){
  const ecos=getEcosVinculados();
  if(ecos.length<2)return;
  const ov=document.createElement('div');
  ov.className='fm-ov';
  ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML=`
    <div style="background:#fff;border-radius:20px 20px 0 0;width:100%;max-width:520px;padding:24px 20px 32px;box-shadow:0 -4px 30px rgba(0,0,0,.15)">
      <div style="width:40px;height:4px;background:#E2E8F0;border-radius:4px;margin:0 auto 20px"></div>
      <div style="font-size:16px;font-weight:800;color:#0A1628;margin-bottom:4px">Mis unidades</div>
      <div style="font-size:12px;color:#64748B;margin-bottom:18px">Selecciona el vehículo o maquinaria que usarás ahora</div>
      <div id="fm-cu-lista" style="display:flex;flex-direction:column;gap:8px">
        <div style="text-align:center;padding:20px;color:#94A3B8;font-size:12px">Cargando…</div>
      </div>
      <button class="fm-btn ghost" style="margin-top:14px" onclick="this.closest('.fm-ov').remove()">Cancelar</button>
    </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click',e=>{if(e.target===ov)ov.remove();});

  const lista=document.getElementById('fm-cu-lista');
  const vehs=await Promise.all(ecos.map(eco=>cargarVehiculoPorEco(eco)));
  // ECOs con transferencia pendiente — no se pueden reusar hasta que el receptor confirme
  const ecoPendiente=String(miPerfil?.transferenciaPendienteEco||'');
  lista.innerHTML=vehs.map((v,i)=>{
    if(!v)return'';
    const activo=String(v.eco)===String(miVeh?.eco);
    const pendiente=ecoPendiente&&String(v.eco)===ecoPendiente;
    if(pendiente){
      return`<div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:11px;border:1.5px solid #FED7AA;background:#FFF7ED;opacity:.8">
        <div style="width:36px;height:36px;border-radius:9px;background:#FB923C;display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:800;color:#9A3412">${v.unidad||'—'} — En transferencia</div>
          <div style="font-size:10.5px;color:#C2410C;margin-top:1px">ECO ${v.eco} · Para: ${miPerfil?.transferenciaPendienteReceptor||'—'} · Código ${miPerfil?.transferenciaPendiente||'—'}</div>
        </div>
        <span style="font-size:9px;font-weight:700;color:#EA580C;background:#FFEDD5;border-radius:6px;padding:3px 7px;white-space:nowrap">Pendiente</span>
      </div>`;
    }
    return`<div onclick="fmUsarUnidad('${v.eco}')" style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:11px;border:1.5px solid ${activo?'#2563EB':'#E8EDF5'};background:${activo?'#EFF6FF':'#fff'};cursor:pointer">
      <div style="width:36px;height:36px;border-radius:9px;background:linear-gradient(135deg,#0A1628,#1E3A5F);display:flex;align-items:center;justify-content:center;flex-shrink:0">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="1.8" stroke-linecap="round"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h11a2 2 0 012 2v6h-2"/><path d="M7 9l2-4h6l2 4"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:800;color:#0A0F1E">${v.unidad||'—'}</div>
        <div style="font-size:10.5px;color:#64748B;margin-top:1px">ECO ${v.eco} · ${v.placas||'—'} · ${v.plaza||'—'}</div>
      </div>
      ${activo?`<span style="font-size:10px;font-weight:800;color:#2563EB">En uso</span>`:''}
    </div>`;
  }).join('')||'<div style="text-align:center;padding:20px;color:#94A3B8;font-size:12px">No se encontraron tus unidades asignadas</div>';
};

window.fmUsarUnidad=async function(eco){
  // Bloquear si el ECO tiene una transferencia pendiente de confirmación
  if(miPerfil?.transferenciaPendienteEco&&String(eco)===String(miPerfil.transferenciaPendienteEco)){
    toast(`ECO ${eco} tiene una transferencia pendiente para ${miPerfil?.transferenciaPendienteReceptor||'el destinatario'} (código ${miPerfil?.transferenciaPendiente||'—'}) — espera a que confirme con su firma`,'err');
    return;
  }
  const v=await cargarVehiculoPorEco(eco);
  if(!v){toast('Vehículo no encontrado','err');return;}
  if(!esRolLibre()&&!_vehiculoAsignadoA(v,window.auth?.currentUser)){
    toast(`ECO ${eco} ya no está asignado a ti. Pide a un administrador que lo verifique.`,'err');
    return;
  }
  miVeh=v;
  guardarUltimoEco(eco);
  await cargarMisSols();
  document.querySelector('.fm-ov')?.remove();
  toast(`Usando ECO ${eco} · ${v.unidad||''}`,'ok');
  renderVehiculo();
};

// MODAL CAMBIO DE VEHÍCULO (solo admins)
// Lista COMPLETA de vehículos desde la base (no del catálogo fijo CAT_FL, que
// solo llega al ECO 96). Si el listener aún no trae datos, se consulta directo.
async function _fmVehsCompletos(){
  if(!window._fmAllVehs?.length){
    try{
      const timeout=new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),12000));
      const snap=await Promise.race([db.collection(C.VEHS).get(),timeout]);
      if(!snap.empty)window._fmAllVehs=snap.docs.map(d=>({id:d.id,...d.data()}));
    }catch(e){console.warn('[MOVIL vehs completos]',e);}
  }
  const base=window._fmAllVehs?.length?window._fmAllVehs:(window.CAT_FL||[]);
  // Quitar bajas y ECOs duplicados (se queda el primero activo)
  const porEco=new Map();
  base.forEach(v=>{
    const eco=String(v?.eco||'').trim();
    if(!eco||eco==='ninguno'||v.status==='baja')return;
    if(!porEco.has(eco))porEco.set(eco,v);
  });
  return [...porEco.values()].sort((a,b)=>{
    const na=parseFloat(a.eco),nb=parseFloat(b.eco);
    if(isNaN(na)||isNaN(nb))return String(a.eco).localeCompare(String(b.eco),'es',{numeric:true});
    return na-nb;
  });
}

window.adminCambiarVehiculo=async function(){
  if(!esRolLibre())return;
  if(!window._fmAllVehs?.length)toast('Cargando vehículos…','info');
  const todos=await _fmVehsCompletos();
  const opciones=todos
    .map(v=>`<option value="${v.eco}" ${String(v.eco)===String(miVeh?.eco)?'selected':''}>${v.eco} · ${v.unidad} (${v.plaza})</option>`)
    .join('');

  // Overlay
  const ov=document.createElement('div');
  ov.className='fm-ov';
  ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML=`
    <div style="background:#fff;border-radius:20px 20px 0 0;width:100%;max-width:520px;padding:24px 20px 32px;box-shadow:0 -4px 30px rgba(0,0,0,.15)">
      <div style="width:40px;height:4px;background:#E2E8F0;border-radius:4px;margin:0 auto 20px"></div>
      <div style="font-size:16px;font-weight:800;color:#0A1628;margin-bottom:4px">Cambiar vehículo</div>
      <div style="font-size:12px;color:#64748B;margin-bottom:18px">Solo afecta tu sesión actual o tu vínculo permanente</div>

      <label style="font-size:11px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.4px;display:block;margin-bottom:6px">Vehículo</label>
      <select id="adm-veh-sel" style="width:100%;padding:11px 14px;border:1.5px solid #CBD5E1;border-radius:10px;font-size:13px;font-weight:600;color:#0A1628;background:#F8FAFC;margin-bottom:18px;-webkit-appearance:none;appearance:none">
        <option value="">-- Selecciona un vehículo --</option>
        ${opciones}
      </select>

      <label style="font-size:11px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.4px;display:block;margin-bottom:10px">Tipo de cambio</label>
      <div style="display:flex;gap:10px;margin-bottom:22px">
        <label id="adm-opt-temp" style="flex:1;border:2px solid #3B82F6;border-radius:12px;padding:12px 14px;cursor:pointer;background:#EFF6FF;display:flex;align-items:flex-start;gap:10px">
          <input type="radio" name="adm-tipo" value="temporal" checked style="margin-top:2px;accent-color:#3B82F6">
          <div>
            <div style="font-size:13px;font-weight:700;color:#1E40AF">Temporal</div>
            <div style="font-size:11px;color:#3B82F6;margin-top:2px">Solo esta sesión · Tu ECO vinculado no cambia</div>
          </div>
        </label>
        <label id="adm-opt-perm" style="flex:1;border:2px solid #E2E8F0;border-radius:12px;padding:12px 14px;cursor:pointer;background:#F8FAFC;display:flex;align-items:flex-start;gap:10px">
          <input type="radio" name="adm-tipo" value="permanente" style="margin-top:2px;accent-color:#0A1628">
          <div>
            <div style="font-size:13px;font-weight:700;color:#0A1628">Permanente</div>
            <div style="font-size:11px;color:#64748B;margin-top:2px">Actualiza tu ecoVinculado en Firestore</div>
          </div>
        </label>
      </div>

      <div style="display:flex;gap:10px">
        <button onclick="this.closest('.fm-ov').remove()" style="flex:1;padding:13px;border:1.5px solid #E2E8F0;border-radius:12px;background:#fff;font-size:13px;font-weight:700;color:#64748B;cursor:pointer">Cancelar</button>
        <button id="adm-btn-confirmar" onclick="adminConfirmarCambioVeh(this)" style="flex:2;padding:13px;border:none;border-radius:12px;background:#0A1628;color:#fff;font-size:13px;font-weight:800;cursor:pointer">Confirmar cambio</button>
      </div>
    </div>`;

  // Estilo visual de los radio buttons al hacer click
  ov.querySelectorAll('input[name="adm-tipo"]').forEach(r=>{
    r.addEventListener('change',()=>{
      ov.querySelector('#adm-opt-temp').style.cssText=ov.querySelector('#adm-opt-temp').style.cssText.replace(/border:[^;]+/,'border:2px solid #E2E8F0').replace(/background:[^;]+/,'background:#F8FAFC');
      ov.querySelector('#adm-opt-perm').style.cssText=ov.querySelector('#adm-opt-perm').style.cssText.replace(/border:[^;]+/,'border:2px solid #E2E8F0').replace(/background:[^;]+/,'background:#F8FAFC');
      const activo=ov.querySelector('input[name="adm-tipo"]:checked').value==='temporal'?'#adm-opt-temp':'#adm-opt-perm';
      const el=ov.querySelector(activo);
      el.style.border='2px solid #3B82F6';el.style.background='#EFF6FF';
    });
  });

  document.body.appendChild(ov);
};

window.adminConfirmarCambioVeh=async function(btn){
  const sel=document.getElementById('adm-veh-sel');
  const eco=sel?.value;
  if(!eco){toast('Selecciona un vehículo','err');return;}
  const tipo=document.querySelector('input[name="adm-tipo"]:checked')?.value||'temporal';
  btn.disabled=true;btn.textContent='Cambiando…';
  try{
    // Buscar el vehículo en Firestore o catálogo
    let veh=null;
    try{
      const snap=await db.collection(C.VEHS).where('eco','==',String(eco)).get();
      if(!snap.empty)veh={id:snap.docs[0].id,...snap.docs[0].data()};
    }catch(_){}
    if(!veh){
      const found=window.CAT_FL?.find(v=>String(v.eco)===String(eco));
      if(found)veh={id:'eco-'+found.eco,...found};
    }
    if(!veh){toast('Vehículo no encontrado','err');btn.disabled=false;btn.textContent='Confirmar cambio';return;}

    // Aplicar cambio
    miVeh=veh;
    guardarUltimoEco(eco);
    if(tipo==='permanente'){
      const snap=await db.collection(C.USUARIOS).where('email','==',miPerfil.email).get();
      if(!snap.empty){
        await snap.docs[0].ref.update({ecoVinculado:String(eco),ecosVinculados:[String(eco)],vinculadoEn:new Date().toISOString()});
      }
      flRegistrarVinculacion(eco,miPerfil.email,miPerfil.nombre||miPerfil.email);
      flSincronizarResponsable(eco,miPerfil.nombre||miPerfil.email);
      if(miPerfil){miPerfil.ecoVinculado=String(eco);miPerfil.ecosVinculados=[String(eco)];}
      toast(`ECO ${eco} vinculado permanentemente`,'ok');
    } else {
      toast(`ECO ${eco} seleccionado (sesión actual)`,'ok');
    }
    document.querySelector('.fm-ov')?.remove();
    renderVehiculo();
  }catch(e){
    toast('Error: '+e.message,'err');
    btn.disabled=false;btn.textContent='Confirmar cambio';
  }
};

// PANTALLA DE VINCULACIÓN
function renderVincular(){
  const allVehs=window._fmAllVehs||[];
  // Intentar pre-seleccionar vehículo por nombre del responsable
  const nombreUsuario=(miPerfil?.nombre||'').toUpperCase().trim();
  const emailUsuario=(miPerfil?.email||'').toLowerCase().trim();
  const sugerido=allVehs.find(v=>{
    const resp=(v.responsable||'').toUpperCase().trim();
    if(!resp||resp==='—')return false;
    // Comparar por nombre completo o parcial
    const partes=nombreUsuario.split(' ');
    return resp===nombreUsuario||
           partes.some(p=>p.length>3&&resp.includes(p))||
           resp.includes(emailUsuario.split('@')[0].toUpperCase());
  });
  setContent(`
    <div style="padding-top:20px">
      <div class="fm-vincular">
        <div class="fm-empty-ico" style="color:#1E3A5F">${IC.link}</div>
        <h2>Vincular mi vehículo</h2>
        <p>Selecciona el vehículo que tienes asignado. Esto se guarda en tu perfil y no podrá cambiarse sin autorización.</p>
        ${allVehs.length?`
        <div class="fm-fld">
          <label>Selecciona tu vehículo</label>
          ${sugerido?`<div style="background:#EFF6FF;border:1.5px solid #3B82F6;border-radius:10px;padding:10px 12px;margin-bottom:10px;display:flex;align-items:center;gap:10px">
            <div style="flex:1"><div style="font-size:12px;color:#1E40AF;font-weight:700">Vehículo sugerido por asignación</div><div style="font-size:14px;font-weight:800;color:#1E3A5F">ECO ${sugerido.eco} · ${sugerido.unidad}</div><div style="font-size:11px;color:#64748B">${sugerido.placas} · ${sugerido.plaza}</div></div></div>`:''}
          <div class="fm-select-wrap">
            <select id="fm-sel-veh">
              <option value="">— Selecciona —</option>
              ${allVehs.filter(v=>v.status!=='baja').map(v=>`<option value="${v.eco}" ${sugerido&&v.eco===sugerido.eco?'selected':''}>ECO ${v.eco} · ${v.unidad} · ${v.placas}</option>`).join('')}
            </select>
          </div>
        </div>
        <button class="fm-btn primary" onclick="fmVincular()">Vincular este vehículo</button>`:`
        <div style="text-align:center;padding:20px 0">
          <div style="font-size:13px;color:#64748B;margin-bottom:16px">Cargando lista de vehículos...</div>
          <div style="width:36px;height:36px;border:3px solid #E2E8F0;border-top-color:#3B82F6;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto"></div>
        </div>`}
      </div>
    </div>
  `);
}

window.fmCargarVehs=async function(){
  toast('Cargando vehículos…','info');
  dbg('Iniciando carga de vehículos…','info');
  dbg('db disponible: '+(!!window.db),'info');
  dbg('auth.currentUser: '+(window.auth?.currentUser?.email||'NO HAY SESIÓN'),'info');
  try{
    dbg('Intentando db.collection(flotilla_vehiculos).get()…','info');
    // Timeout de 8 segundos
    const timeout=new Promise((_,rej)=>setTimeout(()=>rej(new Error('TIMEOUT 5s — usando catálogo local')),5000));
    const query=db.collection('flotilla_vehiculos').get();
    const snap=await Promise.race([query,timeout]);
    dbg('Snap recibido. Docs: '+snap.size,'ok');
    if(!snap.empty){
      window._fmAllVehs=snap.docs.map(d=>({id:d.id,...d.data()}));
      dbg('Vehículos de Firestore: '+window._fmAllVehs.length,'ok');
    } else {
      dbg('Firestore vacío — usando catálogo local ('+CAT_FL.length+' unidades)','warn');
      window._fmAllVehs=CAT_FL.map(v=>({id:'eco-'+v.eco,...v}));
    }
  }catch(e){
    dbg('ERROR Firestore: '+e.code+' — '+e.message,'err');
    dbg('Usando catálogo local fallback ('+CAT_FL.length+' unidades)','warn');
    window._fmAllVehs=CAT_FL.map(v=>({id:'eco-'+v.eco,...v}));
  }
  if(!window._fmAllVehs||window._fmAllVehs.length===0){
    dbg('Lista vacía después de todo','err');
    toast('No se encontraron vehículos','err');
    return;
  }
  dbg('Total vehículos disponibles: '+window._fmAllVehs.length,'ok');
  toast(window._fmAllVehs.length+' vehículos disponibles','ok');
  renderVincular();
};

// ── HISTORIAL DE USO: registra quién vinculó/desvinculó cada ECO y cuándo ──
// (colección flotilla_usos — no confundir con ecoVinculado, que solo guarda el estado actual)
// ── UN ECO = UNA PERSONA (nov-2026) ──
// Cuando alguien se vincula un ECO (vínculo normal, primer ingreso o transferencia),
// se le quita ese ECO a cualquier otro usuario de la app que todavía lo tuviera,
// se cierran sus registros de uso abiertos de ese ECO y el responsable del
// vehículo queda en el nuevo dueño. Así el portal y la app dicen lo mismo.
async function flLiberarEcoDeOtros(eco,emailDueno,nombreDueno){
  const ecoStr=String(eco||'').trim();
  const dueno=String(emailDueno||'').toLowerCase().trim();
  if(!ecoStr||!dueno)return;
  const ahora=new Date().toISOString();
  const motivo='Reasignado a '+(nombreDueno||emailDueno)+' (se vinculó el ECO '+ecoStr+')';
  const ops=[];
  try{
    const snapU=await db.collection(C.USUARIOS).get();
    snapU.forEach(d=>{
      const u=d.data()||{};
      if(String(u.email||'').toLowerCase().trim()===dueno)return;
      const arr=Array.isArray(u.ecosVinculados)?u.ecosVinculados.map(String):[];
      const simple=String(u.ecoVinculado||'')===ecoStr;
      if(!simple&&!arr.includes(ecoStr))return;
      const nuevos=arr.filter(e=>e!==ecoStr);
      ops.push(d.ref.update({
        ecoVinculado:simple?(nuevos[0]||null):(u.ecoVinculado||null),
        ecosVinculados:nuevos,
        desvinculadoEn:ahora,desvinculadoPor:dueno,motivoDesvinculacion:motivo,
      }).catch(e=>console.warn('[FL] liberar ECO de otro usuario',e)));
    });
  }catch(e){console.warn('[FL] liberar ECO: leer usuarios',e);}
  try{
    const abiertas=await db.collection(C.USOS).where('eco','==',ecoStr).where('activo','==',true).get();
    abiertas.forEach(d=>{
      const x=d.data()||{};
      if(String(x.email||'').toLowerCase().trim()===dueno)return;
      ops.push(d.ref.update({desvinculadoEn:ahora,activo:false,motivo:motivo}).catch(()=>{}));
    });
  }catch(e){console.warn('[FL] liberar ECO: usos abiertos',e);}
  try{
    const sv=await db.collection(C.VEHS).where('eco','==',ecoStr).get();
    sv.forEach(d=>{
      const v=d.data()||{};
      if(String(v.responsable||'').toLowerCase().trim()===dueno)return;
      ops.push(d.ref.update({responsable:emailDueno,actualizadoEn:ahora,actualizadoPor:emailDueno}).catch(()=>{}));
    });
  }catch(e){console.warn('[FL] liberar ECO: vehículo',e);}
  await Promise.all(ops);
}

async function flRegistrarVinculacion(eco,email,nombre){
  try{
    // Primero se le quita este ECO a cualquier otra persona
    await flLiberarEcoDeOtros(eco,email,nombre);
    // Por seguridad, cierra cualquier registro abierto previo de este mismo usuario
    const abiertas=await db.collection(C.USOS).where('email','==',email).where('activo','==',true).get();
    const ahora=new Date().toISOString();
    const ops=[];
    abiertas.forEach(d=>ops.push(d.ref.update({desvinculadoEn:ahora,activo:false,motivo:'Nueva vinculación'})));
    ops.push(db.collection(C.USOS).add({eco:String(eco),email,nombre:nombre||email,vinculadoEn:ahora,desvinculadoEn:null,activo:true}));
    await Promise.all(ops);
  }catch(e){console.error('[FL uso] registrar vinculación',e);}
}
async function flRegistrarDesvinculacion(email,motivo){
  try{
    const abiertas=await db.collection(C.USOS).where('email','==',email).where('activo','==',true).get();
    const ahora=new Date().toISOString();
    await Promise.all(abiertas.docs.map(d=>d.ref.update({desvinculadoEn:ahora,activo:false,motivo:motivo||'Desvinculado'})));
  }catch(e){console.error('[FL uso] registrar desvinculación',e);}
}

// ── Mantiene 'Responsable Asignado' del vehículo sincronizado con quién está vinculado de verdad ──
// Al vincularse: responsable = nombre de quien se vinculó.
// Al desvincularse: responsable queda vacío ('—') hasta que alguien lo reasigne a mano.
async function flSincronizarResponsable(eco,nombreOVacio){
  if(!eco)return;
  try{
    const snap=await db.collection(C.VEHS).where('eco','==',String(eco)).get();
    if(snap.empty)return;
    await Promise.all(snap.docs.map(d=>d.ref.update({responsable:nombreOVacio||'—'})));
  }catch(e){console.error('[FL] sincronizar responsable',e);}
}

// ── BLOQUEO: nadie puede usar un vehículo a menos que le haya sido asignado
// (desde la plataforma en Configuración, o mediante una transferencia
// completada) — ANTES cualquier técnico podía autoasignarse cualquier
// vehículo del catálogo con solo elegirlo de la lista, sin validación
// alguna. No aplica a rol libre (admin/flotilla/encargado): ellos sí
// necesitan poder moverse libremente por toda la flota.
// Remolques, dolly, compresores y plantas remolcables no llevan combustible propio:
// no se pide ni se guarda nivel de gasolina (2-nov-2026).
function fmSinCombustible(v){
  if(!v)return false;
  return /REMOLQUE|SEMIRREMOLQUE|DOLLY|REMOLCABLE|PLANTA DE LUZ|PLANTA DE ENERGIA|PATIN HIDRAULICO/i.test(String(v.unidad||''))||v.tipo==='remolque';
}
function _normNombre(s){
  return (s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
}
function _vehiculoAsignadoA(v,user){
  if(!v)return false;
  const email=_normNombre(user?.email);
  const nombre=_normNombre(user?.displayName||miPerfil?.nombre);
  const resp=_normNombre(v.responsable);
  if(!resp||resp==='—')return false;
  if(email&&resp===email)return true;
  if(!nombre)return false;
  // Coincidencia por tokens — permite "Sergio Carmona" == "Carmona Lagunas Sergio"
  // (nombres capturados en distinto orden entre el Excel original y el login).
  const tokensNombre=nombre.split(/\s+/).filter(Boolean);
  const tokensResp=resp.split(/\s+/).filter(Boolean);
  if(!tokensNombre.length||!tokensResp.length)return false;
  return tokensNombre.every(t=>tokensResp.includes(t))||tokensResp.every(t=>tokensNombre.includes(t));
}

window.fmVincular=async function(){
  const eco=document.getElementById('fm-sel-veh')?.value;
  if(!eco){toast('Selecciona un vehículo','err');return;}
  const user=window.auth?.currentUser;
  if(!user){toast('No hay sesión activa','err');return;}
  if(!esRolLibre()){
    try{
      const snapV=await db.collection(C.VEHS).where('eco','==',String(eco)).get();
      const v=snapV.empty?window.CAT_FL?.find(x=>String(x.eco)===String(eco)):{id:snapV.docs[0].id,...snapV.docs[0].data()};
      if(!_vehiculoAsignadoA(v,user)){
        toast(`ECO ${eco} no te ha sido asignado. Pide a un administrador que te lo asigne desde la plataforma o mediante una transferencia.`,'err');
        return;
      }
    }catch(e){console.warn('[FL] validar asignación',e);toast('No se pudo validar la asignación, intenta de nuevo','err');return;}
  }
  try{
    const snap=await db.collection(C.USUARIOS).where('email','==',user.email).get();
    const datos={email:user.email,nombre:user.displayName||user.email,ecoVinculado:String(eco),ecosVinculados:[String(eco)],vinculadoEn:new Date().toISOString()};
    if(snap.empty){await db.collection(C.USUARIOS).add(datos);}
    else{await db.collection(C.USUARIOS).doc(snap.docs[0].id).update({ecoVinculado:String(eco),ecosVinculados:[String(eco)],vinculadoEn:new Date().toISOString()});}
    flRegistrarVinculacion(eco,user.email,user.displayName||user.email);
    flSincronizarResponsable(eco,user.displayName||user.email);
    flReportarUbicacion(eco);
    miPerfil={...miPerfil,...datos};
    guardarUltimoEco(eco);
    await cargarMiVeh();
    await cargarMisSols();
    toast(`ECO ${eco} vinculado correctamente`,'ok');
    // Esperar un momento y navegar al vehículo
    setTimeout(()=>fmVista('vehiculo'), 800);
  }catch(e){toast('Error al vincular: '+e.message,'err');}
};

// ══════════════════════════════════════════
// VISTA 2 — NUEVA SOLICITUD
// ══════════════════════════════════════════
function renderNuevaSol(){
  if(!miVeh){
    setContent(`<div style="padding-top:20px"><div class="fm-vincular"><div class="fm-empty-ico" style="color:#1E3A5F">${IC.car}</div><h2>Sin vehículo vinculado</h2><p>Primero vincula tu vehículo asignado.</p><button class="fm-btn primary" onclick="fmVista('vehiculo')">Ir a Mi Vehículo</button></div></div>`);
    return;
  }
  // Reset estado — la solicitud ya no lleva check list: solo las 4 fotos
  // principales y, si el técnico quiere, fotos y videos de un detalle o daño.
  // chk/chkFotos se dejan vacíos solo por compatibilidad con código compartido.
  solState={solId:_fmNuevoId(),tipo:'',tipoSel:'',tipoC:'',prior:'Normal',desc:'',km:'',gasolina:50,chk:{},chkFotos:{},evFotos:[],videos:[]};
  const _solDraft=_draftLoad(_DRAFT.SOL);
  if(_solDraft&&(_solDraft.desc||_solDraft.km||_solDraft.tipoSel)){
    setTimeout(()=>_draftBanner('sol',
      ()=>{
        solState.desc=_solDraft.desc||'';
        solState.km=_solDraft.km||'';
        solState.tipoSel=_solDraft.tipoSel||'';
        solState.tipoC=_solDraft.tipoC||'';
        solState.prior=_solDraft.prior||'Normal';
        solState.gasolina=_solDraft.gasolina!=null?_solDraft.gasolina:50;
        const tipoSel=document.getElementById('fm-tipo');
        if(tipoSel&&solState.tipoSel){tipoSel.value=solState.tipoSel;const tc=document.getElementById('fm-tipo-c');if(tc){tc.style.display=solState.tipoSel==='__c'?'block':'none';tc.value=solState.tipoC;}}
        const descInput=document.getElementById('fm-desc');
        if(descInput)descInput.value=solState.desc;
        const kmInput=document.getElementById('fm-km');
        if(kmInput)kmInput.value=solState.km;
        const gasRange=document.getElementById('fm-gas');
        if(gasRange)gasRange.value=solState.gasolina;
        const gasWrap=document.getElementById('fm-gauge-wrap');
        if(gasWrap)gasWrap.innerHTML=renderGaugeSVG(solState.gasolina)+'<div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div>';
        const pb=document.getElementById('fm-prior-'+solState.prior);
        if(pb)window.fmSetPrior(pb,solState.prior);
        window._fmActualizarHint?.();
        toast('Borrador restaurado','ok');
      },
      ()=>{ _draftClear(_DRAFT.SOL); }
    ),400);
  }
  const icoCam='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  const icoVid='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3z"/></svg>';
  setContent(`
    <div class="fm-sec-hd">
      <div>
        <div class="fm-sec-t">Nueva solicitud</div>
        <div class="fm-sec-s">ECO ${miVeh.eco} · ${miVeh.unidad}</div>
      </div>
    </div>

    <!-- TIPO DE SOLICITUD -->
    <div class="fm-fld">
      <label>Tipo de solicitud</label>
      <div class="fm-select-wrap">
        <select id="fm-tipo" onchange="document.getElementById('fm-tipo-c').style.display=this.value==='__c'?'block':'none';window._fmGuardarCamposSol?.()">
          <option value="">— Selecciona —</option>
          ${TIPOS_SOL.map(t=>`<option>${t}</option>`).join('')}
          <option value="__c">Personalizado…</option>
        </select>
      </div>
      <input type="text" id="fm-tipo-c" placeholder="Describe el tipo…" style="display:none;margin-top:8px;padding:12px 14px;border:1.5px solid #E2E8F0;border-radius:10px;font-family:inherit;font-size:14px;width:100%;outline:none">
    </div>

    <!-- PRIORIDAD -->
    <div class="fm-fld">
      <label>Prioridad</label>
      <div style="display:flex;gap:8px">
        ${['Normal','Alta','Urgente'].map(p=>`<button onclick="fmSetPrior(this,'${p}')" id="fm-prior-${p}" class="fm-btn ghost fm-btn-sm" style="flex:1;${p==='Normal'?'background:#1E3A5F;color:#fff':''}">${p}</button>`).join('')}
      </div>
    </div>

    <!-- DESCRIPCIÓN -->
    <div class="fm-fld">
      <label>Descripción del problema</label>
      <textarea id="fm-desc" placeholder="Describe el problema o servicio que se requiere…"></textarea>
    </div>

    <!-- KM -->
    <div class="fm-fld"><label>KM actual</label><input type="number" id="fm-km" placeholder="${miVeh.km||0}" inputmode="numeric"></div>

    <!-- GASOLINA -->
    ${fmSinCombustible(miVeh)?'':`    <div class="fm-fld">
      <label>Nivel de gasolina</label>
      <div class="fm-gauge-wrap" id="fm-gauge-wrap">
        ${renderGaugeSVG(50)}
        <div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div>
      </div>
      <input type="range" min="0" max="100" value="50" id="fm-gas" oninput="fmGas(this.value)" style="width:100%;margin-top:6px;accent-color:#2563EB">
    </div>
    `}

    <!-- FOTOS PRINCIPALES — CÁMARA FORZADA -->
    <div class="fm-fld">
      <label>Fotos principales del vehículo <span style="font-size:9px;font-weight:500;text-transform:none;color:#EF4444">(4 obligatorias)</span></label>
      <div style="font-size:10px;color:#64748B;margin-bottom:10px;line-height:1.5">Toma frente, atrás, lado derecho y lado izquierdo.</div>
      <div id="fm-angulos-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${renderAngulosBasicosGrid(solState.evFotos,'sol')}</div>
    </div>

    <!-- DETALLES / DAÑOS — OPCIONAL -->
    <div class="fm-fld">
      <label>Detalles o daños <span style="font-weight:500;text-transform:none;font-size:9px;color:#94A3B8">(opcional)</span></label>
      <div style="font-size:10px;color:#64748B;margin-bottom:10px;line-height:1.5">Si hay algo específico que mostrar, agrega fotos o videos y describe cada uno. Los videos se suben en su calidad original.</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
        <button onclick="fmCapturar('general')" class="fm-btn ghost" style="margin:0">${icoCam} Foto</button>
        <button onclick="fmCapturarVideoSol()" class="fm-btn ghost" style="margin:0">${icoVid} Video</button>
      </div>
      <div id="fm-ev-wrap">${renderAdicionalesSol()}</div>
    </div>

    <!-- BOTÓN GUARDAR -->
    <button class="fm-btn primary" onclick="fmGuardar()" id="fm-btn-guardar" style="margin-top:8px">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
      Crear solicitud
    </button>
    <div id="fm-val-hint" style="font-size:11px;color:#94A3B8;text-align:center;margin-top:6px;min-height:16px"></div>
    <div style="height:20px"></div>
  `);
  // Live validation hint — update as user fills fields
  function fmActualizarHint(){
    const faltantes=[];
    if(!document.getElementById('fm-tipo')?.value) faltantes.push('tipo');
    if(!document.getElementById('fm-desc')?.value?.trim()) faltantes.push('descripción');
    if(!document.getElementById('fm-km')?.value?.trim()) faltantes.push('kilometraje');
    const faltan=angulosBasicosFaltantes(solState.evFotos).length;
    if(faltan) faltantes.push(`fotos principales (${4-faltan}/4)`);
    const hint=document.getElementById('fm-val-hint');
    if(hint) hint.textContent=faltantes.length?`Pendiente: ${faltantes.join(' · ')}`:'Formulario completo';
    if(hint) hint.style.color=faltantes.length?'#94A3B8':'#15803D';
  }
  // Borrador ligero: solo campos de texto (las fotos y videos no caben en localStorage)
  function fmGuardarCamposSol(){
    solState.tipoSel=document.getElementById('fm-tipo')?.value||'';
    solState.tipoC=document.getElementById('fm-tipo-c')?.value||'';
    solState.desc=document.getElementById('fm-desc')?.value||'';
    solState.km=document.getElementById('fm-km')?.value||'';
    _draftSave(_DRAFT.SOL,solState);
    fmActualizarHint();
  }
  setTimeout(()=>{
    ['fm-tipo','fm-tipo-c','fm-desc','fm-km'].forEach(id=>{
      document.getElementById(id)?.addEventListener('input',fmGuardarCamposSol);
      document.getElementById(id)?.addEventListener('change',fmGuardarCamposSol);
    });
    window._fmActualizarHint=fmActualizarHint;
    window._fmGuardarCamposSol=fmGuardarCamposSol;
    fmActualizarHint();
  },100);
}

// ── Id de solicitud generado en el teléfono (permite reintentar sin duplicar) ──
function _fmNuevoId(){
  try{ if(window.crypto&&crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
  const h=[];for(let i=0;i<16;i++)h.push(Math.floor(Math.random()*256));
  h[6]=(h[6]&0x0f)|0x40;h[8]=(h[8]&0x3f)|0x80;
  const x=h.map(b=>b.toString(16).padStart(2,'0')).join('');
  return `${x.slice(0,8)}-${x.slice(8,12)}-${x.slice(12,16)}-${x.slice(16,20)}-${x.slice(20)}`;
}

function _fmTamTxt(b){
  b=Number(b)||0;
  if(b>=1024*1024*1024) return (b/1024/1024/1024).toFixed(2)+' GB';
  if(b>=1024*1024) return (b/1024/1024).toFixed(1)+' MB';
  return Math.max(1,Math.round(b/1024))+' KB';
}

// Lista de fotos/videos adicionales de la solicitud, cada uno con su nota
function renderAdicionalesSol(){
  const fotos=(solState.evFotos||[]).map((f,i)=>({f,i})).filter(x=>!x.f?.meta?.angulo);
  const vids=(solState.videos||[]).map((v,i)=>({v,i}));
  if(!fotos.length&&!vids.length) return '<div style="font-size:11px;color:#94A3B8;padding:4px 2px">Sin detalles agregados.</div>';
  const fila=(thumb,titulo,sub,kind,idx,nota,onVer)=>`
    <div style="border:1.5px solid #E2E8F0;border-radius:10px;padding:8px;margin-bottom:8px;background:#fff">
      <div style="display:flex;align-items:center;gap:10px">
        <div onclick="${onVer}" style="width:54px;height:54px;border-radius:8px;overflow:hidden;flex-shrink:0;background:#0A1628;display:flex;align-items:center;justify-content:center;cursor:pointer">${thumb}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:800;color:#0A1628">${titulo}</div>
          <div style="font-size:10.5px;color:#64748B">${sub}</div>
        </div>
        <button onclick="fmQuitarAdicionalSol('${kind}',${idx})" style="padding:6px 10px;background:#FEE2E2;color:#B91C1C;border:none;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit">Quitar</button>
      </div>
      <input type="text" value="${esc(nota||'')}" placeholder="¿Qué se ve aquí? (opcional)" oninput="fmNotaAdicionalSol('${kind}',${idx},this.value)" style="width:100%;margin-top:8px;padding:8px 10px;border:1.5px solid #E2E8F0;border-radius:8px;font-size:12px;font-family:inherit;outline:none;box-sizing:border-box">
    </div>`;
  let h='';
  fotos.forEach(({f,i})=>{
    h+=fila(`<img src="${f.src}" style="width:100%;height:100%;object-fit:cover">`,'Foto',esc(f.meta?.codigo||''),'foto',i,f.nota,`fmVerFotoAdicionalSol(${i})`);
  });
  vids.forEach(({v,i})=>{
    h+=fila(`<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg>`,'Video',`${_fmTamTxt(v.file?.size)} · ${esc(v.meta?.codigo||'')}`,'video',i,v.nota,`fmVerVideoLocalSol(${i})`);
  });
  return h;
}
function _fmRepintarAdicionalesSol(){
  const w=document.getElementById('fm-ev-wrap');
  if(w)w.innerHTML=renderAdicionalesSol();
}
window.fmNotaAdicionalSol=function(kind,idx,val){
  const arr=kind==='video'?solState.videos:solState.evFotos;
  if(arr&&arr[idx])arr[idx].nota=String(val||'').slice(0,300);
};
window.fmQuitarAdicionalSol=function(kind,idx){
  if(!confirm(kind==='video'?'¿Quitar este video?':'¿Quitar esta foto?'))return;
  if(kind==='video'){
    const v=solState.videos[idx];
    try{ if(v?.url)URL.revokeObjectURL(v.url); }catch(e){}
    solState.videos.splice(idx,1);
  } else {
    solState.evFotos.splice(idx,1);
  }
  _fmRepintarAdicionalesSol();
};
// Visor con todas las evidencias de la solicitud en curso (principales + detalles)
function _fmGaleriaSolActual(){
  return [
    ...(solState.evFotos||[]).map(f=>({src:f.src,meta:f.meta||{},nota:f.nota||''})),
    ...(solState.videos||[]).map(v=>({video:v.url,meta:v.meta||{},nota:v.nota||'',tamano:v.file?.size})),
  ];
}
window.fmVerFotoAdicionalSol=function(idx){
  fmGaleria(_fmGaleriaSolActual(),idx);
};
window.fmVerVideoLocalSol=function(idx){
  fmGaleria(_fmGaleriaSolActual(),(solState.evFotos||[]).length+idx);
};

// ── CAPTURAR VIDEO (cámara forzada, archivo original sin comprimir) ──
// 02-nov-2026: el bucket acepta 1 GB, pero el proyecto de Supabase corta cada archivo en ~50 MB (error 413
// "Maximum size exceeded"). Se limita a 49 MB para avisar al grabar y no atorar la solicitud.
const VIDEO_MAX_BYTES=49*1024*1024;
const VIDEO_MAX_TXT='49 MB (más o menos 30 a 40 segundos de video)';
window.fmCapturarVideoSol=function(){
  const inp=document.createElement('input');
  inp.type='file';inp.accept='video/*';
  
  inp.style.display='none';
  document.body.appendChild(inp);
  inp.onchange=async function(){
    const file=this.files&&this.files[0];
    document.body.removeChild(inp);
    if(!file)return;
    if(file.size>VIDEO_MAX_BYTES){
      toast(`El video pesa ${_fmTamTxt(file.size)} — el máximo es ${VIDEO_MAX_TXT}. Graba uno más corto.`,'err');
      return;
    }
    toast('Obteniendo GPS…','info');
    const gps=await getGPS();
    const now=new Date();
    const meta={
      codigo:genCod(),
      fecha:now.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'}),
      hora:now.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),
      timestamp:now.toISOString(),
      gps,eco:miVeh?.eco||'—',unidad:miVeh?.unidad||'—',
      usuario:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
      tipo:'video',
    };
    solState.videos=solState.videos||[];
    solState.videos.push({file,meta,nota:'',url:URL.createObjectURL(file)});
    _fmRepintarAdicionalesSol();
    toast(`Video agregado · ${_fmTamTxt(file.size)}`,'ok');
  };
  inp.click();
};

// Visor de video (local o desde Supabase)
window.fmVerVideo=function(v){
  if(!v||!v.url){toast('Video no disponible','err');return;}
  fmGaleria([{video:v.url,meta:v.meta||{},nota:v.nota||'',tamano:v.tamano}],0);
};

function renderGaugeSVG(pct100){
  const pct=pct100/100;
  const toRad=a=>(a-90)*Math.PI/180;
  const cx=100,cy=85,R=70;
  const angS=-120,angE=angS+pct*240;
  const sx=cx+R*Math.cos(toRad(angS)),sy=cy+R*Math.sin(toRad(angS));
  const ex=cx+R*Math.cos(toRad(angE)),ey=cy+R*Math.sin(toRad(angE));
  const lg=pct*240>180?1:0;
  const col=pct<.25?'#EF4444':pct<.6?'#F59E0B':'#22C55E';
  return`<svg width="200" height="120" viewBox="0 0 200 120">
    <defs><linearGradient id="gg" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#EF4444"/><stop offset="40%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#22C55E"/></linearGradient></defs>
    <path d="M${(cx+R*Math.cos(toRad(-120))).toFixed(1)},${(cy+R*Math.sin(toRad(-120))).toFixed(1)} A${R},${R} 0 1,1 ${(cx+R*Math.cos(toRad(120))).toFixed(1)},${(cy+R*Math.sin(toRad(120))).toFixed(1)}" fill="none" stroke="#E8EDF5" stroke-width="12" stroke-linecap="round"/>
    ${pct>0?`<path d="M${sx.toFixed(1)},${sy.toFixed(1)} A${R},${R} 0 ${lg},1 ${ex.toFixed(1)},${ey.toFixed(1)}" fill="none" stroke="url(#gg)" stroke-width="12" stroke-linecap="round"/>`:''}
    <line x1="${cx}" y1="${cy}" x2="${(cx+58*Math.cos(toRad(angE))).toFixed(1)}" y2="${(cy+58*Math.sin(toRad(angE))).toFixed(1)}" stroke="#0A1628" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="6" fill="#0A1628" stroke="#fff" stroke-width="2"/>
    <text x="${cx}" y="${cy+28}" text-anchor="middle" font-size="13" font-weight="800" fill="${col}" font-family="'JetBrains Mono',monospace">${Math.round(pct*100)}%</text>
  </svg>`;
}

window.fmGas=function(v){
  solState.gasolina=Number(v);
  _draftSave(_DRAFT.SOL,solState);
  const w=document.getElementById('fm-gauge-wrap');
  if(w)w.innerHTML=renderGaugeSVG(Number(v))+'<div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div>';
};


window.fmSetPrior=function(btn,p){
  solState.prior=p;
  _draftSave(_DRAFT.SOL,solState);
  document.querySelectorAll('[id^="fm-prior-"]').forEach(b=>{b.style.background='';b.style.color='';b.className='fm-btn ghost fm-btn-sm';b.style.flex='1';});
  btn.style.background='#1E3A5F';btn.style.color='#fff';
};

// Bloque de 4 fotos obligatorias para maquinaria (reemplaza el checklist).
// tgt='sol' → solState.chkFotos['maq__i'] · tgt='sem' → semState.chkFotos['sem-maq-i']
function renderMaqFotos(tgt){
  const st=tgt==='sem'?semState:solState;
  const keyOf=i=>tgt==='sem'?`sem-maq-${i}`:`maq__${i}`;
  const capTag=tgt==='sem'?",'sem'":"";
  const verFn=tgt==='sem'?'fmVerFotoChkSem':'fmVerFotoChk';
  let h='<div style="font-size:11px;color:#64748B;margin-bottom:8px">Sube las 4 fotos requeridas de la unidad.</div>';
  MAQ_FOTOS.forEach((lbl,i)=>{
    const key=keyOf(i);
    const fo=st.chkFotos[key];
    const src=fo?(typeof fo==='object'?fo.src:fo):'';
    h+=`<div class="fm-chk-row" id="fm-cr-${key}" style="align-items:center">
      <span class="fm-chk-name" style="flex:1">${i+1}. ${lbl}</span>
      <div class="fm-chk-cam ${src?'has':''}" onclick="${src?`${verFn}('${key}')`:`fmCapturar('chk','${key}'${capTag})`}" id="fm-cam-${key}">
        ${src?`<img src="${src}" style="width:26px;height:26px;object-fit:cover;border-radius:5px">`:
        `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>`}
      </div>
    </div>`;
  });
  return h;
}

function renderChkMovil(){
  let h='';
  for(const [cat,items] of Object.entries(CHK_CATS)){
    h+=`<div class="fm-chk-cat">${cat}</div>`;
    items.forEach((item,i)=>{
      const key=`${cat}__${i}`;
      const val=solState.chk[key]||'';
      const hasFoto=!!solState.chkFotos[key];
      const comtVal1=(solState.chkComt&&solState.chkComt[key])||'';
      const inputComt1=val==='no'
        ?('<input type="text" placeholder="Describe el detalle..." value="'+comtVal1+'" onchange="fmChkComt(\'' +key+ '\',this.value)" style="width:100%;margin-top:5px;padding:6px 10px;border:1.5px solid #FECACA;border-radius:8px;font-size:11px;font-family:inherit;outline:none;background:#FFF5F5;box-sizing:border-box">')
        :'';
      h+=`<div class="fm-chk-row" id="fm-cr-${key}" style="flex-wrap:wrap">
        <span class="fm-chk-name">${item}</span>
        <button class="fm-chk-si ${val==='si'?'on':''}" onclick="fmChk('${key}','si')">SI</button>
        <button class="fm-chk-no ${val==='no'?'on':''}" onclick="fmChk('${key}','no')">NO</button>
        ${inputComt1}
        <div class="fm-chk-cam ${hasFoto?'has':''}" onclick="${hasFoto?`fmVerFotoChk('${key}')`:`fmCapturar('chk','${key}')`}" id="fm-cam-${key}">
          ${hasFoto?`<img src="${typeof solState.chkFotos[key]==='object'?solState.chkFotos[key].src:solState.chkFotos[key]}" style="width:26px;height:26px;object-fit:cover;border-radius:5px">`:
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>`}
        </div>
      </div>`;
    });
  }
  return h;
}

window.fmChkComt=function(key,val){
  if(!solState.chkComt) solState.chkComt={};
  solState.chkComt[key]=val;
  _draftSave(_DRAFT.SOL,solState);
};

window.fmChkSemComt=function(key,val){
  if(!semState.chkComt) semState.chkComt={};
  semState.chkComt[key]=val;
  _draftSave(_DRAFT.SEM,semState);
};

window.fmChk=function(key,val){
  solState.chk[key]=solState.chk[key]===val?'':val;
  _draftSave(_DRAFT.SOL,solState);
  // Re-renderizar lista para mostrar/ocultar campo comentario
  const lista=document.getElementById('fm-sol-chk-list');
  if(lista)lista.innerHTML=renderSolChkList();
  else{
    const si=document.querySelector(`#fm-cr-${key} .fm-chk-si`);
    const no=document.querySelector(`#fm-cr-${key} .fm-chk-no`);
    if(si)si.classList.toggle('on',solState.chk[key]==='si');
    if(no)no.classList.toggle('on',solState.chk[key]==='no');
  }
  // Actualizar contador
  const total=Object.values(CHK_CATS).flat().length;
  const rev=Object.values(solState.chk).filter(v=>v==='si'||v==='no').length;
  const cnt=document.getElementById('fm-chk-cnt');
  if(cnt)cnt.textContent=`${rev} de ${total} revisados`;
  window._fmActualizarHint?.();
};

// ── CHECK LIST SEMANAL ──
// Los 4 ángulos principales — mismo concepto que los primeros 4 de
// UTIL_ANGULOS (Utilitarios), ahora también obligatorios en las evidencias
// generales de Solicitud y de Check list semanal.
const ANGULOS_BASICOS=[
  {key:'frente',    label:'Frente'},
  {key:'atras',     label:'Atrás'},
  {key:'derecha',   label:'Lado derecho'},
  {key:'izquierda', label:'Lado izquierdo'},
];
function renderAngulosBasicosGrid(evFotosArr,targetTag){
  return ANGULOS_BASICOS.map(a=>{
    const tomada=(evFotosArr||[]).find(f=>f?.meta?.angulo===a.key);
    const bg=tomada?'#F0FDF4':'#F8FAFD';
    const border=tomada?'2px solid #22C55E':'1.5px dashed #CBD5E1';
    const color=tomada?'#15803D':'#64748B';
    return`<button onclick="fmCapturar('angulo','${a.key}','${targetTag}')" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:12px 6px;background:${bg};border:${border};border-radius:10px;font-family:inherit;cursor:pointer;min-height:78px;position:relative;overflow:hidden">
      ${tomada?`<img src="${tomada.src}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.3">`:''}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${tomada?'#15803D':'#94A3B8'}" stroke-width="2" stroke-linecap="round" style="position:relative;z-index:1"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
      <span style="font-size:10px;font-weight:700;color:${color};position:relative;z-index:1">${tomada?'✓ ':''}<b>${a.label}</b></span>
    </button>`;
  }).join('');
}
function angulosBasicosFaltantes(evFotosArr){
  return ANGULOS_BASICOS.filter(a=>!(evFotosArr||[]).some(f=>f?.meta?.angulo===a.key));
}

function renderChkSemanalList(){
  let h='';
  for(const [cat,items] of Object.entries(CHK_CATS)){
    h+=`<div class="fm-chk-cat">${cat}</div>`;
    items.forEach((item,i)=>{
      const key=`sem-${cat}-${i}`;
      const val=semState.chk[key]||'';
      const hasFoto=!!semState.chkFotos[key];
      const comtVal2=(semState.chkComt&&semState.chkComt[key])||'';
      const inputComt2=val==='no'
        ?('<input type="text" placeholder="Describe el problema..." value="'+comtVal2+'" onchange="fmChkSemComt(\'' +key+ '\',this.value)" style="width:100%;margin-top:5px;padding:6px 10px;border:1.5px solid #FECACA;border-radius:8px;font-size:11px;font-family:inherit;outline:none;background:#FFF5F5;box-sizing:border-box">')
        :'';
      h+=`<div class="fm-chk-row" id="fm-cr-${key}" style="flex-wrap:wrap">
        <span class="fm-chk-name">${item}</span>
        <button class="fm-chk-si ${val==='si'?'on':''}" onclick="fmChkSem('${key}','si')">SI</button>
        <button class="fm-chk-no ${val==='no'?'on':''}" onclick="fmChkSem('${key}','no')">NO</button>
        ${inputComt2}
        <div class="fm-chk-cam ${hasFoto?'has':''}" onclick="${hasFoto?`fmVerFotoChkSem('${key}')`:`fmCapturar('chk','${key}','sem')`}" id="fm-cam-${key}">
          ${hasFoto?`<img src="${typeof semState.chkFotos[key]==='object'?semState.chkFotos[key].src:semState.chkFotos[key]}" style="width:26px;height:26px;object-fit:cover;border-radius:5px">`:
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>`}
        </div>
      </div>`;
    });
  }
  return h;
}

window.fmChkSem=function(key,val){
  semState.chk[key]=semState.chk[key]===val?'':val;
  _draftSave(_DRAFT.SEM,semState);
  // Re-renderizar fila para mostrar/ocultar campo comentario
  const wrap=document.getElementById('fm-sem-chk-list');
  if(wrap)wrap.innerHTML=renderChkSemanalList();
  const total=Object.values(CHK_CATS).flat().length;
  const rev=Object.values(semState.chk).filter(v=>v==='si'||v==='no').length;
  const cnt=document.getElementById('fm-sem-chk-cnt');
  if(cnt)cnt.textContent=`${rev} de ${total} revisados`;
  // Update validation hint
  const hint=document.getElementById('fm-sem-val-hint');
  if(hint){
    const faltantes=[];
    if(!document.getElementById('fm-sem-km')?.value?.trim()) faltantes.push('kilometraje');
    if(rev<total) faltantes.push(`checklist (${rev}/${total})`);
    if(!firmaTieneTrazo('fm-sem-firma')) faltantes.push('firma');
    hint.textContent=faltantes.length?`Pendiente: ${faltantes.join(' · ')}`:'✓ Listo para guardar';
    hint.style.color=faltantes.length?'#94A3B8':'#15803D';
  }
};

window.fmGasSem=function(v){
  semState.gasolina=Number(v);
  _draftSave(_DRAFT.SEM,semState);
  const w=document.getElementById('fm-sem-gauge-wrap');
  if(w)w.innerHTML=renderGaugeSVG(Number(v))+'<div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div>';
};

// ── VISTA: CHECK LIST SEMANAL ──
function renderChkSemanal(){
  if(!miVeh){fmVista('vehiculo');return;}
  const semana=getSemanaISO();
  const cacheKey=`${miVeh.eco}_${semana}`;
  const yaExiste=window._semChkCache[cacheKey];

  // Checklist adaptativo — cargar config antes de construir el formulario
  // (mismo patrón que _cfgSem: cache null → mostrar loader → re-pintar al terminar)
  if(window._chkAdaptCfg===null){
    cargarChkAdaptCfg().then(()=>{if(vistaAct==='chksemanal')renderChkSemanal();});
    setContent(`
      <div class="fm-sec-hd"><div><div class="fm-sec-t">Check list semanal</div><div class="fm-sec-s">ECO ${miVeh.eco} · Semana ${semana}</div></div></div>
      <div class="fm-card" style="background:#F8FAFD;display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <div style="width:20px;height:20px;border:2px solid #CBD5E1;border-top-color:#2563EB;border-radius:50%;animation:fmspin .7s linear infinite"></div>
        <div style="font-size:12px;color:#64748B">Cargando checklist para este vehículo…</div>
      </div>
    `);
    return;
  }
  fijarChkCatsParaVehiculo(miVeh);

  if(!chkSemPermitido(semana)){
    const cfg=window._cfgSem||{};
    const msg=cfg.activo&&cfg.semana!==semana
      ?`El check list activo es para la semana ${cfg.semana}, no la actual.`
      :'El check list solo está disponible sábado, domingo o lunes, y únicamente cuando lo habilita un administrador.';
    setContent(`
      <div class="fm-sec-hd"><div><div class="fm-sec-t">Check list semanal</div><div class="fm-sec-s">ECO ${miVeh.eco} · Semana ${semana}</div></div></div>
      <div class="fm-empty">
        <div class="fm-empty-ico" style="color:#94A3B8">${IC.tasks}</div>
        <h3>No disponible hoy</h3>
        <p>${msg}</p>
      </div>
      <button class="fm-btn ghost" onclick="fmVista('vehiculo')">Volver</button>
      <div style="height:20px"></div>
    `);
    return;
  }
  if(yaExiste){
    setContent(`
      <div class="fm-sec-hd"><div><div class="fm-sec-t">Check list semanal</div><div class="fm-sec-s">ECO ${miVeh.eco} · Semana ${semana}</div></div></div>
      <div class="fm-empty">
        <div class="fm-empty-ico" style="color:#15803D">${IC.check}</div>
        <h3>Ya completado esta semana</h3>
        <p>El check list semanal de esta semana ya fue registrado para este vehículo.</p>
      </div>
      <button class="fm-btn ghost" onclick="fmVista('vehiculo')">Volver</button>
      <div style="height:20px"></div>
    `);
    return;
  }

  // Reset del estado al entrar — pero restaurar borrador si existe
  semState={km:'',gasolina:50,chk:{},chkFotos:{},evFotos:[],observaciones:'',firma:null,yaExiste:false};
  const _semDraft=_draftLoad(_DRAFT.SEM);
  if(_semDraft&&Object.keys(_semDraft.chk||{}).length>0){
    setTimeout(()=>_draftBanner('sem',
      ()=>{
        Object.assign(semState,_semDraft);
        // Re-pintar checklist con valores guardados
        const semChkList=document.getElementById('fm-sem-chk-list');
        if(semChkList)semChkList.innerHTML=renderChkSemanalList();
        // Re-pintar gasolina
        const semGasWrap=document.getElementById('fm-sem-gauge-wrap');
        if(semGasWrap)semGasWrap.innerHTML=renderGaugeSVG(semState.gasolina)+'<div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div>';
        // Re-pintar km
        const semKmInput=document.getElementById('fm-sem-km');
        if(semKmInput&&semState.km)semKmInput.value=semState.km;
        // Re-pintar contador
        const semTotal=Object.values(CHK_CATS).flat().length;
        const semRev=Object.values(semState.chk).filter(v=>v==='si'||v==='no').length;
        const semCnt=document.getElementById('fm-sem-chk-cnt');
        if(semCnt)semCnt.textContent=`${semRev} de ${semTotal} revisados`;
        // Re-pintar miniaturas de fotos guardadas en borrador
        Object.entries(semState.chkFotos||{}).forEach(([k,foto])=>{
          const src=typeof foto==='object'?foto.src:foto;
          const cam=document.getElementById('fm-cam-'+k);
          if(cam&&src)cam.innerHTML=`<img src="${src}" style="width:26px;height:26px;object-fit:cover;border-radius:5px">`;
        });
        toast('Borrador restaurado ✓','ok');
      },
      ()=>{ _draftClear(_DRAFT.SEM); }
    ),400);
  }

  setContent(`
    <div class="fm-sec-hd">
      <div>
        <div class="fm-sec-t">Check list semanal</div>
        <div class="fm-sec-s">ECO ${miVeh.eco} · ${miVeh.unidad||'—'} · Semana ${semana}</div>
      </div>
    </div>

    <!-- KM + GASOLINA -->
    <div class="fm-fld"><label>Kilometraje actual</label><input type="number" id="fm-sem-km" placeholder="${miVeh.km||0}" inputmode="numeric"></div>

    ${fmSinCombustible(miVeh)?'':`    <div class="fm-fld">
      <label>Nivel de gasolina</label>
      <div class="fm-gauge-wrap" id="fm-sem-gauge-wrap">
        ${renderGaugeSVG(50)}
        <div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div>
      </div>
      <input type="range" min="0" max="100" value="50" id="fm-sem-gas" oninput="fmGasSem(this.value)" style="width:100%;margin-top:6px;accent-color:#2563EB">
    </div>
    `}

    <!-- EVIDENCIAS GENERALES -->
    <div class="fm-fld">
      <label>Fotos obligatorias del vehículo <span style="font-size:9px;font-weight:500;text-transform:none;color:#EF4444">(4 ángulos requeridos)</span></label>
      <div style="font-size:10px;color:#64748B;margin-bottom:10px;line-height:1.5">Toma cada ángulo requerido antes de continuar.</div>
      <div id="fm-sem-angulos-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px">${renderAngulosBasicosGrid(semState.evFotos,'sem')}</div>
      <label>Evidencias adicionales <span style="font-weight:500;text-transform:none;font-size:9px;color:#94A3B8">(opcional, generales del vehículo)</span></label>
      <button onclick="fmCapturar('general',null,'sem')" class="fm-btn primary" style="margin-bottom:8px">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
        Tomar foto con cámara
      </button>
      <div id="fm-sem-ev-wrap" style="display:flex;flex-wrap:wrap;gap:6px"></div>
    </div>

    <!-- CHECKLIST -->
    <div class="fm-fld">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <label style="margin:0">${esMaquinaria(miVeh)?'Fotos de la unidad':'Check list de inspección'}</label>
        <span id="fm-sem-chk-cnt" style="font-size:10px;color:#64748B">${esMaquinaria(miVeh)?'4 fotos requeridas':`0 de ${Object.values(CHK_CATS).flat().length} revisados`}</span>
      </div>
      <div id="fm-sem-chk-list">${esMaquinaria(miVeh)?renderMaqFotos('sem'):renderChkSemanalList()}</div>
    </div>

    <!-- OBSERVACIONES -->
    <div class="fm-fld">
      <label>Observaciones</label>
      <textarea id="fm-sem-obs" placeholder="Comentarios generales del vehículo esta semana…"></textarea>
    </div>

    <!-- FIRMA -->
    <div class="fm-card">
      <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:6px">Firma del técnico <span style="color:#DC2626">*</span></div>
      <div style="border:2px solid #E2E8F0;border-radius:10px;overflow:hidden;background:#F8FAFD;touch-action:none">
        <canvas id="fm-sem-firma" width="320" height="200" style="display:block;width:100%;height:200px;touch-action:none;cursor:crosshair;border-radius:8px"></canvas>
      </div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="fm-btn ghost fm-btn-sm" onclick="limpiarFirma('fm-sem-firma')" style="flex:1">Limpiar</button>
      </div>
      <div style="font-size:11px;color:#94A3B8;margin-top:6px">La firma es obligatoria para guardar el check list semanal.</div>
    </div>

    <button class="fm-btn primary" onclick="fmGuardarChkSemanal()" id="fm-sem-btn-guardar" style="margin-top:8px">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
      Guardar check list semanal
    </button>
    <div id="fm-sem-val-hint" style="font-size:11px;color:#94A3B8;text-align:center;margin-top:6px;min-height:16px">Completa todos los ítems del check list antes de guardar</div>
    <div style="height:20px"></div>
  `);
  setTimeout(()=>initFirmaCanvas('fm-sem-firma'),100);
}

window.fmGuardarChkSemanal=async function(){
  if(!miVeh){toast('No hay vehículo vinculado','err');return;}
  if(!firmaTieneTrazo('fm-sem-firma')){toast('⚠ La firma es obligatoria','err');return;}

  const semana=getSemanaISO();
  const km=document.getElementById('fm-sem-km')?.value?.trim();
  const observaciones=document.getElementById('fm-sem-obs')?.value?.trim()||'';
  const firmaRaw=firmaExportar('fm-sem-firma');

  // ── VALIDACIONES ──
  if(!km||isNaN(Number(km))||Number(km)<0){
    toast('⚠ El kilometraje actual es obligatorio','err');
    document.getElementById('fm-sem-km')?.focus();
    return;
  }
  const faltanAngulosSem=angulosBasicosFaltantes(semState.evFotos);
  if(faltanAngulosSem.length>0){
    toast(`⚠ Faltan ${faltanAngulosSem.length} fotos obligatorias: ${faltanAngulosSem.map(a=>a.label).join(', ')}`,'err');
    return;
  }
  const totalChk=Object.values(CHK_CATS).flat().length;
  const respondidos=Object.values(semState.chk).filter(v=>v==='si'||v==='no').length;
  if(esMaquinaria(miVeh)){
    // Maquinaria: exigir las 4 fotos en lugar del checklist semanal
    const faltanMaq=MAQ_FOTOS.map((_,i)=>`sem-maq-${i}`).filter(k=>!semState.chkFotos[k]);
    if(faltanMaq.length>0){
      toast(`⚠ Faltan ${faltanMaq.length} de 4 fotos requeridas de la unidad`,'err');
      document.getElementById('fm-sem-chk-list')?.scrollIntoView({behavior:'smooth',block:'center'});
      return;
    }
  } else {
  if(respondidos<totalChk){
    toast(`⚠ Completa el check list — faltan ${totalChk-respondidos} ítems por revisar`,'err');
    document.getElementById('fm-sem-chk-list')?.scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }
  // Foto obligatoria en ítems marcados SI
  const itemsSI=Object.entries(semState.chk).filter(([k,v])=>v==='si');
  const faltanFotos=itemsSI.filter(([k])=>!semState.chkFotos[k]);
  if(faltanFotos.length>0){
    const nombres=faltanFotos.map(([k])=>{
      // Obtener nombre del ítem por clave sem-CAT-i
      const parts=k.split('-');const cat=parts[1];const idx=parseInt(parts[2]);
      return CHK_CATS[cat]?.[idx]||k;
    }).slice(0,3).join(', ');
    toast(`⚠ Foto obligatoria en ítems marcados SI: ${nombres}${faltanFotos.length>3?'…':''}`, 'err');
    document.getElementById('fm-sem-chk-list')?.scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }
  }

  const btn=document.getElementById('fm-sem-btn-guardar');
  if(btn){btn.disabled=true;btn.textContent='Verificando…';}

  try{
    // Anti-duplicado
    const cacheKey=`${miVeh.eco}_${semana}`;
    const dup=await db.collection(C.CHKSEM).where('vehiculoEco','==',String(miVeh.eco)).where('semana','==',semana).limit(1).get();
    if(!dup.empty){
      window._semChkCache[cacheKey]=true;
      toast('Este check list ya fue registrado esta semana','err');
      if(btn){btn.disabled=false;btn.textContent='Guardar check list semanal';}
      fmVista('chksemanal');
      return;
    }

    if(btn)btn.textContent='Comprimiendo firma…';
    const firma=await comprimirBase64(firmaRaw,400,0.7);

    // ── Documento principal (sin fotos — siempre < 100KB) ──
    const doc={
      vehiculoId:miVeh.id||'',
      vehiculoEco:String(miVeh.eco),
      vehiculo:`${miVeh.eco} · ${miVeh.unidad||''}`,
      semana,
      fecha:new Date().toISOString().slice(0,10),
      km:km||String(miVeh.km||0),
      gasolina:fmSinCombustible(miVeh)?null:semState.gasolina,
      checklist:semState.chk,          // solo SI/NO por ítem — muy ligero
      chkComentarios:semState.chkComt||{}, // texto "Describe el problema" por ítem marcado NO — antes se capturaba en pantalla pero nunca se guardaba
      chkFotosKeys:Object.keys(semState.chkFotos||{}), // solo lista de claves con foto
      numEvidencias:(semState.evFotos||[]).length,
      observaciones,
      firma,                            // firma sola: ~10-20KB
      tecnico:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
      creadoEn:new Date().toISOString(),
    };

    if(btn)btn.textContent='Guardando…';
    const ref=await db.collection(C.CHKSEM).add(doc);

    // ── Subcolección de fotos (un doc por foto, sin límite de 1MB) ──
    const fotosCount=Object.keys(semState.chkFotos||{}).length+(semState.evFotos||[]).length;
    var fotosFallidas=0;
    if(fotosCount>0){
      if(btn)btn.textContent=`Subiendo ${fotosCount} fotos…`;
      const fotosRef=db.collection(C.CHKSEM).doc(ref.id).collection('fotos');
      const uploads=[];

      // Fotos de ítems del checklist
      for(const [key,foto] of Object.entries(semState.chkFotos||{})){
        const src=typeof foto==='object'?foto.src:foto;
        const meta=typeof foto==='object'?foto.meta:{};
        uploads.push(
          comprimirBase64(src,480,0.55).then(comp=>
            fotosRef.add({tipo:'chk',key,src:comp,meta:meta||{},creadoEn:new Date().toISOString()})
          )
        );
      }

      // Fotos de evidencias generales
      for(const [i,ev] of (semState.evFotos||[]).entries()){
        const src=typeof ev==='object'?ev.src:ev;
        const meta=typeof ev==='object'?ev.meta:{};
        uploads.push(
          comprimirBase64(src,600,0.6).then(comp=>
            fotosRef.add({tipo:'evidencia',idx:i,src:comp,meta:meta||{},creadoEn:new Date().toISOString()})
          )
        );
      }

      // Subir todas en paralelo — antes se ignoraban los fallos por completo
      // (Promise.allSettled nunca lanza error aunque una foto falle al subir),
      // así que un check list podía guardarse "con éxito" sin ninguna de sus
      // fotos. Ahora si algo falla, queda registrado y se avisa al técnico.
      const resultadosFotos=await Promise.allSettled(uploads);
      fotosFallidas=resultadosFotos.filter(x=>x.status==='rejected').length;
      if(fotosFallidas>0){
        console.warn('[FM chksem] fotos que fallaron:',fotosFallidas,'de',resultadosFotos.length);
        flRegistrarEvento('error',{mensaje:`Check list semanal guardado pero ${fotosFallidas} de ${resultadosFotos.length} fotos no se subieron (ECO ${doc.vehiculoEco})`});
      }
    }

    // Actualizar KM del vehículo
    if(km&&miVeh&&miVeh.id&&!String(miVeh.id).startsWith('eco-')){
      try{await db.collection(C.VEHS).doc(miVeh.id).update({km:Number(km)});}catch{}
    }

    // Notificación dentro de la plataforma a los admins de Flotilla — igual
    // que ya se hace con las transferencias. Los detalles (SI/NO por punto)
    // ya avisan si hay algo qué revisar.
    const totalItems=Object.keys(doc.checklist||{}).length;
    const okItems=Object.values(doc.checklist||{}).filter(v=>v==='si').length;
    const conDetalles=totalItems-okItems;
    try{
      await Promise.all(ADMINS_FLOTILLA.map(email=>db.collection('flotilla_notificaciones').add({
        tipo:'checklist_completado',vehiculoEco:doc.vehiculoEco,semana,
        para:email,
        mensaje:`${doc.tecnico} completó el check list semanal del ECO ${doc.vehiculoEco} (${doc.vehiculo||''})${conDetalles>0?` — ${conDetalles} detalle(s) marcados con NO`:' — todo en buen estado'}.`,
        leido:false,creadaEn:new Date().toISOString(),
      }).catch(()=>{})));
    }catch(e){console.warn('[FM chksem] notificación admins',e);}

    window._semChkCache[cacheKey]=true;
    _draftClear(_DRAFT.SEM);
    semState={km:'',gasolina:50,chk:{},chkFotos:{},evFotos:[],observaciones:'',firma:null,yaExiste:false};

    // Pantalla de confirmación con botón real de WhatsApp — un window.open()
    // automático aquí puede ser bloqueado por el navegador (ya pasó varias
    // veces varios segundos después del toque original), así que en vez de
    // abrir solo, se muestra un botón que el técnico toca directamente.
    const waTxt=`✅ *Check list semanal completado*\nECO ${doc.vehiculoEco} · ${doc.vehiculo||''}\nTécnico: ${doc.tecnico}\nSemana ${semana}\n${conDetalles>0?`⚠ ${conDetalles} detalle(s) marcados con NO`:'Todo en buen estado'}`;
    const ov=document.createElement('div');
    ov.className='fm-chk-success-ov';
    ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';
    ov.innerHTML=`<div style="background:#fff;border-radius:16px;padding:24px 20px;max-width:340px;width:100%;text-align:center">
      <div style="font-size:40px;margin-bottom:8px">✅</div>
      <div style="font-size:16px;font-weight:800;color:#0A1628;margin-bottom:4px">Check list guardado</div>
      <div style="font-size:12px;color:#64748B;margin-bottom:${fotosFallidas>0?'6px':'18px'}">ECO ${doc.vehiculoEco} · Semana ${semana}</div>
      ${fotosFallidas>0?`<div style="font-size:11.5px;color:#B45309;background:#FFFBEB;border-radius:8px;padding:8px 10px;margin-bottom:18px">⚠ ${fotosFallidas} foto(s) no se pudieron subir — revisa tu conexión y vuelve a intentar desde el historial si es importante.</div>`:''}
      <button onclick="window.open('https://wa.me/?text=${encodeURIComponent(waTxt)}','_blank');this.closest('.fm-chk-success-ov').remove();" style="width:100%;padding:12px;background:#25D366;color:#fff;border:none;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 2C6.477 2 2 6.477 2 12c0 1.821.487 3.53 1.338 5.002L2 22l5.13-1.318C8.552 21.514 10.226 22 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18c-1.617 0-3.116-.475-4.379-1.291l-.314-.187-3.043.782.813-2.968-.205-.305A7.936 7.936 0 014 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z"/></svg>
        Enviar por WhatsApp
      </button>
      <button onclick="this.closest('.fm-chk-success-ov').remove()" style="width:100%;padding:11px;background:#F1F5F9;color:#475569;border:none;border-radius:10px;font-weight:700;font-size:12.5px;cursor:pointer">Cerrar</button>
    </div>`;
    document.body.appendChild(ov);

    fmVista('vehiculo');
  }catch(e){
    console.error('[FM chksem]',e);
    toast('Error al guardar: '+e.message,'err');
    if(btn){btn.disabled=false;btn.textContent='Guardar check list semanal';}
  }
};

// ── COMPRESIÓN DE IMAGEN ──
function comprimirBase64(src,maxW,calidad){
  maxW=maxW||900;calidad=calidad||0.72;
  return new Promise(function(res){
    var img=new Image();
    img.onload=function(){
      var ratio=Math.min(1,maxW/Math.max(img.width,img.height));
      var w=Math.round(img.width*ratio);
      var h=Math.round(img.height*ratio);
      var c=document.createElement('canvas');c.width=w;c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      res(c.toDataURL('image/jpeg',calidad));
    };
    img.onerror=function(){res(src);}; // fallback: usar original
    img.src=src;
  });
}

// ── REDUCIR TAMAÑO DE UNA SOLICITUD QUE EXCEDE EL LÍMITE DE FIRESTORE (1MB) ──
// Se usa tanto al guardar online como al sincronizar lo que quedó en cola offline,
// para que una solicitud nunca quede atorada sin poder sincronizar.
async function reducirTamanoSolicitud(docObj){
  let size=JSON.stringify(docObj).length;
  if(size<=900000)return docObj;
  // 1) Comprimir más las fotos del checklist
  const chkKeys=Object.keys(docObj.chkFotos||{});
  for(const k of chkKeys){
    const src=docObj.chkFotos[k];
    if(src&&typeof src==='string'&&src.startsWith('data:image')){
      docObj.chkFotos[k]=await comprimirBase64(src,250,0.5);
    }
  }
  size=JSON.stringify(docObj).length;
  if(size<=900000)return docObj;
  // 2) Comprimir más las fotos de evidencia principales
  if(Array.isArray(docObj.evidencias)){
    for(let i=0;i<docObj.evidencias.length;i++){
      const src=docObj.evidencias[i];
      if(src&&typeof src==='string'&&src.startsWith('data:image')){
        docObj.evidencias[i]=await comprimirBase64(src,450,0.5);
      }
    }
  }
  size=JSON.stringify(docObj).length;
  if(size<=900000)return docObj;
  // 3) Último recurso: quitar fotos del checklist (se conservan las respuestas SI/NO)
  if(chkKeys.length)docObj.chkFotos={};
  size=JSON.stringify(docObj).length;
  if(size<=900000)return docObj;
  // 4) Si aún excede el límite, conservar solo la primera evidencia
  if(Array.isArray(docObj.evidencias)&&docObj.evidencias.length>1){
    docObj._evidenciasRecortadas=docObj.evidencias.length;
    docObj.evidencias=docObj.evidencias.slice(0,1);
    docObj.evidenciasMeta=(docObj.evidenciasMeta||[]).slice(0,1);
  }
  return docObj;
}

// ── CAPTURAR EVIDENCIA MÓVIL ──
window.fmCapturar=async function(tipo,key,targetTag){
  const target=targetTag==='sem'?semState:solState;
  const inp=document.createElement('input');
  inp.type='file';inp.accept='image/*';
  
  inp.style.display='none';
  document.body.appendChild(inp);

  inp.onchange=async function(){
    const file=this.files[0];if(!file){document.body.removeChild(inp);return;}
    toast('Obteniendo GPS…','info');
    const gps=await getGPS();
    toast('Procesando evidencia…','info');
    const reader=new FileReader();
    reader.onload=async function(e){
      // Comprimir ANTES de sellar para reducir el tamaño del documento Firestore
      // Para fotos de checklist usar 400px (menor peso para Firestore)
      // Para fotos generales usar 700px
      // Solicitud: va a Supabase Storage (sin límite de 1MB) → alta calidad.
      const esSol=targetTag!=='sem';
      const maxW=esSol?2048:(tipo==='chk'?400:700);
      const raw=await comprimirBase64(e.target.result,maxW,esSol?0.92:0.65);
      const now=new Date();
      const meta={
        codigo:genCod(),
        fecha:now.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'}),
        hora:now.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),
        timestamp:now.toISOString(),
        gps,eco:miVeh?.eco||'—',unidad:miVeh?.unidad||'—',
        usuario:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
        tipo,key:key||null,
      };
      const sellada=esSol?await sellarImg(raw,meta,2048,0.9):await sellarImg(raw,meta);
      if(tipo==='chk'&&key){
        target.chkFotos[key]={src:sellada,meta};
        const cam=document.getElementById(`fm-cam-${key}`);
        if(cam){cam.classList.add('has');cam.innerHTML=`<img src="${sellada}" style="width:26px;height:26px;object-fit:cover;border-radius:5px">`;cam.onclick=()=>fmVerFoto({src:sellada,meta});}
        // Autoguardar borrador incluyendo la foto recién tomada
        if(targetTag==='sem') _draftSave(_DRAFT.SEM,semState);
        else _draftSave(_DRAFT.SOL,solState);
      } else if(tipo==='angulo'&&key){
        meta.angulo=key;
        // Si se vuelve a tomar el mismo ángulo, se reemplaza la foto anterior
        const prev=target.evFotos.findIndex(f=>f?.meta?.angulo===key);
        if(prev>=0)target.evFotos.splice(prev,1);
        target.evFotos.push({src:sellada,meta});
        const gridId=targetTag==='sem'?'fm-sem-angulos-grid':'fm-angulos-grid';
        const grid=document.getElementById(gridId);
        if(grid)grid.innerHTML=renderAngulosBasicosGrid(target.evFotos,targetTag);
        if(targetTag==='sem') _draftSave(_DRAFT.SEM,semState);
        else _draftSave(_DRAFT.SOL,solState);
      } else if(esSol){
        target.evFotos.push({src:sellada,meta,nota:''});
        _fmRepintarAdicionalesSol();
      } else {
        target.evFotos.push({src:sellada,meta});
        const wrap=document.getElementById(targetTag==='sem'?'fm-sem-ev-wrap':'fm-ev-wrap');
        if(wrap){
          const pill=document.createElement('div');
          pill.className='fm-ev-pill';
          pill.onclick=()=>fmVerFoto({src:sellada,meta});
          pill.innerHTML=`<img src="${sellada}"><span>${meta.codigo}</span>`;
          wrap.appendChild(pill);
        }
      }
      toast(`✓ ${meta.codigo}`,'ok');
      document.body.removeChild(inp);
      window._fmActualizarHint?.();
    };
    reader.readAsDataURL(file);
  };
  inp.click();
};

// Array global para evidencias — evita base64 inline en onclick
window._fmEvCache=[];
window.fmVerEvIdx=function(idx){if(window._fmEvCache[idx])window.fmGaleria(window._fmEvCache,idx);};

window.fmVerFotoChk=function(key){
  const ev=solState.chkFotos[key];
  if(ev)fmVerFoto(ev);
};

window.fmVerFotoChkSem=function(key){
  const ev=semState.chkFotos[key];
  if(ev)fmVerFoto(ev);
};

window.fmVerFoto=function(ev){ fmGaleria([ev],0); };

// ── VISOR DE EVIDENCIAS A PANTALLA COMPLETA ──
// Cerrar, anterior/siguiente (botones, flechas o deslizando), y los datos de
// la evidencia en una franja DEBAJO de la imagen, sin taparla.
// Cada elemento: {src, meta} para fotos o {video:url, meta, nota} para videos.
window.fmGaleria=function(lista,idx){
  const items=(lista||[]).filter(x=>x&&(typeof x==='string'||x.src||x.video));
  if(!items.length)return;
  let i=Math.max(0,Math.min(items.length-1,idx||0));
  const prev=document.getElementById('fm-gal');if(prev)prev.remove();
  const ov=document.createElement('div');
  ov.id='fm-gal';
  ov.style.cssText='position:fixed;inset:0;z-index:1000004;background:#000;display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);font-family:inherit';
  const btnCss='background:rgba(255,255,255,.14);border:none;color:#fff;border-radius:10px;font-family:inherit;font-weight:800;cursor:pointer';
  ov.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;flex-shrink:0">
      <div id="fm-gal-cnt" style="color:#fff;font-size:13px;font-weight:800"></div>
      <button id="fm-gal-x" style="${btnCss};padding:8px 14px;font-size:13px">Cerrar ✕</button>
    </div>
    <div id="fm-gal-stage" style="flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:pan-y"></div>
    <div style="display:flex;gap:8px;padding:10px 12px;flex-shrink:0">
      <button id="fm-gal-prev" style="${btnCss};flex:1;padding:12px;font-size:14px">‹ Anterior</button>
      <button id="fm-gal-next" style="${btnCss};flex:1;padding:12px;font-size:14px">Siguiente ›</button>
    </div>
    <div id="fm-gal-info" style="flex-shrink:0;max-height:28vh;overflow-y:auto;background:#0A1628;padding:10px 12px 14px"></div>`;
  document.body.appendChild(ov);
  const stage=ov.querySelector('#fm-gal-stage');
  const info=ov.querySelector('#fm-gal-info');
  const cnt=ov.querySelector('#fm-gal-cnt');
  const bPrev=ov.querySelector('#fm-gal-prev');
  const bNext=ov.querySelector('#fm-gal-next');
  const POS={frente:'Frente',trasera:'Atrás',derecho:'Lado derecho',izquierdo:'Lado izquierdo',atras:'Atrás',derecha:'Lado derecho',izquierda:'Lado izquierdo'};
  function pintar(){
    const it=items[i];
    const src=typeof it==='string'?it:it.src;
    const meta=(typeof it==='object'&&it.meta)||{};
    const nota=(typeof it==='object'&&(it.nota||meta.nota))||'';
    stage.querySelectorAll('video').forEach(v=>{try{v.pause();}catch(e){}});
    stage.innerHTML=it.video
      ?`<video src="${it.video}" controls playsinline preload="metadata" style="max-width:100%;max-height:100%;background:#000"></video>`
      :`<img src="${src}" style="max-width:100%;max-height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none">`;
    cnt.textContent=items.length>1?`${i+1} de ${items.length}`:'Evidencia';
    bPrev.disabled=i===0;bNext.disabled=i===items.length-1;
    bPrev.style.opacity=i===0?'.35':'1';bNext.style.opacity=i===items.length-1?'.35':'1';
    if(items.length<2){bPrev.style.display='none';bNext.style.display='none';}
    const datos=[
      ['Qué es',POS[meta.posicion]||POS[meta.angulo]||(it.video?'Video':(meta.tipo==='checklist'?'Check list':''))],
      ['Código',meta.codigo],['Fecha',meta.fecha],['Hora',meta.hora],
      ['Vehículo',meta.eco&&meta.eco!=='—'?`ECO ${meta.eco}`:''],['Usuario',meta.usuario&&meta.usuario!=='—'?meta.usuario:''],
      ['GPS',meta.gps?`${meta.gps.lat}, ${meta.gps.lng}${meta.gps.acc?' (±'+meta.gps.acc+'m)':''}`:''],
      ['Tamaño',it.tamano?_fmTamTxt(it.tamano):''],
    ].filter(([,v])=>v);
    info.innerHTML=`
      ${nota?`<div style="background:rgba(255,255,255,.08);border-radius:8px;padding:8px 10px;color:#fff;font-size:13px;margin-bottom:8px;line-height:1.4">${esc(nota)}</div>`:''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${datos.map(([l,v])=>`
        <div><div style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B">${l}</div>
        <div style="font-size:11.5px;font-weight:700;color:#E2E8F0;font-family:'JetBrains Mono',monospace;word-break:break-all">${esc(v)}</div></div>`).join('')}</div>
      ${meta.gps?`<button onclick="window.open('https://maps.google.com/?q=${meta.gps.lat},${meta.gps.lng}','_blank')" style="${btnCss};width:100%;margin-top:10px;padding:10px;font-size:12px">Ver ubicación en Google Maps</button>`:''}`;
    if(!datos.length&&!nota)info.style.display='none';else info.style.display='';
  }
  const ir=(d)=>{const n=i+d;if(n<0||n>=items.length)return;i=n;pintar();};
  bPrev.onclick=()=>ir(-1);bNext.onclick=()=>ir(1);
  let x0=null;
  stage.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;},{passive:true});
  stage.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)ir(dx<0?1:-1);});
  const onKey=(e)=>{if(e.key==='ArrowLeft')ir(-1);else if(e.key==='ArrowRight')ir(1);else if(e.key==='Escape')cerrar();};
  const onPop=()=>cerrar(true);
  function cerrar(desdePop){
    window.removeEventListener('keydown',onKey);window.removeEventListener('popstate',onPop);
    stage.querySelectorAll('video').forEach(v=>{try{v.pause();}catch(e){}});
    ov.remove();
    if(!desdePop&&history.state&&history.state.fmGal){try{history.back();}catch(e){}}
  }
  ov.querySelector('#fm-gal-x').onclick=()=>cerrar();
  window.addEventListener('keydown',onKey);
  try{history.pushState({fmGal:1},'');}catch(e){}
  window.addEventListener('popstate',onPop); // botón "atrás" de Android cierra el visor
  pintar();
};

// ── GUARDAR SOLICITUD ──
// ── ACTUALIZACIÓN SILENCIOSA ─────────────────────────────────────
function recargarSiSeguro(){
  const key='sw_recargado_'+(navigator.serviceWorker?.controller?.scriptURL||'').slice(-10);
  if(localStorage.getItem(key)) return;
  localStorage.setItem(key,'1');
  setTimeout(()=>localStorage.removeItem(key), 10000);
  const vistaActual = vistaAct || '';
  const formsAbiertos = ['solicitud','chksemanal','util'].includes(vistaActual);
  if(formsAbiertos){
    const unsub = setInterval(() => {
      const v = vistaAct || '';
      if(!['solicitud','chksemanal','util'].includes(v)){
        clearInterval(unsub);
        window.location.reload();
      }
    }, 3000);
    setTimeout(() => clearInterval(unsub), 600000);
  } else {
    window.location.reload();
  }
}

window.fmGuardar=async function(){
  const tipoR=document.getElementById('fm-tipo')?.value;
  const tipoC=document.getElementById('fm-tipo-c')?.value?.trim();
  const tipo=tipoR==='__c'?(tipoC||'Personalizado'):tipoR;
  const desc=document.getElementById('fm-desc')?.value?.trim();
  const km=document.getElementById('fm-km')?.value?.trim();

  // ── VALIDACIONES OBLIGATORIAS ──
  const faltanAngulosSol=angulosBasicosFaltantes(solState.evFotos);
  if(faltanAngulosSol.length>0){
    toast(`Faltan ${faltanAngulosSol.length} fotos principales: ${faltanAngulosSol.map(a=>a.label).join(', ')}`,'err');
    document.getElementById('fm-angulos-grid')?.scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }
  if(!tipo){
    toast('Selecciona el tipo de solicitud','err');
    document.getElementById('fm-tipo')?.focus();
    return;
  }
  if(!desc){
    toast('Describe el problema o servicio','err');
    document.getElementById('fm-desc')?.focus();
    return;
  }
  if(!km||isNaN(Number(km))||Number(km)<0){
    toast('El kilometraje actual es obligatorio','err');
    document.getElementById('fm-km')?.focus();
    return;
  }

  const btn=document.getElementById('fm-btn-guardar');
  if(btn){btn.disabled=true;btn.textContent='Guardando…';}
  const solId=solState.solId||(solState.solId=_fmNuevoId());
  const docObj={
    solicitudId:solId,
    vehiculoId:miVeh?.id||'',vehiculoEco:miVeh?.eco||'',
    vehiculo:`${miVeh?.eco} · ${miVeh?.unidad||''}`,
    placas:miVeh?.placas||'',
    tipo,prioridad:solState.prior,descripcion:desc,
    kilometrajeReportado:km||'',
    gasolina:fmSinCombustible(miVeh)?null:solState.gasolina,
    tipoUnidad:miVeh?.tipo==='maquinaria'?'maquinaria':(['camioneta','camion'].includes(miVeh?.tipo)?'troca':'auto'),
    estatus:'Solicitud',
    solicitante:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
    creadoPor:window.auth?.currentUser?.email||'',
    creadoEn:new Date().toISOString(),
    numFotos:(solState.evFotos||[]).length,
    numVideos:(solState.videos||[]).length,
    sinChecklist:true,
    origenApp:'movil',
    almacenamiento:'supabase',
  };
  const fotos=(solState.evFotos||[]).map(f=>{
    const ang=f?.meta?.angulo||null;
    return {dataUrl:f.src,meta:f.meta||{},nota:f.nota||'',categoria:ang?'principal':'adicional',posicion:ang?_FM_POS_ANGULO[ang]||null:null};
  });
  const videos=(solState.videos||[]).map(v=>({blob:v.file,nombre:v.file?.name||'',mime:v.file?.type||'',tamano:v.file?.size||0,meta:v.meta||{},nota:v.nota||''}));
  const item={docObj,fotos,videos};

  const terminar=async(okMsg,tipoToast)=>{
    (solState.videos||[]).forEach(v=>{try{if(v.url)URL.revokeObjectURL(v.url);}catch(e){}});
    _draftClear(_DRAFT.SOL);
    toast(okMsg,tipoToast);
    setTimeout(()=>fmVista('vehiculo'),1200);
  };

  if(!onlineStatus){
    try{
      await _solEncolar(item);
      await terminar('Sin conexión — guardada en el teléfono, se enviará al recuperar señal','warn');
    }catch(e){
      toast(e.message||'No se pudo guardar en el teléfono','err');
      if(btn){btn.disabled=false;btn.textContent='Crear solicitud';}
    }
    return;
  }
  const prog=_fmProgresoAbrir();
  try{
    const creada=await _solSubir(item,prog.actualizar);
    prog.cerrar();
    if(km&&miVeh&&miVeh.id&&!String(miVeh.id).startsWith('eco-')){
      // El catálogo de vehículos sigue en Firestore: solo se actualiza el KM.
      try{await db.collection(C.VEHS).doc(miVeh.id).update({km:Number(km)});}catch(e){}
    }
    await cargarMisSols();
    await terminar(`Solicitud ${creada?.folio||''} creada correctamente`.replace('  ',' '),'ok');
  }catch(e){
    prog.cerrar();
    console.error('[MOVIL guardar]',e);
    try{
      await _solEncolar(item);
      await terminar('No se pudo enviar — quedó guardada en el teléfono para reintentar','warn');
    }catch(e2){
      toast('Error al guardar: '+(e2.message||e.message||e),'err');
      if(btn){btn.disabled=false;btn.textContent='Crear solicitud';}
    }
  }
};

// Ángulo de la app → posición en Supabase
const _FM_POS_ANGULO={frente:'frente',atras:'trasera',derecha:'derecho',izquierda:'izquierdo'};

// ── Pantalla de progreso de subida ──
function _fmProgresoAbrir(titulo){
  const ov=document.createElement('div');
  ov.id='fm-subida-ov';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.75);z-index:1000003;display:flex;align-items:center;justify-content:center;padding:24px';
  ov.innerHTML=`<div style="background:#fff;border-radius:16px;padding:22px;width:100%;max-width:340px;text-align:center;font-family:inherit">
    <div style="font-size:15px;font-weight:900;color:#0A1628;margin-bottom:4px">${titulo||'Enviando solicitud'}</div>
    <div id="fm-subida-txt" style="font-size:12px;color:#64748B;margin-bottom:14px;min-height:16px">Preparando…</div>
    <div style="height:10px;background:#E2E8F0;border-radius:100px;overflow:hidden"><div id="fm-subida-bar" style="height:100%;width:0%;background:#2563EB;transition:width .2s"></div></div>
    <div id="fm-subida-pct" style="font-size:20px;font-weight:900;color:#1E3A5F;margin-top:10px">0%</div>
    <div style="font-size:10.5px;color:#94A3B8;margin-top:8px;line-height:1.4">No cierres la app. Si la señal se cae, la subida continúa sola.</div>
  </div>`;
  document.body.appendChild(ov);
  return {
    actualizar(txt,pct){
      const t=document.getElementById('fm-subida-txt');if(t&&txt)t.textContent=txt;
      const p=Math.max(0,Math.min(100,Math.round(pct||0)));
      const b=document.getElementById('fm-subida-bar');if(b)b.style.width=p+'%';
      const n=document.getElementById('fm-subida-pct');if(n)n.textContent=p+'%';
    },
    cerrar(){ const o=document.getElementById('fm-subida-ov'); if(o)o.remove(); },
  };
}

function _fmLimpiaNombre(x){ return String(x||'').replace(/[^A-Za-z0-9_-]/g,'').slice(0,40)||'x'; }
function _fmExtVideo(v){
  const n=String(v.nombre||'');const m=n.match(/\.([A-Za-z0-9]{2,5})$/);
  if(m)return m[1].toLowerCase();
  const t=String(v.mime||'');
  if(t.includes('quicktime'))return 'mov';
  if(t.includes('webm'))return 'webm';
  if(t.includes('3gpp'))return '3gp';
  if(t.includes('matroska'))return 'mkv';
  return 'mp4';
}
function _fmMimeVideo(v){
  if(v.mime)return v.mime;
  const e=_fmExtVideo(v);
  return {mov:'video/quicktime',webm:'video/webm','3gp':'video/3gpp',mkv:'video/x-matroska'}[e]||'video/mp4';
}

// ── Sube una solicitud completa a Supabase ──
// item={docObj,fotos:[{dataUrl,meta,nota,categoria,posicion,ruta?,tamano?}],videos:[{blob,nombre,mime,tamano,meta,nota,ruta?}]}
// Marca ruta en cada archivo ya subido, así un reintento no los vuelve a subir.
async function _solSubir(item,onProg){
  const tc=window.tcFlSb;
  if(!tc)throw new Error('Falta flotilla-supabase.js en la página');
  const d=item.docObj;
  const solId=d.solicitudId;
  const eco=_fmLimpiaNombre(d.vehiculoEco||'sin-eco');
  const base=`solicitudes/${eco}/${solId}`;
  const fotos=item.fotos||[];
  const videos=item.videos||[];
  const subidor=d.creadoPor||'';

  // Preparar blobs de fotos para conocer el total de bytes
  for(const f of fotos){
    if(!f.ruta&&!f._blob&&f.dataUrl){ f._blob=await (await fetch(f.dataUrl)).blob(); }
  }
  const pend=[
    ...fotos.filter(f=>!f.ruta).map(f=>({k:'foto',x:f,size:f._blob?.size||0})),
    ...videos.filter(v=>!v.ruta).map(v=>({k:'video',x:v,size:v.blob?.size||v.tamano||0})),
  ];
  const total=pend.reduce((a,p)=>a+p.size,0)||1;
  let hecho=0;
  const nVid=videos.length;
  let iFoto=0,iVid=0,nAdic=0;

  for(const p of pend){
    const enviar=(env)=>onProg&&onProg(
      p.k==='video'?`Subiendo video ${iVid} de ${nVid} · ${_fmTamTxt(p.size)}`:`Subiendo fotos (${iFoto} de ${fotos.length})`,
      ((hecho+Math.min(env,p.size))/total)*100);
    if(p.k==='foto'){
      iFoto++;
      const f=p.x;
      const nombre=f.categoria==='principal'
        ?`principal-${f.posicion||'x'}.jpg`
        :`adicional-${++nAdic}-${_fmLimpiaNombre(f.meta?.codigo)}.jpg`;
      const ruta=`${base}/${nombre}`;
      await tc.subirArchivo(tc.BUCKET_FOTOS,ruta,f._blob,'image/jpeg',(e)=>enviar(e));
      f.ruta=ruta;f.tamano=f._blob.size;
    } else {
      iVid++;
      const v=p.x;
      if(!v.blob)throw new Error('El video ya no está disponible en el teléfono');
      const ruta=`${base}/video-${iVid}-${_fmLimpiaNombre(v.meta?.codigo)}.${_fmExtVideo(v)}`;
      if(v.blob.size>VIDEO_MAX_BYTES){ v.omitido='pesa '+_fmTamTxt(v.blob.size); }
      else{
        try{ await tc.subirArchivo(tc.BUCKET_VIDEOS,ruta,v.blob,_fmMimeVideo(v),(e)=>enviar(e)); v.ruta=ruta;v.tamano=v.blob.size; }
        catch(e){ if(/413|maximum size|too large|exceeded/i.test(String(e&&e.message||e))) v.omitido='el servidor lo rechazó por pesado ('+_fmTamTxt(v.blob.size)+')'; else throw e; }
      }
    }
    hecho+=p.size;
  }
  onProg&&onProg('Registrando solicitud…',100);

  const datos=Object.assign({},d);
  const omitidos=videos.filter(v=>v.omitido);
  if(omitidos.length){ datos.videosNoSubidos=omitidos.map(v=>({nombre:v.file?.name||v.nombre||'video',motivo:v.omitido}));
    datos.descripcion=(d.descripcion||'')+'\n[Nota: '+omitidos.length+' video(s) no se subieron porque pesaban demasiado; pídelos por otro medio si se necesitan.]'; }
  const row={
    id:solId,
    vehiculo_id:d.vehiculoId||null,
    eco:String(d.vehiculoEco||''),
    placas:d.placas||null,
    km:Number(d.kilometrajeReportado)||null,
    tipo:d.tipo||null,
    descripcion:datos.descripcion||d.descripcion||null,
    estado:d.estatus||'Solicitud',
    creado_por:d.creadoPor||null,
    creado_por_nombre:d.solicitante||null,
    datos,
    creado_en:d.creadoEn||new Date().toISOString(),
  };
  const creada=await tc.crearSolicitud(row);
  const evRows=[
    ...fotos.map(f=>({solicitud_id:solId,categoria:f.categoria,posicion:f.categoria==='principal'?f.posicion:null,medio:'foto',bucket:tc.BUCKET_FOTOS,ruta:f.ruta,mime:'image/jpeg',tamano_bytes:f.tamano||null,nota:f.nota||null,subido_por:subidor,meta:f.meta||{}})),
    ...videos.filter(v=>v.ruta).map(v=>({solicitud_id:solId,categoria:'adicional',posicion:null,medio:'video',bucket:tc.BUCKET_VIDEOS,ruta:v.ruta,mime:_fmMimeVideo(v),tamano_bytes:v.tamano||null,nota:v.nota||null,subido_por:subidor,meta:v.meta||{}})),
  ];
  await tc.registrarEvidencias(evRows);
  fotos.forEach(f=>{delete f._blob;});
  return creada;
}

// ══════════════════════════════════════════
// VISTA 3 — MIS TAREAS
// ══════════════════════════════════════════
// ══════════════════════════════════════════
// SEGUIMIENTO DE SERVICIOS (Tareas) — solo el responsable de servicio
// ══════════════════════════════════════════
// Alejandro ve todas las solicitudes, sube evidencias del trabajo realizado
// (ligadas a cada solicitud) y, si fue taller interno, libera el vehículo.
const RESP_SERVICIO_FLOTILLA=['flotillatecnocontrol@gmail.com'];
function esRespServicio(){
  const email=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
  return RESP_SERVICIO_FLOTILLA.includes(email);
}
let solsServicio=null, solsServicioFiltro='abiertas', solsServicioCargando=false;
async function cargarSolsServicio(){
  if(!window.tcFlSb||solsServicioCargando)return;
  solsServicioCargando=true;
  try{
    solsServicio=await window.tcFlSb.listarSolicitudes({abiertas:solsServicioFiltro==='abiertas',limit:150});
  }catch(e){
    console.warn('[FL servicio]',e);
    if(solsServicio===null)solsServicio=[];
    toast('No se pudieron cargar las solicitudes','err');
  }
  solsServicioCargando=false;
  if(vistaAct==='tareas')renderTareas();
}
window.fmSrvFiltro=function(f){solsServicioFiltro=f;solsServicio=null;cargarSolsServicio();renderTareas();};
window.fmSrvRecargar=function(){solsServicio=null;cargarSolsServicio();renderTareas();};

function _fmSolCerrada(s){ return (window.tcFlSb?.ESTADOS_CERRADOS||['Cerrada','Rechazada','Cancelada']).includes(s.estatus); }
// Liberable: taller interno, en etapa de servicio y aún no liberado
function _fmSolLiberable(s){ return !!s.tallerInterno&&(window.tcFlSb?.ESTADOS_TALLER||['Servicio','Pagos','Cierre']).includes(s.estatus)&&!s.liberadoEn; }

function fmServicioFlotillaHTML(){
  if(!esRespServicio())return '';
  if(solsServicio===null&&!solsServicioCargando)setTimeout(cargarSolsServicio,0);
  const lista=solsServicio||[];
  const chip=(k,t)=>`<button onclick="fmSrvFiltro('${k}')" style="padding:6px 12px;border-radius:100px;border:1.5px solid ${solsServicioFiltro===k?'#1E3A5F':'#E2E8F0'};background:${solsServicioFiltro===k?'#1E3A5F':'#fff'};color:${solsServicioFiltro===k?'#fff':'#475569'};font-size:11px;font-weight:800;font-family:inherit;cursor:pointer">${t}</button>`;
  let h=`<div class="fm-sec-hd"><div><div class="fm-sec-t">Seguimiento de solicitudes</div><div class="fm-sec-s">${solsServicio===null?'Cargando…':lista.length+' solicitud(es)'}</div></div>
    <button onclick="fmSrvRecargar()" class="fm-btn ghost fm-btn-sm" style="width:auto;margin:0;padding:6px 12px">Actualizar</button></div>
    <div style="display:flex;gap:6px;margin-bottom:12px">${chip('abiertas','Abiertas')}${chip('todas','Todas')}</div>`;
  if(solsServicio===null)return h+'<div style="font-size:12px;color:#94A3B8;padding:4px 2px 20px">Cargando solicitudes…</div>';
  if(!lista.length)return h+'<div style="font-size:12px;color:#94A3B8;padding:4px 2px 20px">No hay solicitudes en este filtro.</div>';
  h+=lista.map(s=>{
    const cerrada=_fmSolCerrada(s);
    const nServ=(s.evidenciasServicio||[]).length;
    const urg=s.prioridad==='Urgente'||s.prioridad==='Alta';
    const borde=cerrada?'#E2E8F0':urg?'#FCA5A5':(s.tallerInterno||s.tallerExterno)?'#FDE68A':'#BFDBFE';
    return `<div style="border:1.5px solid ${borde};border-radius:12px;padding:13px;margin-bottom:10px;background:#fff">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
        <span style="font-size:11px;font-weight:900;color:#1E3A5F;font-family:'JetBrains Mono',monospace">${esc(s.folio||'—')}</span>
        ${badge(s.estatus)}
      </div>
      <div style="font-size:14px;font-weight:800;color:#0A1628;line-height:1.3">ECO ${esc(s.eco||s.vehiculoEco||'—')} · ${esc(s.tipo||'—')}</div>
      <div style="font-size:11.5px;color:#64748B;margin:3px 0 6px">${hF(s.creadoEn)} · ${esc(s.prioridad||'Normal')} · ${esc(s.solicitante||'')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        ${s.tallerInterno?'<span style="font-size:9.5px;font-weight:800;background:#DBEAFE;color:#1E40AF;padding:2px 8px;border-radius:8px">TALLER INTERNO</span>':''}
        ${s.tallerExterno?'<span style="font-size:9.5px;font-weight:800;background:#FEF3C7;color:#92400E;padding:2px 8px;border-radius:8px">TALLER EXTERNO</span>':''}
        <span style="font-size:9.5px;font-weight:800;background:${nServ?'#DCFCE7':'#F1F5F9'};color:${nServ?'#15803D':'#64748B'};padding:2px 8px;border-radius:8px">${nServ} evidencia(s) de servicio</span>
      </div>
      ${s.descripcion?`<div style="font-size:12px;color:#334155;background:#F8FAFD;border-radius:8px;padding:8px 10px;margin-bottom:10px;line-height:1.4">${esc(String(s.descripcion).slice(0,180))}${String(s.descripcion).length>180?'…':''}</div>`:''}
      ${s.liberadoEn?`<div style="font-size:11px;font-weight:700;color:#15803D;margin-bottom:8px">Vehículo liberado ${hF(s.liberadoEn)}</div>`:''}
      <div style="display:grid;grid-template-columns:${_fmSolLiberable(s)?'1fr 1fr 1fr':'1fr 1fr'};gap:6px">
        <button onclick="fmVerSol('${s.id}')" class="fm-btn ghost fm-btn-sm" style="margin:0">Ver</button>
        ${cerrada?'':`<button onclick="fmSrvAbrirEvidencia('${s.id}')" class="fm-btn primary fm-btn-sm" style="margin:0">Subir evidencia</button>`}
        ${_fmSolLiberable(s)?`<button onclick="fmSrvLiberar('${s.id}')" class="fm-btn fm-btn-sm" style="margin:0;background:#15803D;color:#fff;border:none">Liberar</button>`:''}
      </div>
    </div>`;
  }).join('');
  return h+'<div style="height:6px"></div>';
}

// Técnicos: sus folios pendientes (solicitudes que no se han cerrado)
function fmMisFoliosHTML(){
  if(esRespServicio())return '';
  const pend=(misSols||[]).filter(s=>!_fmSolCerrada(s));
  if(!pend.length)return '';
  return `<div class="fm-sec-hd"><div><div class="fm-sec-t">Mis folios pendientes</div><div class="fm-sec-s">${pend.length} solicitud(es) en proceso</div></div></div>
    ${pend.map(s=>`<div class="fm-sol-card" onclick="fmVerSol('${s.id}')">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
        <div class="fm-sol-tipo">${s.folio?esc(s.folio)+' · ':''}${esc(s.tipo||'—')}</div>
        ${badge(s.estatus)}
      </div>
      <div class="fm-sol-meta">${hF(s.creadoEn)} · ${esc(s.prioridad||'Normal')}${s.tallerInterno?' · Taller interno':''}${s.tallerExterno?' · Taller externo':''}</div>
    </div>`).join('')}
    <div style="height:10px"></div>`;
}

function _fmBuscarSol(id){
  return (misSols||[]).find(x=>x.id===id)||(solsServicio||[]).find(x=>x.id===id)||null;
}

// ── Subir evidencia del servicio realizado ──
let srvState={solId:'',fotos:[],videos:[]};
window.fmSrvAbrirEvidencia=function(id){
  const s=_fmBuscarSol(id);if(!s)return;
  srvState={solId:id,fotos:[],videos:[]};
  const ov=document.createElement('div');ov.className='fm-ov';ov.id='fm-srv-ov';
  ov.innerHTML=`<div class="fm-sheet">
    <div class="fm-sheet-hd"><h3>Evidencia del servicio · ${esc(s.folio||'')}</h3><button class="fm-sheet-x" onclick="fmSrvCerrar()">✕</button></div>
    <div class="fm-sheet-body">
      <div style="font-size:12px;color:#64748B;margin-bottom:10px">ECO ${esc(s.eco||s.vehiculoEco||'')} · ${esc(s.tipo||'')}</div>
      <div class="fm-fld"><label>¿Qué se hizo? <span style="color:#DC2626">*</span></label>
        <textarea id="fm-srv-txt" placeholder="Describe el trabajo realizado, refacciones, pendientes…"></textarea></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
        <button onclick="fmSrvCapturar('foto')" class="fm-btn ghost" style="margin:0">Foto</button>
        <button onclick="fmSrvCapturar('video')" class="fm-btn ghost" style="margin:0">Video</button>
      </div>
      <div id="fm-srv-lista"></div>
      <button onclick="fmSrvEnviar()" id="fm-srv-btn" class="fm-btn primary" style="margin-top:8px">Guardar evidencia</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  _fmSrvPintar();
};
window.fmSrvCerrar=function(){
  srvState.videos.forEach(v=>{try{URL.revokeObjectURL(v.url);}catch(e){}});
  document.getElementById('fm-srv-ov')?.remove();
};
function _fmSrvGaleria(){
  return [...srvState.fotos.map(f=>({src:f.dataUrl,meta:f.meta,nota:f.nota})),...srvState.videos.map(v=>({video:v.url,meta:v.meta,nota:v.nota,tamano:v.blob.size}))];
}
window.fmSrvVer=function(i){fmGaleria(_fmSrvGaleria(),i);};
function _fmSrvPintar(){
  const w=document.getElementById('fm-srv-lista');if(!w)return;
  const items=[...srvState.fotos.map((f,i)=>({k:'foto',i,f})),...srvState.videos.map((v,i)=>({k:'video',i,f:v}))];
  if(!items.length){w.innerHTML='<div style="font-size:11px;color:#94A3B8;padding:4px 2px">Agrega al menos una foto o video del trabajo.</div>';return;}
  w.innerHTML=items.map((x,gi)=>`<div style="border:1.5px solid #E2E8F0;border-radius:10px;padding:8px;margin-bottom:8px">
    <div style="display:flex;align-items:center;gap:10px">
      <div onclick="fmSrvVer(${gi})" style="width:50px;height:50px;border-radius:8px;overflow:hidden;background:#0A1628;display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer">
        ${x.k==='foto'?`<img src="${x.f.dataUrl}" style="width:100%;height:100%;object-fit:cover">`:'<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg>'}
      </div>
      <div style="flex:1;font-size:12px;font-weight:700">${x.k==='foto'?'Foto':'Video · '+_fmTamTxt(x.f.blob.size)}</div>
      <button onclick="fmSrvQuitar('${x.k}',${x.i})" style="padding:6px 10px;background:#FEE2E2;color:#B91C1C;border:none;border-radius:8px;font-size:11px;font-weight:700;font-family:inherit">Quitar</button>
    </div>
    <input type="text" value="${esc(x.f.nota||'')}" placeholder="Nota (opcional)" oninput="fmSrvNota('${x.k}',${x.i},this.value)" style="width:100%;margin-top:8px;padding:8px 10px;border:1.5px solid #E2E8F0;border-radius:8px;font-size:12px;font-family:inherit;box-sizing:border-box">
  </div>`).join('');
}
window.fmSrvNota=function(k,i,v){const a=k==='video'?srvState.videos:srvState.fotos;if(a[i])a[i].nota=String(v||'').slice(0,300);};
window.fmSrvQuitar=function(k,i){
  if(k==='video'){try{URL.revokeObjectURL(srvState.videos[i].url);}catch(e){}srvState.videos.splice(i,1);}else srvState.fotos.splice(i,1);
  _fmSrvPintar();
};
window.fmSrvCapturar=function(kind){
  const inp=document.createElement('input');
  inp.type='file';inp.accept=kind==='video'?'video/*':'image/*';inp.style.display='none';
  document.body.appendChild(inp);
  inp.onchange=async function(){
    const file=this.files&&this.files[0];document.body.removeChild(inp);if(!file)return;
    if(kind==='video'&&file.size>VIDEO_MAX_BYTES){toast('El video pesa '+_fmTamTxt(file.size)+' — el máximo es '+VIDEO_MAX_TXT+'. Graba uno más corto.','err');return;}
    const s=_fmBuscarSol(srvState.solId)||{};
    const gps=await getGPS();
    const now=new Date();
    const meta={codigo:genCod(),fecha:now.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'}),
      hora:now.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),timestamp:now.toISOString(),
      gps,eco:s.eco||s.vehiculoEco||'—',usuario:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',tipo:'servicio'};
    if(kind==='video'){
      srvState.videos.push({blob:file,nombre:file.name,mime:file.type,meta,nota:'',url:URL.createObjectURL(file)});
    } else {
      const rd=new FileReader();
      const dataUrl=await new Promise(r=>{rd.onload=e=>r(e.target.result);rd.readAsDataURL(file);});
      srvState.fotos.push({dataUrl:await comprimirBase64(dataUrl,2048,0.92),meta,nota:''});
    }
    _fmSrvPintar();
  };
  inp.click();
};
window.fmSrvEnviar=async function(){
  const txt=document.getElementById('fm-srv-txt')?.value?.trim();
  if(!txt){toast('Describe qué se hizo','err');return;}
  if(!srvState.fotos.length&&!srvState.videos.length){toast('Agrega al menos una foto o video','err');return;}
  if(!onlineStatus){toast('Necesitas conexión para subir la evidencia','err');return;}
  const tc=window.tcFlSb;const s=_fmBuscarSol(srvState.solId);if(!tc||!s)return;
  const btn=document.getElementById('fm-srv-btn');if(btn){btn.disabled=true;btn.textContent='Subiendo…';}
  const prog=_fmProgresoAbrir('Subiendo evidencia');
  try{
    const autor=window.auth?.currentUser?.email||'';
    const autorNombre=window.auth?.currentUser?.displayName||autor;
    const seg=await tc.agregarSeguimiento({solicitud_id:s.id,tipo:'evidencia_servicio',texto:txt,autor,autor_nombre:autorNombre,
      datos:{fotos:srvState.fotos.length,videos:srvState.videos.length}});
    const base=`solicitudes/${_fmLimpiaNombre(s.eco||s.vehiculoEco)}/${s.id}/servicio`;
    const arch=[...srvState.fotos.map(f=>({k:'foto',f})),...srvState.videos.map(v=>({k:'video',f:v}))];
    const blobs=await Promise.all(arch.map(async a=>a.k==='foto'?(await fetch(a.f.dataUrl)).blob():a.f.blob));
    const total=blobs.reduce((x,b)=>x+b.size,0)||1;let hecho=0;
    const rows=[];
    for(let n=0;n<arch.length;n++){
      const a=arch[n],b=blobs[n];
      const esVid=a.k==='video';
      const ext=esVid?_fmExtVideo(a.f):'jpg';
      const mime=esVid?_fmMimeVideo(a.f):'image/jpeg';
      const ruta=`${base}/${seg.id}-${n+1}-${_fmLimpiaNombre(a.f.meta?.codigo)}.${ext}`;
      const bucket=esVid?tc.BUCKET_VIDEOS:tc.BUCKET_FOTOS;
      await tc.subirArchivo(bucket,ruta,b,mime,(e)=>prog.actualizar(`Archivo ${n+1} de ${arch.length}`,((hecho+e)/total)*100));
      hecho+=b.size;
      rows.push({solicitud_id:s.id,categoria:'servicio',posicion:null,medio:esVid?'video':'foto',bucket,ruta,mime,tamano_bytes:b.size,nota:a.f.nota||null,subido_por:autor,meta:a.f.meta||{},seguimiento_id:seg.id});
    }
    await tc.registrarEvidencias(rows);
    prog.cerrar();
    fmSrvCerrar();
    toast('Evidencia guardada','ok');
    solsServicio=null;cargarSolsServicio();
  }catch(e){
    prog.cerrar();
    console.error('[FL srv evidencia]',e);
    toast('Error al subir: '+(e.message||e),'err');
    if(btn){btn.disabled=false;btn.textContent='Guardar evidencia';}
  }
};

// ── Liberar vehículo (solo taller interno) ──
window.fmSrvLiberar=async function(id){
  const s=_fmBuscarSol(id);if(!s)return;
  if(!_fmSolLiberable(s)){toast('Solo se liberan servicios de taller interno que estén en etapa de servicio','err');return;}
  const nota=prompt(`Liberar ECO ${s.eco||s.vehiculoEco} (${s.folio||''}).\nComentario de cierre (opcional):`,'');
  if(nota===null)return;
  try{
    const autor=window.auth?.currentUser?.email||'';
    const ahora=new Date().toISOString();
    // La solicitud sigue su curso (pagos/cierre en el portal); solo el vehículo queda activo.
    const fila=await window.tcFlSb.actualizarSolicitud(id,{liberado_por:autor,liberado_en:ahora});
    if(fila&&fila.datos){ await window.tcFlSb.actualizarSolicitud(id,{datos:Object.assign({},fila.datos,{liberadoPor:autor,liberadoEn:ahora})}); }
    await window.tcFlSb.agregarSeguimiento({solicitud_id:id,tipo:'liberacion',texto:nota||'Vehículo liberado del taller interno',autor,autor_nombre:window.auth?.currentUser?.displayName||autor,datos:{}});
    toast(`ECO ${s.eco||''} liberado — vuelve a estar activo`,'ok');
    solsServicio=null;cargarSolsServicio();
    cargarMisSols().then(()=>{if(vistaAct==='vehiculo')renderVehiculo();});
  }catch(e){toast('No se pudo liberar: '+(e.message||e),'err');}
};

function renderTareas(){
  const pend=misTareas.filter(t=>t.estatus!=='Completada'&&t.estatus!=='Cancelada');
  const urg=pend.filter(t=>t.prioridad==='Urgente'||t.prioridad==='Alta');
  setContent(
    fmGuardiaHTML()+
    fmViaticosHTML()+
    fmPermisosHTML()+
    fmServicioFlotillaHTML()+
    fmMisFoliosHTML()+
    fmOpsNoProgBtnHTML()+
    fmOpsServHTML()+
    fmRepObraHTML()+
    '<div class="fm-sec-hd"><div><div class="fm-sec-t">'+(misOpsServ.length?'Tareas de Flotilla':'Mis tareas')+'</div><div class="fm-sec-s">'+pend.length+' pendiente(s)'+(urg.length?' · '+urg.length+' urgente(s)':'')+'</div></div></div>'+
    (!pend.length?
      (misOpsServ.length?'<div style="font-size:12px;color:#94A3B8;padding:4px 2px 20px">Sin tareas de Flotilla pendientes.</div>':'<div class="fm-empty"><div class="fm-empty-ico" style="color:#15803D">'+IC.check+'</div><h3>Sin tareas pendientes</h3><p>No tienes tareas ni servicios asignados.</p></div>')
    :
      '<div style="display:flex;gap:8px;margin-bottom:14px;overflow-x:auto;padding-bottom:2px">'+
        '<div style="flex-shrink:0;background:#FEF3C7;border-radius:10px;padding:10px 14px;text-align:center;min-width:70px"><div style="font-size:20px;font-weight:900;color:#92400E">'+pend.filter(t=>t.estatus==='Pendiente').length+'</div><div style="font-size:9px;font-weight:700;color:#B45309">Pendientes</div></div>'+
        '<div style="flex-shrink:0;background:#DBEAFE;border-radius:10px;padding:10px 14px;text-align:center;min-width:70px"><div style="font-size:20px;font-weight:900;color:#1E40AF">'+pend.filter(t=>t.estatus==='En proceso').length+'</div><div style="font-size:9px;font-weight:700;color:#1D4ED8">En proceso</div></div>'+
        '<div style="flex-shrink:0;background:#EDE9FE;border-radius:10px;padding:10px 14px;text-align:center;min-width:70px"><div style="font-size:20px;font-weight:900;color:#5B21B6">'+pend.filter(t=>t.estatus==='En revisión').length+'</div><div style="font-size:9px;font-weight:700;color:#7C3AED">En revisión</div></div>'+
      '</div>'+
      pend.map(function(t){
        var esUrg=t.prioridad==='Urgente'||t.prioridad==='Alta';
        var borde=esUrg?'#FCA5A5':t.estatus==='En proceso'?'#BFDBFE':t.estatus==='En revisión'?'#C4B5FD':'#E2E8F0';
        var fondo=esUrg?'#FFF7F7':t.estatus==='En proceso'?'#F8FBFF':'#fff';
        var estColor=t.estatus==='En proceso'?'#1E40AF':t.estatus==='En revisión'?'#5B21B6':'#92400E';
        var estBg=t.estatus==='En proceso'?'#DBEAFE':t.estatus==='En revisión'?'#EDE9FE':'#FEF3C7';
        var ultComt=(t.comentarios||[]).slice(-1)[0];
        return '<div style="border:1.5px solid '+borde+';border-radius:12px;padding:13px;margin-bottom:10px;background:'+fondo+'">'+
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px">'+
            '<div style="font-size:13px;font-weight:800;color:#0A1628;flex:1;line-height:1.3">'+(t.titulo||'Tarea sin título')+'</div>'+
            '<span style="background:'+estBg+';color:'+estColor+';font-size:9px;font-weight:800;padding:2px 7px;border-radius:8px;flex-shrink:0;white-space:nowrap">'+(t.estatus||'Pendiente')+'</span>'+
          '</div>'+
          (t.descripcion?'<div style="font-size:12px;color:#475569;margin-bottom:8px;line-height:1.4">'+t.descripcion+'</div>':'')+
          '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">'+
            (t.prioridad&&t.prioridad!=='Normal'?'<span style="font-size:10px;font-weight:700;background:'+(esUrg?'#FEE2E2':'#F1F5F9')+';color:'+(esUrg?'#B91C1C':'#64748B')+';padding:2px 7px;border-radius:6px">'+t.prioridad+'</span>':'')+
            (t.vehiculoEco?'<span style="font-size:10px;color:#1D4ED8;background:#EFF6FF;padding:2px 7px;border-radius:6px;font-weight:700">ECO '+t.vehiculoEco+'</span>':'')+
            (t.fechaLimite?'<span style="font-size:10px;color:#64748B;background:#F8FAFD;padding:2px 7px;border-radius:6px">Límite: '+t.fechaLimite+'</span>':'')+
            (t.fechaCompromiso?'<span style="font-size:10px;color:#7C3AED;background:#EDE9FE;padding:2px 7px;border-radius:6px;font-weight:700">Compromiso: '+t.fechaCompromiso+'</span>':'')+
          '</div>'+
          (t.solicitudId?'<div style="background:#F8FAFD;border-radius:8px;padding:7px 10px;margin-bottom:10px;border:1px solid #E8EDF5;font-size:11px;cursor:pointer" onclick="fmVerTareaSol(\''+t.solicitudId+'\')"><span style="font-weight:700;color:#1D4ED8">Ver solicitud vinculada \u2192</span> <span style="color:#64748B">'+t.solicitudId.slice(0,8).toUpperCase()+'</span></div>':'')+
          (ultComt?'<div style="font-size:10px;color:#94A3B8;margin-bottom:8px">\u00daltimo comentario: "'+ultComt.texto.slice(0,50)+'\u2026"</div>':'')+
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:'+(t.fechaCompromiso?'0':'8px')+'">'+
            '<button onclick="fmTareaVerDetalle(\''+t.id+'\')" style="padding:8px;background:#EFF6FF;border:1.5px solid #BFDBFE;border-radius:8px;font-family:inherit;font-size:11px;font-weight:700;color:#1D4ED8;cursor:pointer">Ver detalle</button>'+
            '<button onclick="fmTareaEstatus(\''+t.id+'\')" style="padding:8px;background:#F0FDF4;border:1.5px solid #BBF7D0;border-radius:8px;font-family:inherit;font-size:11px;font-weight:700;color:#15803D;cursor:pointer">Cambiar estatus</button>'+
          '</div>'+
          (!t.fechaCompromiso?'<button onclick="fmTareaFechaCompromiso(\''+t.id+'\')" style="width:100%;padding:7px;background:#F5F3FF;border:1.5px solid #DDD6FE;border-radius:8px;font-family:inherit;font-size:11px;font-weight:700;color:#7C3AED;cursor:pointer;margin-top:8px">+ Establecer fecha compromiso</button>':'')+
        '</div>';
      }).join('')+
      '<div style="height:20px"></div>'
    )
  );
}

window.fmVerTareaSol=function(solId){fmVerSol(solId);};

window.fmTareaVerDetalle=async function(tareaId){
  var snap,t;
  try{snap=await db.collection(C.TAREAS).doc(tareaId).get();t={id:snap.id,...snap.data()};}
  catch(e){toast('Error al cargar tarea','err');return;}
  var ov=document.createElement('div');ov.className='fm-ov';
  var comtsHtml=(t.comentarios||[]).length?
    (t.comentarios||[]).map(function(c){return '<div style="background:#F8FAFD;border-radius:8px;padding:8px 10px;border:1px solid #E8EDF5;margin-bottom:5px"><div style="font-size:10px;font-weight:700;color:#1D4ED8;margin-bottom:2px">'+(c.autor||'—')+' <span style="color:#CBD5E1;font-weight:400">'+(c.fecha?c.fecha.slice(0,10):'')+'</span></div><div style="font-size:12.5px;color:#0A1628">'+c.texto+'</div></div>';}).join('')
    :'<div style="font-size:11px;color:#94A3B8;text-align:center;padding:8px">Sin comentarios</div>';
  var evsHtml=(t.evidencias||[]).length?
    (t.evidencias||[]).map(function(src){return '<img src="'+src+'" onclick="fmVerImg(\''+src+'\')" style="width:60px;height:60px;object-fit:cover;border-radius:9px;cursor:zoom-in;border:1.5px solid #E2E8F0">';}).join('')
    :'<div style="font-size:11px;color:#94A3B8">Sin evidencias</div>';
  ov.innerHTML='<div class="fm-sheet" style="max-height:90vh;overflow-y:auto">'+
    '<div class="fm-sheet-hd"><h3 style="font-size:14px">'+(t.titulo||'Tarea')+'</h3><button class="fm-sheet-x" onclick="this.closest(\'.fm-ov\').remove()">✕</button></div>'+
    '<div class="fm-sheet-body">'+
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">'+
        '<span style="background:#EDE9FE;color:#5B21B6;font-size:9.5px;font-weight:800;padding:2px 8px;border-radius:8px">'+(t.estatus||'Pendiente')+'</span>'+
        (t.prioridad?'<span style="font-size:9.5px;font-weight:700;padding:2px 8px;border-radius:8px;background:'+(t.prioridad==='Alta'||t.prioridad==='Urgente'?'#FEE2E2':'#F1F5F9')+';color:'+(t.prioridad==='Alta'||t.prioridad==='Urgente'?'#B91C1C':'#64748B')+'">'+t.prioridad+'</span>':'')+
      '</div>'+
      (t.descripcion?'<div style="background:#F8FAFD;border-radius:9px;padding:10px;font-size:13px;color:#475569;margin-bottom:12px;border:1px solid #E8EDF5">'+t.descripcion+'</div>':'')+
      (t.fechaLimite?'<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #F1F5F9"><span style="font-size:12px;color:#64748B;font-weight:600">Fecha límite</span><span style="font-size:12px;font-weight:700">'+t.fechaLimite+'</span></div>':'')+
      (t.fechaCompromiso?'<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #F1F5F9"><span style="font-size:12px;color:#7C3AED;font-weight:600">Compromiso</span><span style="font-size:12px;font-weight:700;color:#7C3AED">'+t.fechaCompromiso+'</span></div>':'')+
      '<div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin:14px 0 8px">Comentarios</div>'+
      '<div id="fm-td-comts" style="display:flex;flex-direction:column;gap:5px;max-height:160px;overflow-y:auto;margin-bottom:10px">'+comtsHtml+'</div>'+
      '<div style="display:flex;gap:7px;margin-bottom:14px">'+
        '<input id="fm-td-inp" placeholder="Agregar comentario…" style="flex:1;padding:9px 11px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:12px">'+
        '<button onclick="fmTareaEnviarComt(\''+tareaId+'\')" style="padding:9px 14px;background:#1D4ED8;color:#fff;border:none;border-radius:9px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer">Enviar</button>'+
      '</div>'+
      '<div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:8px">Evidencias</div>'+
      '<div id="fm-td-evs" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">'+evsHtml+'</div>'+
      '<label style="display:inline-flex;align-items:center;gap:6px;padding:8px 13px;background:#F8FAFD;border:1.5px dashed #CBD5E1;border-radius:9px;cursor:pointer;font-size:11px;font-weight:700;color:#475569;margin-bottom:14px">'+
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>'+
        ' Subir foto de evidencia'+
        '<input type="file" accept="image/*" multiple style="display:none" onchange="fmTareaSubirEv(this,\''+tareaId+'\')">'+
      '</label>'+
      (!t.fechaCompromiso?
        '<div style="background:#F5F3FF;border-radius:10px;padding:11px;border:1.5px solid #DDD6FE;margin-bottom:14px">'+
          '<div style="font-size:10px;font-weight:800;color:#7C3AED;margin-bottom:7px">Establecer fecha compromiso</div>'+
          '<div style="display:flex;gap:8px;align-items:center">'+
            '<input type="date" id="fm-td-fcomp" style="flex:1;padding:8px;border:1.5px solid #DDD6FE;border-radius:8px;font-family:inherit;font-size:12px">'+
            '<button onclick="fmTareaSetFcomp(\''+tareaId+'\')" style="padding:8px 12px;background:#7C3AED;color:#fff;border:none;border-radius:8px;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer">Guardar</button>'+
          '</div>'+
        '</div>'
      :'')+
    '</div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){if(e.target===ov)ov.remove();});
};

window.fmTareaEnviarComt=async function(tareaId){
  var inp=document.getElementById('fm-td-inp');
  var texto=inp&&inp.value?inp.value.trim():'';
  if(!texto)return;
  var yo=miPerfil;
  try{
    var snap=await db.collection(C.TAREAS).doc(tareaId).get();
    var t=snap.data();
    var comentarios=(t.comentarios||[]).concat([{texto:texto,autor:(yo&&yo.nombre)||yo.email||'Técnico',autorEmail:(yo&&yo.email)||'',fecha:new Date().toISOString()}]);
    await db.collection(C.TAREAS).doc(tareaId).update({comentarios:comentarios,actualizadoEn:new Date().toISOString()});
    if(t.creadoPor&&t.creadoPor!==yo.email){
      await db.collection('flotilla_notificaciones').add({solicitudId:t.solicitudId||'',para:t.creadoPor,vehiculoEco:t.vehiculoEco||'—',tipo:'tarea_comentario',mensaje:'Comentario del técnico en "'+t.titulo+'": "'+texto+'"',leido:false,creadaEn:new Date().toISOString()});
    }
    inp.value='';
    var cont=document.getElementById('fm-td-comts');
    if(cont){var snp2=await db.collection(C.TAREAS).doc(tareaId).get();var t2=snp2.data();cont.innerHTML=(t2.comentarios||[]).map(function(c){return '<div style="background:#F8FAFD;border-radius:8px;padding:8px 10px;border:1px solid #E8EDF5;margin-bottom:5px"><div style="font-size:10px;font-weight:700;color:#1D4ED8;margin-bottom:2px">'+(c.autor||'—')+' <span style="color:#CBD5E1;font-weight:400">'+(c.fecha?c.fecha.slice(0,10):'')+'</span></div><div style="font-size:12.5px;color:#0A1628">'+c.texto+'</div></div>';}).join('');}
    toast('Comentario enviado','ok');
  }catch(e){toast('Error: '+e.message,'err');}
};

window.fmTareaSubirEv=async function(input,tareaId){
  var files=Array.from(input.files);if(!files.length)return;
  toast('Subiendo evidencia…','ok');
  var nuevas=[];
  for(var i=0;i<files.length;i++){
    try{
      var b64=await (function(f){return new Promise(function(res,rej){var img=new Image();img.onload=function(){var c=document.createElement('canvas');var MAX=900;var sc=Math.min(1,MAX/Math.max(img.width,img.height));c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.72));};img.onerror=rej;img.src=URL.createObjectURL(f);});})(files[i]);
      nuevas.push(b64);
    }catch(e){console.warn(e);}
  }
  if(!nuevas.length)return;
  try{
    var snap=await db.collection(C.TAREAS).doc(tareaId).get();
    var evs=(snap.data()&&snap.data().evidencias||[]).concat(nuevas);
    await db.collection(C.TAREAS).doc(tareaId).update({evidencias:evs,actualizadoEn:new Date().toISOString()});
    var cont=document.getElementById('fm-td-evs');
    if(cont)cont.innerHTML=evs.map(function(src){return '<img src="'+src+'" onclick="fmVerImg(\''+src+'\')" style="width:60px;height:60px;object-fit:cover;border-radius:9px;cursor:zoom-in;border:1.5px solid #E2E8F0">';}).join('');
    toast(nuevas.length+' foto(s) guardada(s)','ok');
  }catch(e){toast('Error: '+e.message,'err');}
};

window.fmVerImg=function(src){var ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:9000;display:flex;align-items:center;justify-content:center;cursor:zoom-out';ov.innerHTML='<img src="'+src+'" style="max-width:95%;max-height:92vh;border-radius:10px">';ov.onclick=function(){ov.remove();};document.body.appendChild(ov);};

window.fmTareaEstatus=async function(tareaId){
  var snap=await db.collection(C.TAREAS).doc(tareaId).get();
  var t={id:snap.id,...snap.data()};
  var ov=document.createElement('div');ov.className='fm-ov';
  ov.innerHTML='<div class="fm-sheet"><div class="fm-sheet-hd"><h3>Cambiar estatus</h3><button class="fm-sheet-x" onclick="this.closest(\'.fm-ov\').remove()">✕</button></div><div class="fm-sheet-body"><div style="font-size:13px;font-weight:700;color:#0A1628;margin-bottom:12px">'+(t.titulo||'Tarea')+'</div>'+
    ['Pendiente','En proceso','En revisión','Completada','Cancelada'].map(function(est){return '<button onclick="fmTareaSetEst(\''+tareaId+'\',\''+est+'\',this)" style="display:block;width:100%;padding:12px 14px;border-radius:10px;border:1.5px solid '+(t.estatus===est?'#7C3AED':'#E2E8F0')+';background:'+(t.estatus===est?'#EDE9FE':'#fff')+';font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;text-align:left;color:'+(t.estatus===est?'#5B21B6':'#374151')+';margin-bottom:6px">'+(t.estatus===est?'\u2713 ':'')+est+'</button>';}).join('')+
  '</div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){if(e.target===ov)ov.remove();});
};

window.fmTareaSetEst=async function(tareaId,nuevoEst,btn){
  btn.disabled=true;
  try{
    await db.collection(C.TAREAS).doc(tareaId).update({estatus:nuevoEst,actualizadoEn:new Date().toISOString()});
    if(nuevoEst==='Completada'||nuevoEst==='En revisión'){
      var snap=await db.collection(C.TAREAS).doc(tareaId).get();
      var t=snap.data();
      if(t.creadoPor&&t.creadoPor!==miPerfil.email){
        await db.collection('flotilla_notificaciones').add({solicitudId:t.solicitudId||'',para:t.creadoPor,vehiculoEco:t.vehiculoEco||'—',tipo:nuevoEst==='Completada'?'tarea_completada':'tarea_revision',mensaje:'Tarea "'+(t.titulo||'—')+'" marcada como '+nuevoEst+' por '+(miPerfil&&miPerfil.nombre||'el técnico'),leido:false,creadaEn:new Date().toISOString()});
      }
    }
    toast('Estatus: '+nuevoEst,'ok');
    document.querySelector('.fm-ov:last-child')&&document.querySelector('.fm-ov:last-child').remove();
  }catch(e){toast('Error: '+e.message,'err');btn.disabled=false;}
};

window.fmTareaFechaCompromiso=function(tareaId){
  var ov=document.createElement('div');ov.className='fm-ov';
  ov.innerHTML='<div class="fm-sheet"><div class="fm-sheet-hd"><h3>Fecha compromiso</h3><button class="fm-sheet-x" onclick="this.closest(\'.fm-ov\').remove()">✕</button></div><div class="fm-sheet-body"><div style="font-size:12px;color:#475569;margin-bottom:12px">Establece la fecha en que te comprometes a finalizar esta tarea.</div><input type="date" id="fmfc-inp" style="width:100%;padding:10px;border:1.5px solid #DDD6FE;border-radius:9px;font-family:inherit;font-size:13px;box-sizing:border-box"><div style="display:flex;gap:8px;margin-top:12px"><button class="fm-btn ghost" onclick="this.closest(\'.fm-ov\').remove()">Cancelar</button><button onclick="fmTareaSetFcomp(\''+tareaId+'\')" style="flex:1;padding:10px;background:#7C3AED;color:#fff;border:none;border-radius:9px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer">Guardar</button></div></div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){if(e.target===ov)ov.remove();});
};

window.fmTareaSetFcomp=async function(tareaId){
  var fecha=(document.getElementById('fm-td-fcomp')||document.getElementById('fmfc-inp'))&&(document.getElementById('fm-td-fcomp')||document.getElementById('fmfc-inp')).value;
  if(!fecha){toast('Selecciona una fecha','err');return;}
  try{
    await db.collection(C.TAREAS).doc(tareaId).update({fechaCompromiso:fecha,actualizadoEn:new Date().toISOString()});
    var snap=await db.collection(C.TAREAS).doc(tareaId).get();var t=snap.data();
    if(t.creadoPor&&t.creadoPor!==miPerfil.email){
      await db.collection('flotilla_notificaciones').add({solicitudId:t.solicitudId||'',para:t.creadoPor,vehiculoEco:t.vehiculoEco||'—',tipo:'tarea_comentario',mensaje:((miPerfil&&miPerfil.nombre)||'El técnico')+' se compromete a finalizar "'+t.titulo+'" el '+fecha,leido:false,creadaEn:new Date().toISOString()});
    }
    toast('Fecha compromiso guardada','ok');
    document.querySelector('.fm-ov:last-child')&&document.querySelector('.fm-ov:last-child').remove();
  }catch(e){toast('Error: '+e.message,'err');}
};

// ══════════════════════════════════════════
// VISTA 4 — NOTIFICACIONES / AVISOS
// ══════════════════════════════════════════

// Marcar todas las notificaciones como leídas en Firestore
window.fmMarcarNotifLeidas = async function(){
  if(window.fmViaMarcarLeidas) window.fmViaMarcarLeidas();
  const sinLeer = (misPipelineNotif||[]).filter(n=>!n.leido);
  if(!sinLeer.length) return;
  try {
    const batch = [];
    for(const n of sinLeer){
      batch.push(db.collection('flotilla_notificaciones').doc(n.id).update({leido:true}));
    }
    await Promise.all(batch);
    // onSnapshot actualizará misPipelineNotif automáticamente
  } catch(e){ console.warn('[notif marcar leída]',e); }
};

function renderNotif(){
  const pipelineItems=(misPipelineNotif||[]).map(n=>{
    const tipoIco={validada:'ok',aprobada:'ok',cerrada:'ok',servicio:'ok',rechazada_val:'err',rechazada_apr:'err',pagos:'msg',pagado:'ok',comentario:'msg',tarea_nueva:'task',tarea_comentario:'msg',tarea_completada:'ok',tarea_revision:'msg'}[n.tipo]||'msg';
    const tipoBg={ok:'#DCFCE7',err:'#FEE2E2',msg:'#EDE9FE',task:'#FEF3C7'}[tipoIco]||'#F1F5F9';
    const tipoIcoSvg={ok:IC.check,err:IC.x,msg:IC.bell,task:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#92400E" stroke-width="2.2" stroke-linecap="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>`}[tipoIco]||IC.bell;
    return {
      ico:tipoIco, bg:tipoBg, icoSvg:tipoIcoSvg,
      t:n.mensaje||'Aviso de solicitud',
      s:`ECO ${n.vehiculoEco||'—'} · ${n.tipo||'—'}`,
      time:hF(n.creadaEn),
      unread:!n.leido,
      id:n.id,
      link:n.link||null,
    };
  });
  const items=[...(window.fmViaItemsNotif?window.fmViaItemsNotif():[]),...pipelineItems];
  const dv=hD(miVeh?.pv);
  if(dv!==null&&dv<90)items.unshift({ico:'warn',bg:'#FEF3C7',icoSvg:IC.alert,t:'Póliza de seguro',s:dv<0?'Póliza VENCIDA — renovar urgente':`Vence en ${dv} días`,time:'Hoy',unread:dv<0});

  setContent(`
    <div class="fm-sec-hd">
      <div>
        <div class="fm-sec-t">Avisos</div>
        <div class="fm-sec-s">${items.length} notificacion(es)</div>
      </div>
      ${(misPipelineNotif||[]).some(n=>!n.leido)||(window.fmViaNumAvisos&&window.fmViaNumAvisos())?`<button onclick="fmMarcarNotifLeidas()" style="padding:6px 12px;background:#EFF6FF;border:1.5px solid #BFDBFE;border-radius:8px;font-size:11px;font-weight:700;color:#1D4ED8;cursor:pointer">Marcar leídas</button>`:''}
    </div>
    ${!items.length?`<div class="fm-empty"><div class="fm-empty-ico" style="color:var(--color-text-secondary,#94A3B8)">${IC.bell}</div><h3>Sin avisos</h3><p>No hay notificaciones nuevas.</p></div>`:
    items.map(n=>`<div class="fm-notif ${n.unread?'unread':''}" ${n.link?`onclick="window.fmAbrirLigaNotif('${n.link.replace(/'/g,"\\'")}')" style="cursor:pointer"`:''}>
      <div class="fm-notif-ico" style="background:${n.bg};color:${n.ico==='ok'?'#15803D':n.ico==='err'?'#B91C1C':n.ico==='warn'?'#B45309':'#6D28D9'}">${n.icoSvg||IC.bell}</div>
      <div class="fm-notif-body">
        <div class="fm-notif-t">${n.t}</div>
        <div class="fm-notif-s">${n.s}</div>
        <div class="fm-notif-time">${n.time}</div>
        ${n.link?'<div style="font-size:11px;color:#2563EB;font-weight:700;margin-top:3px">Toca para abrir →</div>':''}
      </div>
    </div>`).join('')}
    <div style="height:20px"></div>
  `);
}
window.fmAbrirLigaNotif=function(link){
  if(link==='#viaticos'){ fmAbrirFlotante('viaticos'); return; }
  if(link==='#permisos'){ fmAbrirFlotante('permisos'); return; }
  // El link ya es relativo a la carpeta del portal (firmar.html?id=...) —
  // se resuelve contra la raíz del sitio (misma carpeta que flotilla-app.html)
  // y se abre en pestaña aparte, ya que Flotilla móvil es una PWA distinta.
  const base=location.href.replace(/flotilla-app\.html.*$/,'');
  window.open(new URL(link, base).href, '_blank');
};

// Videos, evidencias del servicio realizado y bitácora de seguimiento (Supabase)
function fmSolExtrasHTML(s){
  let h='';
  const thumb=(el,i,borde)=>`<div onclick="fmVerEvIdx(${i})" class="fm-ev-pill" style="flex-direction:column;width:70px;height:80px;justify-content:center;padding:4px;${borde}">${el}</div>`;
  const icoPlay='<svg width="24" height="24" viewBox="0 0 24 24" fill="#1E3A5F"><path d="M8 5v14l11-7z"/></svg>';
  if((s.videos||[]).length){
    const base=window._fmEvCache.length;
    s.videos.forEach(v=>window._fmEvCache.push({video:v.url,meta:v.meta||{},nota:v.nota||'',tamano:v.tamano}));
    h+=`<div style="margin-top:10px">
      <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:8px">Videos (${s.videos.length})</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${s.videos.map((v,i)=>thumb(icoPlay+`<span style="font-size:9px;color:#64748B;margin-top:4px">${_fmTamTxt(v.tamano)}</span>`,base+i,'')).join('')}</div>
    </div>`;
  }
  const serv=s.evidenciasServicio||[];
  if(serv.length){
    const base=window._fmEvCache.length;
    serv.forEach(e=>window._fmEvCache.push(e.medio==='video'?{video:e.url,meta:e.meta||{},nota:e.nota,tamano:e.tamano}:{src:e.url,meta:e.meta||{},nota:e.nota}));
    h+=`<div style="margin-top:10px">
      <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#15803D;margin-bottom:8px">Evidencias del servicio realizado (${serv.length})</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${serv.map((e,i)=>thumb(e.medio==='video'?icoPlay:`<img src="${e.url}" style="width:62px;height:62px;object-fit:cover;border-radius:6px">`,base+i,'background:#F0FDF4;border-color:#BBF7D0')).join('')}</div>
    </div>`;
  }
  const seg=s.seguimiento||[];
  if(seg.length){
    const ETQ={evidencia_servicio:'Evidencia de servicio',comentario:'Comentario',cambio_estado:'Cambio de estado',liberacion:'Vehículo liberado',modificacion:'Modificación'};
    h+=`<div style="margin-top:12px">
      <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:6px">Seguimiento</div>
      ${seg.map(x=>`<div style="border-left:3px solid #BFDBFE;padding:4px 0 8px 10px;margin-bottom:4px">
        <div style="font-size:11px;font-weight:800;color:#1E3A5F">${ETQ[x.tipo]||x.tipo} <span style="font-weight:600;color:#94A3B8">· ${hF(x.creado_en)}</span></div>
        ${x.texto?`<div style="font-size:12px;color:#0A0F1E;line-height:1.4">${esc(x.texto)}</div>`:''}
        <div style="font-size:10.5px;color:#64748B">${esc(x.autor_nombre||x.autor||'')}</div>
      </div>`).join('')}
    </div>`;
  }
  if(s.costoTotal>0){
    h+=`<div style="margin-top:10px;display:flex;justify-content:space-between;padding:10px 12px;background:#F8FAFD;border-radius:10px"><span style="font-size:12px;font-weight:700;color:#64748B">Costo total</span><span style="font-size:14px;font-weight:900;color:#0A1628">$${Number(s.costoTotal).toLocaleString('es-MX',{minimumFractionDigits:2})}</span></div>`;
  }
  return h;
}

// ── VER SOLICITUD EXISTENTE ──
window.fmVerSol=function(id){
  window._fmEvCache=[];
  const s=_fmBuscarSol(id);if(!s)return;
  const ov=document.createElement('div');ov.className='fm-ov';
  ov.innerHTML=`<div class="fm-sheet">
    <div class="fm-sheet-hd">
      <h3>${s.folio?esc(s.folio)+' · ':''}${s.tipo||'Solicitud'}</h3>
      <button class="fm-sheet-x" onclick="this.closest('.fm-ov').remove()">✕</button>
    </div>
    <div class="fm-sheet-body">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap">${badge(s.estatus)}<span style="font-size:12px;color:#64748B">${hF(s.creadoEn)}</span>${s.tallerInterno?'<span style="font-size:10px;font-weight:800;background:#DBEAFE;color:#1E40AF;padding:2px 8px;border-radius:8px">TALLER INTERNO</span>':''}${s.tallerExterno?'<span style="font-size:10px;font-weight:800;background:#FEF3C7;color:#92400E;padding:2px 8px;border-radius:8px">TALLER EXTERNO</span>':''}</div>
      ${[['Vehículo',s.vehiculo||'—'],['Prioridad',s.prioridad||'Normal'],['KM',s.kilometrajeReportado||'—'],['Gasolina',s.gasolina!=null?s.gasolina+'%':'—'],['Taller',s.taller||'Sin especificar']].map(([l,v])=>`
      <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #F1F5F9">
        <span style="font-size:12.5px;color:#64748B;font-weight:600">${l}</span>
        <span style="font-size:12.5px;font-weight:700;color:#0A0F1E">${v}</span>
      </div>`).join('')}
      <div style="padding:10px 0;border-bottom:1px solid #F1F5F9">
        <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:5px">Descripción</div>
        <div style="font-size:13.5px;color:#0A0F1E;line-height:1.5">${s.descripcion||'—'}</div>
      </div>
      ${s.comentarioRechazo?`<div style="background:#FEF2F2;border-radius:10px;padding:11px 13px;margin-top:12px"><div style="font-size:12px;font-weight:700;color:#B91C1C;margin-bottom:3px">Motivo de rechazo</div><div style="font-size:13px;color:#991B1B">${s.comentarioRechazo}</div></div>`:''}
      ${(()=>{
        // EVIDENCIAS GENERALES — índice global evita base64 en onclick
        if(!s.evidencias?.length)return'';
        const baseIdx=window._fmEvCache.length;
        s.evidencias.forEach((src,i)=>{const m=(s.evidenciasMeta||[])[i];window._fmEvCache.push({src,meta:m||null});});
        return`<div style="margin-top:14px">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:8px">Evidencias generales (${s.evidencias.length})</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${s.evidencias.map((src,i)=>{const m=(s.evidenciasMeta||[])[i];return`<div onclick="fmVerEvIdx(${baseIdx+i})" class="fm-ev-pill" style="flex-direction:column;width:70px;height:80px;justify-content:flex-start;padding:4px"><img src="${src}" style="width:60px;height:55px;object-fit:cover;border-radius:6px;display:block"><span style="font-size:8px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:64px">${m?.codigo||'Foto '+(i+1)}</span></div>`;}).join('')}</div>
        </div>`;
      })()}
      ${(()=>{
        const chkF=s.chkFotos||{};
        const chkEntries=Object.entries(chkF).filter(([k,v])=>v);
        if(!chkEntries.length)return'';
        const CHK=window.CHK_CATS_M={Cristales:['Medallón delantero','Vidrio trasero','Lat. der. delantero','Lat. der. trasero','Lat. izq. delantero','Lat. izq. trasero'],Espejos:['Retrovisor izquierdo','Retrovisor derecho','Espejo central'],Neumáticos:['Llanta del. der.','Llanta del. izq.','Llanta tra. der.','Llanta tra. izq.','Refacción'],Interiores:['Póliza / Manual','Radio','Pantallas','Asientos','Tablero','Tapetes'],Motor:['Batería','Tapón agua','Tapón radiador','Tapón dirección','Limpiaparabrisas en buen estado'],Cajuela:['Herramienta','Cables arranque','Extintor','Llave L','Llave cruz'],Legal:['Tarjeta circulación']};
        const getL=k=>{for(const items of Object.values(CHK)){const f=items.find(it=>it.toLowerCase().replace(/[^a-z0-9]/g,'')===k.toLowerCase().replace(/[^a-z0-9]/g,''));if(f)return f;}return k;};
        const baseIdx=window._fmEvCache.length;
        chkEntries.forEach(([k,src])=>window._fmEvCache.push({src,meta:{codigo:k,tipo:'checklist'}}));
        return`<div style="margin-top:10px">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#2563EB;margin-bottom:8px">Fotos checklist (${chkEntries.length})</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${chkEntries.map(([k,src],i)=>`<div onclick="fmVerEvIdx(${baseIdx+i})" class="fm-ev-pill" style="flex-direction:column;width:70px;height:80px;justify-content:flex-start;padding:4px;background:#EFF6FF;border-color:#BFDBFE"><img src="${src}" style="width:60px;height:55px;object-fit:cover;border-radius:6px;display:block"><span style="font-size:8px;margin-top:2px;color:#1D4ED8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:64px">${getL(k)}</span></div>`).join('')}</div>
        </div>`;
      })()}
      ${(()=>{
        const CHK=window.CHK_CATS_M={Cristales:['Medallón delantero','Vidrio trasero','Lat. der. delantero','Lat. der. trasero','Lat. izq. delantero','Lat. izq. trasero'],Espejos:['Retrovisor izquierdo','Retrovisor derecho','Espejo central'],Neumáticos:['Llanta del. der.','Llanta del. izq.','Llanta tra. der.','Llanta tra. izq.','Refacción'],Interiores:['Póliza / Manual','Radio','Pantallas','Asientos','Tablero','Tapetes'],Motor:['Batería','Tapón agua','Tapón radiador','Tapón dirección','Limpiaparabrisas en buen estado'],Cajuela:['Herramienta','Cables arranque','Extintor','Llave L','Llave cruz'],Legal:['Tarjeta circulación']};
        const getL=k=>{for(const items of Object.values(CHK)){const f=items.find(it=>it.toLowerCase().replace(/[^a-z0-9]/g,'')===k.toLowerCase().replace(/[^a-z0-9]/g,''));if(f)return f;}return k;};
        const noItems=Object.entries(s.checklist||{}).filter(([k,v])=>v==='no');
        const siItems=Object.entries(s.checklist||{}).filter(([k,v])=>v==='si');
        if(!noItems.length&&!siItems.length)return'';
        if(!noItems.length)return`<div style="margin-top:10px;padding:8px 11px;background:#F0FDF4;border-radius:8px;border:1px solid #BBF7D0;font-size:11.5px;font-weight:700;color:#15803D">Checklist: ${siItems.length} puntos sin novedad</div>`;
        return`<div style="margin-top:10px;padding:8px 11px;background:#FEF2F2;border-radius:8px;border:1px solid #FECACA">
          <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#B91C1C;margin-bottom:5px">Puntos con observación</div>
          ${noItems.map(([k])=>`<div style="font-size:11px;font-weight:600;color:#991B1B;padding:2px 0">• ${getL(k)}</div>`).join('')}
        </div>`;
      })()}
      ${fmSolExtrasHTML(s)}
      <div style="display:flex;gap:8px;margin-top:16px">
        <button onclick="fmGenerarPDF('${s.id}')" style="flex:1;padding:10px;background:#0A1628;border:none;border-radius:9px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;gap:6px">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          PDF
        </button>
        <button onclick="fmCompartirWA('${s.id}')" style="flex:1;padding:10px;background:#25D366;border:none;border-radius:9px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;gap:6px">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.528 5.855L0 24l6.335-1.652A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.891 0-3.659-.52-5.17-1.426l-.371-.22-3.763.981.999-3.668-.242-.379A9.956 9.956 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg>
          WhatsApp
        </button>
      </div>
      <button onclick="this.closest('.fm-ov').remove()" class="fm-btn ghost" style="margin-top:10px">Cerrar</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click',e=>{if(e.target===ov)ov.remove();});
};

// ── PERFIL ──
window.abrirPerfil=function(){
  const user=window.auth?.currentUser;
  const ov=document.createElement('div');ov.className='fm-ov';
  // Renderizar perfil con datos actualizados de Firestore
  function _renderPerfilContenido(ecosActuales){
    const ecosPills=ecosActuales.length
      ?`<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;justify-content:center">${ecosActuales.map(eco=>`<span style="display:inline-flex;align-items:center;gap:6px;background:#EFF6FF;border-radius:100px;padding:5px 14px;font-size:12px;font-weight:700;color:#1D4ED8">ECO ${eco}${ecosActuales.length>1&&String(eco)===String(miVeh?.eco)?' · actual':''}</span>`).join('')}</div>`
      :'<div style="margin-top:8px;font-size:11px;color:#EF4444;font-weight:700">Sin vehículo asignado</div>';
    const body=document.getElementById('fm-perfil-body');
    if(!body)return;
    body.innerHTML=`
      <div style="text-align:center;padding:16px 0 20px">
        <div style="width:64px;height:64px;border-radius:50%;background:#1E3A5F;color:#fff;font-size:24px;font-weight:800;display:flex;align-items:center;justify-content:center;margin:0 auto 12px">${(user?.displayName||user?.email||'?').charAt(0).toUpperCase()}</div>
        <div style="font-size:17px;font-weight:800">${user?.displayName||'—'}</div>
        <div style="font-size:13px;color:#64748B;margin-top:3px">${user?.email||'—'}</div>
        ${ecosPills}
      </div>
      ${!ecosActuales.length?`<button class="fm-btn primary" onclick="this.closest('.fm-ov').remove();fmVista('vehiculo')" style="margin-bottom:10px">Vincular mi vehículo</button>`:''}
      ${(esRolLibre()&&ecosActuales.length)?`<button class="fm-btn" style="margin-bottom:10px;background:#FEF2F2;color:#B91C1C;border:1.5px solid #FECACA;font-size:12px" onclick="window._desvinc()">Desvincular todas mis unidades</button>`:''}
      <button class="fm-btn danger" onclick="if(confirm('¿Cerrar sesión?')){Promise.resolve(window.tcSesion&&window.tcSesion.salir()).then(()=>window.auth.signOut()).then(()=>location.reload());}">Cerrar sesión</button>`;
  }
  ov.innerHTML=`<div class="fm-sheet">
    <div class="fm-sheet-hd"><h3>Mi perfil</h3><button class="fm-sheet-x" onclick="this.closest('.fm-ov').remove()">✕</button></div>
    <div class="fm-sheet-body" id="fm-perfil-body">
      <div style="text-align:center;padding:30px;color:#94A3B8;font-size:12px">Cargando…</div>
    </div>
  </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click',e=>{if(e.target===ov)ov.remove();});
  // Leer Firestore en tiempo real para mostrar ECO actualizado
  if(miPerfil?.email){
    db.collection(C.USUARIOS).where('email','==',miPerfil.email).get()
      .then(snap=>{
        if(!snap.empty){
          const u=snap.docs[0].data();
          const ecos=[
            ...(Array.isArray(u.ecosVinculados)?u.ecosVinculados.map(String):[]),
            ...(u.ecoVinculado?[String(u.ecoVinculado)]:[]),
          ].filter((e,i,a)=>e&&a.indexOf(e)===i);
          // Actualizar miPerfil en memoria también
          miPerfil.ecosVinculados=ecos;
          miPerfil.ecoVinculado=ecos[0]||null;
          _renderPerfilContenido(ecos);
        } else {
          _renderPerfilContenido(getEcosVinculados());
        }
      })
      .catch(()=>_renderPerfilContenido(getEcosVinculados()));
  } else {
    _renderPerfilContenido(getEcosVinculados());
  }
};

// ── DESVINCULAR VEHÍCULO (SOLO ADMINS) ──
window._desvinc=async function(){
  if(!confirm('¿Desvincular tus unidades asignadas? Podrás seleccionar cualquier otra.'))return;
  try{
    const ecosPrevios=(Array.isArray(miPerfil.ecosVinculados)?miPerfil.ecosVinculados:(miPerfil.ecoVinculado?[miPerfil.ecoVinculado]:[])).slice();
    const snap=await db.collection(C.USUARIOS).where('email','==',miPerfil.email).get();
    if(!snap.empty)await snap.docs[0].ref.update({ecoVinculado:null,ecosVinculados:[],desvinculadoEn:new Date().toISOString()});
    flRegistrarDesvinculacion(miPerfil.email,'Autodesvinculación desde la app');
    ecosPrevios.forEach(eco=>flSincronizarResponsable(eco,''));
    miPerfil.ecoVinculado=null;
    miPerfil.ecosVinculados=[];
    miVeh=null;
    try{localStorage.removeItem(LS_ULTIMO_ECO);}catch{}
    document.querySelector('.fm-ov')?.remove();
    toast('Unidades desvinculadas — selecciona una nueva','ok');
    setTimeout(()=>renderSelectorFlota(),400);
  }catch(e){
    console.error('[MOVIL desvinc]',e);
    toast('Error al desvincular: '+e.message,'err');
  }
};

// ── PDF SOLICITUD (MÓVIL) ──
window.fmGenerarPDF=function(id){
  const s=_fmBuscarSol(id);if(!s){toast('No encontrada','err');return;}
  const CHK={Cristales:['Medallón delantero','Vidrio trasero','Lat. der. delantero','Lat. der. trasero','Lat. izq. delantero','Lat. izq. trasero'],Espejos:['Retrovisor izquierdo','Retrovisor derecho','Espejo central'],Neumáticos:['Llanta del. der.','Llanta del. izq.','Llanta tra. der.','Llanta tra. izq.','Refacción'],Interiores:['Póliza / Manual','Radio','Pantallas','Asientos','Tablero','Tapetes'],Motor:['Batería','Tapón agua','Tapón radiador','Tapón dirección','Limpiaparabrisas en buen estado'],Cajuela:['Herramienta','Cables arranque','Extintor','Llave L','Llave cruz'],Legal:['Tarjeta circulación']};
  const getL=k=>{for(const items of Object.values(CHK)){const f=items.find(it=>it.toLowerCase().replace(/[^a-z0-9]/g,'')===k.toLowerCase().replace(/[^a-z0-9]/g,''));if(f)return f;}return k;};
  const noItems=Object.entries(s.checklist||{}).filter(([k,v])=>v==='no');
  const chkF=Object.entries(s.chkFotos||{}).filter(([k,v])=>v);
  const gasPct=s.gasolina||0;
  const gasColor=gasPct>50?'#16A34A':gasPct>25?'#D97706':'#DC2626';
  const gasAngle=(-120)+(gasPct/100)*240;
  const gasRad=gasAngle*Math.PI/180;
  const gasX=50+35*Math.cos(gasRad);const gasY=50+35*Math.sin(gasRad);
  const gasSVG=`<svg width="90" height="55" viewBox="0 0 100 60"><path d="M ${50+35*Math.cos(-120*Math.PI/180)} ${50+35*Math.sin(-120*Math.PI/180)} A 35 35 0 1 1 ${50+35*Math.cos(60*Math.PI/180)} ${50+35*Math.sin(60*Math.PI/180)}" fill="none" stroke="#E2E8F0" stroke-width="8" stroke-linecap="round"/>${gasPct>0?`<path d="M ${50+35*Math.cos(-120*Math.PI/180)} ${50+35*Math.sin(-120*Math.PI/180)} A 35 35 0 ${gasPct>50?1:0} 1 ${gasX} ${gasY}" fill="none" stroke="${gasColor}" stroke-width="8" stroke-linecap="round"/>`:''}
  <text x="50" y="48" text-anchor="middle" font-size="14" font-weight="800" fill="${gasColor}" font-family="system-ui">${gasPct}%</text></svg>`;
  const evThumbs=(s.evidencias||[]).slice(0,6).map((src,i)=>`<div style="display:inline-block;margin:3px;text-align:center"><img src="${src}" style="width:80px;height:60px;object-fit:cover;border-radius:5px;display:block;border:1px solid #E2E8F0"><div style="font-size:8px;color:#64748B;margin-top:1px">${(s.evidenciasMeta||[])[i]?.codigo||'Foto '+(i+1)}</div></div>`).join('');
  const chkThumbs=chkF.slice(0,6).map(([k,src])=>`<div style="display:inline-block;margin:3px;text-align:center"><img src="${src}" style="width:70px;height:52px;object-fit:cover;border-radius:5px;display:block;border:1px solid #BFDBFE"><div style="font-size:7px;color:#1D4ED8;margin-top:1px;max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${getL(k)}</div></div>`).join('');
  const folioTxt=s.folio||id.slice(0,8).toUpperCase();
  const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${s.folio||'TCN-'+id.slice(0,8).toUpperCase()}</title>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:system-ui,Arial,sans-serif;font-size:11px;color:#0A0F1E;padding:16px;background:#fff}.logo{font-size:18px;font-weight:900;letter-spacing:-1px}.logo em{color:#2563EB;font-style:normal}.field{background:#F8FAFD;border-radius:6px;padding:7px 10px;border:1px solid #E8EDF5;margin-bottom:6px}.field label{font-size:7.5px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;display:block;margin-bottom:1px}.field span{font-size:12px;font-weight:700}.sec{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:#94A3B8;margin:12px 0 5px;border-top:1px solid #E8EDF5;padding-top:7px}.gas{display:flex;align-items:center;gap:10px;background:#F8FAFD;border-radius:8px;padding:8px 12px;border:1px solid #E8EDF5;margin:6px 0}.obs{background:#FEF2F2;border:1px solid #FECACA;border-radius:6px;padding:8px 10px}.obs li{font-size:11px;font-weight:600;color:#991B1B;padding:1px 0}.ok{background:#F0FDF4;border:1px solid #BBF7D0;border-radius:6px;padding:8px 10px;font-size:11px;font-weight:700;color:#15803D}.photos{display:flex;flex-wrap:wrap;gap:3px;margin-top:3px}.footer{margin-top:16px;padding-top:8px;border-top:1px solid #E8EDF5;font-size:9px;color:#94A3B8;text-align:center}@media print{button{display:none}}</style></head>
  <body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0A1628;padding-bottom:10px;margin-bottom:12px">
    <div><div class="logo">TECNO<em>CONTROL</em></div><div style="font-size:10px;color:#64748B;margin-top:2px">Solicitud vehicular</div></div>
    <div style="text-align:right"><div style="font-size:15px;font-weight:900;font-family:monospace">${folioTxt}</div><div style="font-size:10px;color:#64748B">${s.creadoEn?s.creadoEn.substring(0,10):'—'} · ${s.estatus||'Solicitud'}</div></div>
  </div>
  <div style="background:#0A1628;color:#fff;border-radius:7px;padding:9px 12px;margin-bottom:10px">
    <div style="font-size:13px;font-weight:800">${s.vehiculo||'—'}</div>
    <div style="font-size:10px;color:rgba(255,255,255,.5);margin-top:1px">${s.tipo||'—'} · ${s.prioridad||'Normal'}</div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
    ${[['KM',s.kilometrajeReportado||'—'],['Taller',s.taller||'Sin especificar'],['Solicitante',s.solicitante||'—'],['Fecha',s.creadoEn?s.creadoEn.substring(0,10):'—']].map(([l,v])=>`<div class="field"><label>${l}</label><span>${v}</span></div>`).join('')}
  </div>
  <div class="field" style="margin-top:5px"><label>Descripción</label><span style="font-size:11px;font-weight:500;line-height:1.5">${s.descripcion||'—'}</span></div>
  <div class="gas"><div>${gasSVG}</div><div><div style="font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8">Gasolina</div><div style="font-size:20px;font-weight:900;color:${gasColor}">${gasPct}%</div></div></div>
  ${noItems.length?`<div class="obs" style="margin-top:5px"><div style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#B91C1C;margin-bottom:5px">Observaciones checklist</div><ul style="padding-left:14px">${noItems.map(([k])=>`<li>${getL(k)}</li>`).join('')}</ul></div>`
    :Object.keys(s.checklist||{}).length?`<div class="ok" style="margin-top:5px">Checklist: todos los puntos sin novedad</div>`:''}
  ${evThumbs?`<div class="sec">Evidencias generales (${(s.evidencias||[]).length})</div><div class="photos">${evThumbs}</div>`:''}
  ${chkThumbs?`<div class="sec">Fotos de checklist (${chkF.length})</div><div class="photos">${chkThumbs}</div>`:''}
  ${(s.videos||[]).length?`<div class="sec">Videos (${s.videos.length})</div><div style="font-size:10px;color:#64748B">${s.videos.map(v=>(v.nota?esc(v.nota)+' · ':'')+_fmTamTxt(v.tamano)).join('<br>')}</div>`:''}
  ${(s.evidenciasServicio||[]).filter(e=>e.medio==='foto').length?`<div class="sec">Evidencias del servicio realizado</div><div class="photos">${s.evidenciasServicio.filter(e=>e.medio==='foto').slice(0,9).map(e=>`<div style="display:inline-block;margin:3px;text-align:center"><img src="${e.url}" style="width:80px;height:60px;object-fit:cover;border-radius:5px;display:block;border:1px solid #BBF7D0"><div style="font-size:7px;color:#15803D;max-width:80px;overflow:hidden">${esc(e.nota||'')}</div></div>`).join('')}</div>`:''}
  ${(s.seguimiento||[]).length?`<div class="sec">Seguimiento</div>${s.seguimiento.map(x=>`<div style="font-size:10px;padding:3px 0;border-bottom:1px solid #F1F5F9"><b>${(x.creado_en||'').substring(0,10)}</b> · ${esc(x.autor_nombre||x.autor||'')}: ${esc(x.texto||x.tipo)}</div>`).join('')}`:''}
  ${s.costoTotal>0?`<div class="field" style="margin-top:8px"><label>Costo total</label><span>$${Number(s.costoTotal).toLocaleString('es-MX',{minimumFractionDigits:2})}</span></div>`:''}
  ${s.comentarioRechazo?`<div class="obs" style="margin-top:8px"><div style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#B91C1C;margin-bottom:3px">Motivo de rechazo</div>${s.comentarioRechazo}</div>`:''}
  <div class="footer">Portal Flotilla Tecnocontrol · ${new Date().toLocaleString('es-MX')} · ${id}</div>
  <div style="margin-top:12px;text-align:center"><button onclick="window.print()" style="padding:10px 24px;background:#0A1628;color:#fff;border:none;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer">Imprimir / Guardar PDF</button></div>
  </body></html>`;
  fmVisorHTML(html, 'Solicitud '+folioTxt);
};

// Visor a pantalla completa dentro de la app, con Regresar (también responde
// al botón "atrás" de Android). Sustituye window.open, que en la app nativa
// dejaba la vista sin forma de volver.
window.fmVisorHTML=function(html, titulo){
  let ov=document.getElementById('fm-visor-ov');
  if(ov) ov.remove();
  ov=document.createElement('div');
  ov.id='fm-visor-ov';
  ov.style.cssText='position:fixed;inset:0;z-index:1000002;background:#fff;display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
  ov.innerHTML=`
    <div style="background:#0A1628;color:#fff;padding:10px 12px;display:flex;align-items:center;gap:10px;flex-shrink:0">
      <button id="fm-visor-back" style="display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.12);border:none;border-radius:8px;padding:8px 12px;color:#fff;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>Regresar
      </button>
      <div style="flex:1;font-size:13px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(titulo||'')}</div>
    </div>
    <iframe id="fm-visor-if" style="flex:1;width:100%;border:none;background:#fff"></iframe>`;
  document.body.appendChild(ov);
  document.getElementById('fm-visor-if').srcdoc=html;
  const cerrar=()=>{ window.removeEventListener('popstate',onPop); const o=document.getElementById('fm-visor-ov'); if(o) o.remove(); };
  const onPop=()=>cerrar();
  try{ history.pushState({fmVisor:1},''); }catch(e){}
  window.addEventListener('popstate',onPop);
  document.getElementById('fm-visor-back').onclick=()=>{ if(history.state&&history.state.fmVisor) history.back(); else cerrar(); };
};

// ── COMPARTIR WHATSAPP (MÓVIL) ──
window.fmCompartirWA=function(id){
  const s=_fmBuscarSol(id);if(!s)return;
  const CHK={Cristales:['Medallón delantero','Vidrio trasero','Lat. der. delantero','Lat. der. trasero','Lat. izq. delantero','Lat. izq. trasero'],Espejos:['Retrovisor izquierdo','Retrovisor derecho','Espejo central'],Neumáticos:['Llanta del. der.','Llanta del. izq.','Llanta tra. der.','Llanta tra. izq.','Refacción'],Interiores:['Póliza / Manual','Radio','Pantallas','Asientos','Tablero','Tapetes'],Motor:['Batería','Tapón agua','Tapón radiador','Tapón dirección','Limpiaparabrisas en buen estado'],Cajuela:['Herramienta','Cables arranque','Extintor','Llave L','Llave cruz'],Legal:['Tarjeta circulación']};
  const getL=k=>{for(const items of Object.values(CHK)){const f=items.find(it=>it.toLowerCase().replace(/[^a-z0-9]/g,'')===k.toLowerCase().replace(/[^a-z0-9]/g,''));if(f)return f;}return k;};
  const noItems=Object.entries(s.checklist||{}).filter(([k,v])=>v==='no');
  const txt=[
    '*TECNOCONTROL — Solicitud Vehicular*',
    `Folio: ${s.folio||id.slice(0,8).toUpperCase()} | ${s.estatus||'Solicitud'}`,
    `Fecha: ${s.creadoEn?s.creadoEn.substring(0,10):'—'}`,
    '',
    `*Vehículo:* ${s.vehiculo||'—'}`,
    `*Tipo:* ${s.tipo||'—'}`,
    `*Prioridad:* ${s.prioridad||'Normal'}`,
    `*KM:* ${s.kilometrajeReportado||'—'}`,
    `*Gasolina:* ${s.gasolina!=null?s.gasolina+'%':'—'}`,
    `*Taller:* ${s.taller||'Sin especificar'}`,
    `*Solicitante:* ${s.solicitante||'—'}`,
    '',
    '*Descripción:*',
    s.descripcion||'—',
    noItems.length?'*Observaciones checklist:*\n'+noItems.map(([k])=>'\u2022 '+getL(k)).join('\n'):'',
    (s.videos||[]).length?'*Videos:* '+s.videos.length:'',
    s.comentarioRechazo?'*Motivo rechazo:* '+s.comentarioRechazo:'',
  ].filter(x=>x!==undefined&&x!=='').join('\n');
  window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank');
};

console.log('[FLOTILLA MÓVIL] Tecnocontrol · App técnicos · Offline ready');


// VISTA 5 — UTILITARIOS / TRANSFERENCIA DE VEHÍCULO
// ══════════════════════════════════════════════════════
let utilState={
  modo:null, // 'entregar' | 'recibir'
  codigo:'',
  chk:{}, chkFotos:{}, evFotos:[],
  km:'', gasolina:50,
  fotoKm:null, // foto obligatoria del odómetro
  firma:null, // base64 del canvas de firma
  paso:1, // 1=selección modo, 2=datos, 3=firma, 4=confirmado
};
window.utilState=utilState;

function renderUtilRevisionEntrega(){
  const t=utilState.transferenciaData||{};
  const d=utilState.datosEntrega||{};
  const fotos=t.entregaFotos||[];
  window._fmTransfFotos=fotos.map((src,i)=>({src,meta:(t.entregaFotosMeta||[])[i]||{}}));
  const chk=t.entregaChk||{};
  const totalChk=Object.keys(chk).length;
  const okChk=Object.values(chk).filter(Boolean).length;
  return`
    <div style="padding:0 16px 150px">
      <div style="background:#FFFBEB;border:1.5px solid #FDE68A;border-radius:12px;padding:14px;margin-bottom:16px">
        <div style="font-size:13px;font-weight:800;color:#92400E;margin-bottom:4px">Revisa antes de aceptar</div>
        <div style="font-size:12px;color:#92400E;line-height:1.4">Confirma que el vehículo y las evidencias de quien entrega coinciden con lo que ves físicamente antes de firmar.</div>
      </div>

      <div style="background:#F8FAFC;border-radius:12px;padding:12px 14px;margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">
          <div style="min-width:0;flex:1">
            <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8">Entrega</div>
            <div style="font-size:13px;font-weight:700;color:#1E3A5F;word-break:break-word">${t.entregaNombre||'—'}</div>
          </div>
        </div>
        <div style="min-width:0">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8">Recibe (tú)</div>
          <div style="font-size:13px;font-weight:700;color:#15803D;word-break:break-word">${d.receptor||'—'}</div>
        </div>
      </div>

      <div style="font-size:13px;font-weight:800;margin-bottom:8px">ECO ${d.eco||'—'} · ${d.vehiculo||'—'}</div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px">
        <div style="background:#F8FAFC;border-radius:10px;padding:10px 12px"><div style="font-size:10px;color:#94A3B8;font-weight:700">Kilometraje entrega</div><div style="font-size:14px;font-weight:800">${t.entregaKm||'—'} km</div></div>
        <div style="background:#F8FAFC;border-radius:10px;padding:10px 12px"><div style="font-size:10px;color:#94A3B8;font-weight:700">Combustible</div><div style="font-size:14px;font-weight:800">${t.entregaGasolina!=null?t.entregaGasolina+'%':'—'}</div></div>
      </div>

      ${totalChk?`<div style="background:${okChk===totalChk?'#F0FDF4':'#FEF2F2'};border:1px solid ${okChk===totalChk?'#BBF7D0':'#FECACA'};border-radius:10px;padding:10px 12px;margin-bottom:16px;font-size:12.5px;font-weight:700;color:${okChk===totalChk?'#15803D':'#B91C1C'}">
        Checklist de entrega: ${okChk}/${totalChk} puntos en buen estado
      </div>`:''}

      ${fotos.length?`
      <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:8px">Fotos tomadas por quien entrega (${fotos.length})</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px">
        ${fotos.map((f,fi)=>`<img src="${f}" onclick="fmGaleria(window._fmTransfFotos,${fi})" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;border:1px solid #E2E8F0;background:#F1F5F9">`).join('')}
      </div>`:`<div style="font-size:12px;color:#94A3B8;margin-bottom:16px">Sin fotos adjuntas por quien entrega.</div>`}

      ${t.comentarioEntrega?`<div style="background:#EFF6FF;border-radius:10px;padding:10px 12px;margin-bottom:16px;font-size:12px;color:#1E40AF"><strong>Comentario de entrega:</strong> ${t.comentarioEntrega}</div>`:''}
    </div>
    <div style="position:fixed;bottom:calc(58px + env(safe-area-inset-bottom,0px));left:0;right:0;background:#fff;border-top:1px solid #E2E8F0;padding:14px 16px;display:flex;gap:8px;z-index:500;box-shadow:0 -4px 12px rgba(0,0,0,.1)">
      <button class="fm-btn ghost" style="flex:1" onclick="utilRechazarTransferencia()">Rechazar</button>
      <button class="fm-btn primary" style="flex:2" onclick="utilConfirmarEvidencia()">Todo coincide, continuar →</button>
    </div>
  `;
}
window.utilConfirmarEvidencia=function(){
  utilState.evidenciaConfirmada=true;
  renderUtil();
};
window.utilRechazarTransferencia=async function(){
  const motivo=prompt('¿Por qué la rechazas? (se le avisará a quien la envió)');
  if(motivo===null)return;
  try{
    const t=utilState.transferenciaData||{};
    await db.collection('flotilla_transferencias').doc(utilState.transferenciaId).update({
      estatus:'Rechazada',rechazadoEn:new Date().toISOString(),
      rechazadoPor:window.auth?.currentUser?.email||'',motivoRechazo:motivo||'',
    });
    if(t.entregaEmail){
      await db.collection('flotilla_notificaciones').add({
        tipo:'transferencia_rechazada',codigo:t.codigo||utilState.codigo,vehiculoEco:t.vehiculoEco||'—',
        para:t.entregaEmail,
        mensaje:`Tu transferencia del ECO ${t.vehiculoEco||'—'} fue rechazada. Motivo: "${motivo||'sin especificar'}"`,
        leido:false,creadaEn:new Date().toISOString(),
      });
    }
    toast('Transferencia rechazada','ok');
    utilReset();
  }catch(e){toast('Error: '+e.message,'err');}
};

// ══════════════════════════════════════════════════════════
// TRASPASO DE HERRAMIENTA TÉCNICO-A-TÉCNICO
// Vive dentro de Utilitarios, como flujo independiente del wizard de
// vehículo. Mismo patrón que ya usa flotilla_transferencias: se crea
// una "solicitud" (ops_herramienta_traspasos) con estatus "Pendiente
// recepción" y el receptor la acepta/rechaza desde "Por aceptar". Desde
// el 19-nov-2026 ya no vence: sigue pendiente hasta que alguien la resuelva. Al aceptar, el propio
// navegador del receptor actualiza ops_herramientas/ops_movimientos
// (Opción A acordada con Glen: mismo nivel de confianza que ya tiene
// flotilla_vehiculos — la UI controla el flujo, no hay Cloud Function).
// ══════════════════════════════════════════════════════════
let herrState={activo:false,paso:1,miIdInterno:null,misPiezas:[],piezaSel:null,receptorNombre:'',receptorEmail:''};

// ops_tecnicos usa su propio doc.id (idInterno), distinto del id de fl_usuarios.
// El puente entre ambos mundos es el campo `correo` en ops_tecnicos.
// ops_tecnicos usa su propio doc.id (idInterno), distinto del id de fl_usuarios.
// El puente entre ambos mundos es el campo `correo` en ops_tecnicos — pero varias
// fichas (ej. administrativos como Glen) existen en Operaciones sin ese
// campo capturado. Respaldo: si el correo no encuentra nada, buscar por nombre
// (normalizado, sin acentos/mayúsculas) y usarlo SOLO si hay una coincidencia
// única — evita asignar la ficha equivocada si hay dos técnicos con nombre similar.
async function herrResolverIdInterno(email,nombreFallback){
  const correo=(email||'').toLowerCase().trim();
  if(correo){
    try{
      // Puede haber más de una ficha con el mismo correo (ej. una ficha demo
      // "DEMO-TEC-…" de pruebas además de la real). Se prefiere la real.
      const snap=await opsDb().collection(C.OPS_TEC).where('correo','==',correo).limit(10).get();
      if(!snap.empty){
        const fichas=snap.docs.map(d=>({id:d.id,...d.data()}));
        const esDemo=t=>/^DEMO-/i.test(t.id)||/\(demo\)/i.test(t.nombre||'');
        return fichas.find(t=>!esDemo(t))||fichas[0];
      }
    }catch(e){console.warn('[HERR] no se pudo resolver idInterno por correo',correo,e);}
  }
  if(nombreFallback){
    try{
      const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
      const objetivo=norm(nombreFallback);
      if(!objetivo)return null;
      const snapTodos=await opsDb().collection(C.OPS_TEC).get();
      const candidatos=snapTodos.docs.map(d=>({id:d.id,...d.data()})).filter(t=>norm(t.nombre)===objetivo);
      if(candidatos.length===1)return candidatos[0];
      if(candidatos.length>1)console.warn('[HERR] varios técnicos con el mismo nombre, no se puede resolver sin correo:',nombreFallback);
    }catch(e){console.warn('[HERR] no se pudo resolver idInterno por nombre',nombreFallback,e);}
  }
  return null;
}

// Mejor esfuerzo, no bloquea el traspaso si el técnico niega el permiso
// o el dispositivo no tiene GPS — el "lugar" queda como dato adicional,
// no como requisito.
function herrObtenerUbicacion(){
  return new Promise(resolve=>{
    if(!navigator.geolocation){resolve(null);return;}
    const t=setTimeout(()=>resolve(null),4000);
    navigator.geolocation.getCurrentPosition(
      pos=>{clearTimeout(t);resolve({lat:pos.coords.latitude,lng:pos.coords.longitude});},
      ()=>{clearTimeout(t);resolve(null);},
      {timeout:3500}
    );
  });
}

window.herrAbrirTraspaso=async function(){
  herrState={activo:true,paso:1,miIdInterno:null,misPiezas:[],piezaSel:null,receptorNombre:'',receptorEmail:''};
  renderUtil();
  if(revisoresPermitidos===null||opsAdminsApp===null){ try{ await revCargarPermisoRevision(); }catch(e){} }
  const email=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
  const nombreSesion=window.auth?.currentUser?.displayName||miPerfil?.nombre||'';
  const tec=await herrResolverIdInterno(email,nombreSesion);
  if(!tec){
    // Un administrativo de Operaciones puede no tener ficha de técnico: entra directo a "De otro almacén".
    if(revPuedeRevisar()){ herrState.origenModo='otro'; renderUtil(); herrCargarOrigenes(); return; }
    herrState.error='No encontramos tu ficha de técnico en Operaciones (correo no vinculado). Pide a Almacén que capture tu correo en tu ficha de Operaciones > Técnicos.';
    renderUtil();
    return;
  }
  herrState.miIdInterno=tec.id;
  try{
    const snap=await opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',tec.id).where('estado','==','asignada').get();
    herrState.misPiezas=snap.docs.map(d=>({id:d.id,...d.data()}));
  }catch(e){console.error('[HERR] error al cargar mis piezas',e);herrState.error='No se pudo cargar tu herramienta asignada. Intenta de nuevo.';}
  renderUtil();
};

window.herrCerrarTraspaso=function(){ herrState={activo:false,paso:1,miIdInterno:null,misPiezas:[],piezaSel:null,receptorNombre:'',receptorEmail:''}; fmVista('util'); };
window.herrIrAPaso1=function(){ herrState.paso=1; renderUtil(); };
window.herrIrAPaso2=function(){ herrState.paso=2; renderUtil(); };

function herrRender(){
  if(herrState.error){
    setContent(`
      <div class="fm-sec-hd"><div><div class="fm-sec-t">Traspasar herramienta</div><div class="fm-sec-s">Error</div></div></div>
      <div class="fm-card" style="text-align:center;padding:22px">
        <p style="font-size:13px;color:#B91C1C;line-height:1.5;margin-bottom:16px">${herrState.error}</p>
        <button class="fm-btn ghost" onclick="herrCerrarTraspaso()">Volver</button>
      </div>`);
    return;
  }
  if(herrState.paso==='ver') return herrRenderVer();
  if(herrState.paso===1) return herrRenderPaso1();
  if(herrState.paso===2) return herrRenderPaso2();
  if(herrState.paso===3) return herrRenderPaso3();
  return herrRenderPaso4();
}
window.herrRender=herrRender;

// ── "Mi herramienta" — vista de solo lectura, separada de traspasar. Marca
// con otro color la pieza que se recibió recientemente por traspaso (no la
// tenía de origen), para que sea obvio de un vistazo que no era suya.
window.herrVerMisHerramientas=async function(){
  herrState={activo:true,paso:'ver',miIdInterno:null,misPiezas:[],piezaSel:null,receptorNombre:'',receptorEmail:''};
  renderUtil();
  const email=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
  const nombreSesion=window.auth?.currentUser?.displayName||miPerfil?.nombre||'';
  const tec=await herrResolverIdInterno(email,nombreSesion);
  if(!tec){
    herrState.error='No encontramos tu ficha de técnico en Operaciones (correo no vinculado). Pide a Almacén que capture tu correo en tu ficha de Operaciones > Técnicos.';
    renderUtil();
    return;
  }
  herrState.miIdInterno=tec.id;
  try{
    const snap=await opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',tec.id).where('estado','==','asignada').get();
    const piezas=snap.docs.map(d=>({id:d.id,...d.data()}));
    // Por cada pieza, revisar su movimiento más reciente para saber si llegó
    // por un traspaso hacia este técnico (y no la tenía de origen).
    await Promise.all(piezas.map(async h=>{
      try{
        const movSnap=await opsDb().collection(C.OPS_MOV).where('herramientaId','==',h.id).orderBy('fecha','desc').limit(1).get();
        if(!movSnap.empty){
          const m=movSnap.docs[0].data();
          h._ultimoMovimiento=m;
          h._esTraspasoReciente=m.tipo==='transferencia'&&m.tecnicoNuevoId===tec.id;
        }
      }catch(e){console.warn('[HERR] no se pudo revisar el último movimiento de',h.id,e);}
    }));
    herrState.misPiezas=piezas;
    // Préstamos (29-oct-2026): las que presté (siguen siendo mías) y las que me prestaron, marcadas aparte.
    try{
      const ps=await opsDb().collection(C.OPS_HERR).where('estado','==','prestamo').get();
      const todas=ps.docs.map(d=>({id:d.id,...d.data()}));
      herrState.prestadas=todas.filter(h=>h.tecnicoActualId===tec.id);
      herrState.meLasPrestaron=todas.filter(h=>h.prestamo&&h.prestamo.aId===tec.id);
    }catch(e){console.warn('[HERR] préstamos',e);herrState.prestadas=[];herrState.meLasPrestaron=[];}
  }catch(e){
    console.error('[HERR] error al cargar mis piezas',e);
    herrState.error='No se pudo cargar tu herramienta asignada. Intenta de nuevo.';
  }
  renderUtil();
};

function herrRenderVer(){
  setContent(`
    <div class="fm-sec-hd">
      <div><div class="fm-sec-t">Mi herramienta</div><div class="fm-sec-s">${herrState.misPiezas.length} pieza(s) asignada(s)</div></div>
    </div>
    ${herrState.misPiezas.length?`<button class="fm-btn primary" style="margin-bottom:10px" onclick="revAbrirMiRevision()">${IC.check} Revisar mi herramienta (checklist + foto)</button>`:''}
    ${!herrState.misPiezas.length?`
      <div class="fm-empty" style="padding:24px">
        <p style="font-size:12.5px;color:#94A3B8">No tienes herramienta asignada en Operaciones.</p>
      </div>`:herrState.misPiezas.map(h=>{
        const reciente=h._esTraspasoReciente;
        const fecha=h._ultimoMovimiento?.fecha?new Date(h._ultimoMovimiento.fecha).toLocaleDateString('es-MX',{day:'2-digit',month:'short'}):'';
        return `<div class="fm-card" style="margin-bottom:8px;padding:13px 15px;${reciente?'border-left:4px solid #7C3AED;background:#F5F3FF':''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div>
              <div style="font-size:13px;font-weight:800;color:#0A0F1E">${h.folio||'—'}</div>
              <div style="font-size:11.5px;color:#64748B;margin-top:1px">${h.descripcion||'—'}</div>
            </div>
            ${reciente?`<span style="background:#7C3AED;color:#fff;font-size:9px;font-weight:800;padding:3px 8px;border-radius:100px;white-space:nowrap;flex-shrink:0;display:inline-flex;align-items:center;gap:4px"><span style="width:11px;height:11px;display:inline-block">${IC.swap}</span> TE LA TRASPASARON</span>`:''}
          </div>
          ${reciente?`<div style="font-size:10.5px;color:#7C3AED;margin-top:6px;font-weight:700">No era tuya originalmente — la recibiste el ${fecha}</div>`:''}
          ${herrEsLab(h)?herrTLBoton(h):''}
        </div>`;
      }).join('')}
    ${herrPrestamosHTML()}
    <div style="margin-top:10px"><button class="fm-btn ghost" onclick="herrCerrarTraspaso()">Cerrar</button></div>
  `);
}
// ═══ TecnoLab (14-nov-2026): comentarios y reportes de falla del equipo de laboratorio, con archivos de cualquier tipo.
// Se guardan en Supabase (tecnolab_comentarios) y le llegan a la responsable del cuarto de control (Herramientas → TecnoLab).
function herrEsLab(h){return !!h&&(h.requiereAutorizacion||h.almacenId==='tecnolab-cuarto-control'||/tecnolab/i.test(String(h.categoria||'')));}
function herrTLEsc(t){return String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function herrTLBoton(h){return `<button class="fm-btn ghost" style="margin-top:8px;width:100%;font-size:12px" onclick="herrTLComentar('${herrTLEsc(h.id)}')">Comentar o reportar falla (TecnoLab)</button>`;}
function herrTLPieza(id){return [].concat(herrState.misPiezas||[],herrState.meLasPrestaron||[],herrState.prestadas||[]).find(x=>x.id===id)||{id};}
window.herrTLComentar=async function(id){
  const h=herrTLPieza(id);
  let ov=document.getElementById('tl-ov'); if(ov) ov.remove();
  ov=document.createElement('div'); ov.id='tl-ov';
  ov.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML=`<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;padding:18px 16px">
    <div style="font-size:15px;font-weight:800;color:#1D2E73">Comentar o reportar falla</div>
    <div style="font-size:11.5px;color:#64748B;margin-bottom:10px">${herrTLEsc(h.folio||'')} · ${herrTLEsc(h.descripcion||'')}</div>
    <div id="tl-hist" style="font-size:11.5px;color:#94A3B8;margin-bottom:10px">Cargando comentarios…</div>
    <label style="font-size:11.5px;font-weight:700;color:#475569">¿Qué es?</label>
    <select id="tl-tipo" style="width:100%;border:1px solid #CBD5E1;border-radius:10px;padding:10px;font-size:14px;margin:4px 0 10px">
      <option value="falla">Falla del equipo</option><option value="problema">Problema</option><option value="comentario">Comentario</option><option value="otro">Otro</option></select>
    <textarea id="tl-txt" rows="4" placeholder="Escribe qué pasó…" style="width:100%;box-sizing:border-box;border:1px solid #CBD5E1;border-radius:10px;padding:10px;font-size:14px;margin-bottom:10px"></textarea>
    <label style="font-size:11.5px;font-weight:700;color:#475569">Fotos, videos o archivos (opcional)</label>
    <input id="tl-arch" type="file" multiple style="width:100%;margin:6px 0 14px;font-size:13px">
    <div style="display:flex;gap:8px"><button class="fm-btn ghost" style="flex:1" onclick="document.getElementById('tl-ov').remove()">Cancelar</button>
    <button id="tl-btn" class="fm-btn primary" style="flex:1" onclick="herrTLEnviar('${herrTLEsc(id)}')">Enviar</button></div></div>`;
  document.body.appendChild(ov);
  try{
    const sb=await fmvSb(); const r=await sb.from('tecnolab_comentarios').select('*').eq('herramienta_id',id).order('creado_en',{ascending:false}).limit(5);
    const el=document.getElementById('tl-hist'); if(!el) return;
    const l=r.data||[];
    el.innerHTML=l.length?'<div style="font-weight:800;color:#475569;margin-bottom:4px">Últimos comentarios</div>'+l.map(c=>`<div style="background:#F8FAFC;border-radius:8px;padding:6px 8px;margin-bottom:4px;color:#334155"><b>${herrTLEsc(c.autor_nombre||'')}</b> · ${herrTLEsc(new Date(c.creado_en).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}<br>${herrTLEsc(c.texto||'')}${(c.archivos||[]).length?' · '+c.archivos.length+' archivo(s)':''}</div>`).join(''):'Aún no hay comentarios de este equipo.';
  }catch(e){const el=document.getElementById('tl-hist'); if(el) el.textContent='';}
};
window.herrTLEnviar=async function(id){
  const txt=((document.getElementById('tl-txt')||{}).value||'').trim(), tipo=(document.getElementById('tl-tipo')||{}).value||'comentario';
  const files=[...((document.getElementById('tl-arch')||{}).files||[])];
  if(!txt&&!files.length){toast('Escribe algo o adjunta un archivo','err');return;}
  if(files.some(f=>f.size>50*1024*1024)){toast('Algún archivo pesa más de 50 MB','err');return;}
  const btn=document.getElementById('tl-btn'); if(btn){btn.disabled=true;btn.textContent='Enviando…';}
  const h=herrTLPieza(id);
  try{
    const sb=await fmvSb(), archivos=[];
    for(let i=0;i<files.length;i++){const f=files[i], ext=(String(f.name||'').split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,6)||'bin';
      const ruta='tecnolab/'+id+'/'+Date.now()+'_'+(i+1)+'.'+ext;
      const up=await sb.storage.from('viaticos-comprobantes').upload(ruta,f,{contentType:f.type||'application/octet-stream',upsert:false}); if(up.error) throw up.error;
      archivos.push({ruta,nombre:f.name||('archivo.'+ext),tipo:f.type||null,tam:f.size});}
    const yo=opsSvMiCorreo(), nombre=miPerfil?.nombre||window.auth?.currentUser?.displayName||yo;
    const r=await sb.from('tecnolab_comentarios').insert({herramienta_id:id,herramienta_folio:h.folio||null,tipo,texto:txt||null,archivos,autor_nombre:nombre,autor_correo:yo,origen:'app'});
    if(r.error) throw r.error;
    // Aviso a la(s) responsable(s) del cuarto de control (custodios del almacén TecnoLab).
    try{
      const snap=await opsDb().collection(C.OPS_ALMACENES).get();
      const alm=snap.docs.map(d=>({id:d.id,...d.data()})).find(a=>a.id==='tecnolab-cuarto-control')||{};
      const cust=(Array.isArray(alm.custodios)?alm.custodios:[]).map(c=>String(c.email||'').toLowerCase().trim()).filter(c=>c&&c!==yo);
      const etiqueta={falla:'Falla',problema:'Problema',comentario:'Comentario',otro:'Comentario'}[tipo]||'Comentario';
      if(cust.length) await sb.from('portal_notificaciones').insert(cust.map(para=>({tipo:'tecnolab',para,mensaje:`TecnoLab · ${etiqueta} en ${h.folio||''} ${h.descripcion||''} (${nombre}, desde la app): ${txt.slice(0,160)}${files.length?' · '+files.length+' archivo(s)':''}`,leido:false,creada_en:new Date().toISOString(),datos:{modulo:'Operaciones',herramientaId:id}})));
    }catch(e){console.warn('[TecnoLab] aviso',e);}
    const ov=document.getElementById('tl-ov'); if(ov) ov.remove();
    toast('Enviado a la responsable de TecnoLab','ok');
  }catch(e){toast('No se pudo enviar: '+(e.message||e),'err'); if(btn){btn.disabled=false;btn.textContent='Enviar';}}
};
function herrPrestamosHTML(){
  const hoy=new Date(); const hoyISO=hoy.getFullYear()+'-'+String(hoy.getMonth()+1).padStart(2,'0')+'-'+String(hoy.getDate()).padStart(2,'0');
  const fecha=iso=>iso?new Date(iso+'T12:00:00').toLocaleDateString('es-MX',{weekday:'short',day:'numeric',month:'short'}):'—';
  const tarjeta=(h,yoLaPedi)=>{
    const p=h.prestamo||{}; const tarde=p.hasta&&p.hasta<hoyISO;
    return `<div class="fm-card" style="margin-bottom:8px;padding:13px 15px;border-left:4px solid ${tarde?'#DC2626':'#4F46E5'};background:${tarde?'#FEF2F2':'#EEF2FF'}">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
        <div><div style="font-size:13px;font-weight:800;color:#0A0F1E">${h.folio||'—'}</div><div style="font-size:11.5px;color:#64748B;margin-top:1px">${h.descripcion||'—'}</div></div>
        <span style="background:${tarde?'#DC2626':'#4F46E5'};color:#fff;font-size:9px;font-weight:800;padding:3px 8px;border-radius:100px;white-space:nowrap">${yoLaPedi?'TE LA PRESTARON':'PRESTADA'}</span>
      </div>
      <div style="font-size:11px;color:${tarde?'#B91C1C':'#3730A3'};margin-top:6px;font-weight:700;line-height:1.45">
        ${yoLaPedi?'Regrésala el '+fecha(p.hasta):'La tiene '+(p.aNombre||'otra persona')+' · regresa el '+fecha(p.hasta)}${tarde?' · YA SE PASÓ LA FECHA':''}
        ${p.folioEstacion?'<br>Para el servicio en '+p.folioEstacion+(p.folioFecha?' ('+fecha(String(p.folioFecha).slice(0,10))+')':''):''}
      </div>
      ${yoLaPedi?'':'<div style="font-size:10.5px;color:#64748B;margin-top:4px">Sigue a tu nombre (tu responsiva). No se puede traspasar hasta que regrese.</div>'}
      ${herrEsLab(h)?herrTLBoton(h):''}
    </div>`;};
  const a=herrState.meLasPrestaron||[], b=herrState.prestadas||[];
  return (a.length?`<div style="font-size:12px;font-weight:800;color:#4F46E5;margin:14px 0 6px">ME LA PRESTARON (${a.length})</div>`+a.map(h=>tarjeta(h,true)).join(''):'')
    +(b.length?`<div style="font-size:12px;font-weight:800;color:#4F46E5;margin:14px 0 6px">PRESTÉ (${b.length})</div>`+b.map(h=>tarjeta(h,false)).join(''):'');
}

// Autorrevisión: cualquier técnico puede revisar SU PROPIA herramienta (incluida
// especializada/calibración, si la trae asignada) desde su teléfono — a diferencia
// de "Revisar herramienta" (arriba), que es de administradores y cualquier almacén.
window.revAbrirMiRevision=function(){
  if(!herrState.miIdInterno||!herrState.misPiezas.length)return;
  revState={activo:true,paso:2,almacenId:herrState.miIdInterno,almacenNombre:miPerfil?.nombre||'Mi herramienta',almacenes:[],piezas:herrState.misPiezas,busqueda:''};
  revFotos=new Map();
  renderUtil();
};

// 14-nov-2026: ADMINISTRATIVOS DE OPERACIONES — traspasar desde cualquier almacén o técnico.
// Lista de orígenes = mismos almacenes que "Revisar herramienta" (generales, ubicaciones y técnicos).
async function herrCargarOrigenes(){
  if(herrState.origenes&&herrState.origenes.length){ renderUtil(); return; }
  let lista=[];
  try{
    const snap=await opsDb().collection(C.OPS_ALMACENES).get();
    // Almacenes con responsables exclusivos (ej. TecnoLab → Zaira): solo ellos los ven como origen.
    const yo=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase().trim();
    lista=snap.docs.map(d=>({id:d.id,...d.data()})).filter(a=>a.activo!==false&&!(Array.isArray(a.custodios)&&a.custodios.length&&!a.custodios.some(c=>String(c.email||'').toLowerCase().trim()===yo)));
  }catch(e){console.warn('[HERR] almacenes origen',e);}
  if(!lista.some(a=>a.id==='general'))lista.push({id:'general',nombre:'Almacén General',tipo:'general'});
  lista.sort((a,b)=>(a.tipo==='tecnico'?1:0)-(b.tipo==='tecnico'?1:0)||String(a.nombre||'').localeCompare(String(b.nombre||''),'es'));
  herrState.origenes=lista;
  if(herrState.paso===1)renderUtil();
}
window.herrOrigenModo=function(m){
  herrState.origenModo=m; herrState.origenSel=null; herrState.piezasOrigen=[]; herrState.origenBusq='';
  renderUtil();
  if(m==='otro')herrCargarOrigenes();
};
window.herrOrigenBuscar=function(v){
  herrState.origenBusq=v||'';
  const t=(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  document.querySelectorAll('#herr-origen-list [data-n]').forEach(el=>{ el.style.display=!t||el.getAttribute('data-n').includes(t)?'':'none'; });
};
window.herrElegirOrigen=async function(id){
  const a=(herrState.origenes||[]).find(x=>x.id===id); if(!a)return;
  herrState.origenSel={id:a.id,nombre:a.nombre||a.id,tipo:a.tipo||'',tecnicoId:a.tipo==='tecnico'?(a.tecnicoId||a.id):null};
  herrState.piezasOrigen=null; renderUtil();
  let piezas=[];
  try{
    let q;
    if(a.tipo==='tecnico') q=opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',a.tecnicoId||a.id);
    else q=opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',null);
    const snap=await q.get();
    piezas=snap.docs.map(d=>({id:d.id,...d.data()})).filter(h=>h.estado!=='baja'&&h.estado!=='prestamo'&&
      (a.tipo==='tecnico'||(a.id==='general'||a.tipo==='general'?!h.almacenId||h.almacenId===a.id:h.almacenId===a.id)));
  }catch(e){console.error('[HERR] piezas del origen',e);toast('No se pudieron cargar las piezas de ese almacén.','err');}
  piezas.sort((x,y)=>String(x.descripcion||'').localeCompare(String(y.descripcion||''),'es'));
  herrState.piezasOrigen=piezas;
  renderUtil();
};
function herrDeOtro(){ return herrState.origenModo==='otro'&&!!herrState.origenSel; }
function herrPiezasActuales(){ return herrDeOtro()?(herrState.piezasOrigen||[]):herrState.misPiezas; }

// PASO 1 — elegir cuál de mis piezas traspaso
function herrRenderPaso1(){
  const esAdm=revPuedeRevisar();
  const seg=(k,t)=>`<button onclick="herrOrigenModo('${k}')" style="flex:1;padding:10px;border:none;border-radius:9px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;${(herrState.origenModo||'mia')===k?'background:#fff;color:#1D2E73;box-shadow:0 1px 3px rgba(0,0,0,.12)':'background:transparent;color:#64748B'}">${t}</button>`;
  const selector=esAdm?`<div style="display:flex;gap:4px;background:#F1F5F9;border-radius:11px;padding:3px;margin-bottom:10px">${seg('mia','Mi herramienta')}${seg('otro','De otro almacén o técnico')}</div>`:'';
  if(esAdm&&herrState.origenModo==='otro'){
    const tarjeta=h=>`
      <div onclick="herrElegirPieza('${h.id}')" class="fm-card" style="cursor:pointer;margin-bottom:8px;padding:13px 15px;display:flex;justify-content:space-between;align-items:center">
        <div><div style="font-size:13px;font-weight:800;color:#0A0F1E">${h.folio||'—'}</div>
        <div style="font-size:11.5px;color:#64748B;margin-top:1px">${h.descripcion||'—'}${h.marca?' · '+h.marca:''}</div></div>
        <span style="color:#94A3B8">${IC.check}</span>
      </div>`;
    let cuerpo;
    if(!herrState.origenSel){
      const l=herrState.origenes||[];
      cuerpo=`<div style="font-size:11.5px;color:#64748B;margin-bottom:8px">¿De dónde sale la herramienta? Elige el almacén o el técnico que la tiene.</div>
        <input placeholder="Buscar almacén o técnico…" oninput="herrOrigenBuscar(this.value)" value="${herrState.origenBusq||''}" style="width:100%;padding:11px 14px;border:1.5px solid #E2E8F0;border-radius:11px;font-size:13px;outline:none;box-sizing:border-box;margin-bottom:10px;color:#0A0F1E">
        <div id="herr-origen-list">${!l.length?`<div class="fm-card" style="padding:22px;text-align:center;color:#94A3B8;font-size:12.5px">Cargando almacenes…</div>`:l.map(a=>`
          <div data-n="${String(a.nombre||a.id).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/"/g,'')}" onclick="herrElegirOrigen('${a.id}')" class="fm-card" style="cursor:pointer;margin-bottom:8px;padding:12px 15px;display:flex;justify-content:space-between;align-items:center">
            <div><div style="font-size:13px;font-weight:800;color:#0A0F1E">${a.nombre||a.id}</div>
            <div style="font-size:10.5px;color:#64748B;font-weight:700">${a.tipo==='tecnico'?'Técnico':'Almacén'}</div></div>
            <span style="color:#94A3B8">${IC.check}</span>
          </div>`).join('')}</div>`;
    }else{
      const p=herrState.piezasOrigen;
      cuerpo=`<div class="fm-card" style="padding:11px 14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">
          <div><div style="font-size:10.5px;color:#64748B;font-weight:700">Sale de</div><div style="font-size:13px;font-weight:800;color:#0A0F1E">${herrState.origenSel.nombre}</div></div>
          <button onclick="herrOrigenModo('otro')" style="background:none;border:1.5px solid #CBD5E1;border-radius:9px;padding:6px 10px;font-family:inherit;font-size:11.5px;font-weight:800;color:#1D2E73;cursor:pointer">Cambiar</button>
        </div>
        ${p===null?`<div class="fm-card" style="padding:22px;text-align:center;color:#94A3B8;font-size:12.5px">Cargando piezas…</div>`:
          !p.length?`<div class="fm-empty" style="padding:24px"><p style="font-size:12.5px;color:#94A3B8">Este almacén no tiene herramienta disponible para traspasar (las prestadas no se pueden mover hasta que regresen).</p></div>`:p.map(tarjeta).join('')}`;
    }
    setContent(`
      <div class="fm-sec-hd"><div><div class="fm-sec-t">Traspasar herramienta</div><div class="fm-sec-s">Administrativos de Operaciones</div></div></div>
      ${selector}${cuerpo}
      <div style="margin-top:6px"><button class="fm-btn ghost" onclick="herrCerrarTraspaso()">Cancelar</button></div>`);
    return;
  }
  setContent(`
    <div class="fm-sec-hd">
      <div><div class="fm-sec-t">Traspasar herramienta</div><div class="fm-sec-s">Elige la pieza que vas a entregar</div></div>
    </div>
    ${selector}
    ${!herrState.miIdInterno&&esAdm?`
      <div class="fm-empty" style="padding:24px">
        <p style="font-size:12.5px;color:#94A3B8">No tienes ficha de técnico en Operaciones. Usa «De otro almacén o técnico».</p>
      </div>`:!herrState.misPiezas.length?`
      <div class="fm-empty" style="padding:24px">
        <p style="font-size:12.5px;color:#94A3B8">No tienes herramienta asignada en Operaciones.</p>
      </div>`:herrState.misPiezas.map(h=>`
      <div onclick="herrElegirPieza('${h.id}')" class="fm-card" style="cursor:pointer;margin-bottom:8px;padding:13px 15px;display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-size:13px;font-weight:800;color:#0A0F1E">${h.folio||'—'}</div>
          <div style="font-size:11.5px;color:#64748B;margin-top:1px">${h.descripcion||'—'}</div>
        </div>
        <span style="color:#94A3B8">${IC.check}</span>
      </div>`).join('')}
    <div style="margin-top:6px"><button class="fm-btn ghost" onclick="herrCerrarTraspaso()">Cancelar</button></div>
  `);
}

window.herrElegirPieza=function(id){
  herrState.piezaSel=herrPiezasActuales().find(h=>h.id===id)||null;
  if(!herrState.piezaSel)return;
  herrState.paso=2;
  if(!herrState.destTipo)herrState.destTipo='persona';
  // Si sale de un almacén (no de un técnico), solo se puede entregar a una persona.
  if(herrDeOtro()&&herrState.origenSel.tipo!=='tecnico')herrState.destTipo='persona';
  renderUtil();
  if(herrState.destTipo==='almacen'){ herrCargarAlmacenesDestino(); return; }
  setTimeout(()=>{ cargarPersonalEnSelect().then(()=>herrFiltrarReceptor('')); },50);
};

// 7-nov-2026 (Glen): el técnico también puede regresar herramienta a CUALQUIER almacén (General, STPS,
// bancos de trabajo…). Queda pendiente hasta que Almacén la reciba en el portal (Herramientas → Pendientes).
window.herrDestTipo=function(t){
  herrState.destTipo=t; herrState.receptorNombre=''; herrState.receptorEmail=''; herrState.almacenDestId=null; herrState.almacenDestNombre='';
  renderUtil();
  if(t==='almacen')herrCargarAlmacenesDestino();
  else setTimeout(()=>{ cargarPersonalEnSelect().then(()=>herrFiltrarReceptor('')); },50);
};
async function herrCargarAlmacenesDestino(){
  if(herrState.almacenesDest&&herrState.almacenesDest.length){ renderUtil(); return; }
  let lista=[];
  try{
    const snap=await opsDb().collection(C.OPS_ALMACENES).get();
    lista=snap.docs.map(d=>({id:d.id,...d.data()})).filter(a=>a.activo!==false&&a.tipo!=='tecnico'&&(a.tipo==='general'||a.tipo==='ubicacion'||a.id==='general'));
  }catch(e){console.warn('[HERR] almacenes destino',e);}
  if(!lista.some(a=>a.id==='general'))lista.unshift({id:'general',nombre:'Almacén General',tipo:'general'});
  lista.sort((a,b)=>a.id==='general'?-1:b.id==='general'?1:String(a.nombre||'').localeCompare(String(b.nombre||''),'es'));
  herrState.almacenesDest=lista;
  if(herrState.paso===2)renderUtil();
}
window.herrSelAlmacen=function(id){
  const a=(herrState.almacenesDest||[]).find(x=>x.id===id); if(!a)return;
  herrState.almacenDestId=a.id; herrState.almacenDestNombre=a.nombre||'Almacén General';
  renderUtil();
};

// PASO 2 — elegir receptor (reutiliza el mismo cache de personas que ya
// carga la transferencia de vehículo — mismo directorio, no se duplica)
function herrRenderPaso2(){
  const h=herrState.piezaSel;
  const esAlm=herrState.destTipo==='almacen';
  const seg=(k,t)=>`<button onclick="herrDestTipo('${k}')" style="flex:1;padding:10px;border:none;border-radius:9px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;${herrState.destTipo===k?'background:#fff;color:#1D2E73;box-shadow:0 1px 3px rgba(0,0,0,.12)':'background:transparent;color:#64748B'}">${t}</button>`;
  const cab=`
    <div class="fm-sec-hd">
      <div><div class="fm-sec-t">Traspasar herramienta</div><div class="fm-sec-s">${h?.folio||''} — ${h?.descripcion||''}</div></div>
    </div>
    <div style="display:flex;gap:4px;background:#F1F5F9;border-radius:11px;padding:3px;margin-bottom:10px">${seg('persona','A una persona')}${(herrDeOtro()&&herrState.origenSel.tipo!=='tecnico')?'':seg('almacen','A un almacén')}</div>${herrDeOtro()?`<div style="font-size:11.5px;color:#64748B;margin:-4px 0 10px">Sale de: <b>${herrState.origenSel.nombre}</b></div>`:''}`;
  if(esAlm){
    const l=herrState.almacenesDest||[];
    setContent(cab+`
    <div class="fm-card" style="padding:14px">
      <div style="font-size:11.5px;font-weight:700;color:#374151;margin-bottom:8px">¿A qué almacén la regresas?</div>
      ${!l.length?`<div style="padding:14px;text-align:center;color:#94A3B8;font-size:12.5px">Cargando almacenes…</div>`:l.map(a=>{const on=herrState.almacenDestId===a.id;return `
        <div onclick="herrSelAlmacen('${a.id}')" style="cursor:pointer;border:1.5px solid ${on?'#1D2E73':'#E2E8F0'};background:${on?'#EEF2FF':'#fff'};border-radius:11px;padding:11px 13px;margin-bottom:7px;display:flex;justify-content:space-between;align-items:center">
          <div><div style="font-size:13px;font-weight:800;color:#0A0F1E">${a.nombre||a.id}</div>${a.requiereAutorizacion?'<div style="font-size:10.5px;color:#B45309;font-weight:700">Requiere autorización de Almacén</div>':''}</div>
          ${on?`<span style="color:#1D2E73">${IC.check}</span>`:''}
        </div>`;}).join('')}
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="fm-btn ghost" style="flex:1" onclick="herrIrAPaso1()">Atrás</button>
      <button class="fm-btn primary" style="flex:1" onclick="herrConfirmarReceptor()">Continuar</button>
    </div>`);
    return;
  }
  setContent(cab+`
    <div class="fm-card" style="padding:16px" id="herr-receptor-wrap">
      <label style="font-size:11.5px;font-weight:700;color:#374151;display:block;margin-bottom:6px">¿A quién se la entregas?</label>
      <input id="herr-receptor-inp" placeholder="Buscar por nombre o email…" autocomplete="off"
        oninput="herrFiltrarReceptor(this.value)"
        style="width:100%;padding:11px 14px;border:1.5px solid #E2E8F0;border-radius:11px;font-size:13px;outline:none;box-sizing:border-box;color:#0A0F1E">
      <div id="herr-receptor-list" style="position:relative;margin-top:4px;max-height:260px;overflow-y:auto;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.08);display:none"></div>
      <input type="hidden" id="herr-receptor" value="${herrState.receptorNombre||''}">
      <input type="hidden" id="herr-receptor-email" value="${herrState.receptorEmail||''}">
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="fm-btn ghost" style="flex:1" onclick="herrIrAPaso1()">Atrás</button>
      <button class="fm-btn primary" style="flex:1" onclick="herrConfirmarReceptor()">Continuar</button>
    </div>
  `);
}

window.herrFiltrarReceptor=function(q){
  const lista=document.getElementById('herr-receptor-list');
  if(!lista)return;
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const term=norm(q||'').trim();
  const tokens=term?term.split(/\s+/).filter(Boolean):[];
  const filtrados=tokens.length
    ?_flPersonasCache.filter(p=>{const haystack=norm(p.nombre+' '+p.email);return tokens.every(t=>haystack.includes(t));})
    :_flPersonasCache;
  if(!filtrados.length){
    lista.innerHTML=`<div style="padding:12px 14px;font-size:12px;color:#94A3B8;background:#fff">Sin resultados</div>`;
    lista.style.display='block';
    return;
  }
  lista.innerHTML=filtrados.slice(0,12).map(p=>`
    <div onclick="herrSelReceptor('${p.nombre.replace(/'/g,"\\'")}','${p.email}')"
      style="padding:10px 14px;cursor:pointer;background:#fff;border-bottom:1px solid #F1F5F9">
      <div style="font-size:13px;font-weight:700;color:#0A0F1E">${p.nombre}</div>
      <div style="font-size:10px;color:#94A3B8">${p.email||'—'}</div>
    </div>`).join('');
  lista.style.display='block';
};

window.herrSelReceptor=function(nombre,email){
  herrState.receptorNombre=nombre; herrState.receptorEmail=email||'';
  const inp=document.getElementById('herr-receptor-inp');
  if(inp){inp.value=nombre;inp.style.borderColor='#22C55E';inp.style.background='#F0FDF4';}
  const lista=document.getElementById('herr-receptor-list');
  if(lista)lista.style.display='none';
};

window.herrConfirmarReceptor=function(){
  if(herrState.destTipo==='almacen'){
    if(!herrState.almacenDestId){toast('Elige el almacén al que la regresas','err');return;}
    herrState.paso=3; renderUtil(); return;
  }
  const email=(herrState.receptorEmail||document.getElementById('herr-receptor-email')?.value||'').trim();
  const nombre=(herrState.receptorNombre||document.getElementById('herr-receptor')?.value||'').trim();
  if(!email){toast('Elige un receptor de la lista (necesitamos su correo para notificarle)','err');return;}
  herrState.receptorNombre=nombre; herrState.receptorEmail=email.toLowerCase();
  herrState.paso=3;
  renderUtil();
};

// PASO 3 — confirmar y crear la solicitud de traspaso
function herrRenderPaso3(){
  const h=herrState.piezaSel;
  setContent(`
    <div class="fm-sec-hd"><div><div class="fm-sec-t">Traspasar herramienta</div><div class="fm-sec-s">Confirmar</div></div></div>
    <div class="fm-card" style="padding:18px">
      <div style="font-size:12px;color:#94A3B8;margin-bottom:2px">Vas a entregar</div>
      <div style="font-size:14px;font-weight:800;color:#0A0F1E;margin-bottom:14px">${h?.folio||''} — ${h?.descripcion||''}</div>
      ${herrDeOtro()?`<div style="font-size:12px;color:#94A3B8;margin-bottom:2px">Sale de</div>
      <div style="font-size:14px;font-weight:800;color:#0A0F1E;margin-bottom:14px">${herrState.origenSel.nombre}</div>`:''}
      <div style="font-size:12px;color:#94A3B8;margin-bottom:2px">A</div>
      ${herrState.destTipo==='almacen'?`
      <div style="font-size:14px;font-weight:800;color:#0A0F1E;margin-bottom:14px">${herrState.almacenDestNombre}</div>
      <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:10px 12px;font-size:11.5px;color:#92400E">
        Entrega la pieza físicamente en el almacén. Sigue apareciendo ${herrDeOtro()?'a nombre de '+herrState.origenSel.nombre:'como tuya'} hasta que Almacén la reciba en el portal.
      </div>`:`
      <div style="font-size:14px;font-weight:800;color:#0A0F1E;margin-bottom:14px">${herrState.receptorNombre} (${herrState.receptorEmail})</div>
      <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:10px 12px;font-size:11.5px;color:#92400E">
        ${herrState.receptorNombre.split(' ')[0]||'El receptor'} debe aceptarla en su app. Mientras no la acepte, la herramienta sigue apareciendo ${herrDeOtro()?'en '+herrState.origenSel.nombre:'como tuya'}.
      </div>
      <div style="font-size:12px;font-weight:800;color:#334155;margin:14px 0 4px">Tu firma de entrega *</div>
      <div style="border:1.5px solid #CBD5E1;border-radius:10px;background:#fff"><canvas id="herr-ent-firma" width="320" height="140" style="display:block;width:100%;height:140px;touch-action:none;border-radius:10px"></canvas></div>
      <button type="button" onclick="limpiarFirma('herr-ent-firma')" style="background:none;border:none;color:#64748B;font-size:11.5px;font-weight:700;padding:4px 0;cursor:pointer;font-family:inherit">Borrar firma</button>`}
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="fm-btn ghost" style="flex:1" onclick="herrIrAPaso2()">Atrás</button>
      <button id="herr-btn-confirmar" class="fm-btn primary" style="flex:1" onclick="herrEnviarTraspaso()">Enviar traspaso</button>
    </div>
  `);
  if(herrState.destTipo!=='almacen') setTimeout(function(){ initFirmaCanvas('herr-ent-firma'); },120);
}

window.herrEnviarTraspaso=async function(){
  const btn=document.getElementById('herr-btn-confirmar');
  let firmaEnt=null;
  if(herrState.destTipo!=='almacen'){
    if(!firmaTieneTrazo('herr-ent-firma')){ toast('Firma de entrega para enviar el traspaso','err'); return; }
    firmaEnt=firmaExportar('herr-ent-firma');
  }
  if(btn){btn.disabled=true;btn.textContent='Enviando...';}
  try{
    const h=herrState.piezaSel;

    // Bloqueo: si ya hay un traspaso pendiente para esta misma pieza (lo haya
    // iniciado Almacén desde el Portal o el propio técnico antes), no se puede
    // iniciar otro — se avisa y se corta aquí.
    const yaHayPend=await opsDb().collection(C.OPS_TRASP)
      .where('herramientaId','==',h.id).where('estatus','==','Pendiente recepción').limit(1).get();
    if(!yaHayPend.empty){
      toast('Esta pieza ya tiene un traspaso pendiente de aceptación. Espera a que se resuelva.','err');
      if(btn){btn.disabled=false;btn.textContent='Enviar traspaso';}
      return;
    }

    const userEmail=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
    const userName=window.auth?.currentUser?.displayName||miPerfil?.nombre||userEmail;
    const now=new Date();
    const ubicacion=await herrObtenerUbicacion();
    // Origen: mi herramienta, o (administrativo de Operaciones) el almacén/técnico elegido.
    const deOtro=herrDeOtro(), oS=herrState.origenSel||{};
    const oTec=deOtro?(oS.tipo==='tecnico'?oS.tecnicoId:null):herrState.miIdInterno;
    const oAlm=deOtro?(oS.tipo==='tecnico'?oS.tecnicoId:(oS.id||'general')):(herrState.miIdInterno||'general');
    const porAdmin=deOtro?{email:userEmail,nombre:userName,origenNombre:oS.nombre||''}:null;
    if(herrState.destTipo==='almacen'){
      const docAlm={
        herramientaId:h.id, folio:h.folio||'', descripcion:h.descripcion||'',
        entregaTecnicoId:oTec, entregaEmail:userEmail, entregaNombre:userName, iniciadoPorAdmin:porAdmin,
        receptorTecnicoId:null, receptorEmail:null, receptorNombre:herrState.almacenDestNombre,
        destinoTipo:'almacen', almacenOrigenId:oAlm,
        almacenDestinoId:herrState.almacenDestId||'general', almacenDestinoNombre:herrState.almacenDestNombre,
        estatus:'Pendiente recepción', creadoEn:now.toISOString(), venceEn:null,
        lugarLat:ubicacion?ubicacion.lat:null, lugarLng:ubicacion?ubicacion.lng:null,
        origen:'flotilla_movil_devolucion',
      };
      await opsDb().collection(C.OPS_TRASP).add(docAlm);
      try{ await opsSvAvisarAdmins('herramienta_devolucion_almacen',`${userName}${deOtro?' (de '+(oS.nombre||'')+')':''} regresa ${h.folio||''} (${h.descripcion||''}) a ${herrState.almacenDestNombre}. Recíbela en Herramientas → Pendientes.`,null); }catch(e){}
      herrState.paso=4; renderUtil();
      toast('Devolución enviada — Almacén debe recibirla','ok');
      return;
    }
    const receptorTec=await herrResolverIdInterno(herrState.receptorEmail,herrState.receptorNombre);
    if(!receptorTec){
      toast(`${herrState.receptorNombre||'Ese técnico'} no tiene ficha vinculada en Operaciones (correo/nombre sin coincidencia). Pide a Almacén que la vincule antes de traspasarle herramienta.`,'err');
      if(btn){btn.disabled=false;btn.textContent='Enviar traspaso';}
      return;
    }

    if(oTec&&receptorTec.id===oTec){
      toast('Esa persona ya trae esta herramienta.','err');
      if(btn){btn.disabled=false;btn.textContent='Enviar traspaso';}
      return;
    }
    const docObj={
      herramientaId:h.id, folio:h.folio||'', descripcion:h.descripcion||'',
      entregaTecnicoId:oTec, entregaEmail:userEmail, entregaNombre:userName, iniciadoPorAdmin:porAdmin,
      receptorTecnicoId:receptorTec?receptorTec.id:null,
      receptorEmail:String(herrState.receptorEmail||'').toLowerCase().trim(), receptorNombre:herrState.receptorNombre,
      // Mismo dato en vocabulario "almacén" (el almacén de un técnico usa su propio
      // id de ops_tecnicos; null = Almacén General) — para el puente con Aspel.
      almacenOrigenId:oAlm,
      almacenDestinoId:(receptorTec?receptorTec.id:null)||'general',
      estatus:'Pendiente recepción', creadoEn:now.toISOString(), venceEn:null, // ya no vence (19-nov-2026)
      lugarLat:ubicacion?ubicacion.lat:null, lugarLng:ubicacion?ubicacion.lng:null,
      origen:'flotilla_movil',
      firmaEntrega:firmaEnt?{ img:firmaEnt, nombre:userName, en:now.toISOString(), email:userEmail, via:'app' }:null,
    };
    const ref=await opsDb().collection(C.OPS_TRASP).add(docObj);

    await Promise.all([
      db.collection('flotilla_notificaciones').add({
        tipo:'herramienta_traspaso_iniciada', traspasoId:ref.id, para:herrState.receptorEmail,
        mensaje:`${userName} te está traspasando la herramienta ${h.folio||''} (${h.descripcion||''}). Acéptala en Flotilla → Por aceptar. Mientras no la aceptes, sigue a nombre de quien te la envía.`,
        leido:false, creadaEn:now.toISOString(),
      }).catch(()=>{}),
      ...(receptorTec?[]:[]), // sin acción extra — la tarjeta "Por aceptar" llega por el listener, no por esta notificación
    ]);

    // Aviso al técnico al que se le saca la herramienta (mejor esfuerzo).
    if(deOtro&&oTec){
      try{
        const ot=await opsDb().collection(C.OPS_TEC).doc(oTec).get();
        const correoO=ot.exists?String(ot.data().correo||'').toLowerCase().trim():'';
        if(correoO&&correoO!==userEmail) db.collection('flotilla_notificaciones').add({
          tipo:'herramienta_traspaso_admin', traspasoId:ref.id, para:correoO,
          mensaje:`${userName} (Operaciones) traspasó tu herramienta ${h.folio||''} (${h.descripcion||''}) a ${herrState.receptorNombre}. Al aceptarla deja de estar a tu nombre.`,
          leido:false, creadaEn:now.toISOString(),
        }).catch(()=>{});
      }catch(e){}
    }
    herrState.paso=4;
    renderUtil();
    toast('Traspaso enviado — el receptor debe aceptarlo','ok');
  }catch(e){
    console.error('[HERR] error al enviar traspaso',e);
    toast('Error al enviar: '+(e.message||e),'err');
    if(btn){btn.disabled=false;btn.textContent='Enviar traspaso';}
  }
};

function herrRenderPaso4(){
  setContent(`
    <div class="fm-card" style="text-align:center;padding:28px">
      <div style="width:52px;height:52px;border-radius:50%;background:#DCFCE7;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;color:#166534">${IC.check}</div>
      <div style="font-size:15px;font-weight:800;color:#0A0F1E;margin-bottom:6px">${herrState.destTipo==='almacen'?'Devolución enviada':'Traspaso enviado'}</div>
      <p style="font-size:12.5px;color:#64748B;line-height:1.5;margin-bottom:18px">${herrState.destTipo==='almacen'?`Entrega la pieza en ${herrState.almacenDestNombre}. En cuanto Almacén la reciba en el portal, deja de estar ${herrDeOtro()?'a nombre de '+herrState.origenSel.nombre:'a tu nombre'}.`:`${herrState.receptorNombre} recibió la notificación. En cuanto acepte, la herramienta pasa a su nombre y queda registrado en el historial.`}</p>
      <button class="fm-btn primary" onclick="herrCerrarTraspaso()">Listo</button>
    </div>`);
}

// ── Listener en tiempo real: traspasos de herramienta donde SOY el receptor ──
// Alimenta la tarjeta "Por aceptar" (igual que los vehículos). Ya no se ocultan
// los "vencidos": no hay vencimiento, siguen a la vista hasta resolverse.
let _unsubHerrPendiente=null;

function herrEscucharPendientes(){
  if(!miPerfil?.email||_unsubHerrPendiente)return;
  try{
    _unsubHerrPendiente=opsDb().collection(C.OPS_TRASP)
      .where('receptorEmail','==',miPerfil.email.toLowerCase())
      .where('estatus','==','Pendiente recepción')
      .onSnapshot(snap=>{
        window._fmPendHerr=snap.docs.map(d=>({id:d.id,...d.data()}));
        fmPendRefrescar();
      },err=>{console.warn('[HERR pendientes onSnapshot]',err);});
  }catch(e){console.error('[HERR escucharPendientes]',e);}
}

// 29-oct-2026: antes de aceptar, el técnico dice en qué condición la recibe, con comentario y foto.
window.herrAceptarTraspaso=async function(traspasoId){
  window.__herrRec={id:traspasoId,cond:'completa',foto:null};
  fmHojaModal('fm-herr-rec','Recibir herramienta',
    '<div style="font-size:12px;color:#475569;line-height:1.45;margin-bottom:10px">Revisa la pieza antes de aceptarla. Lo que anotes queda en su historial.</div>'+
    '<div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:6px">¿Cómo la recibes?</div><div id="fm-herr-rec-cond" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">'+
      [['completa','Completa y funcionando'],['detalle','Con algún detalle'],['incompleta','Incompleta o no funciona']].map(function(o,i){ return '<label style="display:flex;gap:8px;align-items:center;border:1.5px solid #E2E8F0;border-radius:10px;padding:10px;font-size:13px;font-weight:700"><input type="radio" name="fm-herr-cond" value="'+o[0]+'" '+(i===0?'checked':'')+' onchange="window.__herrRec.cond=this.value" style="width:18px;height:18px">'+o[1]+'</label>'; }).join('')+'</div>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">Comentario</label><textarea id="fm-herr-rec-com" rows="2" style="'+FM_IN+'" placeholder="Ej. le falta el estuche, viene con la punta gastada"></textarea>'+
    '<label style="display:block;border:2px dashed #CBD5E1;border-radius:12px;padding:12px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:700;color:#334155" id="fm-herr-rec-flbl">Tomar foto de cómo la recibes<input type="file" accept="image/*" capture="environment" style="display:none" onchange="herrRecFoto(this)"></label>'+
    '<div style="font-size:12px;font-weight:800;color:#334155;margin:10px 0 4px">Tu firma de recibido *</div>'+
    '<div style="border:1.5px solid #CBD5E1;border-radius:10px;background:#fff"><canvas id="fm-herr-rec-firma" width="320" height="140" style="display:block;width:100%;height:140px;touch-action:none;border-radius:10px"></canvas></div>'+
    '<button type="button" onclick="limpiarFirma(\'fm-herr-rec-firma\')" style="background:none;border:none;color:#64748B;font-size:11.5px;font-weight:700;padding:4px 0;cursor:pointer;font-family:inherit">Borrar firma</button>'+
    '<div id="fm-herr-rec-msg" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px;margin-top:6px"></div>'+
    '<button id="fm-herr-rec-btn" onclick="herrAceptarTraspasoConfirmar()" style="width:100%;padding:13px;border:none;border-radius:12px;background:#15803D;color:#fff;font-family:inherit;font-size:14px;font-weight:900;margin-top:4px">Aceptar y recibir</button>');
  setTimeout(function(){ initFirmaCanvas('fm-herr-rec-firma'); },120);
};
window.herrRecFoto=async function(input){ const f=input.files&&input.files[0]; if(!f) return;
  try{ window.__herrRec.foto=await herrComprimirFotoApp(f,900,0.6); const l=document.getElementById('fm-herr-rec-flbl'); if(l){ l.style.borderColor='#86EFAC'; l.style.background='#F0FDF4'; l.firstChild.textContent='Foto lista · toca para cambiarla'; } }catch(e){ toast('No se pudo leer la foto','err'); } };
function herrComprimirFotoApp(file,max,q){ return new Promise(function(ok,mal){ const r=new FileReader(); r.onload=function(){ const img=new Image(); img.onload=function(){ const k=Math.min(1,max/Math.max(img.width,img.height)); const c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height); ok(c.toDataURL('image/jpeg',q)); }; img.onerror=mal; img.src=r.result; }; r.onerror=mal; r.readAsDataURL(file); }); }
window.herrAceptarTraspasoConfirmar=async function(){
  const R=window.__herrRec||{}; const traspasoId=R.id; if(!traspasoId) return;
  const com=(document.getElementById('fm-herr-rec-com')||{}).value||''; const msg=document.getElementById('fm-herr-rec-msg'), btn=document.getElementById('fm-herr-rec-btn');
  if(R.cond!=='completa'&&(!com.trim()||!R.foto)){ if(msg) msg.textContent='Si tiene algún detalle, escribe qué tiene y toma una foto.'; return; }
  if(!firmaTieneTrazo('fm-herr-rec-firma')){ if(msg) msg.textContent='Firma de recibido para aceptar la herramienta.'; return; }
  const firmaRec=firmaExportar('fm-herr-rec-firma');
  if(btn){ btn.disabled=true; btn.textContent='Guardando…'; }
  const COND={completa:'Completa y funcionando',detalle:'Con algún detalle',incompleta:'Incompleta o no funciona'};
  window.__herrRecDatos={cond:R.cond,condTxt:COND[R.cond],com:com.trim(),foto:R.foto,firma:firmaRec};
  document.getElementById('fm-herr-rec')?.remove();
  try{
    const doc=await opsDb().collection(C.OPS_TRASP).doc(traspasoId).get();
    if(!doc.exists){toast('El traspaso ya no está disponible.','err');return;}
    const t=doc.data();
    if(t.estatus!=='Pendiente recepción'){ toast('Este traspaso ya no está pendiente (se canceló o ya se resolvió).','err'); return; }
    const userEmail=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
    const userName=window.auth?.currentUser?.displayName||miPerfil?.nombre||userEmail;
    let receptorId=t.receptorTecnicoId;
    if(!receptorId){
      const tec=await herrResolverIdInterno(userEmail,userName);
      if(!tec){toast('No encontramos tu ficha de técnico en Operaciones. Pide a Almacén que capture tu correo ahí antes de aceptar.','err');return;}
      receptorId=tec.id;
    }
    const now=new Date().toISOString();
    const ubicacion=await herrObtenerUbicacion();
    const herrRef=opsDb().collection(C.OPS_HERR).doc(t.herramientaId);
    const herrSnap=await herrRef.get();
    const ubicacionActual=herrSnap.exists?(herrSnap.data().ubicacionActual||null):null;

    const RDf=window.__herrRecDatos||{};
    await herrRef.update({ tecnicoActualId:receptorId, fechaAsignacion:now.slice(0,10), estado:'asignada',
      firmaEntrega:t.firmaEntrega||null,
      firmaRecepcion:RDf.firma?{ img:RDf.firma, nombre:userName, en:now, traspasoId:traspasoId, condicion:RDf.condTxt||null }:null });
    const partesObs=[];
    partesObs.push(t.origen==='operaciones'?'Traspaso iniciado desde Operaciones (Almacén)':'Traspaso desde Flotilla móvil');
    if(t.iniciadoPorAdmin)partesObs.push('Lo hizo '+(t.iniciadoPorAdmin.nombre||t.iniciadoPorAdmin.email||'')+' (administrativo de Operaciones) desde '+(t.iniciadoPorAdmin.origenNombre||'otro almacén'));
    if(t.comentario)partesObs.push(`Comentario: "${t.comentario}"`);
    if(t.evidenciaBase64)partesObs.push('Con foto de evidencia (ver en Operaciones)');
    const RD=window.__herrRecDatos||{};
    if(RD.condTxt)partesObs.push('La recibió: '+RD.condTxt+(RD.com?' — "'+RD.com+'"':'')+(RD.foto?' (con foto de recepción)':''));
    if(ubicacion)partesObs.push(`Lugar aprox. ${ubicacion.lat.toFixed(5)}, ${ubicacion.lng.toFixed(5)}`);
    await opsDb().collection(C.OPS_MOV).add({
      herramientaId:t.herramientaId, tipo:'transferencia',
      tecnicoAnteriorId:t.entregaTecnicoId||null, tecnicoNuevoId:receptorId,
      almacenOrigenId:t.almacenOrigenId||(t.entregaTecnicoId||null)||'general',
      almacenDestinoId:receptorId||'general',
      ubicacionAnterior:ubicacionActual, ubicacionNueva:ubicacionActual,
      motivo:null,
      observaciones:partesObs.join(' · '),
      usuarioEmail:userEmail, usuarioNombre:userName, fecha:now,
    });
    await opsDb().collection(C.OPS_TRASP).doc(traspasoId).update({ estatus:'Completado', completadoEn:now, receptorTecnicoId:receptorId,
      recepcionCondicion:RD.cond||null, recepcionComentario:RD.com||null, recepcionFotoBase64:RD.foto||null, recepcionFirma:RD.firma||null });
    if(RD.cond&&RD.cond!=='completa'){ try{ await opsSvAvisarAdmins('herramienta_recibida_con_detalle',userName+' recibió '+(t.folio||'')+' ('+(t.descripcion||'')+') '+RD.condTxt.toLowerCase()+': '+RD.com,null); }catch(e){} }
    if(t.entregaEmail){
      db.collection('flotilla_notificaciones').add({
        tipo:'herramienta_traspaso_completada', traspasoId,
        para:t.entregaEmail,
        mensaje:`${userName} aceptó el traspaso de ${t.folio||''} (${t.descripcion||''}). Ya quedó registrada a su nombre.`,
        leido:false, creadaEn:now,
      }).catch(()=>{});
    }
    toast('Herramienta recibida y registrada','ok');
    if(herrState.activo)herrCerrarTraspaso();
  }catch(e){
    console.error('[HERR aceptar]',e);
    toast('Error al aceptar: '+(e.message||e),'err');
  }
};

// ── Compré herramienta o refacción (29-oct-2026): el técnico la reporta para que se le reponga el dinero
// y se dé de alta en su almacén. Llega a Operaciones (Herramientas → Pendientes) y a Pagos. ──
window.__herrCompra={};
window.herrCompraAbrir=async function(){
  window.__herrCompra={fotos:{}};
  let piezas=[];
  try{ const email=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase(); const tec=await herrResolverIdInterno(email,miPerfil?.nombre||''); window.__herrCompra.tec=tec;
    if(tec){ const snap=await opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',tec.id).get(); piezas=snap.docs.map(d=>({id:d.id,...d.data()})).filter(h=>h.estado!=='baja'); } }catch(e){}
  window.__herrCompra.piezas=piezas;
  const foto=(k,t)=>'<label id="fm-hc-l-'+k+'" style="display:block;border:2px dashed #CBD5E1;border-radius:12px;padding:11px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:8px">'+t+'<input type="file" accept="image/*,application/pdf" style="display:none" onchange="herrCompraFoto(\''+k+'\',this)"></label>';
  fmHojaModal('fm-herr-compra','Compré herramienta o refacción',
    '<div style="font-size:12px;color:#475569;line-height:1.45;margin-bottom:10px">Si compraste herramienta o una refacción con tus viáticos, con caja chica o con tu dinero, repórtalo aquí con sus fotos para que se te reponga y quede en tu lista de herramienta.</div>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Qué compraste? *</label><input id="fm-hc-desc" style="'+FM_IN+'" placeholder="Ej. Llave Stillson 18&quot;">'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label style="font-size:12px;font-weight:800;color:#334155">Marca</label><input id="fm-hc-marca" style="'+FM_IN+'"></div><div><label style="font-size:12px;font-weight:800;color:#334155">Cuánto costó *</label><input id="fm-hc-monto" type="number" inputmode="decimal" min="0" step="0.01" style="'+FM_IN+'"></div></div>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Con qué la pagaste? *</label><select id="fm-hc-pago" style="'+FM_IN+'"><option>Viáticos</option><option>Caja chica</option><option>Mi dinero</option></select>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Para qué servicio? (opcional)</label><select id="fm-hc-serv" style="'+FM_IN+'"><option value="">— Ninguno —</option>'+(typeof fmServOpcionesHTML==='function'?fmServOpcionesHTML():'')+'</select>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Reemplaza a una herramienta tuya? (opcional)</label><select id="fm-hc-reemp" style="'+FM_IN+'"><option value="">— No, es nueva —</option>'+piezas.map(h=>'<option value="'+h.id+'">'+esc((h.folio||'')+' · '+(h.descripcion||''))+'</option>').join('')+'</select>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Por qué la compraste? *</label><textarea id="fm-hc-mot" rows="2" style="'+FM_IN+'" placeholder="Ej. se rompió la que traía y la necesitaba para terminar el servicio"></textarea>'+
    foto('nueva','Foto de lo que compraste *')+foto('ticket','Foto del ticket o factura *')+foto('vieja','Foto de la vieja o dañada (si la reemplaza)')+
    '<div id="fm-hc-msg" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px"></div>'+
    '<button id="fm-hc-btn" onclick="herrCompraEnviar()" style="width:100%;padding:13px;border:none;border-radius:12px;background:#C2410C;color:#fff;font-family:inherit;font-size:14px;font-weight:900">Enviar a Operaciones</button>');
};
window.herrCompraFoto=function(k,input){ const f=input.files&&input.files[0]; if(!f) return; if(f.size>10*1024*1024){ toast('El archivo pesa más de 10 MB','err'); return; }
  window.__herrCompra.fotos[k]=f; const l=document.getElementById('fm-hc-l-'+k); if(l){ l.style.borderColor='#86EFAC'; l.style.background='#F0FDF4'; l.firstChild.textContent='Lista: '+(f.name||'foto')+' · toca para cambiar'; } };
window.herrCompraEnviar=async function(){
  const H=window.__herrCompra||{}, g=id=>(document.getElementById(id)||{}).value||'', msg=document.getElementById('fm-hc-msg'), btn=document.getElementById('fm-hc-btn');
  const desc=g('fm-hc-desc').trim(), monto=Number(g('fm-hc-monto'))||0, mot=g('fm-hc-mot').trim(), reemp=g('fm-hc-reemp'), serv=g('fm-hc-serv');
  if(!desc){ msg.textContent='Escribe qué compraste.'; return; } if(!(monto>0)){ msg.textContent='Escribe cuánto costó.'; return; } if(mot.length<6){ msg.textContent='Explica por qué la compraste.'; return; }
  if(!H.fotos.nueva||!H.fotos.ticket){ msg.textContent='Falta la foto de lo que compraste y la del ticket o factura.'; return; }
  if(reemp&&!H.fotos.vieja){ msg.textContent='Si reemplaza a una herramienta, toma foto de la vieja o dañada.'; return; }
  if(!navigator.onLine){ msg.textContent='Sin conexión. Intenta cuando tengas señal.'; return; }
  btn.disabled=true; btn.textContent='Subiendo fotos…';
  try{
    const sb=await fmvSb(), base='compras-herramienta/'+Date.now()+'_'+String(opsSvMiCorreo()).replace(/[^a-z0-9]/gi,'_'), rutas={};
    for(const k of Object.keys(H.fotos)){ const f=H.fotos[k], ext=(String(f.name||'').split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||'jpg', ruta=base+'_'+k+'.'+ext;
      const up=await sb.storage.from('viaticos-comprobantes').upload(ruta,f,{contentType:f.type||undefined,upsert:false}); if(up.error) throw up.error; rutas[k]=ruta; }
    const pz=(H.piezas||[]).find(h=>h.id===reemp), selS=document.getElementById('fm-hc-serv');
    const fila={tecnico_id:H.tec?H.tec.id:null,tecnico_nombre:opsSvMiNombre(),tecnico_correo:opsSvMiCorreo(),descripcion:desc,marca:g('fm-hc-marca').trim()||null,monto,pagado_con:g('fm-hc-pago'),
      folio_servicio_id:serv||null,servicio_txt:serv&&selS&&selS.selectedOptions[0]?selS.selectedOptions[0].textContent:null,reemplaza_herramienta_id:reemp||null,reemplaza_txt:pz?((pz.folio||'')+' · '+(pz.descripcion||'')):null,motivo:mot,fotos:rutas};
    const r=await sb.from('ops_herr_compras_tecnico').insert(fila).select().single(); if(r.error) throw r.error;
    const folio='CH-'+String(r.data.id).padStart(5,'0'); await sb.from('ops_herr_compras_tecnico').update({folio}).eq('id',r.data.id);
    const texto=opsSvMiNombre()+' compró '+desc+' por $'+monto.toLocaleString('es-MX')+' ('+fila.pagado_con+')'+(fila.reemplaza_txt?', reemplaza a '+fila.reemplaza_txt:'')+'. Revísalo en Operaciones → Herramientas → Pendientes ('+folio+').';
    try{ const m=await sb.from('notif_matriz').select('destinatarios,activo').eq('evento','herr_compra_tecnico').maybeSingle(); const dest=(m.data&&m.data.activo!==false&&m.data.destinatarios)||['p.pinedo@tecnocontrol.com.mx'];
      await sb.from('portal_notificaciones').insert(dest.map(d=>({tipo:'herr_compra_tecnico',para:String(d).toLowerCase(),mensaje:texto,leido:false,creada_en:new Date().toISOString(),datos:{modulo:'Operaciones',compraId:r.data.id}}))); }catch(e){}
    try{ await opsSvAvisarAdmins('herr_compra_tecnico',texto,serv||null); }catch(e){}
    document.getElementById('fm-herr-compra')?.remove(); toast('Listo: se envió '+folio+' a Operaciones.','ok');
  }catch(e){ msg.textContent='No se pudo enviar: '+(e.message||e); btn.disabled=false; btn.textContent='Enviar a Operaciones'; }
};
window.herrRechazarTraspaso=async function(traspasoId){
  const motivo=prompt('¿Por qué rechazas este traspaso? (opcional)')||'';
  try{
    const doc=await opsDb().collection(C.OPS_TRASP).doc(traspasoId).get();
    const t=doc.exists?doc.data():{};
    const now=new Date().toISOString();
    await opsDb().collection(C.OPS_TRASP).doc(traspasoId).update({ estatus:'Rechazado', motivoRechazo:motivo||null, rechazadoEn:now });
    if(t.entregaEmail){
      db.collection('flotilla_notificaciones').add({
        tipo:'herramienta_traspaso_rechazada', traspasoId,
        para:t.entregaEmail,
        mensaje:`El traspaso de ${t.folio||''} (${t.descripcion||''}) fue rechazado.${motivo?' Motivo: "'+motivo+'"':''}`,
        leido:false, creadaEn:now,
      }).catch(()=>{});
    }
    toast('Traspaso rechazado','ok');
  }catch(e){
    console.error('[HERR rechazar]',e);
    toast('Error al rechazar: '+(e.message||e),'err');
  }
};

// ══════════════════════════════════════════════════════════
// REVISIÓN DE HERRAMIENTA DESDE LA APP (administradores) — sep-2026, urgente.
// Mismo checklist que ya existe en el Portal (conforme/faltante/dañada + foto),
// pero accesible desde cualquier almacén (técnico, general, o ubicación física
// como "Banco de trabajo Saltillo" o el equipo especializado de calibración) —
// no solo el propio. Escribe en la MISMA colección que usa Operaciones
// (ops_revisiones_herramienta), así que se refleja en el Portal de inmediato,
// sin tener que construir una pantalla aparte.
// ══════════════════════════════════════════════════════════
let revState={activo:false,paso:1,almacenId:null,almacenNombre:'',almacenes:[],piezas:[],busqueda:''};
let revFotos=new Map(); // herramientaId -> dataURL comprimido, solo mientras el modal está abierto

window.revAbrirRevision=async function(){
  if(!revPuedeRevisar()){toast('Esta función es solo para administradores autorizados.','err');return;}
  revState={activo:true,paso:1,almacenId:null,almacenNombre:'',almacenes:[],piezas:[],busqueda:''};
  revFotos=new Map();
  renderUtil();
  try{
    const snap=await opsDb().collection(C.OPS_ALMACENES).get();
    revState.almacenes=snap.docs.map(d=>({id:d.id,...d.data()})).filter(a=>a.activo!==false)
      .sort((a,b)=>(a.tipo==='general'?-1:1)-(b.tipo==='general'?-1:1)||(a.nombre||'').localeCompare(b.nombre||''));
  }catch(e){console.error('[REV] error cargando almacenes',e);toast('No se pudieron cargar los almacenes.','err');}
  renderUtil();
};

window.revCerrarRevision=function(){
  revState={activo:false,paso:1,almacenId:null,almacenNombre:'',almacenes:[],piezas:[],busqueda:''};
  revFotos=new Map();
  fmVista('util');
};

// 23-dic-2026: el buscador ya NO redibuja la pantalla en cada letra (el campo perdía el cursor y solo dejaba
// escribir una). Ahora solo muestra u oculta las tarjetas que ya están en la lista.
function revNorm(t){ return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(); }
window.revFiltrarAlmacen=function(v){
  revState.busqueda=v||'';
  const palabras=revNorm(v).split(/\s+/).filter(Boolean); let n=0;
  document.querySelectorAll('#rev-alm-list [data-n]').forEach(el=>{ const ok=palabras.every(p=>el.getAttribute('data-n').includes(p)); el.style.display=ok?'flex':'none'; if(ok)n++; });
  const vacio=document.getElementById('rev-alm-vacio'); if(vacio)vacio.style.display=(!n&&revState.almacenes.length)?'block':'none';
};

window.revElegirAlmacen=async function(almacenId){
  const a=revState.almacenes.find(x=>x.id===almacenId);
  if(!a)return;
  revState.almacenId=a.id; revState.almacenNombre=a.nombre||a.id; revState.paso=2; revState.piezas=[]; revState.cargando=true;
  renderUtil();
  try{
    let q;
    if(a.tipo==='tecnico') q=opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',a.tecnicoId||a.id);
    else q=opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',null).where('almacenId','==',a.id===('general')?null:a.id);
    const snap=await q.get();
    revState.piezas=snap.docs.map(d=>({id:d.id,...d.data()})).filter(h=>h.estado!=='baja');
  }catch(e){
    console.error('[REV] error cargando piezas del almacén',e);
    // Respaldo: si la consulta con almacenId falla (campo nuevo, puede no existir
    // en piezas viejas) o el almacén es "general", se hace un segundo intento simple.
    try{
      const snap2=await opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',null).get();
      revState.piezas=snap2.docs.map(d=>({id:d.id,...d.data()})).filter(h=>h.estado!=='baja'&&(a.tipo!=='ubicacion'||h.almacenId===a.id)&&(a.tipo!=='general'||!h.almacenId));
    }catch(e2){console.error('[REV] respaldo también falló',e2);toast('No se pudieron cargar las piezas de este almacén.','err');}
  }
  if(revState.almacenId!==a.id)return; // se salió o eligió otro almacén mientras cargaba
  revState.cargando=false;
  renderUtil();
};

function revRenderPaso1(){
  const lista=revState.almacenes;
  const listaHTML=!lista.length?`<div class="fm-card" style="padding:22px;text-align:center;color:#94A3B8;font-size:12.5px">Cargando almacenes...</div>`:
    lista.map(a=>`
      <div data-n="${esc(revNorm(a.nombre||a.id))}" onclick="revElegirAlmacen('${a.id}')" class="fm-card" style="cursor:pointer;margin-bottom:8px;padding:13px 15px;display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-size:13px;font-weight:800;color:#0A0F1E">${esc(a.nombre||a.id)}</div>
          <div style="font-size:11px;color:#64748B;margin-top:1px">${a.tipo==='general'?'Almacén general':(a.tipo==='ubicacion'?'Ubicación física':'Almacén de técnico')}</div>
        </div>
        <span style="color:#94A3B8">${IC.check}</span>
      </div>`).join('')+`<div id="rev-alm-vacio" class="fm-card" style="display:none;padding:22px;text-align:center;color:#94A3B8;font-size:12.5px">Ningún almacén coincide con tu búsqueda.</div>`;
  // Si la pantalla ya está dibujada (terminó de cargar mientras escribías), solo se cambia la lista.
  const ya=document.getElementById('rev-alm-list');
  if(ya){ ya.innerHTML=listaHTML; revFiltrarAlmacen(revState.busqueda); return; }
  setContent(`
    <div class="fm-sec-hd"><div><div class="fm-sec-t">Revisar herramienta</div><div class="fm-sec-s">Elige el almacén a revisar</div></div></div>
    <input id="rev-alm-buscar" autocomplete="off" placeholder="Buscar almacén o técnico..." value="${esc(revState.busqueda||'')}" oninput="revFiltrarAlmacen(this.value)"
      style="width:100%;padding:11px 14px;border:1.5px solid #E2E8F0;border-radius:11px;font-size:16px;outline:none;box-sizing:border-box;margin-bottom:10px;color:#0A0F1E">
    <div id="rev-alm-list">${listaHTML}</div>
    <div style="margin-top:6px"><button class="fm-btn ghost" onclick="revCerrarRevision()">Cancelar</button></div>
  `);
  if(revState.busqueda)revFiltrarAlmacen(revState.busqueda);
}

// Tarjeta de una pieza en la revisión: foto grande + folio + descripción + almacén, como los productos del kiosco.
function revTarjetaPieza(h){
  const id=esc(h.id), foto=h.fotoBase64||'';
  return `
      <div style="border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;margin-bottom:8px;background:#fff" data-herr-id="${id}" data-folio="${esc(h.folio||'')}" data-desc="${esc(h.descripcion||'')}">
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px">
          <div style="width:84px;height:84px;flex-shrink:0;border-radius:10px;border:1px solid #E2E8F0;background:#F1F5F9;overflow:hidden;display:flex;align-items:center;justify-content:center">
            <img id="rev-thumb-${id}" src="${esc(foto)}" alt="" onclick="fmGaleria([this.src],0)" style="width:100%;height:100%;object-fit:contain;${foto?'':'display:none'}">
            <span id="rev-nofoto-${id}" style="font-size:10px;font-weight:700;color:#94A3B8;text-align:center;${foto?'display:none':''}">Sin foto</span>
          </div>
          <div style="min-width:0;flex:1">
            <div style="font-size:11px;font-weight:800;color:#1D2E73">${esc(h.folio||'—')}</div>
            <div style="font-size:13px;font-weight:800;color:#0A0F1E;line-height:1.3;margin-top:1px">${esc(h.descripcion||'—')}</div>
            ${h.marca||h.modelo?`<div style="font-size:11px;color:#64748B;margin-top:1px">${esc([h.marca,h.modelo].filter(Boolean).join(' · '))}</div>`:''}
            <div style="display:inline-block;margin-top:5px;font-size:10.5px;font-weight:800;color:#1D2E73;background:#E9ECF5;border-radius:7px;padding:3px 8px">Almacén: ${esc(revState.almacenNombre)}</div>
            ${h._porAceptar?`<div style="display:inline-block;margin-top:5px;font-size:10.5px;font-weight:800;color:#92400E;background:#FEF3C7;border-radius:7px;padding:3px 8px">Nueva · falta que la acepte</div>`:(h._nueva?`<div style="display:inline-block;margin-top:5px;font-size:10.5px;font-weight:800;color:#166534;background:#DCFCE7;border-radius:7px;padding:3px 8px">Nueva</div>`:'')}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px" onchange="var c=document.getElementById('rev-cant-${id}');if(c)c.style.display=(event.target.value==='incompleto')?'flex':'none';">
          <label style="text-align:center;font-size:10.5px;font-weight:700;padding:7px;border-radius:8px;background:#F0FDF4;color:#166534"><input type="radio" name="rev2-${id}" value="conforme" checked style="margin-right:4px">Conforme</label>
          <label style="text-align:center;font-size:10.5px;font-weight:700;padding:7px;border-radius:8px;background:#FEF2F2;color:#B91C1C"><input type="radio" name="rev2-${id}" value="faltante" style="margin-right:4px">Faltante</label>
          <label style="text-align:center;font-size:10.5px;font-weight:700;padding:7px;border-radius:8px;background:#FFFBEB;color:#B45309"><input type="radio" name="rev2-${id}" value="incompleto" style="margin-right:4px">Incompleto</label>
          <label style="text-align:center;font-size:10.5px;font-weight:700;padding:7px;border-radius:8px;background:#FFF7ED;color:#C2410C"><input type="radio" name="rev2-${id}" value="danada" style="margin-right:4px">Dañada</label>
        </div>
        <div id="rev-cant-${id}" style="display:none;gap:6px;align-items:center;margin-bottom:8px;font-size:11px;font-weight:700;color:#B45309">
          Trae <input type="number" inputmode="numeric" min="0" id="rev-encontrada-${id}" style="width:56px;border:1px solid #FCD34D;border-radius:7px;padding:5px 6px;font-size:12px">
          de <input type="number" inputmode="numeric" min="1" id="rev-esperada-${id}" value="${esc(h.cantidadKit||h.piezasKit||'')}" style="width:56px;border:1px solid #FCD34D;border-radius:7px;padding:5px 6px;font-size:12px"> piezas
        </div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
          <label style="display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;color:#1D2E73;background:#E9ECF5;padding:6px 10px;border-radius:7px">
            ${IC.camera} ${foto?'Cambiar foto':'Tomar foto'}
            <input type="file" accept="image/*" style="display:none" onchange="revSeleccionarFoto('${id}',this)">
          </label>
          <span id="rev-foto-estado-${id}" style="font-size:10px;color:#94A3B8"></span>
        </div>
        <input id="rev-obs-${id}" placeholder="Comentario de esta pieza (opcional)" style="width:100%;border:1px solid #E2E8F0;border-radius:8px;padding:7px 9px;font-size:11px;box-sizing:border-box">
      </div>`;
}
// El alta es solo para quien revisa almacenes (no para la autorrevisión del técnico), igual que en el portal.
function revPuedeDarAlta(){ return !revState.cargando&&revState.almacenes.length>0&&revPuedeRevisar(); }

function revRenderPaso2(){
  setContent(`
    <div class="fm-sec-hd">
      <div><div class="fm-sec-t">Revisar herramienta</div><div class="fm-sec-s" id="rev-cuenta">${esc(revState.almacenNombre)} — ${revState.piezas.length} pieza(s)</div></div>
    </div>
    ${revPuedeDarAlta()?`<button onclick="revAltaAbrir()" style="width:100%;padding:12px;margin-bottom:10px;border:1.5px dashed #15803D;border-radius:12px;background:#F0FDF4;color:#166534;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer">+ Dar de alta una pieza que no está en la lista</button>`:''}
    <div id="rev-vacio" class="fm-card" style="${revState.piezas.length?'display:none;':''}padding:22px;text-align:center;color:#94A3B8;font-size:12.5px">${revState.cargando?'Cargando piezas...':'Sin piezas en este almacén.'}</div>
    <div id="rev-lista">${revState.piezas.map(revTarjetaPieza).join('')}</div>
    <textarea id="rev-obs-generales" placeholder="Observaciones generales (opcional)" rows="2" style="${revState.piezas.length?'':'display:none;'}width:100%;border:1.5px solid #E2E8F0;border-radius:10px;padding:10px 12px;font-size:12.5px;box-sizing:border-box;margin-top:6px"></textarea>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="fm-btn ghost" style="flex:1" onclick="revCerrarRevision()">Cancelar</button>
      <button id="rev-btn-guardar" class="fm-btn primary" style="flex:1" onclick="revGuardar()" ${!revState.piezas.length?'disabled':''}>Guardar revisión</button>
    </div>
  `);
}

window.revSeleccionarFoto=async function(herrId,inputEl){
  const file=inputEl.files&&inputEl.files[0];
  if(!file)return;
  const estadoEl=document.getElementById(`rev-foto-estado-${herrId}`);
  if(estadoEl)estadoEl.textContent='Procesando...';
  try{
    const src=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(file);});
    const comp=await comprimirBase64(src,700,0.6);
    revFotos.set(herrId,comp);
    const thumb=document.getElementById(`rev-thumb-${herrId}`);
    if(thumb){thumb.src=comp;thumb.style.display='block';}
    const sinFoto=document.getElementById(`rev-nofoto-${herrId}`); if(sinFoto)sinFoto.style.display='none';
    if(estadoEl)estadoEl.textContent='Foto lista';
  }catch(e){
    console.error('[REV] error al procesar foto',e);
    if(estadoEl)estadoEl.textContent='Error al procesar';
  }
};

// ══════════════════════════════════════════════════════════
// ALTA DE PIEZA DURANTE LA REVISIÓN (23-dic-2026, Glen)
// Mismas reglas que "Nueva pieza" del portal (opsCrearPiezaNueva en operaciones.js): serie de folios por
// almacén, movimiento de alta, y si el almacén es de un técnico queda pendiente hasta que él la acepte y
// firme en su app. La foto es obligatoria. No se redibuja la lista: lo ya marcado en la revisión se conserva.
// ══════════════════════════════════════════════════════════
let revAlta=null;
const REV_SERIE_GENERAL='HT';
function revPrefijoAlmacen(a){ // igual que opsPrefijoAlmacen del portal
  if(!a||a.tipo!=='ubicacion')return REV_SERIE_GENERAL;
  if(a.prefijoFolio)return String(a.prefijoFolio).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)||REV_SERIE_GENERAL;
  const palabras=String(a.nombre||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\(.*?\)/g,' ').split(/[^A-Z0-9]+/)
    .filter(w=>w&&!['Y','DE','DEL','LA','LAS','EL','LOS','E'].includes(w));
  let pref=palabras.slice(0,3).map(w=>/^\d+$/.test(w)?w:w[0]).join('')||'AL';
  if(pref==='HT')pref='HT'+(palabras[2]?palabras[2][0]:'1');
  const otros=revState.almacenes.filter(x=>x.id!==a.id&&x.tipo==='ubicacion').map(x=>x.prefijoFolio).filter(Boolean);
  let final=pref,n=2; while(otros.includes(final))final=pref+(n++);
  return final;
}
async function revFolioOcupado(sb,folio){
  for(const col of ['id','folio']){
    const r=await sb.from('ops_herramientas').select('id').eq(col,folio).limit(1);
    if(r.error)throw r.error;
    if(r.data&&r.data.length)return true;
  }
  return false;
}
async function revSiguienteFolio(sb,a){
  const pref=revPrefijoAlmacen(a), rx=new RegExp('^'+pref+'-(\\d+)$'); let minimo=0;
  for(const col of ['id','folio']){
    const r=await sb.from('ops_herramientas').select('id,folio').like(col,pref+'-%').order(col,{ascending:false}).limit(1000);
    if(r.error)throw r.error;
    (r.data||[]).forEach(f=>{ const m=rx.exec(f[col]||''); if(m)minimo=Math.max(minimo,Number(m[1])); });
  }
  for(let i=0;i<5;i++){
    const r=await sb.rpc('ops_siguiente_contador_min',{nombre_contador:pref==='HT'?'herramientas':'herramientas_'+pref,minimo});
    if(r.error)throw r.error;
    const folio=pref+'-'+String(r.data).padStart(6,'0');
    if(!(await revFolioOcupado(sb,folio)))return folio;
  }
  throw new Error('No se pudo generar un folio '+pref+' libre.');
}
// Almacenes con responsable exclusivo o con autorización: las mismas personas que en el portal.
async function revAltaBloqueo(a){
  const yo=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase().trim();
  const cust=(Array.isArray(a.custodios)?a.custodios:[]).map(c=>String(c.email||'').toLowerCase().trim()).filter(Boolean);
  if(cust.length)return cust.includes(yo)?'':'Solo '+a.custodios.map(c=>c.nombre||c.email).filter(Boolean).join(', ')+' puede dar de alta piezas en '+(a.nombre||'este almacén')+'.';
  if(a.requiereAutorizacion){
    let aut=[]; try{ const s=await opsDb().collection('ops_config_calibracion').doc('general').get(); aut=(s.exists&&s.data().autorizadores)||[]; }catch(e){}
    if(!aut.some(x=>String((x&&x.email)||x||'').toLowerCase().trim()===yo))return (a.nombre||'Este almacén')+' requiere autorización. Pide a un autorizador que dé de alta la pieza desde el portal.';
  }
  return '';
}
window.revAltaAbrir=async function(){
  if(!revPuedeDarAlta())return;
  const a=revState.almacenes.find(x=>x.id===revState.almacenId); if(!a)return;
  const bloqueo=await revAltaBloqueo(a); if(bloqueo){ toast(bloqueo,'err'); return; }
  let tec=null;
  if(a.tipo==='tecnico'){
    try{ const s=await opsDb().collection(C.OPS_TEC).doc(a.tecnicoId||a.id).get(); if(s.exists)tec={id:s.id,...s.data()}; }catch(e){ toast('No se pudo leer la ficha del técnico. Revisa tu señal.','err'); return; }
    if(!tec||!tec.correo){ toast((a.nombre||'Este técnico')+' no tiene correo en su ficha de Técnicos: no podría aceptar la pieza en su app. Captúralo primero en el portal.','err'); return; }
  }
  if(revState.almacenId!==a.id||revState.paso!==2)return;
  revAlta={a,tec,foto:null,copia:null,res:[]};
  const lbl='font-size:12px;font-weight:800;color:#334155', op=(l,sel)=>l.map(x=>`<option${x===sel?' selected':''}>${x}</option>`).join('');
  fmHojaModal('fm-rev-alta','Dar de alta una pieza',
    `<div style="font-size:12.5px;color:#1D2E73;background:#E9ECF5;border-radius:10px;padding:10px 12px;margin-bottom:12px">Se carga al almacén de: <b>${esc(a.nombre||a.id)}</b>${tec?'<br>El técnico debe aceptarla y firmarla en su app para que quede a su nombre.':''}</div>
    <label style="${lbl}">¿Es igual a una que ya existe? (opcional)</label>
    <input id="fm-ra-buscar" autocomplete="off" oninput="revAltaBuscar(this.value)" placeholder="Escribe el folio o el nombre" style="${FM_IN}">
    <div id="fm-ra-res" style="margin-bottom:10px"></div>
    <label style="${lbl}">Foto de la pieza *</label>
    <label style="display:block;border:2px dashed #CBD5E1;border-radius:12px;padding:12px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:700;color:#334155;margin:4px 0 10px">
      <img id="fm-ra-img" alt="" style="display:none;width:100%;max-height:180px;object-fit:contain;border-radius:8px;margin-bottom:6px"><span id="fm-ra-flbl">Tomar o elegir foto</span>
      <input type="file" accept="image/*" style="display:none" onchange="revAltaFoto(this)"></label>
    <label style="${lbl}">Descripción *</label><input id="fm-ra-desc" style="${FM_IN}" placeholder="Ej. Llave Stillson 18 pulgadas">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div><label style="${lbl}">Marca</label><input id="fm-ra-marca" style="${FM_IN}"></div>
      <div><label style="${lbl}">Modelo</label><input id="fm-ra-modelo" style="${FM_IN}"></div>
      <div><label style="${lbl}">Categoría</label><input id="fm-ra-cat" style="${FM_IN}" placeholder="Ej. Eléctrica"></div>
      <div><label style="${lbl}">N.° de serie</label><input id="fm-ra-serie" style="${FM_IN}"></div>
      <div><label style="${lbl}">Condición</label><select id="fm-ra-cond" style="${FM_IN}"><option value="usada">Usada</option><option value="nueva">Nueva</option><option value="reacondicionada">Reacondicionada</option></select></div>
      <div><label style="${lbl}">Plaza</label><select id="fm-ra-plaza" style="${FM_IN}">${op(['Chihuahua','Monterrey','Parral','Cd. Juárez'],'Chihuahua')}</select></div>
    </div>
    <label style="${lbl}">Departamento</label><select id="fm-ra-depto" style="${FM_IN}">${op(['Operaciones','Almacén','Flotilla','Ventas','Mantenimiento','Construcción / Desarrollos','Administración','Otro'],'Operaciones')}</select>
    <label style="${lbl}">Folio que ya trae la pieza (opcional)</label><input id="fm-ra-folio" style="${FM_IN};text-transform:uppercase" placeholder="Vacío = automático ${esc(revPrefijoAlmacen(a))}-######">
    ${tec?`<div style="${lbl};margin:6px 0 4px">Tu firma de entrega *</div>
    <div style="border:1.5px solid #CBD5E1;border-radius:10px;background:#fff"><canvas id="fm-ra-firma" width="320" height="140" style="display:block;width:100%;height:140px;touch-action:none;border-radius:10px"></canvas></div>
    <button type="button" onclick="limpiarFirma('fm-ra-firma')" style="background:none;border:none;color:#64748B;font-size:11.5px;font-weight:700;padding:4px 0;cursor:pointer;font-family:inherit">Borrar firma</button>`:''}
    <div id="fm-ra-msg" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px;margin-top:6px"></div>
    <button id="fm-ra-btn" onclick="revAltaGuardar()" style="width:100%;padding:13px;border:none;border-radius:12px;background:#15803D;color:#fff;font-family:inherit;font-size:14px;font-weight:900;margin-top:4px">Dar de alta</button>`);
  if(tec)setTimeout(()=>initFirmaCanvas('fm-ra-firma'),120);
};
// Resultados con foto y almacén, como los productos del kiosco. Busca en el servidor y trae pocos para no gastar datos.
let _revAltaT=null,_revAltaN=0;
window.revAltaBuscar=function(v){
  clearTimeout(_revAltaT); const n=++_revAltaN, cont=()=>document.getElementById('fm-ra-res');
  const q=String(v||'').replace(/[%_,()"\\*]/g,' ').trim().replace(/\s+/g,'%');
  if(q.length<2){ if(cont())cont().innerHTML=''; return; }
  _revAltaT=setTimeout(async()=>{
    try{
      const sb=await fmvSb();
      const r=await sb.from('ops_herramientas').select('id,folio,descripcion,marca,foto_base64,almacen_id,tecnico_actual_id').neq('estado','baja').or(`descripcion.ilike.%${q}%,folio.ilike.%${q}%`).order('descripcion').limit(8);
      if(r.error)throw r.error;
      if(n!==_revAltaN||!cont()||!revAlta)return;
      const nom=f=>{ const id=f.tecnico_actual_id||f.almacen_id||'general'; const al=revState.almacenes.find(x=>x.id===id||x.tecnicoId===id); return al?(al.nombre||al.id):(id==='general'?'Almacén General':'—'); };
      revAlta.res=r.data||[];
      cont().innerHTML=revAlta.res.length?`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${revAlta.res.map((f,i)=>`
        <div onclick="revAltaCopiar(${i})" style="cursor:pointer;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;background:#fff">
          <div style="height:92px;background:#F1F5F9;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#94A3B8">${f.foto_base64?`<img src="${esc(f.foto_base64)}" alt="" style="width:100%;height:100%;object-fit:contain">`:'Sin foto'}</div>
          <div style="padding:7px 9px"><div style="font-size:10px;font-weight:800;color:#1D2E73">${esc(f.folio||f.id)}</div>
          <div style="font-size:11.5px;font-weight:700;color:#0A0F1E;line-height:1.25">${esc(f.descripcion||'')}</div>
          <div style="font-size:10px;color:#64748B;margin-top:2px">Almacén: ${esc(nom(f))}</div></div></div>`).join('')}</div>`:'<div style="font-size:11.5px;color:#94A3B8">No hay una igual. Llena los datos abajo.</div>';
    }catch(e){ console.warn('[REV alta] buscar',e); if(n===_revAltaN&&cont())cont().innerHTML='<div style="font-size:11.5px;color:#B91C1C">No se pudo buscar. Llena los datos abajo.</div>'; }
  },350);
};
window.revAltaCopiar=async function(i){
  const f=revAlta&&revAlta.res[i], A=revAlta; if(!f)return;
  try{
    const s=await opsDb().collection(C.OPS_HERR).doc(f.id).get(); if(!s.exists||revAlta!==A||!document.getElementById('fm-ra-desc'))return;
    const h={id:s.id,...s.data()}, pon=(id,v)=>{const el=document.getElementById(id);if(el&&v)el.value=v;};
    ['desc','marca','modelo','cat'].forEach(k=>{document.getElementById('fm-ra-'+k).value='';});
    pon('fm-ra-desc',h.descripcion);pon('fm-ra-marca',h.marca);pon('fm-ra-modelo',h.modelo);pon('fm-ra-cat',h.categoria);
    pon('fm-ra-cond',h.condicion);pon('fm-ra-plaza',h.plaza);pon('fm-ra-depto',h.departamento);
    A.copia=h; if(h.fotoBase64)revAltaPonerFoto(h.fotoBase64);
    document.getElementById('fm-ra-serie').value='';
    document.getElementById('fm-ra-buscar').value='';
    document.getElementById('fm-ra-res').innerHTML=`<div style="font-size:11.5px;font-weight:700;color:#166534">Datos copiados de ${esc(h.folio||h.id)}. Revisa la foto y el n.° de serie.</div>`;
  }catch(e){ toast('No se pudieron copiar los datos: '+(e.message||e),'err'); }
};
function revAltaPonerFoto(src){
  revAlta.foto=src; const img=document.getElementById('fm-ra-img'), l=document.getElementById('fm-ra-flbl');
  if(img){img.src=src;img.style.display='block';} if(l)l.textContent='Foto lista · toca para cambiarla';
}
window.revAltaFoto=async function(input){
  const f=input.files&&input.files[0], A=revAlta; if(!f||!A)return;
  try{ const src=await herrComprimirFotoApp(f,700,0.6); if(revAlta===A)revAltaPonerFoto(src); }catch(e){ toast('No se pudo leer la foto','err'); }
};
window.revAltaGuardar=async function(){
  const A=revAlta; if(!A||A.guardando)return;
  const g=id=>((document.getElementById(id)||{}).value||'').trim(), msg=document.getElementById('fm-ra-msg'), btn=document.getElementById('fm-ra-btn');
  const falta=t=>{ if(msg)msg.textContent=t; };
  const descripcion=g('fm-ra-desc'), manual=g('fm-ra-folio').toUpperCase().replace(/\s+/g,'-').replace(/[^A-Z0-9\-]/g,'').slice(0,30);
  if(!A.foto){falta('Toma la foto de la pieza.');return;}
  if(!descripcion){falta('Escribe la descripción.');return;}
  if(A.tec&&!firmaTieneTrazo('fm-ra-firma')){falta('Firma de entrega para mandársela al técnico.');return;}
  if(!navigator.onLine){falta('Sin conexión. Intenta cuando tengas señal.');return;}
  const firma=A.tec?firmaExportar('fm-ra-firma'):null; // se toma antes de guardar, por si cierran la ventana
  A.guardando=true; falta(''); if(btn){btn.disabled=true;btn.textContent='Guardando...';}
  const correo=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase(), nombre=window.auth?.currentUser?.displayName||miPerfil?.nombre||correo, ahora=new Date().toISOString();
  const ubic=A.a.tipo==='ubicacion'?A.a:null, c=A.copia||{};
  let folio='', pieza=null;
  try{
    const sb=await fmvSb();
    if(manual&&await revFolioOcupado(sb,manual))throw new Error('El folio '+manual+' ya lo tiene otra pieza.');
    folio=manual||await revSiguienteFolio(sb,A.a);
    pieza={ almacenId:ubic?ubic.id:null, folio, descripcion, marca:g('fm-ra-marca'), modelo:g('fm-ra-modelo'), categoria:g('fm-ra-cat'), numeroSerie:g('fm-ra-serie'),
      departamento:g('fm-ra-depto')||null, plaza:g('fm-ra-plaza')||'Chihuahua', condicion:g('fm-ra-cond')||null, uso:c.uso||null, peso:c.peso??null, pesoUnidad:c.pesoUnidad||null, medida:c.medida||null,
      fotoBase64:A.foto, estado:'disponible', ubicacionActual:A.tec?'Por entregar a '+(A.tec.nombre||'técnico')+' (falta que la acepte en Flotilla)':(ubic?ubic.nombre:'Almacén central'),
      tecnicoActualId:null, fechaAsignacion:null, firmaEntrega:null, firmaRecepcion:null, folioLegado:null, observaciones:null, fechaAlta:ahora.slice(0,10),
      origenRequisicionId:null, origenRequisicionFolio:null, requiereAutorizacion:!!c.requiereAutorizacion, externalId:null, sourceSystem:'manual', lastSync:null, syncStatus:'no_sincronizado' };
    if(c.tutorialUrl)pieza.tutorialUrl=c.tutorialUrl;
    if(c.manual)pieza.manual=c.manual;
    if((c.facturas||[]).length)pieza.facturas=c.facturas.map(f=>({...f,copiadaDe:c.folio||c.id}));
    await opsDb().collection(C.OPS_HERR).doc(folio).set(pieza);
  }catch(e){
    console.error('[REV alta]',e); A.guardando=false; falta('No se pudo dar de alta: '+(e.message||e));
    if(btn){btn.disabled=false;btn.textContent='Dar de alta';}
    return;
  }
  // La pieza ya existe: si algo de lo siguiente falla se avisa, pero no se vuelve a crear.
  const fallas=[];
  try{
    await opsDb().collection(C.OPS_MOV).add({ herramientaId:folio, tipo:'alta', tecnicoAnteriorId:null, tecnicoNuevoId:null, almacenOrigenId:'general', almacenDestinoId:'general',
      ubicacionAnterior:null, ubicacionNueva:ubic?ubic.nombre:'Almacén central', motivo:null, observaciones:'Alta desde Flotilla móvil al revisar el almacén de '+(A.a.nombre||A.a.id), usuarioEmail:correo, usuarioNombre:nombre, fecha:ahora });
  }catch(e){ console.error('[REV alta] movimiento',e); fallas.push('no se guardó su movimiento de alta en el historial'); }
  if(A.tec){
    const para=String(A.tec.correo).toLowerCase().trim();
    try{
      const ref=await opsDb().collection(C.OPS_TRASP).add({ herramientaId:folio, folio, descripcion, entregaTecnicoId:null, entregaEmail:correo, entregaNombre:nombre,
        receptorTecnicoId:A.tec.id, receptorEmail:para, receptorNombre:A.tec.nombre||'', almacenOrigenId:'general', almacenDestinoId:A.tec.id,
        comentario:'Alta de pieza al revisar su herramienta', evidenciaBase64:null, estatus:'Pendiente recepción', creadoEn:ahora, venceEn:null, origen:'flotilla_movil',
        firmaEntrega:{ img:firma, nombre, en:ahora, email:correo, via:'app' } });
      db.collection('flotilla_notificaciones').add({ tipo:'herramienta_traspaso_iniciada', traspasoId:ref.id, para, leido:false, creadaEn:ahora,
        mensaje:`${nombre} te está entregando la herramienta ${folio} (${descripcion}). Acéptala y fírmala en Flotilla → Por aceptar.` }).catch(()=>{});
    }catch(e){ console.error('[REV alta] traspaso',e); fallas.push('no se le pudo enviar al técnico; asígnasela desde el portal'); }
  }
  document.getElementById('fm-rev-alta')?.remove(); revAlta=null;
  // Se agrega a la revisión en curso sin tocar lo que ya está marcado.
  if(revState.activo&&revState.paso===2&&revState.almacenId===A.a.id&&document.getElementById('rev-lista')){
    const h={id:folio,...pieza,_nueva:true,_porAceptar:!!A.tec};
    revState.piezas.push(h); revFotos.set(folio,A.foto);
    document.getElementById('rev-lista').insertAdjacentHTML('afterbegin',revTarjetaPieza(h));
    const ver=(id,d)=>{const el=document.getElementById(id);if(el)el.style.display=d;};
    ver('rev-vacio','none'); ver('rev-obs-generales','block');
    const bg=document.getElementById('rev-btn-guardar'); if(bg)bg.disabled=false;
    const ct=document.getElementById('rev-cuenta'); if(ct)ct.textContent=revState.almacenNombre+' — '+revState.piezas.length+' pieza(s)';
  }
  if(fallas.length)toast('Se dio de alta '+folio+', pero '+fallas.join(' y ')+'.','err');
  else toast(A.tec?folio+' dada de alta. Falta que '+(A.tec.nombre||'el técnico')+' la acepte.':folio+' dada de alta en '+(A.a.nombre||'el almacén'),'ok');
};

window.revGuardar=async function(){
  const btn=document.getElementById('rev-btn-guardar');
  if(btn){btn.disabled=true;btn.textContent='Guardando...';}
  try{
    const userEmail=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
    const userName=window.auth?.currentUser?.displayName||miPerfil?.nombre||userEmail;
    const almacen=revState.almacenes.find(a=>a.id===revState.almacenId);
    // Autorrevisión (revAbrirMiRevision) no pasa por el picker de almacenes —
    // revState.almacenId ya ES el propio id de técnico en ese caso.
    const esAutorrevision=!revState.almacenes.length;
    const now=new Date().toISOString();
    const revRef=opsDb().collection(C.OPS_REVISIONES).doc();

    const filas=document.querySelectorAll('#rev-lista > div[data-herr-id]');
    const herramientas=[];
    for(const div of filas){
      const herrId=div.getAttribute('data-herr-id');
      const seleccionado=div.querySelector(`input[name="rev2-${herrId}"]:checked`);
      const dataUrl=revFotos.get(herrId);
      if(dataUrl){
        try{ await revRef.collection('fotos').doc(herrId).set({fotoBase64:dataUrl}); }
        catch(e){ console.error('[REV] no se pudo guardar la foto de',herrId,e); }
      }
      herramientas.push({
        herramientaId:herrId, folio:div.getAttribute('data-folio')||'', descripcion:div.getAttribute('data-desc')||'',
        estado:seleccionado?seleccionado.value:'conforme', observacion:(document.getElementById(`rev-obs-${herrId}`)||{}).value?.trim()||null, tieneFoto:!!dataUrl,
      });
      if(seleccionado&&seleccionado.value==='incompleto'){
        const n=id=>{const x=parseInt((document.getElementById(id)||{}).value,10);return isNaN(x)?null:x;};
        herramientas[herramientas.length-1].cantidadEncontrada=n(`rev-encontrada-${herrId}`);
        herramientas[herramientas.length-1].cantidadEsperada=n(`rev-esperada-${herrId}`);
      }
    }
    const obsGenerales=(document.getElementById('rev-obs-generales')||{}).value||'';

    const revDoc={
      tecnicoId: esAutorrevision ? revState.almacenId : (almacen && almacen.tipo === 'tecnico' ? (almacen.tecnicoId || almacen.id) : null),
      tecnicoNombre: revState.almacenNombre, tecnicoNumero:'',
      almacenId: revState.almacenId, almacenNombre: revState.almacenNombre,
      fecha: now, realizadoPor: userName, realizadoPorEmail: userEmail,
      herramientas, observacionesGenerales: obsGenerales.trim()||null,
      origen:'flotilla_movil_admin', createdAt: now,
    };
    await revRef.set(revDoc);

    // La foto de la revisión más reciente pasa a ser la foto de perfil de la herramienta (nov-2026)
    for(const [herrId,dataUrl] of revFotos){
      try{ await opsDb().collection(C.OPS_HERR).doc(herrId).update({fotoBase64:dataUrl}); }
      catch(e){ console.warn('[REV] no se pudo actualizar la foto de perfil de',herrId,e); }
    }

    const fotosGuardadas=revFotos;
    revFotos=new Map();
    toast('Revisión guardada — ya se refleja en Operaciones','ok');
    const novedades=herramientas.filter(h=>h.estado!=='conforme');
    if(novedades.length){ revMostrarResultado(revDoc,fotosGuardadas); }
    else revCerrarRevision();
  }catch(e){
    console.error('[REV] error al guardar revisión',e);
    toast('Error al guardar: '+(e.message||e),'err');
    if(btn){btn.disabled=false;btn.textContent='Guardar revisión';}
  }
};

// ── Al terminar una revisión con novedades: resumen + PDF solo de faltantes (nov-2026, Paloma) ──
// El PDF lo arma revision-herramienta.js (el mismo que usa el Portal) con las fotos que se acaban de tomar.
function revMostrarResultado(revDoc,fotos){
  revState.paso=3; revState.resultado={revDoc,fotos};
  renderUtil();
}
function revRenderResultado(){
  const r=(revState.resultado||{}).revDoc||{herramientas:[]};
  const nov=(r.herramientas||[]).filter(h=>h.estado!=='conforme');
  const etq={faltante:['Faltante','#B91C1C'],incompleto:['Incompleto','#B45309'],danada:['Dañada','#C2410C']};
  const txtCant=h=>{if(h.estado!=='incompleto'||(h.cantidadEncontrada==null&&h.cantidadEsperada==null))return'';const e=h.cantidadEncontrada,t=h.cantidadEsperada;return` · Trae ${e??'?'} de ${t??'?'}`;};
  setContent(`
    <div class="fm-sec-hd"><div><div class="fm-sec-t">Revisión guardada</div><div class="fm-sec-s">${r.almacenNombre||''} — ${nov.length} pieza(s) con novedad</div></div></div>
    <div class="fm-card" style="padding:12px 14px;margin-bottom:10px">
      ${nov.map(h=>{const e=etq[h.estado]||[h.estado,'#475569'];return`<div style="padding:6px 0;border-bottom:1px solid #F1F5F9;font-size:12px">
        <b>${h.folio||''}</b> · ${h.descripcion||''}<div style="font-size:11px;font-weight:700;color:${e[1]}">${e[0]}${txtCant(h)}</div>${h.observacion?`<div style="font-size:11px;color:#64748B;font-style:italic">${h.observacion}</div>`:''}</div>`;}).join('')}
    </div>
    <button id="rev-btn-pdf" class="fm-btn primary" style="width:100%;margin-bottom:8px;background:#B91C1C" onclick="revPdfFaltantes()">Descargar PDF de faltantes</button>
    <button class="fm-btn ghost" style="width:100%" onclick="revCerrarRevision()">Terminar</button>
  `);
}
async function revCargarPDFLib(){
  if(window.tcRevPDF)return;
  await new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src='revision-herramienta.js?v=1';sc.onload=ok;sc.onerror=()=>ko(new Error('No se pudo cargar revision-herramienta.js'));document.head.appendChild(sc);});
}
window.revPdfFaltantes=async function(){
  const btn=document.getElementById('rev-btn-pdf');
  const res=revState.resultado; if(!res)return;
  if(btn){btn.disabled=true;btn.textContent='Generando PDF...';}
  try{
    await revCargarPDFLib();
    const fotos=res.fotos||new Map();
    const doc=await window.tcRevPDF(res.revDoc,async id=>fotos.get(id)||null,{soloNovedades:true});
    const nombre=window.tcRevNombrePDF(res.revDoc,true);
    const file=new File([doc.output('blob')],nombre,{type:'application/pdf'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{ await navigator.share({files:[file],title:'Faltantes de herramienta',text:`Faltantes de herramienta — ${res.revDoc.almacenNombre||''}`}); }
      catch(e){ if(e&&e.name!=='AbortError') doc.save(nombre); }
    } else doc.save(nombre);
  }catch(e){
    console.error('[REV] PDF de faltantes',e);
    toast('No se pudo generar el PDF: '+(e.message||e),'err');
  }finally{ if(btn){btn.disabled=false;btn.textContent='Descargar PDF de faltantes';} }
};

function renderUtil(){
  // Si el técnico está en medio de un traspaso de herramienta, ese flujo
  // manda — es independiente del wizard de transferencia de vehículo
  // (utilState) para no mezclar sus pasos/borradores.
  if(herrState.activo){ herrRender(); return; }
  if(revState.activo){ if(revState.paso===1) revRenderPaso1(); else if(revState.paso===3) revRenderResultado(); else revRenderPaso2(); return; }
  setContent(`
    <div class="fm-sec-hd">
      <div>
        <div class="fm-sec-t">Utilitarios</div>
        <div class="fm-sec-s">Transferencia de vehículo</div>
      </div>
    </div>

    ${utilState.paso===1?fmPendSeccionHTML()+renderUtilPaso1():
      utilState.paso===2?renderUtilPaso2():
      (utilState.paso===3&&utilState.modo==='recibir'&&!utilState.evidenciaConfirmada)?renderUtilRevisionEntrega():
      utilState.paso===3?renderUtilPaso3():
      renderUtilPaso4()}
  `);

  // Inicializar canvas de firma si estamos en paso 3 (ya confirmada la evidencia si es recepción)
  if(utilState.paso===3&&(utilState.modo!=='recibir'||utilState.evidenciaConfirmada))setTimeout(initFirmaCanvas,100);
  // Cargar personal si estamos en paso 2 entrega
  if(utilState.paso===2&&utilState.modo==='entregar'){setTimeout(cargarPersonalEnSelect,50);setTimeout(renderAngulosGrid,80);}
}
window.renderUtil=renderUtil;

// Cargar lista de personal en select de receptor (utilitario entrega)
// Cache de personas para autocomplete
let _flPersonasCache=[];

async function cargarPersonalEnSelect(){
  const miEmail=(window.auth?.currentUser?.email||'').toLowerCase();
  let desdeFirestore=[];
  try{
    const snap=await db.collection('fl_usuarios').orderBy('nombre').get();
    desdeFirestore=snap.docs.map(d=>{
      const dat=d.data();
      return{
        nombre:dat.nombre||dat.email||'—',
        email:(dat.email||'').toLowerCase(),
        eco:dat.ecoVinculado||dat.ecosVinculados?.[0]||null,
        rol:dat.rol||'tecnico',
      };
    }).filter(p=>p.nombre&&p.nombre!=='—'&&p.email!==miEmail);
  }catch{ desdeFirestore=[]; }

  // Siempre cargar lista hardcodeada y fusionar — Firestore puede tener datos incompletos
  const colab=await cargarColaboradores();
  const emailsFirestore=new Set(desdeFirestore.map(p=>p.email).filter(Boolean));
  // Nombres ya cubiertos por Firestore (normalizado para comparar)
  const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
  const nombresFirestore=new Set(desdeFirestore.map(p=>norm(p.nombre)));
  // Agregar de la lista hardcodeada los que NO estén ya en Firestore
  const desdeHardcoded=colab
    .filter(n=>!nombresFirestore.has(norm(n)))
    .map(n=>({nombre:n,email:'',eco:null,rol:'tecnico'}));

  _flPersonasCache=[...desdeFirestore,...desdeHardcoded];
  // Mostrar todos al inicio
  utilFiltrarReceptor('');
}

window.utilFiltrarReceptor=async function(q){
  const lista=document.getElementById('util-receptor-list');
  if(!lista)return;
  // Si el cache está vacío (aún cargando o falló), reintentar
  if(!_flPersonasCache.length&&q){
    await cargarPersonalEnSelect();
  }
  // Normalizar: quitar acentos para que "Gonzalez" encuentre "González"
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const term=norm(q||'').trim();
  // Búsqueda tokenizada: cada palabra del term debe aparecer en nombre o email
  // Permite "Sergio Carmona" → match "Carmona Lagunas Sergio"
  const tokens=term?term.split(/\s+/).filter(Boolean):[];
  const filtrados=tokens.length
    ?_flPersonasCache.filter(p=>{
        const haystack=norm(p.nombre+' '+p.email);
        return tokens.every(t=>haystack.includes(t));
      })
    :_flPersonasCache;
  if(filtrados.length===0){
    lista.innerHTML=`<div style="padding:12px 14px;font-size:12px;color:#94A3B8">Sin resultados para "${q}"</div>`;
    lista.style.display='block';
    return;
  }
  lista.innerHTML=filtrados.slice(0,12).map(p=>`
    <div onclick="utilSelReceptor('${p.nombre.replace(/'/g,"\\'")}','${p.email}')"
      style="padding:10px 14px;cursor:pointer;border-bottom:1px solid #F1F5F9;display:flex;align-items:center;gap:10px"
      onmouseenter="this.style.background='#F8FAFD'" onmouseleave="this.style.background=''">
      <div style="width:32px;height:32px;border-radius:50%;background:#EFF6FF;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:12px;font-weight:800;color:#2563EB">
        ${p.nombre.charAt(0).toUpperCase()}
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:700;color:#0A0F1E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.nombre}</div>
        <div style="font-size:10px;color:#94A3B8;margin-top:1px">${p.email||p.rol||'—'}${p.eco?' · ECO '+p.eco:''}</div>
      </div>
      ${p.eco?`<div style="font-size:9px;font-weight:800;color:#B45309;background:#FEF3C7;padding:2px 7px;border-radius:100px">ECO ${p.eco}</div>`:''}
    </div>`).join('');
  lista.style.display='block';
  // Cerrar al hacer click fuera
  setTimeout(()=>{
    const cerrar=(e)=>{
      if(!document.getElementById('util-receptor-wrap')?.contains(e.target)){
        lista.style.display='none';
        document.removeEventListener('click',cerrar);
      }
    };
    document.addEventListener('click',cerrar);
  },100);
};

window.utilSelReceptor=function(nombre,email){
  const inp=document.getElementById('util-receptor-inp');
  const hidden=document.getElementById('util-receptor');
  const hiddenEmail=document.getElementById('util-receptor-email');
  const lista=document.getElementById('util-receptor-list');
  if(inp)inp.value=nombre;
  if(hidden)hidden.value=nombre; // solo el nombre — el email va aparte en util-receptor-email
  if(hiddenEmail)hiddenEmail.value=email||'';
  if(lista)lista.style.display='none';
  // Cambiar borde a verde para confirmar selección
  const wrap=document.getElementById('util-receptor-inp');
  if(wrap){wrap.style.borderColor='#22C55E';wrap.style.background='#F0FDF4';}
};

// PASO 1: Elegir modo
function renderUtilPaso1(){
  // Si hay un borrador de una transferencia a medio llenar (se cerró la app,
  // se fue la señal, etc.), ofrecer continuar donde se quedó — mismo patrón
  // que ya usan Solicitud y Check list semanal.
  const _utilDraft=_draftLoad(_DRAFT.UTIL);
  if(_utilDraft&&_utilDraft.modo&&_utilDraft.paso>1){
    setTimeout(()=>_draftBanner('util',
      ()=>{
        Object.assign(utilState,_utilDraft);
        renderUtil();
        toast('Borrador restaurado ✓','ok');
      },
      ()=>{ _draftClear(_DRAFT.UTIL); }
    ),400);
  }
  return`
    <div class="fm-card" style="text-align:center;padding:24px">
      <div style="color:#1E3A5F;margin-bottom:12px;display:flex;justify-content:center">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1E3A5F" stroke-width="2" stroke-linecap="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>
      </div>
      <h2 style="font-size:17px;font-weight:800;margin-bottom:8px">¿Qué deseas hacer?</h2>
      <p style="font-size:13px;color:#64748B;margin-bottom:20px;line-height:1.5">Selecciona si vas a entregar o recibir un vehículo</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px">
        <button class="fm-tile" onclick="utilSetModo('entregar')" style="background:#1D2E73;color:#fff">
          ${IC.car}<span>Entregar vehículo</span>
        </button>
        <button class="fm-tile" onclick="utilSetModo('recibir')" style="background:#15803D;color:#fff">
          ${IC.check}<span>Recibir vehículo</span>
        </button>
        <button class="fm-tile" onclick="herrAbrirTraspaso()" style="background:#fff;color:#1D2E73;border:1.5px solid #1D2E73">
          ${IC.doc}<span>Traspasar herramienta</span>
        </button>
        <button class="fm-tile" onclick="herrVerMisHerramientas()" style="background:#fff;color:#1D2E73;border:1.5px solid #1D2E73">
          ${IC.wrench}<span>Mi herramienta</span>
        </button>
        <button class="fm-tile" onclick="herrCompraAbrir()" style="background:#FFF7ED;color:#C2410C;border:1.5px solid #FDBA74;grid-column:1/-1">
          ${IC.wrench}<span>Compré herramienta o refacción (reposición)</span>
        </button>
        ${revPuedeRevisar()?`<button class="fm-tile" onclick="revAbrirRevision()" style="background:#E7402B;color:#fff;grid-column:1/-1">
          ${IC.check}<span>Revisar herramienta (Almacén/Operaciones)</span>
        </button>`:''}
      </div>
    </div>

    <!-- Historial de transferencias -->
    <div style="margin-top:16px">
      <div style="font-size:13px;font-weight:800;margin-bottom:10px;color:#1E3A5F">Mis transferencias recientes</div>
      <div id="util-hist-list">
        <div class="fm-empty" style="padding:16px">
          <div style="color:#94A3B8">${IC.doc}</div>
          <p style="font-size:12px;color:#94A3B8;margin-top:6px">Sin transferencias registradas</p>
        </div>
      </div>
    </div>
    <div style="height:20px"></div>
  `;
  // Cargar historial en paralelo
  setTimeout(()=>cargarUtilHist(),100);
}

async function cargarUtilHist(){
  try{
    const email=window.auth?.currentUser?.email||'';
    const snap=await db.collection('flotilla_transferencias')
      .where('emails','array-contains',email)
      .orderBy('creadoEn','desc').limit(5).get();
    const items=snap.docs.map(d=>({id:d.id,...d.data()}));
    const el=document.getElementById('util-hist-list');
    if(!el)return;
    if(!items.length){el.innerHTML=`<div class="fm-empty" style="padding:16px"><p style="font-size:12px;color:#94A3B8">Sin transferencias registradas</p></div>`;return;}
    el.innerHTML=items.map(t=>`
      <div class="fm-sol-card" style="margin-bottom:8px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
          <span style="font-size:13px;font-weight:700">ECO ${t.vehiculoEco} — ${t.vehiculoUnidad||'—'}</span>
          ${badge(t.estatus||'Completada')}
        </div>
        <div style="font-size:11.5px;color:#64748B">
          De: ${t.entregaNombre||'—'} → Para: ${t.recibioNombre||'—'}
        </div>
        <div style="font-size:10.5px;color:#94A3B8;margin-top:2px">${t.creadoEn?t.creadoEn.substring(0,10):'—'} · Código: ${t.codigo||'—'}</div>
      </div>`).join('');
  }catch(e){console.warn('[UTIL hist]',e);}
}

// PASO 2a: Datos de entrega
function renderUtilPaso2(){
  const v=miVeh;
  const esEntrega=utilState.modo==='entregar';
  return`
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px">
      <button onclick="utilState.paso=1;utilState.modo=null;renderUtil()" style="background:#F1F5F9;border:none;cursor:pointer;color:#1E3A5F;padding:8px 12px;border-radius:8px;font-family:inherit;font-size:12px;font-weight:700;display:flex;align-items:center;gap:5px">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        Regresar
      </button>
      <div>
        <div style="font-size:15px;font-weight:800">${esEntrega?'Entrega de vehículo':'Recepción de vehículo'}</div>
        <div style="font-size:11px;color:#64748B">${esEntrega?'Paso 1 de 3':'Paso 1 de 2'}</div>
      </div>
    </div>

    ${esEntrega?`
    <!-- DATOS VEHÍCULO -->
    <div class="fm-card" style="background:linear-gradient(135deg,#0A1628,#1E3A5F);color:#fff;border:none;margin-bottom:12px">
      <div style="font-size:28px;font-weight:900;font-family:'JetBrains Mono',monospace;opacity:.9">${v?.eco||'—'}</div>
      <div style="font-size:16px;font-weight:800;margin-top:2px">${v?.unidad||'—'}</div>
      <div style="font-size:12px;color:rgba(255,255,255,.55);margin-top:2px">${v?.placas||'—'} · ${v?.año||'—'}</div>
    </div>

    <div class="fm-fld"><label>¿A quién se entrega?</label>
      <div style="position:relative" id="util-receptor-wrap">
        <input id="util-receptor-inp" placeholder="Buscar por nombre o email…" autocomplete="off" value="${utilState.receptorNombre||''}"
          style="width:100%;padding:11px 14px;border:1.5px solid #E2E8F0;border-radius:11px;font-size:13px;background:${utilState.receptorNombre?'#F0FDF4':'#fff'};outline:none;box-sizing:border-box;color:#0A0F1E;${utilState.receptorNombre?'border-color:#22C55E':''}"
          oninput="utilFiltrarReceptor(this.value)"
          onfocus="utilFiltrarReceptor(this.value)">
        <input type="hidden" id="util-receptor" value="${utilState.receptorNombre||''}">
        <input type="hidden" id="util-receptor-email" value="${utilState.receptorEmail||''}">
        <div id="util-receptor-list" style="display:none;position:absolute;top:100%;left:0;right:0;background:#fff;border:1.5px solid #E2E8F0;border-radius:11px;margin-top:4px;max-height:220px;overflow-y:auto;z-index:999;box-shadow:0 8px 24px rgba(0,0,0,.12)"></div>
      </div>
    </div>
    <div class="fm-fld"><label>Comentarios de entrega <span style="font-size:9px;font-weight:500;text-transform:none;color:#94A3B8">(opcional)</span></label>
      <textarea id="util-comentario-entrega" placeholder="Estado del vehículo, observaciones, acuerdos…" rows="2" style="width:100%;padding:10px 14px;border:1.5px solid #E2E8F0;border-radius:11px;font-size:13px;background:#fff;outline:none;box-sizing:border-box;resize:none;font-family:inherit">${utilState.comentarioEntrega||''}</textarea>
    </div>

    <div class="fm-fld"><label>KM al entregar</label>
      <input type="number" id="util-km" placeholder="${v?.km||0}" inputmode="numeric" value="${utilState.km||''}"></div>

    <div class="fm-fld">
      <label>Foto del odómetro <span style="font-size:9px;font-weight:500;text-transform:none;color:#EF4444">obligatoria</span></label>
      <div id="util-km-foto-wrap" style="display:flex;align-items:center;gap:10px">
        ${utilState.fotoKm?`<img src="${utilState.fotoKm}" onclick="fmVerImg(this.src)" style="width:60px;height:45px;object-fit:cover;border-radius:7px;border:2px solid #22C55E;cursor:pointer">`:''}
        <button onclick="utilCapturarKm()" style="display:flex;align-items:center;gap:6px;padding:9px 16px;background:#F8FAFD;border:1.5px dashed #CBD5E1;border-radius:10px;font-family:inherit;font-size:12px;font-weight:700;color:#475569;cursor:pointer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
          ${utilState.fotoKm?'Retomar foto':'Foto odómetro'}
        </button>
        <span id="util-km-foto-ok" style="font-size:11px;${utilState.fotoKm?'color:#15803D':'color:#94A3B8'}">${utilState.fotoKm?'Foto OK ✓':'Sin foto'}</span>
      </div>
    </div>

    ${fmSinCombustible(miVeh)?'':`    <div class="fm-fld">
      <label>Nivel de gasolina</label>
      <div id="util-gauge-wrap">${renderGaugeSVG(utilState.gasolina)}<div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div></div>
      <input type="range" min="0" max="100" value="${utilState.gasolina}" oninput="utilGas(this.value)" style="width:100%;margin-top:6px;accent-color:#2563EB">
    </div>
    `}

    <div class="fm-fld">
      <label>Fotos obligatorias del vehículo <span style="font-size:9px;font-weight:500;text-transform:none;color:#94A3B8">(7 requeridas · cámara obligatoria)</span></label>
      <div style="font-size:10px;color:#64748B;margin-bottom:10px;line-height:1.5">Toma cada ángulo requerido. Las 7 fotos son obligatorias para continuar.</div>
      <div id="util-angulos-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:8px"></div>
    </div>

    <!-- CHECKLIST RÁPIDO ENTREGA -->
    <div class="fm-fld">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <label style="margin:0">Checklist de entrega</label>
        <span id="util-chk-cnt" style="font-size:10px;color:#64748B">0 revisados</span>
      </div>
      <div id="util-chk">${renderChkUtil()}</div>
    </div>

    <button class="fm-btn primary" onclick="utilSiguiente()" style="margin-top:8px">Continuar a firma</button>
    `:`
    <!-- MODO RECIBIR: ingresar código -->
    <div class="fm-card" style="text-align:center;padding:20px">
      <div style="color:#15803D;margin-bottom:12px;display:flex;justify-content:center">${IC.link}</div>
      <h3 style="font-size:15px;font-weight:800;margin-bottom:6px">Ingresa el código de transferencia</h3>
      <p style="font-size:12.5px;color:#64748B;margin-bottom:16px;line-height:1.5">El técnico que entrega te proporcionó un código único</p>
      <div class="fm-fld">
        <label>Código de 6 dígitos</label>
        <input type="number" id="util-codigo" placeholder="000000" inputmode="numeric" maxlength="6" style="text-align:center;font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:800;letter-spacing:6px">
      </div>
      <button class="fm-btn primary" onclick="utilVerificarCodigo()" style="width:100%;margin-top:8px">Verificar código</button>
      <div id="util-codigo-msg" style="margin-top:10px;font-size:12px"></div>
    </div>
    ${utilState.transferenciaData?`
    <div class="fm-fld" style="margin-top:12px">
      <label>Tu comentario de recepción <span style="font-size:9px;font-weight:500;text-transform:none;color:#94A3B8">(opcional)</span></label>
      <textarea id="util-comentario-recepcion" placeholder="Confirmo recepción en buen estado / observaciones…" rows="2" style="width:100%;padding:10px 14px;border:1.5px solid #E2E8F0;border-radius:11px;font-size:13px;background:#fff;outline:none;box-sizing:border-box;resize:none;font-family:inherit"></textarea>
    </div>`:''}`}
    <div style="height:20px"></div>
  `;
}

// PASO 3: Firma digital
function renderUtilPaso3(){
  const esEntrega=utilState.modo==='entregar';
  return`
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px">
      <button onclick="utilState.paso=2;renderUtil()" style="background:#F1F5F9;border:none;cursor:pointer;color:#1E3A5F;padding:8px 12px;border-radius:8px;font-family:inherit;font-size:12px;font-weight:700;display:flex;align-items:center;gap:5px">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        Regresar
      </button>
      <div>
        <div style="font-size:15px;font-weight:800">Firma digital</div>
        <div style="font-size:11px;color:#64748B">${esEntrega?'Paso 2 de 3':'Paso 2 de 2'} · Responsiva de ${esEntrega?'entrega':'recepción'}</div>
      </div>
    </div>

    <div class="fm-card">
      <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:6px">Firma aquí abajo</div>
      <div style="border:2px solid #E2E8F0;border-radius:10px;overflow:hidden;background:#F8FAFD;touch-action:none">
        <canvas id="firma-canvas" width="320" height="200" style="display:block;width:100%;height:200px;touch-action:none;cursor:crosshair;border-radius:8px"></canvas>
      </div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="fm-btn ghost fm-btn-sm" onclick="limpiarFirma()" style="flex:1">Limpiar</button>
      </div>
    </div>

    <div class="fm-card" style="background:#F8FAFD">
      <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8;margin-bottom:8px">Datos de la responsiva</div>
      ${[
        ['Vehículo', utilState.datosEntrega?.vehiculo||miVeh?.unidad||'—'],
        ['ECO', utilState.datosEntrega?.eco||miVeh?.eco||'—'],
        ['KM', utilState.datosEntrega?.km||'—'],
        ['Gasolina', fmSinCombustible(miVeh)?'No aplica':Math.round(utilState.gasolina)+'%'],
        ['Entrega', utilState.datosEntrega?.nombre||window.auth?.currentUser?.displayName||'—'],
        ['Recibe', utilState.datosEntrega?.receptor||'—'],
        ['Fecha', new Date().toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'})],
        ['Hora', new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})],
      ].map(([l,v])=>`<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #F1F5F9;font-size:12.5px"><span style="color:#64748B">${l}</span><span style="font-weight:700;color:#0A0F1E">${v}</span></div>`).join('')}
    </div>

    <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12px;color:#92400E;display:flex;align-items:flex-start;gap:8px">
      <span style="flex-shrink:0;width:16px;height:16px;display:inline-flex">${IC.alert.replace('<svg','<svg width=\"16\" height=\"16\"')}</span>
      <span>Al firmar aceptas la responsabilidad sobre el estado del vehículo en este momento.</span>
    </div>

    <button class="fm-btn primary" onclick="utilConfirmarFirma()" id="util-btn-firmar" style="display:flex;align-items:center;justify-content:center;gap:8px">
      <span style="width:16px;height:16px;display:inline-flex;flex-shrink:0">${IC.sign.replace('<svg','<svg width=\"16\" height=\"16\"')}</span>
      Firmar y confirmar
    </button>
    <div style="height:20px"></div>
  `;
}

// PASO 4: Confirmado
function renderUtilPaso4(){
  const cod=utilState.codigoGenerado||'—';
  const esEntrega=utilState.modo==='entregar';
  return`
    <div style="text-align:center;padding:32px 20px">
      <div style="width:64px;height:64px;border-radius:50%;background:#DCFCE7;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;color:#15803D">
        ${IC.check}
      </div>
      <h2 style="font-size:20px;font-weight:900;margin-bottom:8px;color:#15803D">${esEntrega?'Entrega registrada':'Recepción registrada'}</h2>
      <p style="font-size:13px;color:#64748B;line-height:1.5;margin-bottom:20px">La responsiva ha sido guardada correctamente.</p>

      ${esEntrega?`
      <div style="background:#EFF6FF;border:1.5px solid #BFDBFE;border-radius:12px;padding:16px;margin-bottom:20px">
        <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:#1D4ED8;margin-bottom:6px">Código para el técnico que recibe</div>
        <div style="font-size:24px;font-weight:900;font-family:'JetBrains Mono',monospace;letter-spacing:3px;color:#1E3A5F">${cod}</div>
        <div style="font-size:11px;color:#64748B;margin-top:6px">Compártelo por WhatsApp con quien recibirá el vehículo</div>
        <button onclick="navigator.share?navigator.share({title:'Código transferencia',text:'Tu código de recepción de vehículo Tecnocontrol: ${cod}'}):navigator.clipboard.writeText('${cod}')" class="fm-btn primary" style="margin-top:10px;padding:8px 20px;font-size:12px">
          ${IC.swap} Compartir código
        </button>
      </div>`:''}

      <button class="fm-btn ghost" onclick="utilReset()">
        Listo
      </button>
    </div>
  `;
}

// HELPERS UTILITARIOS
// ── Reset utilitario — función global para que el onclick la encuentre ──
window.utilReset=function(){
  Object.assign(utilState,{modo:null,codigo:'',chk:{},chkFotos:{},evFotos:[],km:'',gasolina:50,fotoKm:null,firma:null,paso:1,transferenciaId:null,datosEntrega:null,codigoGenerado:null,evidenciaConfirmada:false});
  window.utilState=utilState;
  _flPersonasCache=[];
  _draftClear(_DRAFT.UTIL);
  renderUtil();
};

window.utilSetModo=async function(m){
  if(m==='entregar'&&!miVeh){
    toast('No tienes vehículo vinculado para entregar','err');return;
  }
  if(m==='entregar'){
    // Confirmación explícita del vehículo — evita el caso real ya visto de
    // alguien con varios vehículos vinculados subiendo fotos de un ECO a la
    // transferencia de otro por no fijarse cuál tenía seleccionado.
    if(!confirm(`Vas a entregar el ECO ${miVeh.eco} · ${miVeh.unidad||''}.\n\n¿Es este el vehículo correcto?`)){return;}
    // Bloqueo: no permitir iniciar otra entrega si este vehículo ya tiene una
    // transferencia sin resolver (pendiente de recepción o vencida sin que un
    // admin la haya cancelado/reactivado). Esto es lo que dejaba vehículos con
    // dos códigos de transferencia abiertos al mismo tiempo (ej. ECO 43).
    try{
      const pend=await db.collection('flotilla_transferencias')
        .where('vehiculoEco','==',String(miVeh.eco))
        .where('estatus','in',['Pendiente recepción','Vencida']).limit(1).get();
      if(!pend.empty){
        toast('Este vehículo ya tiene una transferencia pendiente o vencida sin resolver. Pide a un administrador que la cancele o reactive antes de continuar.','err');
        return;
      }
    }catch(e){console.warn('[UTIL] validar transferencia pendiente',e);}
  }
  utilState.modo=m;utilState.paso=2;renderUtil();
};
window.utilGas=function(v){utilState.gasolina=Number(v);const w=document.getElementById('util-gauge-wrap');if(w)w.innerHTML=renderGaugeSVG(Number(v))+'<div class="fm-gauge-labels" style="width:200px"><span>VACÍO</span><span>2/4</span><span>MEDIO</span><span>3/4</span><span>LLENO</span></div>';};

function renderChkUtil(){
  const items=['Carrocería sin daños nuevos','Cristales completos','Llantas en buen estado','Herramienta completa','Sin multas vigentes','Documentos en orden'];
  return items.map((item,i)=>{
    const key='util_'+i;
    const val=utilState.chk[key]||'';
    return`<div class="fm-chk-row" id="util-cr-${key}" style="flex-wrap:wrap">
      <span class="fm-chk-name">${item}</span>
      <button class="fm-chk-si ${val==='si'?'on':''}" onclick="utilChk('${key}','si')">SI</button>
      <button class="fm-chk-no ${val==='no'?'on':''}" onclick="utilChk('${key}','no')">NO</button>
      ${val==='no'?`<input type="text" placeholder="Describe el detalle..." value="${utilState.chkComt?.[key]||''}" onchange="utilChkComt('${key}',this.value)" style="width:100%;margin-top:5px;padding:6px 10px;border:1.5px solid #FECACA;border-radius:8px;font-size:11px;font-family:inherit;outline:none;background:#FFF5F5;box-sizing:border-box">`:''}
    </div>`;
  }).join('');
}

window.utilChkComt=function(key,val){
  if(!utilState.chkComt)utilState.chkComt={};
  utilState.chkComt[key]=val;
};
window.utilChk=function(key,val){
  utilState.chk[key]=utilState.chk[key]===val?'':val;
  _draftSave(_DRAFT.UTIL,utilState);
  // Re-renderizar para mostrar/ocultar campo de comentario
  const wrap=document.getElementById('util-chk');
  if(wrap)wrap.innerHTML=renderChkUtil();
  const rev=Object.values(utilState.chk).filter(v=>v).length;
  const cnt=document.getElementById('util-chk-cnt');if(cnt)cnt.textContent=rev+' revisados';
};

// ── ÁNGULOS OBLIGATORIOS DE TRANSFERENCIA (7 fotos) ───────────
const UTIL_ANGULOS=[
  {key:'frente',    label:'Frente'},
  {key:'atras',     label:'Atrás'},
  {key:'derecha',   label:'Lado derecho'},
  {key:'izquierda', label:'Lado izquierdo'},
  {key:'motor',     label:'Motor'},
  {key:'interior',  label:'Interiores'},
  {key:'libre',     label:'Foto libre'},
];

function renderAngulosGrid(){
  const wrap=document.getElementById('util-angulos-grid');
  if(!wrap)return;
  wrap.innerHTML=UTIL_ANGULOS.map(a=>{
    const tomada=utilState.evFotos?.find(f=>f?.meta?.angulo===a.key);
    const bg=tomada?'#F0FDF4':'#F8FAFD';
    const border=tomada?'2px solid #22C55E':'1.5px dashed #CBD5E1';
    const color=tomada?'#15803D':'#64748B';
    return`<button onclick="utilCapturar('${a.key}')" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:12px 6px;background:${bg};border:${border};border-radius:10px;font-family:inherit;cursor:pointer;min-height:78px;position:relative;overflow:hidden">
      ${tomada?`<img src="${tomada.src}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.3">`:''}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${tomada?'#15803D':'#94A3B8'}" stroke-width="2" stroke-linecap="round" style="position:relative;z-index:1"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
      <span style="font-size:10px;font-weight:700;color:${color};position:relative;z-index:1">${tomada?'✓ ':''}<b>${a.label}</b></span>
    </button>`;
  }).join('');
}
window.renderAngulosGrid=renderAngulosGrid;

window.utilCapturar=async function(angulo){
  const inp=document.createElement('input');
  inp.type='file';inp.accept='image/*';
  inp.style.cssText='position:fixed;top:-9999px;left:-9999px;opacity:0;width:1px;height:1px';
  document.body.appendChild(inp);
  inp.onchange=async function(){
    const file=this.files[0];
    if(!file){document.body.removeChild(inp);return;}
    toast('Procesando foto…','info');
    const [gps,imgData]=await Promise.all([
      getGPS(),
      new Promise(res=>{const r=new FileReader();r.onload=e=>res(e.target.result);r.readAsDataURL(file);}),
    ]);
    const now=new Date();
    const meta={
      codigo:genCod(),angulo:angulo||'libre',
      fecha:now.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'}),
      hora:now.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),
      timestamp:now.toISOString(),gps,
      eco:miVeh?.eco||'—',unidad:miVeh?.unidad||'—',
      usuario:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
      modo:'utilitario-entrega',
    };
    const comprimida=await comprimirBase64(imgData,800,0.60);
    const sellada=await sellarImg(comprimida,meta);
    // Reemplazar si ya existe foto de este ángulo
    if(angulo){
      const idx=utilState.evFotos.findIndex(f=>f?.meta?.angulo===angulo);
      if(idx>=0)utilState.evFotos.splice(idx,1,{src:sellada,meta});
      else utilState.evFotos.push({src:sellada,meta});
    } else {
      utilState.evFotos.push({src:sellada,meta});
    }
    const tomadas=UTIL_ANGULOS.filter(a=>utilState.evFotos.some(f=>f?.meta?.angulo===a.key)).length;
    toast(`"${UTIL_ANGULOS.find(a=>a.key===angulo)?.label||angulo}" · ${tomadas}/7 fotos`,'ok');
    renderAngulosGrid();
    // Autoguardar borrador incluyendo la foto recién tomada — mismo patrón que
    // fmCapturar usa para Solicitud y Check list semanal (evFotos, aunque no
    // se persiste en localStorage por pesado, sí importa mantener el resto del
    // estado sincronizado ante un cierre inesperado justo después de la foto).
    _draftSave(_DRAFT.UTIL,utilState);
    document.body.removeChild(inp);
  };
  inp.click();
};

// ── FOTO ODÓMETRO ──────────────────────────────────────────────
window.utilCapturarKm=async function(){
  const inp=document.createElement('input');
  inp.type='file';inp.accept='image/*';
  inp.style.cssText='position:fixed;top:-9999px;left:-9999px;opacity:0;width:1px;height:1px';
  document.body.appendChild(inp);
  inp.onchange=async function(){
    const file=this.files[0];
    if(!file){document.body.removeChild(inp);return;}
    toast('Procesando foto de odómetro…','info');
    const imgData=await new Promise(res=>{const r=new FileReader();r.onload=e=>res(e.target.result);r.readAsDataURL(file);});
    const comprimida=await comprimirBase64(imgData,800,0.65);
    utilState.fotoKm=comprimida;
    const wrap=document.getElementById('util-km-foto-wrap');
    const ok=document.getElementById('util-km-foto-ok');
    if(wrap){
      const existing=wrap.querySelector('img');if(existing)existing.remove();
      const img=document.createElement('img');
      img.src=comprimida;
      img.style.cssText='width:60px;height:45px;object-fit:cover;border-radius:7px;border:2px solid #22C55E;cursor:pointer';
      img.onclick=()=>fmVerImg(comprimida);
      wrap.appendChild(img);
    }
    if(ok){ok.textContent='Foto OK ✓';ok.style.color='#15803D';}
    toast('Foto de odómetro guardada','ok');
    _draftSave(_DRAFT.UTIL,utilState);
    document.body.removeChild(inp);
  };
  inp.click();
};

window.utilSiguiente=function(){
  const receptor=document.getElementById('util-receptor')?.value?.trim();
  const receptorEmail=document.getElementById('util-receptor-email')?.value?.trim()||'';
  const km=document.getElementById('util-km')?.value?.trim();
  const comentarioEnt=document.getElementById('util-comentario-entrega')?.value?.trim()||'';
  // Autoguardar km, comentario, receptor y su email antes de validar
  if(km) utilState.km=km;
  utilState.comentarioEntrega=comentarioEnt;
  utilState.receptorNombre=receptor||'';
  utilState.receptorEmail=receptorEmail;
  _draftSave(_DRAFT.UTIL,{...utilState, receptor:receptor||'', km:km||''});

  if(!receptor){toast('⚠ Selecciona a quién se entrega el vehículo','err');return;}

  if(!km||isNaN(Number(km))||Number(km)<=0){
    toast('⚠ El kilometraje actual es obligatorio','err');
    document.getElementById('util-km')?.focus();
    return;
  }

  // Foto de odómetro obligatoria
  if(!utilState.fotoKm){
    toast('⚠ La foto del odómetro es obligatoria','err');
    return;
  }

  // Validar 7 ángulos obligatorios
  const faltantes=UTIL_ANGULOS.filter(a=>!utilState.evFotos.some(f=>f?.meta?.angulo===a.key));
  if(faltantes.length>0){
    const nombres=faltantes.map(a=>a.label).join(', ');
    toast(`⚠ Faltan ${faltantes.length} fotos: ${nombres}`,'err');
    return;
  }

  // Checklist — todos los 6 items deben estar marcados
  const totalItems=6;
  const marcados=Object.keys(utilState.chk).filter(k=>k.startsWith('util_')&&utilState.chk[k]).length;
  if(marcados<totalItems){
    toast(`⚠ Completa el checklist (${marcados}/${totalItems} items marcados)`,'err');
    return;
  }

  utilState.chkComt=utilState.chkComt||{};
  utilState.datosEntrega={
    vehiculo:miVeh?.unidad||'—',eco:miVeh?.eco||'—',
    km,receptor,receptorEmail,
    chkComt:utilState.chkComt,
    nombre:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
    comentarioEntrega:comentarioEnt,
  };
  utilState.paso=3;renderUtil();
};

window.utilVerificarCodigo=async function(){
  const cod=document.getElementById('util-codigo')?.value?.trim().toUpperCase();
  if(!cod||cod.length<4||cod.length>6||isNaN(Number(cod))){toast('Ingresa el código de 6 dígitos','err');return;}
  toast('Verificando…','info');
  const msg=document.getElementById('util-codigo-msg');
  try{
    const snap=await db.collection('flotilla_transferencias').where('codigo','==',cod).where('estatus','==','Pendiente recepción').get();
    if(snap.empty){if(msg)msg.innerHTML=`<span style="color:#B91C1C">Código no encontrado o ya fue utilizado</span>`;return;}
    const t={id:snap.docs[0].id,...snap.docs[0].data()};
    utilState.transferenciaId=t.id;
    utilState.transferenciaData=t; // doc completo — necesario para limpiar entregador al cerrar
    utilState.datosEntrega={
      vehiculo:t.vehiculoUnidad,eco:t.vehiculoEco,
      km:t.entregaKm||'',
      receptor:window.auth?.currentUser?.displayName||window.auth?.currentUser?.email||'—',
      nombre:t.entregaNombre,
      entregaEmail:t.entregaEmail||'', // ← FIX CRÍTICO: sin esto el entregador nunca se desvincula
    };
    toast('Código válido — ECO '+t.vehiculoEco,'ok');
    setTimeout(()=>{utilState.paso=3;renderUtil();},800);
  }catch(e){if(msg)msg.innerHTML=`<span style="color:#B91C1C">Error: ${e.message}</span>`;}
};

// CANVAS DE FIRMA
function initFirmaCanvas(canvasId){
  canvasId=canvasId||'firma-canvas';
  const canvas=document.getElementById(canvasId);if(!canvas)return;
  const ctx=canvas.getContext('2d');
  ctx.strokeStyle='#1E3A5F';ctx.lineWidth=2.5;ctx.lineCap='round';ctx.lineJoin='round';
  let drawing=false,lastX=0,lastY=0;
  function getPos(e){const r=canvas.getBoundingClientRect();const scaleX=canvas.width/r.width;const scaleY=canvas.height/r.height;const src=e.touches?e.touches[0]:e;return{x:(src.clientX-r.left)*scaleX,y:(src.clientY-r.top)*scaleY};}
  canvas.addEventListener('mousedown',e=>{drawing=true;const p=getPos(e);lastX=p.x;lastY=p.y;});
  canvas.addEventListener('mousemove',e=>{if(!drawing)return;const p=getPos(e);ctx.beginPath();ctx.moveTo(lastX,lastY);ctx.lineTo(p.x,p.y);ctx.stroke();lastX=p.x;lastY=p.y;});
  canvas.addEventListener('mouseup',()=>drawing=false);
  canvas.addEventListener('touchstart',e=>{e.preventDefault();drawing=true;const p=getPos(e);lastX=p.x;lastY=p.y;},{passive:false});
  canvas.addEventListener('touchmove',e=>{e.preventDefault();if(!drawing)return;const p=getPos(e);ctx.beginPath();ctx.moveTo(lastX,lastY);ctx.lineTo(p.x,p.y);ctx.stroke();lastX=p.x;lastY=p.y;},{passive:false});
  canvas.addEventListener('touchend',()=>drawing=false);
}

window.limpiarFirma=function(canvasId){const c=document.getElementById(canvasId||'firma-canvas');if(c){const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);}};

window.firmaTieneTrazo=function(canvasId){
  const c=document.getElementById(canvasId||'firma-canvas');if(!c)return false;
  const ctx=c.getContext('2d');
  const data=ctx.getImageData(0,0,c.width,c.height).data;
  return data.some((_,i)=>i%4===3&&data[i]>0);
};

window.firmaExportar=function(canvasId){
  const canvas=document.getElementById(canvasId||'firma-canvas');if(!canvas)return null;
  const firmaCvs=document.createElement('canvas');
  firmaCvs.width=canvas.width;firmaCvs.height=canvas.height;
  const firmaCx=firmaCvs.getContext('2d');
  firmaCx.fillStyle='#ffffff';firmaCx.fillRect(0,0,firmaCvs.width,firmaCvs.height);
  firmaCx.drawImage(canvas,0,0);
  return firmaCvs.toDataURL('image/jpeg',0.85);
};

window.utilConfirmarFirma=async function(){
  const canvas=document.getElementById('firma-canvas');
  if(!canvas){toast('Error al obtener firma','err');return;}
  // Verificar que hay firma
  const ctx=canvas.getContext('2d');
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const tieneFirma=data.some((_,i)=>i%4===3&&data[i]>0);
  if(!tieneFirma){toast('Dibuja tu firma primero','err');return;}
  // Exportar firma con fondo blanco (JPEG no soporta transparencia → fondo negro sin esto)
  const firmaCvs=document.createElement('canvas');
  firmaCvs.width=canvas.width;firmaCvs.height=canvas.height;
  const firmaCx=firmaCvs.getContext('2d');
  firmaCx.fillStyle='#ffffff';firmaCx.fillRect(0,0,firmaCvs.width,firmaCvs.height);
  firmaCx.drawImage(canvas,0,0);
  utilState.firma=firmaCvs.toDataURL('image/jpeg',0.85);
  const btn=document.getElementById('util-btn-firmar');
  if(btn){btn.disabled=true;btn.textContent='Guardando…';}
  const esEntrega=utilState.modo==='entregar';
  // Generar código único de transferencia
  const now=new Date();
  const codigo=String(Math.floor(100000+Math.random()*900000)); // 6 dígitos numéricos
  utilState.codigoGenerado=codigo;
  const userEmail=window.auth?.currentUser?.email||'';
  const userName=window.auth?.currentUser?.displayName||userEmail;
  try{
    if(esEntrega){
      const fotosComprimidas=await Promise.all(
        utilState.evFotos.map(e=>comprimirBase64(e.src,600,0.55))
      );
      // Foto odómetro separada
      const fotoKmComp=utilState.fotoKm?await comprimirBase64(utilState.fotoKm,800,0.65):null;
      const receptorEmail=(utilState.datosEntrega?.receptorEmail||'').toLowerCase();
      // 19-nov-2026: la transferencia ya no vence. Sigue pendiente hasta que el
      // receptor la reciba o un administrador la cancele; los recordatorios suben
      // de nivel con el tiempo (tarjeta "Por aceptar" en la app + avisos del portal).
      // Crear documento de transferencia
      const docObj={
        codigo,tipo:'transferencia',
        vehiculoEco:miVeh?.eco||'',vehiculoId:miVeh?.id||'',vehiculoUnidad:miVeh?.unidad||'',
        entregaEmail:userEmail,entregaNombre:userName,entregaFirma:utilState.firma,
        entregaKm:utilState.datosEntrega?.km||'',entregaGasolina:utilState.gasolina,
        entregaChk:{...utilState.chk},entregaFotos:fotosComprimidas,
        entregaFotosMeta:utilState.evFotos.map(e=>e.meta),
        fotoKm:fotoKmComp||null,
        receptorNombre:utilState.datosEntrega?.receptor||'',
        receptorEmail,
        venceEn:null,
        comentarioEntrega:utilState.datosEntrega?.comentarioEntrega||'',
        comentarioRecepcion:document.getElementById('util-comentario-recepcion')?.value?.trim()||'',
        estatus:'Pendiente recepción',
        emails:[userEmail,receptorEmail].filter(Boolean),
        creadoEn:now.toISOString(),
      };
      await db.collection('flotilla_transferencias').add(docObj);
      // BLOQUEO: NO desvincular al entregador hasta que el receptor confirme
      // Solo marcar en su perfil que hay una transferencia pendiente
      const snapEntregador=await db.collection('fl_usuarios').where('email','==',userEmail).get();
      if(!snapEntregador.empty){
        await snapEntregador.docs[0].ref.update({
          transferenciaPendiente:codigo,
          transferenciaPendienteEco:docObj.vehiculoEco,
          transferenciaPendienteEn:now.toISOString(),
          transferenciaPendienteReceptor:docObj.receptorNombre||docObj.receptorEmail||'',
        });
      }
      // Actualizar en memoria — vehículo sigue vinculado pero marcado como "pendiente"
      if(miPerfil){
        miPerfil.transferenciaPendiente=codigo;
        miPerfil.transferenciaPendienteEco=docObj.vehiculoEco;
        miPerfil.transferenciaPendienteReceptor=docObj.receptorNombre||docObj.receptorEmail||'';
      }
      // Notificar — ANTES esta notificación no tenía "para" en absoluto, así
      // que no llegaba al inbox de nadie. Ahora sí llega directo al técnico
      // que debe recibir (si capturamos su correo) con instrucción clara y
      // plazo, y también a los admins de flotilla (la "plataforma") con quién
      // es el receptor y el mismo límite de tiempo.
      const destinatarios=new Set(ADMINS_FLOTILLA);
      if(receptorEmail)destinatarios.add(receptorEmail);
      await Promise.all([...destinatarios].map(email=>{
        const esReceptor=email===receptorEmail;
        return db.collection('flotilla_notificaciones').add({
          tipo:'transferencia_iniciada',codigo,vehiculoEco:docObj.vehiculoEco,
          para:email,
          mensaje:esReceptor
            ?`${userName} te está transfiriendo el ECO ${docObj.vehiculoEco||'—'}. Recíbelo en Flotilla → Por aceptar (confirma con tu firma). Mientras no lo recibas, sigue a nombre de ${userName}.`
            :`${userName} inició transferencia del ECO ${docObj.vehiculoEco||'—'} a ${docObj.receptorNombre||'—'}${receptorEmail?' ('+receptorEmail+')':' — sin correo capturado, no se le pudo notificar directamente'}. Pendiente de recepción.`,
          leido:false,creadaEn:now.toISOString(),
        }).catch(()=>{});
      }));
    } else {
      // RECIBIR: completar transferencia
      if(utilState.transferenciaId){
        const ecoRecibido=utilState.datosEntrega?.eco||'';
        const entregaEmail=(utilState.datosEntrega?.entregaEmail||utilState.transferenciaData?.entregaEmail||'').toLowerCase();
        // Comprimir firma del receptor antes de guardar
        const recibioFirmaComprimida=await comprimirBase64(utilState.firma,400,0.75);
        await db.collection('flotilla_transferencias').doc(utilState.transferenciaId).update({
          recibioEmail:userEmail,recibioNombre:userName,recibioFirma:recibioFirmaComprimida,
          recibioKm:utilState.datosEntrega?.km||'',
          recibioChk:{...utilState.chk},
          estatus:'Completada',completadoEn:now.toISOString(),
          emails:[...(utilState.emails||[]),userEmail],
        });
        // AHORA SÍ: desvincular al entregador (confirmó recepción)
        if(entregaEmail){
          const snapEnt=await db.collection('fl_usuarios').where('email','==',entregaEmail).get();
          if(!snapEnt.empty){
            const dEnt=snapEnt.docs[0].data();
            const ecosAnt=Array.isArray(dEnt.ecosVinculados)?dEnt.ecosVinculados.map(String):(dEnt.ecoVinculado?[String(dEnt.ecoVinculado)]:[]);
            const ecosNuevos=ecosAnt.filter(e=>e!==String(ecoRecibido));
            await snapEnt.docs[0].ref.update({
              ecoVinculado:ecosNuevos[0]||null,
              ecosVinculados:ecosNuevos,
              desvinculadoEn:now.toISOString(),
              ecoEntregado:ecoRecibido,
              transferenciaPendiente:null,
              transferenciaPendienteEco:null,
              transferenciaPendienteReceptor:null,
            });
          }
        }
        // VINCULAR al que recibe
        const snapRecibe=await db.collection('fl_usuarios').where('email','==',userEmail).get();
        if(!snapRecibe.empty){
          const docAnterior=snapRecibe.docs[0].data();
          const ecosAnt=Array.isArray(docAnterior.ecosVinculados)?docAnterior.ecosVinculados.map(String):(docAnterior.ecoVinculado?[String(docAnterior.ecoVinculado)]:[]);
          const ecosNuevos=ecosAnt.includes(String(ecoRecibido))?ecosAnt:[...ecosAnt,String(ecoRecibido)];
          await db.collection('fl_usuarios').doc(snapRecibe.docs[0].id).update({
            ecoVinculado:ecosNuevos[0],
            ecosVinculados:ecosNuevos,
            vinculadoEn:now.toISOString(),
            ecoAnterior:docAnterior.ecoVinculado||null,
            rol:docAnterior.rol||'tecnico',
          });
          if(miPerfil)miPerfil.ecosVinculados=ecosNuevos;
        } else {
          await db.collection('fl_usuarios').add({
            email:userEmail,nombre:userName,
            ecoVinculado:ecoRecibido,ecosVinculados:[String(ecoRecibido)],vinculadoEn:now.toISOString(),
            rol:'tecnico',
          });
          if(miPerfil)miPerfil.ecosVinculados=[String(ecoRecibido)];
        }
        // Sincronizar responsable del vehículo + bitácora de uso con quien recibió
        flRegistrarVinculacion(ecoRecibido,userEmail,userName);
        flSincronizarResponsable(ecoRecibido,userName);
        if(entregaEmail)flRegistrarDesvinculacion(entregaEmail,'Transferencia completada — entregó el vehículo');
        if(miPerfil){miPerfil.ecoVinculado=ecoRecibido;}
        guardarUltimoEco(ecoRecibido);
        try{
          const snapVeh=await db.collection('flotilla_vehiculos').where('eco','==',String(ecoRecibido)).get();
          if(!snapVeh.empty) miVeh={id:snapVeh.docs[0].id,...snapVeh.docs[0].data()};
          else{
            const found=window.CAT_FL?.find(v=>String(v.eco)===String(ecoRecibido));
            if(found) miVeh={id:'eco-'+found.eco,...found};
          }
        }catch(eVeh){
          const found=window.CAT_FL?.find(v=>String(v.eco)===String(ecoRecibido));
          if(found) miVeh={id:'eco-'+found.eco,...found};
        }
        await db.collection('flotilla_notificaciones').add({
          tipo:'transferencia_completada',codigo:utilState.codigoGenerado||utilState.codigo||'',
          vehiculoEco:ecoRecibido,
          mensaje:`Transferencia completada. ${userName} recibió el ECO ${ecoRecibido||'—'}. Vehículo liberado del perfil anterior.`,
          leido:false,creadaEn:now.toISOString(),
        });
      }
    }
    _draftClear(_DRAFT.UTIL);
    utilState.paso=4;renderUtil();
    toast('Responsiva guardada correctamente','ok');
  }catch(e){
    console.error('[UTIL firma]',e);
    toast('Error al guardar: '+e.message,'err');
    if(btn){btn.disabled=false;btn.textContent='Firmar y confirmar';}
  }
};

/* ============================================================================
 * VENTANA FLOTANTE — Solicitud de Material / Requisición de Compra
 * Se monta en document.body (no en #fl-movil-root) para que sobreviva a
 * cambios de pestaña (fmVista) y se pueda cerrar/reabrir en cualquier
 * momento sin perder el trabajo — cada tipo autoguarda su borrador con el
 * mismo sistema _DRAFT que ya usa Solicitud/Semanal/Utilitario.
 *
 * IMPORTANTE — por qué todo se llama vía window.xxx():
 * Todo este archivo vive dentro de un IIFE (function(){ ... })(). El HTML
 * que se inyecta con innerHTML lleva atributos onclick/oninput/onchange
 * como TEXTO — el navegador los ejecuta en el scope GLOBAL, no dentro del
 * cierre (closure) del IIFE. Por eso cualquier identificador referenciado
 * directamente en esos atributos (reqState, matState, _draftSave, funciones
 * internas, etc.) debe colgarse de window primero, igual que ya hace el
 * resto del archivo con fmVista, fmCambiarUnidad, etc. — si no, el atributo
 * lanza un ReferenceError silencioso y el campo/botón "no hace nada".
 * ==========================================================================*/
let _flotYaCargado={material:false,requisicion:false};

window.fmAbrirFlotante=function(tipo){
  let ov=document.getElementById('fm-flotante');
  if(!ov){
    ov=document.createElement('div');
    ov.id='fm-flotante';
    ov.style.cssText='position:fixed;inset:0;z-index:5000;background:rgba(10,22,40,.55);display:flex;align-items:flex-end;justify-content:center';
    ov.innerHTML=`
      <div id="fm-flot-panel" style="background:#F8FAFD;width:100%;max-width:480px;height:calc(100% - 24px - env(safe-area-inset-top,0px));border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden">
        <div style="background:#0A1628;color:#fff;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0">
          <div id="fm-flot-title" style="font-size:14px;font-weight:800"></div>
          <button onclick="fmCerrarFlotante()" style="background:rgba(255,255,255,.12);border:none;border-radius:8px;width:30px;height:30px;color:#fff;font-size:16px;cursor:pointer">✕</button>
        </div>
        <div id="fm-flot-body" style="flex:1;overflow-y:auto;padding:14px 16px calc(40px + env(safe-area-inset-bottom,0px))"></div>
      </div>`;
    document.body.appendChild(ov);
  }
  ov.style.display='flex';
  const titleEl=document.getElementById('fm-flot-title');
  if(tipo==='cotizacion'){
    titleEl.textContent='Mis cotizaciones';
    window.renderFlotCotizaciones();
  }else if(tipo==='material'){
    titleEl.textContent='Solicitud de material';
    window.renderFlotMaterial();
  }else if(tipo==='viaticos'){
    titleEl.textContent='Comprobar viáticos';
    fmvUI={modo:'lista'};
    window.renderFlotViaticos();
  }else if(tipo==='permisos'){
    titleEl.textContent='Permisos y vacaciones';
    window.renderFlotPermisos();
  }else if(tipo==='guardia'){
    titleEl.textContent='Guardia telefónica';
    window.renderFlotGuardia();
  }else{
    titleEl.textContent='Requisición de compra';
    window.renderFlotRequisicion();
  }
};
/* ── COTIZACIONES A COMPRAS (oct-2026) — formulario y "Mis cotizaciones"
   viven en solicitud-cotizacion.js, el mismo del portal. Se carga solo la
   primera vez; no hace falta tocar flotilla-app.html. Sin precios: el
   técnico ve en qué paso va, comenta y recibe avisos. ── */
let _cotModPromesa=null;
function _cotModulo(){
  if(window.tcScMisCotizaciones) return Promise.resolve();
  if(_cotModPromesa) return _cotModPromesa;
  _cotModPromesa=_reqPuenteCompras().then(()=>new Promise((ok,ko)=>{
    const s=document.createElement('script'); s.src='solicitud-cotizacion.js?v=1';
    s.onload=()=>ok(); s.onerror=()=>ko(new Error('No se pudo cargar solicitud-cotizacion.js'));
    document.head.appendChild(s);
  })).catch(e=>{ _cotModPromesa=null; throw e; });
  return _cotModPromesa;
}
window.renderFlotCotizaciones=function(){
  const body=document.getElementById('fm-flot-body'); if(!body) return;
  body.innerHTML='<p style="text-align:center;color:#94A3B8;font-size:13px;padding:24px">Cargando…</p>';
  _cotModulo().then(()=>{
    const correo=(window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase();
    window.tcScMisCotizaciones(body,{
      correo, nombre:miPerfil?.nombre||correo,
      departamento:miPerfil?.departamento||'Operaciones', zIndex:6000,
    });
  }).catch(e=>{
    body.innerHTML='<p style="text-align:center;color:#B91C1C;font-size:13px;padding:24px">No se pudo abrir: '+(e&&e.message||e)+'. Revisa tu conexión.</p>';
  });
};
window.fmCerrarFlotante=function(){
  const ov=document.getElementById('fm-flotante');
  if(ov)ov.style.display='none';
  // El borrador YA quedó guardado en cada cambio — cerrar no lo pierde.
};

/* ── SOLICITUD DE MATERIAL (mismo patrón/colección que Operaciones y el
   kiosko de Almacén: colección 'surtidos', catálogo 'catalogo/productos'),
   solo que el solicitante/técnico se resuelve del usuario de Flotilla ya
   logueado en vez de pedir sesión aparte. ── */
const MAT_AREAS=['Operaciones','Almacén','Logística','Mantenimiento','Administración'];
window.matState={area:'',destino:'',uso:'',prioridad:'urgente',carrito:{},firma:null,razonSocial:'',ubicacion:null};
const MAT_UNIDADES=['pza','m','cm','ft','in','kg','L','rollo','caja','juego','par'];
function _matUnidadSugerida(desc){
  const d=String(desc||'').toUpperCase();
  if(/\(FT\)|X PIE|POR PIE|\bPIES?\b/.test(d))return 'ft';
  if(/\(M\)|X METRO|POR METRO|\bMTS?\b|\bMETROS?\b/.test(d))return 'm';
  if(/\bKG\b|\bKILOS?\b/.test(d))return 'kg';
  if(/\bLITROS?\b|\bLTS?\b|\(L\)/.test(d))return 'L';
  if(/\bROLLOS?\b/.test(d))return 'rollo';
  return 'pza';
}
function _matParseCant(v){ const n=parseFloat(String(v==null?'':v).replace(',','.')); return isFinite(n)&&n>0?Math.round(n*1000)/1000:0; }
let _matCatalogo=null; // se carga una sola vez por sesión de la app — sin volver a pedirlo por cada tecla
let _matTecnicoResuelto=undefined; // undefined=sin resolver, null=no encontrado, obj=encontrado

async function _matResolverTecnico(){
  if(_matTecnicoResuelto)return _matTecnicoResuelto; // si no se encontró, se vuelve a buscar (por si lo vincularon después)
  try{
    const correo=(window.auth?.currentUser?.email||'').toLowerCase().trim();
    const snap=await opsDb().collection('ops_tecnicos').where('correo','==',correo).get();
    _matTecnicoResuelto=snap.empty?null:{id:snap.docs[0].id,...snap.docs[0].data()};
  }catch(e){ _matTecnicoResuelto=null; }
  return _matTecnicoResuelto;
}

window.renderFlotMaterial=async function(){
  const body=document.getElementById('fm-flot-body');
  if(!_flotYaCargado.material){
    const draft=_draftLoad(_DRAFT.MAT);
    if(draft)window.matState=Object.assign(window.matState,draft);
    _flotYaCargado.material=true;
  }
  if(_matCatalogo===null||_matCatalogo===undefined){
    body.innerHTML='<div style="text-align:center;padding:30px;color:#94A3B8;font-size:13px">Cargando catálogo…</div>';
    try{
      const snap=await opsDb().collection('catalogo').doc('productos').get();
      _matCatalogo=snap.exists?(Array.isArray(snap.data().items)?snap.data().items:[]):[];
    }catch(e){ _matCatalogo=[]; }
  }
  await _matResolverTecnico();
  const tec=_matTecnicoResuelto;
  // Área: preseleccionada según el usuario (técnico vinculado en Operaciones → Operaciones),
  // pero se puede cambiar — no todos los que usan Flotilla capturan siempre para su propia área.
  // 19-oct-2026: antes, sin técnico vinculado el área quedaba vacía pero el selector MOSTRABA
  // "Operaciones" (primera opción), así que al enviar decía "Elige el área" aunque se viera elegida.
  // Ahora el selector tiene una opción vacía visible y, si es técnico, se preselecciona Operaciones.
  if(!window.matState.area) window.matState.area = tec ? 'Operaciones' : '';
  const carritoArr=Object.values(window.matState.carrito);
  body.innerHTML=`
    <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:9px 11px;margin-bottom:12px;font-size:12px;color:#1D4ED8;font-weight:700">
      Solicitante: ${esc(tec?tec.nombre:(miPerfil?.nombre||window.auth?.currentUser?.email||'—'))}
      ${!tec?'<div style="font-weight:400;color:#64748B;margin-top:2px">No estás vinculado en Operaciones como técnico — la solicitud se enviará con tu nombre de perfil.</div>':''}
    </div>
    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Prioridad</label>
    <select onchange="matSetField('prioridad',this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:12px;background:#fff">
      ${['urgente','alta','normal','programado'].map(p=>`<option value="${p}" ${window.matState.prioridad===p?'selected':''}>${p[0].toUpperCase()+p.slice(1)}</option>`).join('')}
    </select>
    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Área</label>
    <select onchange="matSetField('area',this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:12px;background:#fff">
      <option value="" ${!window.matState.area?'selected':''} disabled>Elige el área…</option>
      ${MAT_AREAS.map(a=>`<option value="${esc(a)}" ${window.matState.area===a?'selected':''}>${esc(a)}</option>`).join('')}
    </select>
    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Razón social</label>
    <input value="${esc(window.matState.razonSocial)}" placeholder="Razón social del cliente/estación" oninput="matSetField('razonSocial',this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:12px;box-sizing:border-box">
    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Estación / ubicación</label>
    <div style="background:#F8FAFD;border:1px solid #E2E8F0;border-radius:10px;padding:9px 11px;font-size:12px;color:#475569;margin-bottom:6px">${esc((window.matState.ubicacion&&(window.matState.ubicacion.estacionNombre||window.matState.ubicacion.direccion))||'Sin ubicación seleccionada')}</div>
    <button type="button" onclick="matElegirUbicacion()" style="width:100%;padding:9px;border:1.5px dashed #CBD5E1;border-radius:9px;background:#fff;color:#2563EB;font-size:12px;font-weight:700;cursor:pointer;margin-bottom:12px">📍 Elegir estación / dirección / mapa</button>
    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">¿Para qué se usará?</label>
    <textarea rows="2" oninput="matSetField('uso',this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:12px;box-sizing:border-box;resize:vertical">${esc(window.matState.uso)}</textarea>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Productos</label>
    <input id="mat-search" placeholder="Busca por nombre o clave…" oninput="matBuscarProductos()" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:8px;box-sizing:border-box">
    <div id="mat-grid" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;max-height:220px;overflow-y:auto"></div>
    <div id="mat-carrito" style="margin-bottom:14px">
      ${carritoArr.length?carritoArr.map(it=>`
        <div style="display:flex;align-items:center;justify-content:space-between;background:#fff;border:1px solid #E2E8F0;border-radius:9px;padding:8px 10px;margin-bottom:6px">
          <div style="font-size:12.5px;flex:1;min-width:0">${esc(it.desc)}</div>
          <input type="text" inputmode="decimal" value="${esc(String(it.cant))}" onfocus="this.select()" onchange="matSetCant('${esc(it.clave||it.desc)}',this.value)" style="width:58px;padding:7px 4px;border:1.5px solid #CBD5E1;border-radius:8px;font-size:14px;font-weight:800;text-align:center;margin-left:6px">
          <select onchange="matSetUnidad('${esc(it.clave||it.desc)}',this.value)" style="padding:7px 2px;border:1.5px solid #CBD5E1;border-radius:8px;font-size:12.5px;font-weight:700;background:#fff;margin-left:4px">${MAT_UNIDADES.map(u=>`<option value="${u}" ${(it.unidad||'pza')===u?'selected':''}>${u}</option>`).join('')}</select>
          <button onclick="matQuitar('${esc(it.clave||it.desc)}')" style="background:none;border:none;color:#B91C1C;font-size:16px;cursor:pointer;padding:0 6px">✕</button>
        </div>`).join(''):'<div style="font-size:12px;color:#94A3B8">Sin artículos agregados todavía.</div>'}
    </div>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Firma del solicitante</label>
    <canvas id="mat-firma-cv" style="width:100%;height:120px;background:#fff;border:1.5px dashed #CBD5E1;border-radius:10px;touch-action:none"></canvas>
    <div style="display:flex;justify-content:flex-end;margin:6px 0 16px"><button onclick="matLimpiarFirma()" style="font-size:11px;color:#64748B;background:none;border:none;cursor:pointer">Borrar firma</button></div>

    <div id="mat-msg" style="font-size:12px;color:#B91C1C;min-height:16px;margin-bottom:6px"></div>
    <button id="mat-submit" onclick="matEnviar()" class="fm-btn primary" style="width:100%">Enviar solicitud</button>
  `;
  matBuscarProductos();
  _matInitFirma();
};

// Setter genérico para los campos simples — un solo punto de entrada desde los oninput/onchange.
window.matSetField=function(campo,valor){
  window.matState[campo]=valor;
  _draftSave(_DRAFT.MAT,window.matState);
};
window.matElegirUbicacion=function(){
  window.tcAbrirSelectorUbicacion(window.matState.ubicacion, function(sel){
    window.matState.ubicacion=sel;
    _draftSave(_DRAFT.MAT,window.matState);
    window.renderFlotMaterial();
  });
};

window.matBuscarProductos=function(){
  const q=(document.getElementById('mat-search')?.value||'').trim().toLowerCase();
  const grid=document.getElementById('mat-grid');
  if(!grid)return;
  if(q.length<2){
    grid.innerHTML=`<div style="font-size:11.5px;color:#94A3B8;padding:4px 2px">${(_matCatalogo&&_matCatalogo.length)?'Escribe al menos 2 letras para buscar en el catálogo ('+_matCatalogo.length+' productos cargados).':'Catálogo no disponible — puedes seguir aunque no aparezcan sugerencias.'}</div>`;
    return;
  }
  const res=(window.tcInsumosBuscar?window.tcInsumosBuscar(q):[]).concat((_matCatalogo||[]).filter(it=>(it.desc||'').toLowerCase().includes(q)||(it.clave||'').toLowerCase().includes(q))).slice(0,15);
  // PRO (9-dic-2026): producto que no está en sistema → se agrega lo escrito como PRO y lo compra Compras.
  const btnPro=`<div style="background:#FFF7ED;border:1px dashed #B45309;border-radius:9px;padding:8px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px">
      <div style="font-size:11.5px;color:#7C2D12;line-height:1.35"><b>¿No está en el sistema?</b> Si Almacén ya lo tiene (insumo sin clave): <b>Almacén lo tiene</b>. Si hay que comprarlo: <b>PRO</b>.</div>
      <span style="display:flex;gap:6px;flex-shrink:0"><button onclick="matAgregarSinClave()" style="padding:6px 10px;background:#0E7490;color:#fff;border:none;border-radius:7px;font-size:11.5px;font-weight:700;cursor:pointer">+ Almacén lo tiene</button><button onclick="matAgregarPro()" style="flex-shrink:0;padding:6px 10px;background:#B45309;color:#fff;border:none;border-radius:7px;font-size:11.5px;font-weight:700;cursor:pointer">+ Comprar (PRO)</button></span></div>`;
  grid.innerHTML=btnPro+(res.length?res.map(it=>{
    const k=it.clave||it.desc;
    const enCarrito=window.matState.carrito[k];
    return `<div style="display:flex;align-items:center;justify-content:space-between;background:#fff;border:1px solid #E2E8F0;border-radius:9px;padding:8px 10px">
      <div style="font-size:12.5px;flex:1">${esc(it.desc||'—')}${it.clave?`<div style="font-size:10.5px;color:#94A3B8">Clave ${esc(it.clave)}</div>`:''}</div>
      ${enCarrito
        ? `<div style="display:flex;align-items:center;gap:8px"><button onclick="matCant('${esc(k)}',-1)" style="width:26px;height:26px;border-radius:7px;border:1px solid #E2E8F0;background:#F8FAFD;cursor:pointer">−</button><span style="font-weight:800;font-size:13px;min-width:16px;text-align:center">${enCarrito.cant} ${esc(enCarrito.unidad||'pza')}</span><button onclick="matCant('${esc(k)}',1)" style="width:26px;height:26px;border-radius:7px;border:1px solid #E2E8F0;background:#F8FAFD;cursor:pointer">+</button></div>`
        : `<button onclick='matAgregar(${JSON.stringify(it)})' style="padding:6px 10px;background:#2563EB;color:#fff;border:none;border-radius:7px;font-size:11.5px;font-weight:700;cursor:pointer">+ Agregar</button>`}
    </div>`;
  }).join(''):'<div style="font-size:12px;color:#94A3B8;padding:6px 2px">Sin resultados para "'+esc(document.getElementById('mat-search').value)+'".</div>');
};
window.matAgregarSinClave=function(){
  const d=(document.getElementById('mat-search')?.value||'').trim().toUpperCase();
  if(d.length<3){ alert('Escribe la descripción del producto (ej. cinta Polyken 2 pulgadas).'); return; }
  window.matState.carrito[d]={clave:'',desc:d,cant:1,unidad:_matUnidadSugerida(d)};
  _draftSave(_DRAFT.MAT,window.matState);
  window.renderFlotMaterial();
};
window.matAgregarPro=function(){
  const d=(document.getElementById('mat-search')?.value||'').trim().toUpperCase();
  if(d.length<3){ alert('Escribe la descripción del producto (marca, modelo, medida).'); return; }
  window.matState.carrito['PRO|'+d]={clave:'PRO',desc:d,cant:1,unidad:_matUnidadSugerida(d),pro:true};
  _draftSave(_DRAFT.MAT,window.matState);
  window.renderFlotMaterial();
};
window.matAgregar=function(it){
  const k=it.clave||it.desc;
  window.matState.carrito[k]={clave:it.clave||'',desc:it.desc,cant:1,unidad:_matUnidadSugerida(it.desc)};
  _draftSave(_DRAFT.MAT,window.matState);
  window.renderFlotMaterial();
};
window.matCant=function(k,delta){
  const it=window.matState.carrito[k]; if(!it)return;
  it.cant=Math.max(1,Math.round(((Number(it.cant)||0)+delta)*1000)/1000);
  _draftSave(_DRAFT.MAT,window.matState);
  window.renderFlotMaterial();
};
// Cantidad escrita a mano (acepta decimales: 2.5 m, 57 ft…). No re-renderiza para no perder firma/búsqueda.
window.matSetCant=function(k,val){
  const it=window.matState.carrito[k]; if(!it)return;
  const n=_matParseCant(val);
  if(n<=0){ window.matQuitar(k); return; }
  it.cant=n;
  _draftSave(_DRAFT.MAT,window.matState);
};
window.matSetUnidad=function(k,u){
  const it=window.matState.carrito[k]; if(!it)return;
  it.unidad=u;
  _draftSave(_DRAFT.MAT,window.matState);
};
window.matQuitar=function(k){
  delete window.matState.carrito[k];
  _draftSave(_DRAFT.MAT,window.matState);
  window.renderFlotMaterial();
};

let _matCtx=null,_matDibujando=false,_matLastX=0,_matLastY=0,_matHayFirma=false;
function _matInitFirma(){
  const cv=document.getElementById('mat-firma-cv'); if(!cv)return;
  const r=cv.getBoundingClientRect(); cv.width=r.width*2; cv.height=r.height*2; _matCtx=cv.getContext('2d'); _matCtx.scale(2,2); _matCtx.strokeStyle='#0A1628'; _matCtx.lineWidth=2; _matCtx.lineCap='round';
  if(window.matState.firma){ const img=new Image(); img.onload=()=>_matCtx.drawImage(img,0,0,r.width,r.height); img.src=window.matState.firma; _matHayFirma=true; }
  const pos=e=>{ const rr=cv.getBoundingClientRect(); const p=e.touches?e.touches[0]:e; return {x:p.clientX-rr.left,y:p.clientY-rr.top}; };
  const start=e=>{ e.preventDefault(); _matDibujando=true; const p=pos(e); _matLastX=p.x; _matLastY=p.y; };
  const move=e=>{ if(!_matDibujando)return; e.preventDefault(); const p=pos(e); _matCtx.beginPath(); _matCtx.moveTo(_matLastX,_matLastY); _matCtx.lineTo(p.x,p.y); _matCtx.stroke(); _matLastX=p.x; _matLastY=p.y; _matHayFirma=true; };
  const end=()=>{ if(_matDibujando){ _matDibujando=false; window.matState.firma=cv.toDataURL('image/png'); _draftSave(_DRAFT.MAT,window.matState); } };
  cv.onmousedown=start; cv.onmousemove=move; cv.onmouseup=end; cv.onmouseleave=end;
  cv.ontouchstart=start; cv.ontouchmove=move; cv.ontouchend=end;
}
window.matLimpiarFirma=function(){
  const cv=document.getElementById('mat-firma-cv'); if(cv&&_matCtx)_matCtx.clearRect(0,0,cv.width,cv.height);
  _matHayFirma=false; window.matState.firma=null; _draftSave(_DRAFT.MAT,window.matState);
};

async function _matSiguienteFolio(){
  try{
    // Mismo bridge que ya usa Ventas — antes esto contaba folios directo en
    // Firestore, en una colección que Almacén ya no lee (surtidos vive en
    // Supabase desde la migración). Corregido sep-2026.
    const siguiente=await window.tcSbSiguienteFolioMaterial('OPERACIONES');
    return {folio:'OPERACIONES '+String(siguiente).padStart(4,'0'),folioNum:siguiente,folioPrefijo:'OPERACIONES'};
  }catch(e){
    console.error('[flotilla material] tcSbSiguienteFolioMaterial no disponible:',e);
    const resp=Date.now()%10000;
    return {folio:'OPERACIONES '+String(resp).padStart(4,'0')+'-R',folioNum:null,folioPrefijo:'OPERACIONES'};
  }
}

window.matEnviar=async function(){
  const msg=document.getElementById('mat-msg');
  const productos=Object.values(window.matState.carrito).map(v=>({clave:v.clave,cant:Number(v.cant)||0,unidad:v.unidad||'pza',desc:v.desc})).filter(p=>p.cant>0);
  if(!window.matState.area){ msg.textContent='Elige el área.'; return; }
  if(!window.matState.razonSocial){ msg.textContent='Escribe la razón social.'; return; }
  if(!window.matState.ubicacion){ msg.textContent='Elige la estación, dirección o ubicación en el mapa.'; return; }
  if(!window.matState.uso){ msg.textContent='Describe para qué se usará el material.'; return; }
  if(!productos.length){ msg.textContent='Agrega al menos un artículo.'; return; }
  if(!_matHayFirma){ msg.textContent='Falta la firma del solicitante.'; return; }
  msg.textContent='';
  const btn=document.getElementById('mat-submit'); btn.disabled=true; btn.textContent='Generando…';
  try{
    const tec=_matTecnicoResuelto;
    const folioInfo=await _matSiguienteFolio();
    const ubic=window.matState.ubicacion;
    const solicitante=tec?tec.nombre:(miPerfil?.nombre||window.auth?.currentUser?.email||'');
    const surtidoData={
      tipo:'material',
      folio:folioInfo.folio, folioNum:folioInfo.folioNum, folioPrefijo:folioInfo.folioPrefijo,
      cliente:window.matState.razonSocial, razonSocial:window.matState.razonSocial,
      estacionId:ubic.estacionId||null, estacionNombre:ubic.estacionNombre||null,
      direccion:ubic.direccion||null, lat:ubic.lat!=null?ubic.lat:null, lng:ubic.lng!=null?ubic.lng:null,
      solicitante,
      vendedor:tec?tec.nombre:(miPerfil?.nombre||''),
      solicitanteEmail:window.auth?.currentUser?.email||'',
      tecnicoId:tec?tec.id:null,
      tecnicoNombre:tec?tec.nombre:(miPerfil?.nombre||''),
      tecnicoCorreo:tec?tec.correo:(window.auth?.currentUser?.email||''),
      solicitaParaSiMismo:true,
      area:window.matState.area, destino:(ubic.estacionNombre||ubic.direccion||window.matState.razonSocial), uso:window.matState.uso,
      prioridad:window.matState.prioridad, estado:'pendiente',
      productos, firma:window.matState.firma,
      origen:'flotilla',
    };
    const pdf=window.tcConstruirPDFSolicitud(surtidoData,null);
    const resumen='📦 Solicitud de Material — '+folioInfo.folio+'\nRazón social: '+surtidoData.razonSocial+'\nÁrea: '+surtidoData.area+'\nDestino: '+surtidoData.destino+'\n\nArtículos:\n'+productos.map(p=>'• '+p.desc+' '+p.cant+' '+(p.unidad||'pza')).join('\n');
    btn.disabled=false; btn.textContent='Enviar solicitud';
    window.tcPrevisualizarPDF(pdf, folioInfo.folio, async function(){
      btn.disabled=true; btn.textContent='Enviando…';
      try{
        surtidoData.createdAt=new Date().toISOString(); // Supabase, no FieldValue de Firestore
        await window.tcSbCrearSurtido(surtidoData);
        _draftClear(_DRAFT.MAT);
        window.matState={area:'',destino:'',uso:'',prioridad:'urgente',carrito:{},firma:null,razonSocial:'',ubicacion:null};
        window.tcCompartirPDFWhatsApp(pdf, folioInfo.folio, resumen);
        toast('Solicitud '+folioInfo.folio+' enviada','ok');
        fmCerrarFlotante();
      }catch(e){
        console.error('[flotilla material]',e);
        msg.textContent='No se pudo enviar ('+(e.code||e.message)+').';
      }finally{ btn.disabled=false; btn.textContent='Enviar solicitud'; }
    });
  }catch(e){
    console.error('[flotilla material]',e);
    msg.textContent='No se pudo generar el PDF ('+(e.code||e.message)+').';
    btn.disabled=false; btn.textContent='Enviar solicitud';
  }
};

/* ── REQUISICIÓN DE COMPRA ──────────────────────────────────────────────
   Colección nueva 'empresas_requisicion' (no existía ninguna equivalente
   en el portal — la parrilla de documentos del index usa un <select>
   fijo en HTML, no Firestore). Se autosiembra la primera vez que alguien
   abre este formulario, con las mismas 12 empresas del index, sin logo
   (los admins lo suben después). ── */
const REQ_EMPRESAS_SEED=['TECNOCONTROL','JOMAR','DESARROLLOS','VH','AKURIS','TECNOLAB','TECNO2.0','WIL TECH','NOKA','MARTIN DE LA O','PALOMA PINEDO','OXXO GAS'];
const REQ_SIN_LOGO=new Set(['MARTIN DE LA O','PALOMA PINEDO']); // personas físicas: solo texto, sin logo ni iniciales

// Notas contables por tipo de compra — igual que en los formatos de papel (Stock/Servicio/Insumo).
// No son un campo que se captura: se calculan del tipo elegido y se muestran + van siempre al PDF,
// así se garantiza que queden documentadas sin depender de que alguien las escriba a mano.
const REQ_TIPO_INFO={
  stock:{entrada:'Mercancía que SÍ requiere entrada en Sistema',factura:'Factura debe salir como Adquisición de mercancía'},
  servicio:{entrada:'Mercancía que NO requiere entrada en Sistema',factura:'Factura debe salir como Gastos en general'},
  insumo:{entrada:'Mercancía que NO requiere entrada en Sistema',factura:'Factura debe salir como Gastos en general'},
};

window.reqState={empresa:'',urgencia:'media',tipoCompra:'servicio',motivo:'',cliente:'',ciudad:'',razonSocial:'',ubicacion:null,items:[{cant:'',unidad:'',parte:'',desc:'',proveedor:''}],firma:null,fotos:[],comentario:''};
let _reqEmpresas=null;
let _reqClientesCache=null; // solo nombres de ventas_clientes, cargado una vez y reusado (no vuelve a pedirse)

async function _reqCargarEmpresas(){
  if(_reqEmpresas)return _reqEmpresas;
  const snap=await opsDb().collection('empresas_requisicion').orderBy('orden').get();
  if(snap.empty){
    for(let i=0;i<REQ_EMPRESAS_SEED.length;i++){
      await opsDb().collection('empresas_requisicion').doc().set({nombre:REQ_EMPRESAS_SEED[i],logoBase64:null,orden:i});
    }
    const snap2=await opsDb().collection('empresas_requisicion').orderBy('orden').get();
    _reqEmpresas=snap2.docs.map(d=>({id:d.id,...d.data()}));
  }else{
    _reqEmpresas=snap.docs.map(d=>({id:d.id,...d.data()}));
  }
  return _reqEmpresas;
}

// Solo los nombres (no los documentos completos de venta) — ligero, una sola lectura por sesión,
// y sirve como <datalist> de sugerencias: el campo sigue siendo texto libre si no está en la lista.
async function _reqCargarClientes(){
  if(_reqClientesCache)return _reqClientesCache;
  try{
    // 25-oct-2026: los clientes ya viven en Supabase (catálogo ventas_clientes), no en Firebase.
    const nombres=new Set();
    if(window.tcSupabase){ const r=await window.tcSupabase.from('ventas_clientes').select('nombre').limit(5000); (r.data||[]).forEach(x=>{ if(x.nombre)nombres.add(x.nombre); }); }
    else { const snap=await db.collection('ventas_clientes').get(); snap.forEach(d=>{ const n=(d.data()||{}).nombre; if(n)nombres.add(n); }); }
    _reqClientesCache=Array.from(nombres).sort();
  }catch(e){ _reqClientesCache=[]; }
  return _reqClientesCache;
}

window.renderFlotRequisicion=async function(){
  const body=document.getElementById('fm-flot-body');
  if(!_flotYaCargado.requisicion){
    const draft=_draftLoad(_DRAFT.REQ);
    if(draft)window.reqState=Object.assign(window.reqState,draft);
    _flotYaCargado.requisicion=true;
  }
  body.innerHTML='<div style="text-align:center;padding:30px;color:#94A3B8;font-size:13px">Cargando…</div>';
  const [empresas]=await Promise.all([_reqCargarEmpresas(), _reqCargarClientes()]);
  if(!window.reqState.empresa&&empresas.length)window.reqState.empresa=empresas[0].nombre;
  const tipoInfo=REQ_TIPO_INFO[window.reqState.tipoCompra]||REQ_TIPO_INFO.servicio;

  body.innerHTML=`
    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Empresa que factura</label>
    <select onchange="reqSetEmpresa(this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:6px;background:#fff">
      ${empresas.map(e=>`<option value="${esc(e.nombre)}" ${window.reqState.empresa===e.nombre?'selected':''}>${esc(e.nombre)}</option>`).join('')}
    </select>
    <div id="req-empresa-logo-wrap" style="margin-bottom:14px"></div>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Urgencia</label>
    <div style="display:flex;gap:6px;margin-bottom:12px">
      ${[['baja','Baja · 1 sem'],['media','Media · 3 días'],['alta','Alta · 1 día']].map(([v,l])=>`
        <button type="button" onclick="reqSetUrgencia('${v}')" style="flex:1;padding:8px 4px;border-radius:9px;border:1.5px solid ${window.reqState.urgencia===v?'#2563EB':'#E2E8F0'};background:${window.reqState.urgencia===v?'#EFF6FF':'#fff'};color:${window.reqState.urgencia===v?'#1D4ED8':'#64748B'};font-size:11px;font-weight:700;cursor:pointer">${l}</button>`).join('')}
    </div>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Tipo de compra</label>
    <div style="display:flex;gap:6px;margin-bottom:8px">
      ${[['stock','Stock'],['servicio','Servicio'],['insumo','Insumo']].map(([v,l])=>`
        <button type="button" onclick="reqSetTipoCompra('${v}')" style="flex:1;padding:8px 4px;border-radius:9px;border:1.5px solid ${window.reqState.tipoCompra===v?'#2563EB':'#E2E8F0'};background:${window.reqState.tipoCompra===v?'#EFF6FF':'#fff'};color:${window.reqState.tipoCompra===v?'#1D4ED8':'#64748B'};font-size:11px;font-weight:700;cursor:pointer">${l}</button>`).join('')}
    </div>
    <div style="background:#F8FAFD;border:1px solid #E2E8F0;border-radius:9px;padding:8px 10px;font-size:11px;color:#64748B;margin-bottom:12px">
      ${esc(tipoInfo.entrada)} · ${esc(tipoInfo.factura)}<br><span style="color:#94A3B8">Esto se agrega automáticamente al PDF, no hay que escribirlo.</span>
    </div>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Motivo de la solicitud</label>
    <input value="${esc(window.reqState.motivo)}" oninput="reqSetField('motivo',this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:12px;box-sizing:border-box">
    <div style="display:flex;gap:8px;margin-bottom:8px">
      <div style="flex:1"><label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Razón social</label>
        <input list="req-clientes-dl" value="${esc(window.reqState.razonSocial)}" oninput="reqSetField('razonSocial',this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;box-sizing:border-box">
        <datalist id="req-clientes-dl">${(_reqClientesCache||[]).map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
      </div>
      <div style="flex:1"><label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Ciudad</label>
        <div style="display:flex;gap:6px">
          <input id="req-ciudad" value="${esc(window.reqState.ciudad)}" oninput="reqSetField('ciudad',this.value)" style="flex:1;min-width:0;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;box-sizing:border-box">
          <button type="button" onclick="reqDetectarCiudad()" id="req-gps-btn" title="Detectar con GPS" style="padding:0 10px;border:1.5px solid #E2E8F0;border-radius:10px;background:#fff;cursor:pointer">📍</button>
        </div>
      </div>
    </div>
    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Estación / ubicación <span style="font-weight:400;color:#94A3B8">(opcional)</span></label>
    <div style="background:#F8FAFD;border:1px solid #E2E8F0;border-radius:10px;padding:9px 11px;font-size:12px;color:#475569;margin-bottom:6px">${esc((window.reqState.ubicacion&&(window.reqState.ubicacion.estacionNombre||window.reqState.ubicacion.direccion))||'Sin ubicación seleccionada')}</div>
    <button type="button" onclick="reqElegirUbicacion()" style="width:100%;padding:9px;border:1.5px dashed #CBD5E1;border-radius:9px;background:#fff;color:#2563EB;font-size:12px;font-weight:700;cursor:pointer;margin-bottom:12px">📍 Elegir estación / dirección / mapa</button>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:6px">Partidas</label>
    <div id="req-items">${_reqRenderItems()}</div>
    <button type="button" onclick="reqAgregarItem()" style="width:100%;padding:9px;border:1.5px dashed #CBD5E1;border-radius:9px;background:#fff;color:#2563EB;font-size:12px;font-weight:700;cursor:pointer;margin-bottom:16px">+ Agregar partida</button>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Fotos de referencia <span style="font-weight:400;color:#94A3B8">(opcional)</span></label>
    <div id="req-fotos-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px">${_reqRenderFotos()}</div>
    <label style="display:block;width:100%;padding:9px;border:1.5px dashed #CBD5E1;border-radius:9px;background:#fff;color:#2563EB;font-size:12px;font-weight:700;cursor:pointer;text-align:center;margin-bottom:16px;box-sizing:border-box">
      + Agregar foto (cámara o galería)
      <input type="file" accept="image/*" multiple onchange="reqAgregarFoto(this)" style="display:none">
    </label>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Comentarios <span style="font-weight:400;color:#94A3B8">(opcional)</span></label>
    <textarea rows="2" placeholder="Información adicional para Compras…" oninput="reqSetField('comentario',this.value)" style="width:100%;padding:11px;border:1.5px solid #E2E8F0;border-radius:10px;font-size:13.5px;margin-bottom:16px;box-sizing:border-box;resize:vertical">${esc(window.reqState.comentario)}</textarea>

    <label style="display:block;font-size:11px;font-weight:800;color:#64748B;margin-bottom:4px">Firma del solicitante</label>
    <canvas id="req-firma-cv" style="width:100%;height:120px;background:#fff;border:1.5px dashed #CBD5E1;border-radius:10px;touch-action:none"></canvas>
    <div style="display:flex;justify-content:flex-end;margin:6px 0 16px"><button onclick="reqLimpiarFirma()" style="font-size:11px;color:#64748B;background:none;border:none;cursor:pointer">Borrar firma</button></div>

    <div style="background:#F8FAFD;border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;font-size:11.5px;color:#64748B;margin-bottom:16px">
      Flujo de autorización: Solicitante (tú) → Jefe de área → Compras. Cada aprobador recibe un aviso al llegar su turno.
    </div>

    <div id="req-msg" style="font-size:12px;color:#B91C1C;min-height:16px;margin-bottom:6px"></div>
    <button id="req-submit" onclick="reqEnviar()" class="fm-btn primary" style="width:100%">Generar PDF y enviar a compras</button>
  `;
  _reqActualizarLogo();
  _reqInitFirma();
};

window.reqSetEmpresa=function(v){ window.reqState.empresa=v; _draftSave(_DRAFT.REQ,window.reqState); _reqActualizarLogo(); };
window.reqSetUrgencia=function(v){ window.reqState.urgencia=v; _draftSave(_DRAFT.REQ,window.reqState); window.renderFlotRequisicion(); };
window.reqSetTipoCompra=function(v){ window.reqState.tipoCompra=v; _draftSave(_DRAFT.REQ,window.reqState); window.renderFlotRequisicion(); };
window.reqSetField=function(campo,valor){ window.reqState[campo]=valor; _draftSave(_DRAFT.REQ,window.reqState); };
window.reqElegirUbicacion=function(){
  window.tcAbrirSelectorUbicacion(window.reqState.ubicacion, function(sel){
    window.reqState.ubicacion=sel;
    _draftSave(_DRAFT.REQ,window.reqState);
    window.renderFlotRequisicion();
  });
};

window.reqDetectarCiudad=function(){
  if(!navigator.geolocation){ toast('Tu navegador no soporta geolocalización','err'); return; }
  const btn=document.getElementById('req-gps-btn'); if(btn)btn.textContent='…';
  navigator.geolocation.getCurrentPosition(async pos=>{
    try{
      // Mismo servicio (Nominatim/OpenStreetMap, gratis, sin API key) que ya usa Logística
      // para geocodificar direcciones — aquí en modo inverso (lat/lng → ciudad).
      const url='https://nominatim.openstreetmap.org/reverse?format=json&lat='+pos.coords.latitude+'&lon='+pos.coords.longitude;
      const r=await fetch(url,{headers:{'Accept-Language':'es'}});
      const d=await r.json();
      const a=d.address||{};
      const ciudad=a.city||a.town||a.village||a.municipality||a.county||'';
      if(ciudad){
        document.getElementById('req-ciudad').value=ciudad;
        window.reqSetField('ciudad',ciudad);
      }else{
        toast('No se pudo determinar la ciudad — escríbela a mano','err');
      }
    }catch(e){ toast('No se pudo detectar la ciudad','err'); }
    finally{ if(btn)btn.textContent='📍'; }
  }, err=>{
    toast('No se pudo obtener tu ubicación ('+err.message+')','err');
    if(btn)btn.textContent='📍';
  }, {timeout:8000});
};

function _reqActualizarLogo(){
  const wrap=document.getElementById('req-empresa-logo-wrap'); if(!wrap)return;
  const emp=(_reqEmpresas||[]).find(e=>e.nombre===window.reqState.empresa);
  if(!emp||REQ_SIN_LOGO.has(emp.nombre)){ wrap.innerHTML=''; return; }
  wrap.innerHTML=emp.logoBase64
    ? `<div style="display:flex;align-items:center;gap:8px"><img src="${emp.logoBase64}" style="height:28px;max-width:120px;object-fit:contain"><label style="font-size:11px;color:#2563EB;font-weight:700;cursor:pointer">Cambiar logo<input type="file" accept="image/*" style="display:none" onchange="reqSubirLogo(this,'${emp.id}')"></label></div>`
    : `<label style="font-size:11px;color:#2563EB;font-weight:700;cursor:pointer">+ Subir logo de ${esc(emp.nombre)}<input type="file" accept="image/*" style="display:none" onchange="reqSubirLogo(this,'${emp.id}')"></label>`;
}
window.reqSubirLogo=function(input,empresaId){
  const file=input.files[0]; if(!file)return;
  const reader=new FileReader();
  reader.onload=async()=>{
    try{
      await opsDb().collection('empresas_requisicion').doc(empresaId).update({logoBase64:reader.result});
      const emp=_reqEmpresas.find(e=>e.id===empresaId); if(emp)emp.logoBase64=reader.result;
      _reqActualizarLogo();
      toast('Logo actualizado','ok');
    }catch(e){ toast('No se pudo subir el logo: '+e.message,'err'); }
  };
  reader.readAsDataURL(file);
};

function _reqRenderItems(){
  return window.reqState.items.map((it,i)=>`
    <div style="background:#fff;border:1px solid #E2E8F0;border-radius:10px;padding:10px;margin-bottom:8px">
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <input placeholder="Cant." value="${esc(it.cant)}" oninput="reqSetItemField(${i},'cant',this.value)" style="width:52px;padding:8px;border:1px solid #E2E8F0;border-radius:7px;font-size:12.5px">
        <input placeholder="Unidad" value="${esc(it.unidad)}" oninput="reqSetItemField(${i},'unidad',this.value)" style="width:70px;padding:8px;border:1px solid #E2E8F0;border-radius:7px;font-size:12.5px">
        <input placeholder="No. parte" value="${esc(it.parte)}" oninput="reqSetItemField(${i},'parte',this.value)" style="flex:1;padding:8px;border:1px solid #E2E8F0;border-radius:7px;font-size:12.5px">
        ${window.reqState.items.length>1?`<button onclick="reqQuitarItem(${i})" style="background:none;border:none;color:#B91C1C;font-size:15px;cursor:pointer">✕</button>`:''}
      </div>
      <input placeholder="Descripción" value="${esc(it.desc)}" oninput="reqSetItemField(${i},'desc',this.value)" style="width:100%;padding:8px;border:1px solid #E2E8F0;border-radius:7px;font-size:12.5px;margin-bottom:6px;box-sizing:border-box">
      <input placeholder="Proveedor sugerido" value="${esc(it.proveedor)}" oninput="reqSetItemField(${i},'proveedor',this.value)" style="width:100%;padding:8px;border:1px solid #E2E8F0;border-radius:7px;font-size:12.5px;box-sizing:border-box">
    </div>`).join('');
}
window.reqSetItemField=function(i,campo,valor){
  if(!window.reqState.items[i])return;
  window.reqState.items[i][campo]=valor;
  _draftSave(_DRAFT.REQ,window.reqState);
  // Solo re-renderizamos el input que cambió NO hace falta — el valor ya vive en reqState.
  // No se vuelve a pintar la lista aquí (por eso ya no se "borran" las partidas anteriores).
};
window.reqAgregarItem=function(){
  window.reqState.items.push({cant:'',unidad:'',parte:'',desc:'',proveedor:''});
  _draftSave(_DRAFT.REQ,window.reqState);
  document.getElementById('req-items').innerHTML=_reqRenderItems();
};
window.reqQuitarItem=function(i){
  window.reqState.items.splice(i,1);
  _draftSave(_DRAFT.REQ,window.reqState);
  document.getElementById('req-items').innerHTML=_reqRenderItems();
};

// ── FOTOS DE REFERENCIA (opcional) — igual patrón de compresión que el resto
//    de la app; se guardan en memoria/borrador y, al enviar, se suben a la
//    subcolección requisiciones_compra/{id}/fotos (no al documento principal,
//    para no arriesgar el límite de 1MB de Firestore con varias fotos). ──
function _reqRenderFotos(){
  return (window.reqState.fotos||[]).map((f,i)=>`
    <div style="position:relative">
      <img src="${f.src}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;border:1px solid #E2E8F0">
      <button onclick="reqQuitarFoto(${i})" style="position:absolute;top:3px;right:3px;background:rgba(15,23,42,.7);color:#fff;border:none;border-radius:6px;width:20px;height:20px;font-size:12px;cursor:pointer;line-height:1">✕</button>
    </div>`).join('');
}
window.reqAgregarFoto=async function(input){
  const files=Array.from(input.files||[]);
  if(!files.length)return;
  for(const file of files){
    const src=await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(file); });
    const comprimida=await comprimirBase64(src,1000,0.75);
    window.reqState.fotos.push({src:comprimida});
  }
  input.value='';
  _draftSave(_DRAFT.REQ,window.reqState);
  document.getElementById('req-fotos-grid').innerHTML=_reqRenderFotos();
};
window.reqQuitarFoto=function(i){
  window.reqState.fotos.splice(i,1);
  _draftSave(_DRAFT.REQ,window.reqState);
  document.getElementById('req-fotos-grid').innerHTML=_reqRenderFotos();
};

let _reqCtx=null,_reqDibujando=false,_reqLastX=0,_reqLastY=0,_reqHayFirma=false;
function _reqInitFirma(){
  const cv=document.getElementById('req-firma-cv'); if(!cv)return;
  const r=cv.getBoundingClientRect(); cv.width=r.width*2; cv.height=r.height*2; _reqCtx=cv.getContext('2d'); _reqCtx.scale(2,2); _reqCtx.strokeStyle='#0A1628'; _reqCtx.lineWidth=2; _reqCtx.lineCap='round';
  if(window.reqState.firma){ const img=new Image(); img.onload=()=>_reqCtx.drawImage(img,0,0,r.width,r.height); img.src=window.reqState.firma; _reqHayFirma=true; }
  const pos=e=>{ const rr=cv.getBoundingClientRect(); const p=e.touches?e.touches[0]:e; return {x:p.clientX-rr.left,y:p.clientY-rr.top}; };
  const start=e=>{ e.preventDefault(); _reqDibujando=true; const p=pos(e); _reqLastX=p.x; _reqLastY=p.y; };
  const move=e=>{ if(!_reqDibujando)return; e.preventDefault(); const p=pos(e); _reqCtx.beginPath(); _reqCtx.moveTo(_reqLastX,_reqLastY); _reqCtx.lineTo(p.x,p.y); _reqCtx.stroke(); _reqLastX=p.x; _reqLastY=p.y; _reqHayFirma=true; };
  const end=()=>{ if(_reqDibujando){ _reqDibujando=false; window.reqState.firma=cv.toDataURL('image/png'); _draftSave(_DRAFT.REQ,window.reqState); } };
  cv.onmousedown=start; cv.onmousemove=move; cv.onmouseup=end; cv.onmouseleave=end;
  cv.ontouchstart=start; cv.ontouchmove=move; cv.ontouchend=end;
}
window.reqLimpiarFirma=function(){
  const cv=document.getElementById('req-firma-cv'); if(cv&&_reqCtx)_reqCtx.clearRect(0,0,cv.width,cv.height);
  _reqHayFirma=false; window.reqState.firma=null; _draftSave(_DRAFT.REQ,window.reqState);
};

// Compras vive en Supabase (oct-2026). compras-supabase.js es el puente
// compartido con el portal, el kiosco y firmar.html; se carga solo la
// primera vez que se usa una requisición (no hace falta tocar flotilla-app.html).
let _reqPuentePromesa=null;
function _reqPuenteCompras(){
  if(_reqPuentePromesa) return _reqPuentePromesa;
  _reqPuentePromesa=(window.tcComprasFS ? Promise.resolve() : new Promise((ok,ko)=>{
    const s=document.createElement('script'); s.src='compras-supabase.js?v=sb2';
    s.onload=()=>ok(); s.onerror=()=>ko(new Error('No se pudo cargar compras-supabase.js'));
    document.head.appendChild(s);
  })).then(()=>window.tcComprasFS(null)).catch(e=>{ _reqPuentePromesa=null; throw e; });
  return _reqPuentePromesa;
}

async function _reqSiguienteFolio(){
  try{
    await _reqPuenteCompras();
    // Contador atómico en Supabase: nunca se repite aunque dos personas envíen a la vez.
    const folio=await window.tcCpSiguienteFolio('RC');
    return {folio,folioNum:parseInt(String(folio).split('-')[1],10),folioPrefijo:'RC'};
  }catch(e){
    const resp=Date.now()%10000;
    return {folio:'RC-'+String(resp).padStart(4,'0')+'-R',folioNum:null,folioPrefijo:'RC'};
  }
}

// Precarga ancho/alto reales de cada foto (necesario para no deformarlas al
// acomodarlas en la cuadrícula del PDF — jsPDF no puede calcular esto solo).
function _reqPrecargarDimensiones(fotos){
  return Promise.all((fotos||[]).map(f=>new Promise(res=>{
    const img=new Image();
    img.onload=()=>res([f.src,{w:img.width,h:img.height}]);
    img.onerror=()=>res([f.src,{w:1,h:1}]);
    img.src=f.src;
  }))).then(pares=>Object.fromEntries(pares));
}

// Muestra la liga de autorización (?firmar=id) con botón de copiar — respaldo
// manual por si la notificación automática al jefe de área no llegó (por
// ejemplo, si el departamento del solicitante no está configurado todavía).
function _reqMostrarLigaFirma(folio, liga, onVerPDF){
  const ov=document.createElement('div');
  ov.id='req-liga-firma-ov';
  ov.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:1000002;display:flex;align-items:center;justify-content:center;padding:20px';
  ov.innerHTML=`
    <div style="background:#fff;border-radius:14px;max-width:360px;width:100%;padding:20px">
      <p style="font-weight:700;font-size:14.5px;color:#0A1628;margin:0 0 4px">Requisición ${folio} enviada</p>
      <p style="font-size:12px;color:#5C7089;margin:0 0 12px">Si el jefe de área no recibe el aviso automático, comparte esta liga a mano:</p>
      <div style="background:#F8FAFD;border-radius:8px;padding:8px 10px;font-size:11px;color:#475569;word-break:break-all;margin-bottom:10px">${liga}</div>
      <button id="req-liga-copiar" style="width:100%;padding:10px;background:#F1F5F9;color:#0A1628;border:none;border-radius:9px;font-weight:700;font-size:12.5px;cursor:pointer;margin-bottom:8px">Copiar liga</button>
      <button id="req-liga-verpdf" style="width:100%;padding:10px;background:#0A1628;color:#fff;border:none;border-radius:9px;font-weight:700;font-size:12.5px;cursor:pointer;margin-bottom:8px">Ver PDF y enviar por WhatsApp</button>
      <button onclick="document.getElementById('req-liga-firma-ov').remove()" style="width:100%;padding:10px;background:#F1F5F9;color:#5C7089;border:none;border-radius:9px;font-weight:700;font-size:12.5px;cursor:pointer">Cerrar</button>
    </div>`;
  document.body.appendChild(ov);
  document.getElementById('req-liga-copiar').onclick=function(){
    navigator.clipboard.writeText(liga);
    this.textContent='✓ Copiada'; setTimeout(()=>{ this.textContent='Copiar liga'; },1500);
  };
  document.getElementById('req-liga-verpdf').onclick=function(){
    ov.remove();
    if(onVerPDF) onVerPDF();
  };
}

// Notifica al jefe de área correspondiente en cuanto se crea la requisición
// (el paso 1 "Solicitante" ya nace aprobado, así que el paso "Jefe de área"
// queda pendiente desde el primer momento — antes nadie se enteraba).
async function _reqNotificarJefeArea(idDoc, data){
  try{
    // "Jefe de área por departamento" vive centralizado en config_organigrama
    // (se edita en admin-directorio.html, general para todo el portal).
    const cfgSnap = await opsDb().collection('config_organigrama').doc('general').get();
    const cfg = cfgSnap.exists ? cfgSnap.data() : null;
    if(!cfg || !cfg.jefesPorDepto) return;
    const colabSnap = await opsDb().collection('colaboradores').where('correo','==',data.solicitanteEmail).limit(1).get();
    const depto = !colabSnap.empty ? colabSnap.docs[0].data().departamento : null;
    const jefe = depto ? cfg.jefesPorDepto[depto] : null;
    if(!jefe || !jefe.correo) return;
    const aviso={
      para: (jefe.correo||'').toLowerCase().trim(), tipo:'requisicion_autorizar',
      mensaje:'Requisición '+(data.folio||idDoc)+' de '+(data.solicitante||'')+' espera tu autorización',
      link: 'firmar.html?id='+idDoc,
      leido:false, creadaEn:new Date().toISOString(),
    };
    // Al portal (Supabase) y a esta app (Firestore).
    await Promise.allSettled([
      _reqPuenteCompras().then(()=>window.tcCpNotificar(aviso)),
      db.collection('flotilla_notificaciones').add(aviso),
    ]);
  }catch(e){ console.warn('[requisicion] no se pudo notificar al jefe de área', e); }
}

function _reqConstruirPDF(d,empresaLogo,fotoDim){
  if(!window.jspdf)return null;
  fotoDim=fotoDim||{};
  const {jsPDF}=window.jspdf;
  const docu=new jsPDF({orientation:'portrait',unit:'mm',format:'letter'});
  const PW=215.9,PH=279.4,ML=14,MR=14;
  const AZUL={r:10,g:22,b:40};
  const URG={baja:{t:'Urgencia baja · 1 semana',c:{r:100,g:116,b:139}},media:{t:'Urgencia media · 3 días',c:{r:180,g:83,b:9}},alta:{t:'Urgencia alta · 1 día',c:{r:185,g:28,b:28}}}[d.urgencia]||{c:{r:100,g:116,b:139}};
  const tipoInfo=REQ_TIPO_INFO[d.tipoCompra]||REQ_TIPO_INFO.servicio;

  docu.setFillColor(AZUL.r,AZUL.g,AZUL.b); docu.rect(0,0,PW,3,'F');
  if(empresaLogo){
    // Fondo blanco detrás del logo — nunca se dibuja sobre la franja oscura,
    // así se ve bien sin importar si el logo tiene texto negro u oscuro.
    try{ docu.addImage(empresaLogo,ML,9,32,10,undefined,'FAST'); }catch(e){}
  }
  docu.setTextColor(AZUL.r,AZUL.g,AZUL.b); docu.setFont('helvetica','bold'); docu.setFontSize(9);
  docu.text(empresaLogo?'':String(d.empresa||'TECNOCONTROL'), empresaLogo?ML+38:ML, 15);
  docu.setFont('helvetica','normal'); docu.setFontSize(7.5); docu.setTextColor(100,116,139);
  docu.text('Requisición de compra', empresaLogo?ML+38:ML, 20.5);
  docu.setTextColor(100,116,139);
  docu.text('Generado: '+new Date().toLocaleString('es-MX'), PW-MR, 15, {align:'right'});
  docu.text(String(d.folio||'—'), PW-MR, 20.5, {align:'right'});

  function nuevaPaginaReq(){
    docu.addPage();
    docu.setFont('helvetica','normal'); docu.setFontSize(8); docu.setTextColor(148,163,184);
    docu.text(String(d.empresa||'TECNOCONTROL')+' · '+String(d.folio||'')+' (continuación)', ML, 14);
    docu.setDrawColor(226,232,240); docu.line(ML,17,PW-MR,17);
    return 26;
  }

  docu.setFillColor(URG.c.r,URG.c.g,URG.c.b); docu.roundedRect(ML,32,PW-ML-MR,10,2,2,'F');
  docu.setTextColor(255,255,255); docu.setFont('helvetica','bold'); docu.setFontSize(9.5);
  docu.text(URG.t||'—', ML+5, 38.5);
  docu.text('Tipo: '+String(d.tipoCompra||'—').toUpperCase(), PW-MR-5, 38.5, {align:'right'});

  // Notas contables — SIEMPRE quedan en el PDF, se calculan del tipo de compra elegido.
  let y=48;
  docu.setFont('helvetica','italic'); docu.setFontSize(7.5); docu.setTextColor(100,116,139);
  docu.text(tipoInfo.entrada+' · '+tipoInfo.factura, ML, y);
  y+=8;

  // Campo de UNA columna (texto largo — direcciones, razón social) — se envuelve
  // a todo el ancho de página, nunca se encima con la columna vecina.
  function campoAncho(label,valor){
    docu.setFont('helvetica','bold'); docu.setFontSize(7.5); docu.setTextColor(100,116,139);
    docu.text(label.toUpperCase(),ML,y);
    docu.setFont('helvetica','normal'); docu.setFontSize(10); docu.setTextColor(15,23,42);
    const lns=docu.splitTextToSize(String(valor||'—'),PW-ML-MR);
    docu.text(lns,ML,y+5);
    y+=5+lns.length*5+6;
  }
  // Campo de DOS columnas — solo para textos cortos (nombre de persona, ciudad).
  function campo(x,label,valor,anchoCol){
    docu.setFont('helvetica','bold'); docu.setFontSize(7.5); docu.setTextColor(100,116,139);
    docu.text(label.toUpperCase(),x,y);
    docu.setFont('helvetica','normal'); docu.setFontSize(10); docu.setTextColor(15,23,42);
    const lns=docu.splitTextToSize(String(valor||'—'),anchoCol);
    docu.text(lns,x,y+5);
    return lns.length;
  }
  const anchoCol=(PW-ML-MR)/2-6;
  const xMid=ML+(PW-ML-MR)/2+4;
  const n1=campo(ML,'Solicitante',d.solicitante,anchoCol), n2=campo(xMid,'Ciudad',d.ciudad,anchoCol);
  y+=Math.max(n1,n2)*5+9;
  campoAncho('Razón social', d.razonSocial||d.cliente);
  // Datos de ubicación y solicitante completos (24-nov-2026)
  if(d.estacionNombre) campoAncho('Estación', d.estacionNombre);
  if(d.direccion) campoAncho('Dirección', d.direccion);
  if(d.lat!=null && d.lng!=null) campoAncho('Coordenadas', Number(d.lat).toFixed(6)+', '+Number(d.lng).toFixed(6));
  if(d.cliente && d.cliente!==d.razonSocial) campoAncho('Cliente', d.cliente);
  if(d.departamento||d.departamentoSolicitante) campoAncho('Departamento', d.departamento||d.departamentoSolicitante);
  if(d.vehiculoEco) campoAncho('Vehículo (ECO)', d.vehiculoEco);
  campoAncho('Motivo', d.motivo);

  docu.setDrawColor(226,232,240); docu.line(ML,y,PW-MR,y); y+=8;
  docu.setFillColor(AZUL.r,AZUL.g,AZUL.b); docu.rect(ML,y-5,PW-ML-MR,8,'F');
  docu.setFont('helvetica','bold'); docu.setFontSize(8); docu.setTextColor(255,255,255);
  docu.text('CANT.',ML+2,y); docu.text('UNIDAD',ML+15,y); docu.text('NO. PARTE',ML+34,y); docu.text('DESCRIPCIÓN',ML+68,y); docu.text('PROVEEDOR',PW-MR-2,y,{align:'right'});
  y+=8;
  // Partidas completas (24-nov-2026): número de parte en su propia columna y,
  // debajo de la descripción, marca/modelo/especificaciones cuando se capturaron.
  // Acepta 'parte' (kiosco, Flotilla) y 'numeroParte' (cotizaciones).
  (d.items||[]).forEach(function(it,idx){
    docu.setFont('helvetica','normal'); docu.setFontSize(9);
    var descTxt = String(it.desc||'—');
    var parteTxt = String(it.parte||it.numeroParte||'').trim() || '—';
    var extras = [['Marca',it.marca],['Modelo',it.modelo],['Especificaciones',it.especificaciones]]
      .filter(function(e){ return e[1] && descTxt.indexOf(String(e[1]))===-1; })
      .map(function(e){ return e[0]+': '+e[1]; }).join(' · ');
    var lnsD = docu.splitTextToSize(descTxt, 76);
    var lnsP = docu.splitTextToSize(parteTxt, 32);
    var lnsU = docu.splitTextToSize(String(it.unidad||'—'), 18);
    var lnsPr = docu.splitTextToSize(String(it.proveedor||'—'), 38);
    docu.setFontSize(7.5);
    var lnsX = extras ? docu.splitTextToSize(extras, 76) : [];
    var nL = Math.max(lnsD.length+lnsX.length*0.85, lnsP.length, lnsU.length, lnsPr.length);
    var alto = nL*4.6+2;
    if(y+alto>PH-70){ y=nuevaPaginaReq(); }
    if(idx%2===1){ docu.setFillColor(248,250,252); docu.rect(ML,y-4,PW-ML-MR,alto,'F'); }
    docu.setFontSize(9); docu.setTextColor(15,23,42);
    docu.text(String(it.cant||'—'),ML+2,y); docu.text(lnsU,ML+15,y);
    docu.setFont('helvetica','bold'); docu.text(lnsP,ML+34,y); docu.setFont('helvetica','normal');
    docu.text(lnsD,ML+68,y); docu.text(lnsPr,PW-MR-2,y,{align:'right'});
    if(lnsX.length){ docu.setFontSize(7.5); docu.setTextColor(100,116,139); docu.text(lnsX,ML+68,y+lnsD.length*4.6); }
    y += Math.max(6, alto+1);
  });

  y+=8; if(y>PH-60){ y=nuevaPaginaReq(); }
  docu.setFont('helvetica','bold'); docu.setFontSize(8); docu.setTextColor(100,116,139);
  docu.text('FLUJO DE AUTORIZACIÓN',ML,y); y+=6;
  (d.flujoAutorizacion||[]).forEach(p=>{
    docu.setFont('helvetica','normal'); docu.setFontSize(9);
    docu.setTextColor(15,23,42);
    docu.text((p.orden+'. '+p.label),ML+2,y);
    const col=p.estatus==='aprobado'?[21,128,61]:[180,83,9];
    docu.setTextColor(col[0],col[1],col[2]);
    docu.setFont('helvetica','bold');
    docu.text(p.estatus==='aprobado'?'Aprobado':'Pendiente',PW-MR-2,y,{align:'right'});
    y+=6;
  });

  // ── COMENTARIOS ──
  if(d.comentarios&&d.comentarios.length){
    y+=6; if(y>PH-40){ y=nuevaPaginaReq(); }
    docu.setFont('helvetica','bold'); docu.setFontSize(8); docu.setTextColor(100,116,139);
    docu.text('COMENTARIOS',ML,y); y+=6;
    d.comentarios.forEach(c=>{
      const fechaTxt = c.fecha ? (' · '+new Date(c.fecha).toLocaleDateString('es-MX')) : '';
      const lns=docu.splitTextToSize(String(c.texto||''),PW-ML-MR);
      if(y+7+lns.length*5>PH-30){ y=nuevaPaginaReq(); }
      docu.setFont('helvetica','bold'); docu.setFontSize(8); docu.setTextColor(37,99,235);
      docu.text(String(c.autor||'—')+fechaTxt,ML,y); y+=5;
      docu.setFont('helvetica','normal'); docu.setFontSize(9); docu.setTextColor(15,23,42);
      docu.text(lns,ML,y);
      y+=lns.length*5+5;
    });
  }

  // ── FOTOS DE REFERENCIA (grid 2 columnas, respetando proporción real) ──
  if(d.fotos&&d.fotos.length){
    y+=6; if(y>PH-70){ y=nuevaPaginaReq(); }
    docu.setFont('helvetica','bold'); docu.setFontSize(8); docu.setTextColor(100,116,139);
    docu.text('FOTOS DE REFERENCIA',ML,y); y+=6;
    const colW=(PW-ML-MR-8)/2, boxH=52;
    for(let i=0;i<d.fotos.length;i+=2){
      if(y+boxH>PH-20){ y=nuevaPaginaReq(); }
      for(let c=0;c<2;c++){
        const f=d.fotos[i+c]; if(!f)continue;
        const x=ML+c*(colW+8);
        try{
          const dim=fotoDim[f.src]||{w:1,h:1};
          const ratio=Math.min(colW/dim.w,boxH/dim.h);
          const w=dim.w*ratio, h=dim.h*ratio;
          docu.addImage(f.src,'JPEG',x+(colW-w)/2,y+(boxH-h)/2,w,h);
        }catch(e){}
        docu.setDrawColor(226,232,240); docu.rect(x,y,colW,boxH);
      }
      y+=boxH+6;
    }
  }

  y+=6; if(y>PH-34){ y=nuevaPaginaReq(); }
  docu.setFont('helvetica','bold'); docu.setFontSize(8); docu.setTextColor(100,116,139);
  docu.text('FIRMA DEL SOLICITANTE',ML,y); y+=4;
  if(d.firma){ try{ docu.addImage(d.firma,'PNG',ML,y,55,24); }catch(e){} }
  else { docu.setDrawColor(203,213,225); docu.line(ML,y+18,ML+55,y+18); }

  // ── Pie con folio + "página X de Y" en cada página ──
  const totalPaginas=docu.internal.getNumberOfPages();
  for(let p=1;p<=totalPaginas;p++){
    docu.setPage(p);
    docu.setFillColor(AZUL.r,AZUL.g,AZUL.b); docu.rect(0,PH-10,PW,10,'F');
    docu.setTextColor(255,255,255); docu.setFontSize(7);
    docu.text(String(d.empresa||'')+' · '+String(d.folio||'')+' · '+new Date().toLocaleString('es-MX'), ML, PH-4);
    docu.text('Página '+p+' de '+totalPaginas, PW-MR, PH-4, {align:'right'});
  }
  return docu;
}

window.reqEnviar=async function(){
  const msg=document.getElementById('req-msg');
  const items=window.reqState.items.filter(it=>it.desc);
  if(!window.reqState.motivo){ msg.textContent='Escribe el motivo de la solicitud.'; return; }
  if(!items.length){ msg.textContent='Agrega al menos una partida con descripción.'; return; }
  if(!_reqHayFirma){ msg.textContent='Falta la firma del solicitante.'; return; }
  msg.textContent='';
  const btn=document.getElementById('req-submit'); btn.disabled=true; btn.textContent='Generando…';
  try{
    const folioInfo=await _reqSiguienteFolio();
    const solicitante=miPerfil?.nombre||window.auth?.currentUser?.email||'';
    const miCorreoReq=(window.auth?.currentUser?.email||'').toLowerCase().trim();
    // Directores (Paloma, Martín, etc.) no tienen jefe de área arriba de
    // ellos — cuando ELLOS son quien solicita, ese paso nace ya aprobado.
    // "Director" es el tipoUsuario de su ficha en colaboradores (se asigna
    // desde admin-directorio.html, general para todo el portal).
    let esDirectorReq=false;
    try{
      const colSnapReq=await opsDb().collection('colaboradores').where('correo','==',miCorreoReq).limit(1).get();
      esDirectorReq=!colSnapReq.empty && colSnapReq.docs[0].data().tipoUsuario==='director';
    }catch(e){ console.warn('[flotilla requisicion] no se pudo checar tipoUsuario:',e.message); }
    const flujoAutorizacion=[
      {orden:1,rol:'solicitante',label:'Solicitante',estatus:'aprobado',uid:window.auth?.currentUser?.uid||null,fecha:new Date().toISOString()},
      esDirectorReq
        ? {orden:2,rol:'jefe_area',label:'Jefe de área',estatus:'aprobado',uid:window.auth?.currentUser?.uid||null,fecha:new Date().toISOString()}
        : {orden:2,rol:'jefe_area',label:'Jefe de área',estatus:'pendiente',uid:null,fecha:null},
      {orden:3,rol:'compras',label:'Compras',estatus:'pendiente',uid:null,fecha:null},
    ];
    // Comentario inicial del solicitante (opcional) — mismo formato {texto,autor,
    // autorEmail,fecha} que usará luego Compras para agregar los suyos.
    const comentarios=window.reqState.comentario.trim()
      ? [{texto:window.reqState.comentario.trim(),autor:solicitante,autorEmail:window.auth?.currentUser?.email||'',fecha:new Date().toISOString()}]
      : [];
    const ubic=window.reqState.ubicacion;
    const data={
      folio:folioInfo.folio, folioNum:folioInfo.folioNum, folioPrefijo:folioInfo.folioPrefijo,
      empresa:window.reqState.empresa, urgencia:window.reqState.urgencia, tipoCompra:window.reqState.tipoCompra,
      motivo:window.reqState.motivo, cliente:window.reqState.razonSocial, razonSocial:window.reqState.razonSocial, ciudad:window.reqState.ciudad,
      estacionId:ubic?.estacionId||null, estacionNombre:ubic?.estacionNombre||null,
      direccion:ubic?.direccion||null, lat:ubic?.lat!=null?ubic.lat:null, lng:ubic?.lng!=null?ubic.lng:null,
      items, firma:window.reqState.firma, solicitante, comentarios,
      solicitanteEmail:window.auth?.currentUser?.email||'',
      flujoAutorizacion, estatus:'pendiente',
      origen:'flotilla', vehiculoEco:miVeh?.eco||null, departamento:miPerfil?.departamento||null,
      createdAt:new Date().toISOString(),
    };
    // Las fotos NO van en el documento principal (riesgo de exceder 1MB con
    // varias) — se suben aparte a requisiciones_compra/{id}/fotos, mismo
    // patrón que ya usa flotilla_checklist_semanal.
    const fotosParaSubir=(window.reqState.fotos||[]).slice();
    const SF=await _reqPuenteCompras();
    const ref=await SF.addDoc(SF.collection(null,'requisiciones_compra'), data);
    _reqNotificarJefeArea(ref.id, data); // no se espera — no debe bloquear el envío si falla
    if(fotosParaSubir.length){
      const fotosRef=SF.collection(null,'requisiciones_compra',ref.id,'fotos');
      await Promise.all(fotosParaSubir.map(f=>SF.addDoc(fotosRef,{
        src:f.src, origen:'tecnico', autor:solicitante, autorEmail:window.auth?.currentUser?.email||'',
        creadoEn:new Date().toISOString(),
      }))).catch(e=>console.warn('[flotilla requisicion] fotos:',e));
    }

    const emp=(_reqEmpresas||[]).find(e=>e.nombre===window.reqState.empresa);
    const fotoDim=await _reqPrecargarDimensiones(fotosParaSubir);
    const dataParaPdf=Object.assign({},data,{fotos:fotosParaSubir});
    const pdf=_reqConstruirPDF(dataParaPdf, emp&&!REQ_SIN_LOGO.has(emp.nombre)?emp.logoBase64:null, fotoDim);
    const ligaFirma=location.origin+location.pathname.replace(/flotilla-app\.html.*$/,'')+'firmar.html?id='+ref.id;
    const resumenReq='📋 Requisición de compra — '+folioInfo.folio+'\nEmpresa: '+window.reqState.empresa+'\nRazón social: '+window.reqState.razonSocial+'\nMotivo: '+window.reqState.motivo+'\n\nPartidas:\n'+items.map(it=>'• '+it.desc+' ×'+it.cant).join('\n')+'\n\n🖊 Autorizar: '+ligaFirma;

    // Vista previa + botón real de WhatsApp (patrón ya probado en Solicitud
    // de material) — evita el bloqueo de ventanas emergentes que ocurría al
    // llamar window.open() después de varios await (Chrome lo bloquea sin
    // avisar). Aquí el share solo se dispara con un clic real del usuario.
    _reqMostrarLigaFirma(folioInfo.folio, ligaFirma, function(){
      if(pdf && window.tcPrevisualizarPDF){
        window.tcPrevisualizarPDF(pdf, folioInfo.folio, function(){
          window.tcCompartirPDFWhatsApp(pdf, folioInfo.folio, resumenReq);
        });
      }
    });

    _draftClear(_DRAFT.REQ);
    window.reqState={empresa:'',urgencia:'media',tipoCompra:'servicio',motivo:'',cliente:'',ciudad:'',razonSocial:'',ubicacion:null,items:[{cant:'',unidad:'',parte:'',desc:'',proveedor:''}],firma:null,fotos:[],comentario:''};
    toast('Requisición '+folioInfo.folio+' enviada a Compras','ok');
    fmCerrarFlotante();
  }catch(e){
    console.error('[flotilla requisicion]',e);
    msg.textContent='No se pudo enviar ('+(e.code||e.message)+').';
  }finally{ if(btn){btn.disabled=false; btn.textContent='Generar PDF y enviar a compras';} }
};

// ══════════════════════════════════════════════════════════════
// SERVICIOS DE OPERACIONES en "Tareas" (oct-2026)
// · Lista de servicios pendientes del técnico (ops_folios), ligada por su ficha de
//   Operaciones (correo → id) y, de respaldo, por el correo del responsable.
// · Aviso con alarma tipo sísmica de 10 s cuando Operaciones le da de alta un servicio
//   (ops_notificaciones, tipo ops_servicio_asignado, para = su correo). Suena hasta 10 s
//   y se repite al abrir la app mientras no dé "Enterado".
// · Botones "Iniciar servicio" y "Comentar": escriben en el folio y avisan a los admins
//   de Operaciones (campanita/alarma del portal).
// ══════════════════════════════════════════════════════════════
const _opsAvisosVistos=new Set();
let _opsFoliosMapa=null; // 5-nov-2026: todos los folios (id → folio) para no avisar servicios que ya no son del técnico
const OPS_COL_FOLIOS='ops_folios', OPS_COL_NOTIF='ops_notificaciones';

function opsSvEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function opsSvMiCorreo(){return (window.auth?.currentUser?.email||miPerfil?.email||'').toLowerCase().trim();}
function opsSvMiNombre(){return miPerfil?.nombre||window.auth?.currentUser?.displayName||opsSvMiCorreo();}
function opsSvFecha(iso){
  if(!iso)return 'Sin fecha';
  const s=String(iso); const d=new Date(s.length<=10?s+'T00:00':s);
  if(isNaN(d))return s;
  const o={weekday:'short',day:'numeric',month:'short'}; if(s.includes('T')){o.hour='2-digit';o.minute='2-digit';}
  return d.toLocaleString('es-MX',o);
}
function opsSvTipo(f){
  if(f.tipoFolio==='inspeccion')return f.normaInspeccion?'Inspección '+f.normaInspeccion:'Visita de inspección';
  if(f.tipoFolio==='laboratorio')return 'Laboratorio';
  // 2-nov-2026: servicios fuera de catálogo (programación libre) → se dice qué hay que hacer.
  const prog=(f.serviciosProgramados||[]).filter(function(x){return x&&x.nombre;}).map(function(x){return x.nombre+(Number(x.cantidad)>1?' ×'+x.cantidad:'');});
  if(prog.length)return prog.join(' · ');
  if(f.conceptoGeneral&&!f.categoriaServicio)return f.conceptoGeneral;
  return f.categoriaServicio||(f.comentarios?String(f.comentarios).split('\n')[0].slice(0,80):'Servicio técnico');
}
// ── Estación del servicio: nombre comercial y ubicación real (17-oct-2026) ──
// El folio guarda una COPIA de la estación al darse de alta. Aquí se consulta el catálogo
// (Supabase estaciones_servicio) por estacionCatalogoId para mostrar siempre lo más reciente:
// si Operaciones le pone nombre comercial o alguien confirma la ubicación, los servicios ya
// programados lo reflejan sin volver a capturarlos.
// · Título: nombre comercial (Cumbres, Cima…). Nunca la razón social como título.
// · Mapa: coordenadas solo si la ubicación está CONFIRMADA en sitio; si no, búsqueda por la
//   dirección limpia (las coordenadas viejas del catálogo pueden ser el centro de la ciudad).
const _opsEstCat=new Map();      // id -> fila del catálogo (o null si no existe)
let _opsEstPend=null, _opsEstConVerif=true;
function opsSvNorm(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toUpperCase();}
function opsSvEst(f){
  const c=f&&f.estacionCatalogoId?_opsEstCat.get(String(f.estacionCatalogoId)):null;
  return {
    nombreComercial:(c&&c.nombre_comercial)||'',
    razonSocial:(c&&c.razon_social)||f.estacionRazonSocial||'',
    permiso:(c&&c.permiso)||f.estacionPermiso||'',
    direccion:(c&&c.direccion_normalizada)||f.estacionDireccion||'',
    lat:c&&c.lat!=null?c.lat:(f.estacionUbicacionVerificada?f.estacionLat:null),
    lng:c&&c.lng!=null?c.lng:(f.estacionUbicacionVerificada?f.estacionLng:null),
    verificada:!!((c&&c.ubicacion_verificada)||f.estacionUbicacionVerificada),
    enCatalogo:!!c,
  };
}
function opsSvPLCorto(pl){const m=String(pl||'').match(/PL\s*\/\s*(\d+)/i);return m?'PL '+m[1]:String(pl||'');}
// Nombre con el que se conoce la estación. Si nadie se lo ha puesto, se dice claro (con su PL)
// en lugar de disfrazar la razón social de nombre.
function opsSvNombreInfo(f){
  const e=opsSvEst(f), rs=opsSvNorm(e.razonSocial);
  const valido=function(n){n=String(n||'').trim();return n&&opsSvNorm(n)!==rs&&!(rs&&opsSvNorm(n).indexOf(rs)===0)?n:'';};
  const nombre=valido(e.nombreComercial)||valido(f.estacion);
  if(nombre)return {titulo:nombre,sinNombre:false,e:e};
  if(!f.estacionCatalogoId&&!e.razonSocial)return {titulo:f.estacion||'Estación sin nombre',sinNombre:false,e:e};
  return {titulo:e.permiso?'Estación '+opsSvPLCorto(e.permiso):(e.razonSocial||f.estacion||'Estación'),sinNombre:true,e:e};
}
function opsSvTitulo(f){return opsSvNombreInfo(f).titulo;}
function opsSvDirLimpia(d){
  return String(d||'').replace(/\bNO\.\s*/gi,'').replace(/\bCol\.\s*/gi,'').replace(/\bC\.\s*P\.\s*/gi,'').replace(/\s+,/g,',').replace(/\s{2,}/g,' ').trim();
}
function opsSvMapaUrl(f){
  const e=opsSvEst(f);
  if(e.verificada&&e.lat!=null&&e.lng!=null)return 'https://www.google.com/maps/search/?api=1&query='+e.lat+','+e.lng;
  if(e.direccion)return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('gasolinera '+opsSvDirLimpia(e.direccion)+(/m[eé]xico/i.test(e.direccion)?'':', México'));
  if(e.lat!=null&&e.lng!=null)return 'https://www.google.com/maps/search/?api=1&query='+e.lat+','+e.lng;
  return '';
}
// Trae del catálogo las estaciones de mis servicios que aún no están en memoria.
function fmOpsEstRefrescar(forzar){
  const ids=Array.from(new Set(misOpsServ.map(function(f){return f.estacionCatalogoId?String(f.estacionCatalogoId):'';}).filter(Boolean)))
    .filter(function(id){return forzar||!_opsEstCat.has(id);});
  if(!ids.length||_opsEstPend)return _opsEstPend||Promise.resolve();
  const base='id,razon_social,nombre_comercial,permiso,direccion_normalizada,lat,lng';
  _opsEstPend=fmvSb().then(async function(sb){
    let r=await sb.from('estaciones_servicio').select(base+(_opsEstConVerif?',ubicacion_verificada':'')).in('id',ids);
    if(r.error&&_opsEstConVerif&&/ubicacion_verificada/.test(r.error.message||'')){_opsEstConVerif=false;r=await sb.from('estaciones_servicio').select(base).in('id',ids);}
    if(r.error)throw r.error;
    ids.forEach(function(id){_opsEstCat.set(id,null);});
    (r.data||[]).forEach(function(x){_opsEstCat.set(String(x.id),x);});
  }).catch(function(e){console.warn('[OPS estaciones]',e&&e.message||e);})
    .finally(function(){_opsEstPend=null;if(vistaAct==='tareas')renderTareas();if(document.getElementById('fm-ops-det')&&window.__fmOpsDetId)fmOpsServDetalle(window.__fmOpsDetId);});
  return _opsEstPend;
}
// GPS preciso para fijar la ubicación de la estación (aquí sí se espera a tener buena señal).
function fmOpsGpsPreciso(){
  return new Promise(function(resolve){
    if(!navigator.geolocation){resolve({error:'Este teléfono no tiene GPS disponible.'});return;}
    navigator.geolocation.getCurrentPosition(
      function(p){resolve({lat:p.coords.latitude,lng:p.coords.longitude,precision:Math.round(p.coords.accuracy||9999)});},
      function(err){resolve({error:err&&err.code===1?'Activa el permiso de ubicación para la app y vuelve a intentar.':'No se pudo leer el GPS. Sal a cielo abierto y vuelve a intentar.'});},
      {enableHighAccuracy:true,timeout:20000,maximumAge:0}
    );
  });
}
const OPS_GPS_PRECISION_MAX=100; // metros
window.fmOpsEstGuardarUbic=async function(id,btn){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f||!f.estacionCatalogoId)return;
  const nom=opsSvTitulo(f);
  if(!confirm('¿Estás DENTRO de la estación '+nom+' en este momento?\n\nSe guardará tu ubicación actual como la ubicación oficial de la estación para todos los servicios. Hazlo solo si estás ahí.'))return;
  const txt=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='Leyendo GPS…';}
  const fin=function(m,tipo){if(btn){btn.disabled=false;btn.textContent=txt;}if(m)toast(m,tipo||'err');};
  const g=await fmOpsGpsPreciso();
  if(g.error){fin(g.error);return;}
  if(g.precision>OPS_GPS_PRECISION_MAX){fin('Señal de GPS imprecisa (±'+g.precision+' m). Espera unos segundos a cielo abierto y vuelve a intentar.');return;}
  try{
    const ahora=new Date().toISOString(), quien=opsSvMiNombre();
    const sb=await fmvSb();
    const r=await sb.from('estaciones_servicio').update({lat:g.lat,lng:g.lng,ubicacion_verificada:true,ubicacion_fuente:'tecnico_en_sitio',ubicacion_por:quien,ubicacion_en:ahora,ubicacion_precision_m:g.precision,actualizado_en:ahora}).eq('id',String(f.estacionCatalogoId));
    if(r.error)throw r.error;
    // El folio también se queda con la ubicación confirmada (lo usa el portal)
    await opsDb().collection(OPS_COL_FOLIOS).doc(id).update({estacionLat:g.lat,estacionLng:g.lng,estacionUbicacionVerificada:true});
    await opsSvComentario(id,'Ubicación de la estación confirmada en sitio por '+quien+' ('+g.lat.toFixed(6)+', '+g.lng.toFixed(6)+', ±'+g.precision+' m).','ubicacion');
    await opsSvAvisarAdmins('ops_ubicacion_estacion',quien+' confirmó en sitio la ubicación de '+nom+'.',id);
    const c=_opsEstCat.get(String(f.estacionCatalogoId))||{};
    _opsEstCat.set(String(f.estacionCatalogoId),Object.assign({},c,{lat:g.lat,lng:g.lng,ubicacion_verificada:true}));
    fin('Ubicación guardada. Gracias, ya sale bien en el mapa para todos.','ok');
    if(vistaAct==='tareas')renderTareas();
    if(document.getElementById('fm-ops-det'))fmOpsServDetalle(id);
  }catch(e){
    console.error('[OPS ubicación estación]',e);
    fin(/ubicacion_/.test(e&&e.message||'')?'Falta activar esta función en la base de datos. Avisa a Sistemas.':'No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
  }
};
// ¿Me lo quitaron? (21-oct-2026) Operaciones guarda en tecnicosAnteriores a quién se le pasó el
// servicio a otro técnico; a esa persona ya no le sale como pendiente, solo como tarjeta gris.
function opsSvMeLoQuitaron(f,correo){
  if((f.tecnicosAsignadosIds||[]).indexOf(_opsServTecId)>=0)return false;
  return (f.tecnicosAnteriores||[]).some(function(a){return a&&((_opsServTecId&&a.id===_opsServTecId)||(correo&&String(a.correo||'').toLowerCase()===correo));});
}
function opsSvEsMio(f,correo){
  if(f.fechaSolucion||f.cancelado===true)return false;
  if(opsSvMeLoQuitaron(f,correo))return false;
  if(_opsServTecId&&((f.tecnicosAsignadosIds||[]).indexOf(_opsServTecId)>=0||f.tecnicoResponsableId===_opsServTecId))return true;
  return !!correo&&String(f.tecnicoResponsableCorreo||'').toLowerCase().trim()===correo;
}

async function fmOpsServCargar(){
  const correo=opsSvMiCorreo();
  if(!correo||!window.tcOpsCompat)return;
  if(!window.__fmColaArrancada){window.__fmColaArrancada=true;fmColaRefrescarUI().then(function(){if(_fmColaN)fmColaProcesar(false);});}
  if(!_opsServTecId){
    try{const t=await herrResolverIdInterno(correo,opsSvMiNombre());_opsServTecId=t?t.id:null;}catch(e){}
  }
  if(!_unsubOpsServ){
    _unsubOpsServ=opsDb().collection(OPS_COL_FOLIOS).onSnapshot(function(snap){
      const todos=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());});
      _opsFoliosMapa=new Map(todos.map(function(f){return [f.id,f];}));
      misOpsServ=todos
        .filter(function(f){return opsSvEsMio(f,correo)&&!_fmColaIds.has(f.id)&&!(f.pendienteReasignar&&!f.fechaSolucion);})
        .sort(function(a,b){return String(a.fechaProgramada||'').localeCompare(String(b.fechaProgramada||''));});
      const hace7=new Date(Date.now()-7*86400000).toISOString();
      misOpsMovidos=todos.filter(function(f){
        if(f.cancelado===true||!opsSvMeLoQuitaron(f,correo))return false;
        const mio=(f.tecnicosAnteriores||[]).filter(function(a){return a&&((_opsServTecId&&a.id===_opsServTecId)||String(a.correo||'').toLowerCase()===correo);}).pop()||{};
        f._movido=mio; return String(mio.hasta||'')>=hace7;
      }).sort(function(a,b){return String(b._movido.hasta||'').localeCompare(String(a._movido.hasta||''));});
      actualizarBadges();
      fmOpsComsRefrescar();
      if(vistaAct==='tareas')renderTareas();
      else if(OPS_CANDADO_ACTIVO&&OPS_CANDADO_VISTAS_LIBRES.indexOf(vistaAct)<0&&fmOpsPendientesCierre().length)fmVista(vistaAct);
      fmOpsEstRefrescar(false);
      fmVigilarVence1h();
    },function(err){console.warn('[OPS servicios]',err);});
  }
  if(!_unsubOpsAvisos){
    _unsubOpsAvisos=opsDb().collection(OPS_COL_NOTIF).where('para','==',correo).where('leida','==',false).onSnapshot(function(snap){
      snap.docs.map(function(d){return Object.assign({id:d.id},d.data());})
        .filter(function(n){return n.tipo==='ops_servicio_asignado'&&!_opsAvisosVistos.has(n.id);})
        .sort(function(a,b){return String(a.fecha||'').localeCompare(String(b.fecha||''));})
        .forEach(function(n){_opsAvisosVistos.add(n.id);fmOpsAvisoEncolar(n);});
    },function(err){console.warn('[OPS avisos]',err);});
  }
}

// ── Alarma tipo sísmica (Web Audio, sin archivos) ──
let _opsAC=null, _opsAlarmaStop=null;
function opsSvAudio(){
  try{
    if(!_opsAC){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;_opsAC=new A();}
    if(_opsAC.state==='suspended')_opsAC.resume();
    return _opsAC;
  }catch(e){return null;}
}
// Los navegadores solo dejan sonar audio después de un toque: se "desbloquea" al primero.
document.addEventListener('touchstart',function(){opsSvAudio();},{once:true,passive:true});
document.addEventListener('click',function(){opsSvAudio();},{once:true});
// ── Tipo de aviso por usuario (20-oct-2026, Glen) ──
// Por defecto la app usa los sonidos nuevos del portal (notificaciones.js: tarjeta urgente,
// 3 notas que se repiten si nadie la atiende). La alarma sísmica de 10 s solo suena para
// los usuarios a quienes un administrador se la activó desde el portal
// (Operaciones → Técnicos → Alerta sísmica). Se guarda en Supabase: ops_alertas_usuario.
let _fmSismica=null, _fmSismicaLeidaEn=0;
async function fmOpsSismicaActiva(){
  if(_fmSismica!==null&&Date.now()-_fmSismicaLeidaEn<5*60000)return _fmSismica;
  try{
    const sb=await fmvSb();
    const r=await sb.from('ops_alertas_usuario').select('alerta_sismica').eq('correo',opsSvMiCorreo()).maybeSingle();
    _fmSismica=!!(r&&r.data&&r.data.alerta_sismica);
  }catch(e){if(_fmSismica===null)_fmSismica=false;}
  _fmSismicaLeidaEn=Date.now();
  return _fmSismica;
}
// aviso={titulo,texto} — decide entre alerta sísmica (si está activada) o el sonido nuevo del portal
async function fmOpsAvisoSonoro(aviso){
  // 5-nov-2026: se quitó la alerta sísmica; todos usan el sonido normal del portal.
  try{
    if(window.tcNotif&&typeof window.tcNotif.agregar==='function'){
      window.tcNotif.agregar({titulo:aviso.titulo,texto:aviso.texto||'',nivel:'urgente',modulo:aviso.modulo||'Mis servicios',grupo:'ops_app',ir:aviso.ir||{tipo:'fn',fn:'fmVista',args:['tareas']}});
      try{if(navigator.vibrate)navigator.vibrate([250,120,250]);}catch(e){}
      return;
    }
  }catch(e){console.warn('[OPS aviso]',e);}
  fmOpsTonoSuave();
}
// Respaldo si notificaciones.js no cargó: 3 notas suaves (como la tarjeta urgente)
function fmOpsTonoSuave(){
  const ac=opsSvAudio(); if(!ac)return;
  try{
    const t0=ac.currentTime+0.03;
    [659.25,880,1046.5].forEach(function(fr,i){
      const o=ac.createOscillator(),g=ac.createGain(),t=t0+i*0.16;
      o.type='sine';o.frequency.value=fr;o.connect(g);g.connect(ac.destination);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.12,t+0.02);g.gain.exponentialRampToValueAtTime(0.0008,t+0.6);
      o.start(t);o.stop(t+0.65);
    });
    if(navigator.vibrate)navigator.vibrate([250,120,250]);
  }catch(e){}
}
function fmOpsAlarma(seg){
  fmOpsAlarmaParar();
  seg=seg||10;
  const ac=opsSvAudio(), nodos=[];
  if(ac){
    try{
      const g=ac.createGain(); g.connect(ac.destination);
      const o=ac.createOscillator(); o.type='square'; o.connect(g);
      const t0=ac.currentTime+0.05;
      for(let t=0;t<seg;t+=1){ // ciclo de 1 s: tono alto 0.5 s / tono bajo 0.5 s
        o.frequency.setValueAtTime(1050,t0+t); o.frequency.setValueAtTime(780,t0+t+0.5);
      }
      g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(0.35,t0+0.05);
      g.gain.setValueAtTime(0.35,t0+seg-0.1); g.gain.exponentialRampToValueAtTime(0.0001,t0+seg);
      o.start(t0); o.stop(t0+seg+0.05); nodos.push(o,g);
    }catch(e){console.warn('[OPS alarma]',e);}
  }
  try{if(navigator.vibrate){const p=[];for(let i=0;i<seg;i++)p.push(600,400);navigator.vibrate(p);}}catch(e){}
  _opsAlarmaStop=function(){
    nodos.forEach(function(n){try{if(n.stop)n.stop();}catch(e){}try{n.disconnect();}catch(e){}});
    try{if(navigator.vibrate)navigator.vibrate(0);}catch(e){}
    _opsAlarmaStop=null;
  };
}
function fmOpsAlarmaParar(){if(_opsAlarmaStop)_opsAlarmaStop();}

// ── Ventana de "Nuevo servicio asignado" (una a la vez) ──
const _opsAvisosCola=[]; let _opsAvisoAbierto=false;
function fmOpsAvisoEncolar(n){_opsAvisosCola.push(n);if(!_opsAvisoAbierto)fmOpsAvisoSiguiente();}
function fmOpsAvisoSiguiente(){
  // 5-nov-2026: antes de mostrar "Nuevo servicio asignado" se revisa que el servicio siga siendo
  // del técnico. Si ya se pasó a otro técnico, se cerró o se canceló, el aviso se marca como leído
  // sin mostrarse (antes le seguía saliendo al técnico anterior cada vez que abría la app).
  if(_opsAvisosCola.length&&!_opsFoliosMapa){_opsAvisoAbierto=true;setTimeout(fmOpsAvisoSiguiente,1500);return;}
  let n=_opsAvisosCola.shift();
  while(n&&n.folioId&&_opsFoliosMapa&&_opsFoliosMapa.has(n.folioId)&&!opsSvEsMio(_opsFoliosMapa.get(n.folioId),opsSvMiCorreo())){
    try{opsDb().collection(OPS_COL_NOTIF).doc(n.id).update({leida:true,leidaEn:new Date().toISOString(),acuseTecnico:'Automático: el servicio ya no es de este técnico'});}catch(e){}
    n=_opsAvisosCola.shift();
  }
  if(!n){_opsAvisoAbierto=false;return;}
  _opsAvisoAbierto=true;
  const fila=function(k,v){return v?'<div style="display:flex;gap:10px;padding:6px 0;border-bottom:1px solid #F1F5F9;font-size:13px"><div style="width:78px;color:#64748B;flex-shrink:0">'+k+'</div><div style="color:#0A1628;font-weight:700">'+opsSvEsc(v)+'</div></div>':'';};
  const ov=document.createElement('div'); ov.id='fm-ops-aviso';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.8);z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px';
  ov.innerHTML=
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:400px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35)">'+
      '<div style="background:#B91C1C;color:#fff;padding:16px 18px;display:flex;align-items:center;gap:10px">'+
        '<span style="display:inline-flex;width:26px;height:26px">'+IC.bell+'</span>'+
        '<div><div style="font-size:16px;font-weight:900;letter-spacing:.3px">NUEVO SERVICIO ASIGNADO</div><div style="font-size:11.5px;opacity:.85">Operaciones · '+opsSvEsc(n.creadoPor||'')+'</div></div>'+
      '</div>'+
      '<div style="padding:14px 18px 6px">'+
        fila('Servicio',n.tipoServicio)+fila('Estación',n.estacion)+fila('Dirección',n.estacionDireccion)+fila('Fecha',opsSvFecha(n.fechaProgramada))+
      '</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:14px 18px 18px">'+
        '<button onclick="fmOpsAvisoEnterado(\''+n.id+'\',false)" style="padding:13px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:13px;font-weight:800;color:#334155;cursor:pointer">Enterado</button>'+
        '<button onclick="fmOpsAvisoEnterado(\''+n.id+'\',true)" style="padding:13px;border-radius:10px;border:none;background:#1D2E73;font-family:inherit;font-size:13px;font-weight:800;color:#fff;cursor:pointer">Ver mis servicios</button>'+
      '</div>'+
    '</div>';
  document.body.appendChild(ov);
  fmOpsAvisoSonoro({titulo:'Nuevo servicio asignado',texto:[n.tipoServicio,n.estacion].filter(Boolean).join(' · ')});
}
window.fmOpsAvisoEnterado=async function(id,ver){
  fmOpsAlarmaParar();
  const ov=document.getElementById('fm-ops-aviso'); if(ov)ov.remove();
  try{await opsDb().collection(OPS_COL_NOTIF).doc(id).update({leida:true,leidaEn:new Date().toISOString(),acuseTecnico:opsSvMiNombre()});}
  catch(e){console.warn('[OPS aviso] no se pudo marcar como leído',e);}
  if(ver)fmVista('tareas');
  fmOpsAvisoSiguiente();
};

// ── Tarjetas en la vista Tareas ──
// Tarjetas grises: servicios que Operaciones pasó a otro técnico (solo informativas, 7 días).
function fmOpsMovidosHTML(){
  return ''; // 5-nov-2026: ya no se muestra la tarjeta gris «Reprogramado» al técnico anterior.
  if(!misOpsMovidos.length)return '';
  return misOpsMovidos.map(function(f){
    const m=f._movido||{};
    return '<div style="border:1.5px dashed #CBD5E1;border-radius:12px;padding:11px 13px;margin-bottom:10px;background:#F1F5F9;color:#64748B">'+
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px"><span style="font-size:10px;font-weight:900;color:#fff;background:#94A3B8;padding:2px 8px;border-radius:8px">REPROGRAMACIÓN</span><span style="font-size:10.5px;font-weight:700">'+opsSvEsc(opsSvFecha(m.hasta))+'</span></div>'+
      '<div style="font-size:13px;font-weight:800;color:#475569;text-decoration:line-through">'+opsSvEsc(f.estacion||'')+'</div>'+
      '<div style="font-size:11.5px;margin-top:2px">Ya no te toca. Se pasó a <b>'+opsSvEsc(m.pasadoA||(f.tecnicosAsignadosNombres||[]).join(', ')||'otro técnico')+'</b>'+(f.fechaProgramada?' · '+opsSvEsc(opsSvFecha(f.fechaProgramada)):'')+'</div>'+
      (m.motivo?'<div style="font-size:11px;margin-top:2px">Motivo: '+opsSvEsc(m.motivo)+'</div>':'')+
    '</div>';}).join('');
}
// Fecha del servicio en grande (21-oct-2026): lo primero que debe ver el técnico.
function fmOpsFechaGrandeHTML(f,dia,diaFin,esHoy,atrasado){
  if(!dia)return '<div style="background:#FEF3C7;color:#92400E;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:13px;font-weight:900">SIN FECHA PROGRAMADA</div>';
  const d=new Date(dia+'T12:00:00');
  const dSem=d.toLocaleDateString('es-MX',{weekday:'long'}), dNum=d.getDate(), mes=d.toLocaleDateString('es-MX',{month:'long'});
  const hora=String(f.fechaProgramada||'').includes('T')?String(f.fechaProgramada).slice(11,16):'';
  const bg=atrasado?'#B91C1C':esHoy?'#D97706':'#1D2E73';
  return '<div style="display:flex;align-items:center;gap:12px;background:'+bg+';color:#fff;border-radius:12px;padding:9px 12px;margin-bottom:9px">'+
    '<div style="text-align:center;min-width:46px"><div style="font-size:28px;font-weight:900;line-height:1">'+dNum+'</div><div style="font-size:10px;font-weight:800;text-transform:uppercase">'+opsSvEsc(mes.slice(0,3))+'</div></div>'+
    '<div style="flex:1"><div style="font-size:15px;font-weight:900;text-transform:capitalize">'+(esHoy?'HOY · ':atrasado?'ATRASADO · ':'')+opsSvEsc(dSem)+' '+dNum+' de '+opsSvEsc(mes)+'</div>'+
    '<div style="font-size:12.5px;font-weight:700;opacity:.95">'+(hora?'a las '+opsSvEsc(hora):'Sin hora')+(diaFin!==dia?' · hasta el '+opsSvEsc(diaFin.split('-').reverse().join('/')):'')+(f.tiempoEjecucionHrs?' · '+f.tiempoEjecucionHrs+' h de trabajo':'')+'</div></div></div>';
}
// ── Comentarios de Operaciones en la tarjeta (2-nov-2026) ──
// Antes solo se veían dentro de "Ver todo"; ahora salen los últimos en la tarjeta, al momento.
const _fmComs={}, _fmComsEn={};
let _fmComsCorriendo=false;
async function fmOpsComsRefrescar(forzar){
  if(_fmComsCorriendo)return; _fmComsCorriendo=true;
  try{
    const ahora=Date.now(); let cambio=false;
    for(const f of misOpsServ.slice(0,40)){
      if(!forzar&&_fmComsEn[f.id]&&ahora-_fmComsEn[f.id]<60000)continue;
      try{
        const sn=await opsDb().collection(OPS_COL_FOLIOS).doc(f.id).collection('comentarios').get();
        const lista=sn.docs.map(function(d){return d.data();}).filter(function(c){return c&&c.texto;})
          .sort(function(a,b){return String(a.createdAt||'').localeCompare(String(b.createdAt||''));});
        if(JSON.stringify(lista)!==JSON.stringify(_fmComs[f.id]||[]))cambio=true;
        _fmComs[f.id]=lista; _fmComsEn[f.id]=ahora;
      }catch(e){}
    }
    if(cambio&&vistaAct==='tareas')renderTareas();
  }finally{_fmComsCorriendo=false;}
}
function fmOpsComsHTML(f){
  const cs=(_fmComs[f.id]||[]).filter(function(c){return !/^\[(Inicio|Finalizado|Pausa|Reanud|Tarea hecha|Llegada|Finalizado por cuadrilla)/i.test(c.texto);});
  if(!cs.length)return '';
  const ult=cs.slice(-2);
  return '<div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:7px 10px;margin-bottom:8px">'+
    '<div style="font-size:10px;font-weight:900;color:#1D4ED8;letter-spacing:.4px;margin-bottom:3px">COMENTARIOS ('+cs.length+')</div>'+
    ult.map(function(c){return '<div style="font-size:11.5px;color:#1E293B;margin-top:3px"><b>'+opsSvEsc(c.autor||'Operaciones')+':</b> '+opsSvEsc(c.texto)+'</div>';}).join('')+
    (cs.length>2?'<div style="font-size:10.5px;color:#64748B;margin-top:3px">Los demás en "Ver todo".</div>':'')+'</div>';
}
setInterval(function(){ if(document.visibilityState==='visible'&&misOpsServ.length)fmOpsComsRefrescar(); },90000);

function fmOpsServHTML(){
  if(!misOpsServ.length)return fmOpsMovidosHTML();
  const hoy=new Date(); hoy.setMinutes(hoy.getMinutes()-hoy.getTimezoneOffset());
  const hoyISO=hoy.toISOString().slice(0,10);
  const pc=fmOpsPendientesCierre();
  return (pc.length?'<div style="background:#FEF2F2;border:1.5px solid #FCA5A5;border-radius:12px;padding:11px 13px;margin-bottom:12px;font-size:12.5px;color:#7F1D1D"><b style="color:#B91C1C">'+pc.length+' servicio(s) sin cerrar de días anteriores.</b> La app queda bloqueada hasta que termines cada visita con sus evidencias. Búscalos abajo marcados como <b>Atrasado</b>.</div>':'')+
    fmMiRutaHTML()+fmOpsMiDiaHTML(hoyISO)+'<div class="fm-sec-hd"><div><div class="fm-sec-t">Servicios de Operaciones</div><div class="fm-sec-s">'+misOpsServ.length+' pendiente(s) · '+misOpsServ.filter(function(f){return f.iniciadoEn;}).length+' en proceso</div></div></div>'+
    misOpsServ.map(function(f){
      const enProc=!!f.iniciadoEn;
      const dia=String(f.fechaProgramada||'').slice(0,10);
      // Servicios de varios días (oct-2026): cuenta como "Hoy" mientras dure y solo se atrasa después del último día.
      let diaFin=dia;
      if(f.fechaFinProgramada&&f.fechaFinProgramada>dia)diaFin=f.fechaFinProgramada;
      else if(dia&&f.duracionUnidad==='dias'&&Number(f.duracionValor)>1){const dd=new Date(dia+'T12:00:00');dd.setDate(dd.getDate()+Math.ceil(Number(f.duracionValor))-1);diaFin=dd.getFullYear()+'-'+String(dd.getMonth()+1).padStart(2,'0')+'-'+String(dd.getDate()).padStart(2,'0');}
      const esHoy=!!dia&&dia<=hoyISO&&hoyISO<=diaFin, atrasado=dia&&diaFin<hoyISO&&!enProc;
      const borde=enProc?'#BFDBFE':atrasado?'#FCA5A5':esHoy?'#FDE68A':'#E2E8F0';
      const mapa=opsSvMapaUrl(f);
      const tel=f.contactoWhatsapp||f.contactoTelefono||'';
      return '<div style="border:1.5px solid '+borde+';border-radius:12px;padding:13px;margin-bottom:10px;background:#fff">'+fmOpsFechaGrandeHTML(f,dia,diaFin,esHoy,atrasado)+
        '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px">'+
          '<span style="display:inline-flex;gap:5px;flex-wrap:wrap">'+(fmOpsEsPoliza(f)?'<span style="font-size:10px;font-weight:900;color:#fff;background:#7C3AED;padding:2px 8px;border-radius:8px">PÓLIZA</span>':'<span style="font-size:10px;font-weight:900;color:#fff;background:#1D2E73;padding:2px 8px;border-radius:8px">SERVICIO TÉCNICO</span>')+'<span style="font-size:10px;font-weight:800;color:#1D2E73;background:#EEF2FF;padding:2px 8px;border-radius:8px">'+opsSvEsc(opsSvTipo(f))+'</span></span>'+
          '<span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:8px;'+(enProc?'background:#DBEAFE;color:#1E40AF':atrasado?'background:#FEE2E2;color:#B91C1C':esHoy?'background:#FEF3C7;color:#92400E':'background:#F1F5F9;color:#475569')+'">'+(enProc?'En proceso':atrasado?'Atrasado':esHoy?'Hoy':'Programado')+'</span>'+
        '</div>'+
        (function(){const ni=opsSvNombreInfo(f);return '<div style="font-size:14px;font-weight:800;color:#0A1628;line-height:1.3;margin-bottom:2px">'+opsSvEsc(ni.titulo)+(ni.sinNombre?' <span style="font-size:10px;font-weight:800;color:#92400E;background:#FEF3C7;border-radius:6px;padding:1px 6px;vertical-align:middle">Sin nombre comercial</span>':'')+'</div>'+
          ((ni.e.razonSocial||ni.e.permiso)&&ni.e.razonSocial!==ni.titulo?'<div style="font-size:11px;color:#64748B;margin-bottom:4px">'+opsSvEsc([ni.e.razonSocial,ni.e.permiso].filter(Boolean).join(' · '))+'</div>':'');})()+
        ((f.evidenciasCliente||[]).length?'<div style="margin-bottom:6px">'+(f.evidenciasCliente||[]).map(function(x,i){return '<button onclick="fmVerEvidCliente(\''+f.id+'\','+i+')" style="margin:0 6px 4px 0;padding:6px 10px;border-radius:8px;border:1.5px solid #BFDBFE;background:#EFF6FF;font-family:inherit;font-size:11.5px;font-weight:800;color:#1D4ED8">'+(x.tipo==='video'?'▶ Video del cliente':(x.tipo==='documento'?'Documento: '+String(x.nombre||('archivo '+(i+1))).slice(0,28):'Foto del cliente '+(i+1)))+'</button>';}).join('')+'</div>':'')+
        (f.tareaFolio||f.folioClienteId?'<div style="font-size:12px;color:#334155;margin-bottom:6px">'+(f.folioClienteId?'<b>Folio '+opsSvEsc(f.folioClienteId)+'</b>':'')+(f.tareaFolio?(f.folioClienteId?' · ':'')+opsSvEsc(f.tareaFolio):'')+(f.prioridad?' · '+opsSvEsc(f.prioridad):'')+'</div>':'')+
        (f.estacionDireccion?'<div style="font-size:11.5px;color:#64748B;margin-bottom:6px">'+opsSvEsc(f.estacionDireccion)+'</div>':'')+
        ((f.tecnicosAsignadosNombres||[]).length>1?'<div style="font-size:11px;color:#64748B;margin-bottom:6px">Equipo: '+opsSvEsc(f.tecnicosAsignadosNombres.join(', '))+'</div>':'')+
        (f.contactoNombre?'<div style="font-size:11.5px;color:#334155;margin-bottom:6px">Contacto: <b>'+opsSvEsc(f.contactoNombre)+'</b>'+(tel?' · <a href="tel:'+opsSvEsc(tel)+'" style="color:#1D4ED8;font-weight:700">'+opsSvEsc(tel)+'</a>':'')+'</div>':'')+
        fmOpsComsHTML(f)+
        (f.comentarios?'<div style="background:#F8FAFD;border:1px solid #E8EDF5;border-radius:8px;padding:7px 10px;font-size:11.5px;color:#334155;margin-bottom:8px">'+opsSvEsc(f.comentarios)+'</div>':'')+
        (f.ultimoNoFinalizado?'<div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;padding:7px 10px;font-size:11.5px;color:#92400E;margin-bottom:8px"><b>Visita anterior sin finalizar</b> ('+opsSvEsc(f.ultimoNoFinalizado.por||'')+'): '+opsSvEsc(f.ultimoNoFinalizado.motivo||'')+(f.ultimoNoFinalizado.detalle?' · '+opsSvEsc(f.ultimoNoFinalizado.detalle):'')+'</div>':'')+
        (enProc?'<div style="font-size:11px;color:#1E40AF;font-weight:700;margin-bottom:8px">Iniciado: '+opsSvEsc(opsSvFecha(f.iniciadoEn))+'</div>':'')+
        (f.pausaActiva?'<div style="background:#FFF7ED;border:1.5px solid #FDBA74;border-radius:8px;padding:8px 10px;margin-bottom:8px;font-size:12px;color:#9A3412"><b>En pausa</b> desde '+opsSvEsc(opsSvHora(f.pausaActiva.desde))+' · '+opsSvEsc(f.pausaActiva.motivo||'')+(f.pausaActiva.minutosEstimados?' · ~'+f.pausaActiva.minutosEstimados+' min':'')+
          '<button onclick="fmOpsServReanudar(\''+f.id+'\',this)" style="display:block;width:100%;margin-top:7px;padding:9px;background:#EA580C;border:none;border-radius:8px;font-family:inherit;font-size:12px;font-weight:800;color:#fff;cursor:pointer">Reanudar servicio</button></div>'
          :'<button onclick="fmOpsServPausa(\''+f.id+'\')" style="width:100%;padding:9px;margin-bottom:7px;background:#FFF7ED;border:1.5px solid #FDBA74;border-radius:8px;font-family:inherit;font-size:12px;font-weight:800;color:#9A3412;cursor:pointer">Tiempo muerto / pausa (avisa a Operaciones)</button>')+
        (fmOpsEsPoliza(f)?'<button onclick="fmOpsAbrirPolizas(\''+f.id+'\')" style="width:100%;padding:12px;margin-bottom:7px;background:#7C3AED;border:none;border-radius:8px;font-family:inherit;font-size:12.5px;font-weight:900;color:#fff;cursor:pointer">Llenar la póliza en la app de Pólizas</button>'+(f.polizaAbiertaEn?'<div style="font-size:10.5px;color:#6D28D9;margin:-3px 0 7px;text-align:center">Abriste la app de Pólizas el '+opsSvEsc(opsSvFecha(f.polizaAbiertaEn))+'. Al terminar allá, regresa y toca «Cerrar servicio».</div>':''):'')+
        '<button onclick="fmOpsServDetalle(\''+f.id+'\')" style="width:100%;padding:10px;margin-bottom:7px;background:#1D2E73;border:none;border-radius:8px;font-family:inherit;font-size:12px;font-weight:800;color:#fff;cursor:pointer">Ver todo: herramienta, material y datos</button>'+
        '<div style="display:grid;grid-template-columns:'+(mapa?'1fr 1fr 1fr':'1fr 1fr')+';gap:7px">'+
          (f.esTareaExtra
            ?'<button onclick="fmOpsServTerminar(\''+f.id+'\')" style="padding:9px;background:#15803D;border:none;border-radius:8px;font-family:inherit;font-size:11px;font-weight:800;color:#fff;cursor:pointer">Listo, ya lo hice</button>'
          :enProc
            ?'<button onclick="fmOpsServTerminar(\''+f.id+'\')" style="padding:9px;background:#1E40AF;border:none;border-radius:8px;font-family:inherit;font-size:11px;font-weight:800;color:#fff;cursor:pointer">Cerrar servicio</button>'
            :(atrasado?'<button onclick="fmOpsServTerminar(\''+f.id+'\')" style="padding:9px;background:#B91C1C;border:none;border-radius:8px;font-family:inherit;font-size:11px;font-weight:800;color:#fff;cursor:pointer">Cerrar servicio</button>'
              :'<button onclick="fmOpsServIniciar(\''+f.id+'\',this)" style="padding:9px;background:#15803D;border:none;border-radius:8px;font-family:inherit;font-size:11px;font-weight:800;color:#fff;cursor:pointer">Iniciar servicio</button>'))+
          '<button onclick="fmOpsServComentar(\''+f.id+'\')" style="padding:9px;background:#fff;border:1.5px solid #CBD5E1;border-radius:8px;font-family:inherit;font-size:11px;font-weight:800;color:#334155;cursor:pointer">Comentar</button>'+
          (mapa?'<a href="'+mapa+'" target="_blank" rel="noopener" style="padding:9px;background:#EEF2FF;border:1.5px solid #C7D2FE;border-radius:8px;font-size:11px;font-weight:800;color:#1D2E73;text-align:center;text-decoration:none">Mapa</a>':'')+
        '</div>'+
      '</div>';
    }).join('')+fmOpsMovidosHTML()+'<div style="height:10px"></div>';
}

// ═══ Mi día y tiempos muertos (Etapa D, oct-2026) ═══
function opsSvHora(iso){ if(!iso)return ''; const d=new Date(iso); return isNaN(d)?'':d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'}); }
function opsSvDiaFin(f){
  const dia=String(f.fechaProgramada||'').slice(0,10);
  if(f.fechaFinProgramada&&f.fechaFinProgramada>dia)return f.fechaFinProgramada;
  if(dia&&f.duracionUnidad==='dias'&&Number(f.duracionValor)>1){const dd=new Date(dia+'T12:00:00');dd.setDate(dd.getDate()+Math.ceil(Number(f.duracionValor))-1);return dd.getFullYear()+'-'+String(dd.getMonth()+1).padStart(2,'0')+'-'+String(dd.getDate()).padStart(2,'0');}
  return dia;
}
// Lo primero que ve el técnico: qué tiene hoy y mañana, a qué hora, dónde y con quién.
// ── Mi ruta de folios (17-oct-2026, bloque 3) ──
// Mismo criterio que la "Ruta del día" del portal: primero el que vence antes; si hay otro más
// cerca que se puede atender sin que el urgente se pase de su hora, se toma de pasada.
const FM_RUTA_VEL_KMH=40, FM_RUTA_FACTOR=1.35, FM_RUTA_DUR_MIN=90;
const FM_PLAZA_CENTRO={'Chihuahua':[28.6353,-106.0889],'Juárez':[31.6904,-106.4245],'Parral':[26.9318,-105.6664],'Monterrey':[25.6866,-100.3161]};
function fmEsFolioCliente(f){return !!f&&!f.conceptoGeneral&&f.tipoAlta!=='programacion'&&f.tipoFolio!=='inspeccion'&&!!(f.folioClienteId||f.vencimiento||f.prioridad);}
function fmRutaKm(a,b){const R=6371,r=function(x){return x*Math.PI/180;};const dLa=r(b.lat-a.lat),dLo=r(b.lng-a.lng);const h=Math.pow(Math.sin(dLa/2),2)+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.pow(Math.sin(dLo/2),2);return 2*R*Math.asin(Math.sqrt(h));}
function fmRutaViaje(a,b){if(!a||!b||a.lat==null||b.lat==null)return 20;return Math.round(fmRutaKm(a,b)*FM_RUTA_FACTOR/FM_RUTA_VEL_KMH*60)+5;}
function fmRutaOrdenar(items,inicio,ahoraMs){
  const pend=items.slice(),out=[];let pos=inicio,t=ahoraMs;
  const V=function(x){return x.venceMs==null?Infinity:x.venceMs;};
  while(pend.length){
    pend.sort(function(a,b){return V(a)-V(b);});
    const e=pend[0];let el=e;const dE=fmRutaViaje(pos,e);
    const cerca=pend.slice(1).map(function(c){return {c:c,d:fmRutaViaje(pos,c)};}).filter(function(x){return x.d<dE;}).sort(function(x,y){return x.d-y.d;});
    for(const x of cerca){const finC=t+(x.d+x.c.durMin)*60000;const finE=finC+(fmRutaViaje(x.c,e)+e.durMin)*60000;if(finE<=V(e)&&finC<=V(x.c)){el=x.c;break;}}
    const d=fmRutaViaje(pos,el),lleg=t+d*60000,fin=lleg+el.durMin*60000;
    out.push(Object.assign({},el,{viajeMin:d,llegadaMs:lleg,finMs:fin,aTiempo:el.venceMs==null||fin<=el.venceMs}));
    t=fin;if(el.lat!=null)pos=el;pend.splice(pend.indexOf(el),1);
  }
  return out;
}
function fmVenceMs(f){const v=f.vencimiento||f.fechaAtencion;if(!v)return null;const d=new Date(String(v).length===10?v+'T23:59:00':v);return isNaN(d)?null:d.getTime();}
function fmMiRuta(){
  const folios=misOpsServ.filter(function(f){return fmEsFolioCliente(f)&&!f.fechaSolucion&&f.cancelado!==true;});
  if(!folios.length)return [];
  const items=folios.map(function(f){
    const e=opsSvEst(f);
    const dur=f.duracionValor?Math.max(15,Math.round(Number(f.duracionValor)*({min:1,h:60,dias:480}[f.duracionUnidad]||60))):(f.tiempoEjecucionHrs?Math.round(Number(f.tiempoEjecucionHrs)*60):FM_RUTA_DUR_MIN);
    return {f:f,nombre:opsSvTitulo(f),lat:e.verificada?e.lat:null,lng:e.verificada?e.lng:null,dir:e.direccion,venceMs:fmVenceMs(f),durMin:dur};
  });
  const c0=FM_PLAZA_CENTRO[folios[0].plaza]||FM_PLAZA_CENTRO.Chihuahua;
  return fmRutaOrdenar(items,{lat:c0[0],lng:c0[1]},Date.now());
}
function fmMiRutaHTML(){
  const r=fmMiRuta(); if(!r.length)return '';
  const hora=function(ms){return new Date(ms).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'});};
  const pts=r.slice(0,10).map(function(x){return x.lat!=null?x.lat+','+x.lng:('gasolinera '+opsSvDirLimpia(x.dir||x.nombre));});
  const url=pts.length?'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination='+encodeURIComponent(pts[pts.length-1])+(pts.length>1?'&waypoints='+encodeURIComponent(pts.slice(0,-1).join('|')):''):'';
  return '<div style="background:#fff;border:1.5px solid #A5F3FC;border-radius:12px;padding:12px 13px;margin-bottom:12px">'+
    '<div style="font-size:13px;font-weight:900;color:#0E7490;margin-bottom:6px">Mi ruta de folios ('+r.length+')</div>'+
    r.map(function(x,i){return '<div style="display:flex;gap:9px;padding:6px 0;border-top:'+(i?'1px solid #F1F5F9':'none')+'">'+
      '<div style="width:22px;height:22px;border-radius:50%;background:'+(x.aTiempo?'#0E7490':'#DC2626')+';color:#fff;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0">'+(i+1)+'</div>'+
      '<div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:800;color:#0A1628">'+opsSvEsc(x.nombre)+(x.f.prioridad?' <span style="font-size:10px;color:#B91C1C;background:#FEE2E2;border-radius:5px;padding:1px 5px">'+opsSvEsc(x.f.prioridad)+'</span>':'')+'</div>'+
      '<div style="font-size:11px;color:#475569">Llegar ~'+hora(x.llegadaMs)+' · '+(x.venceMs?(x.aTiempo?'vence ':'¡no alcanza! vence ')+new Date(x.venceMs).toLocaleString('es-MX',{weekday:'short',hour:'2-digit',minute:'2-digit'}):'sin vencimiento')+'</div></div></div>';}).join('')+
    (url?'<a href="'+url+'" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:8px;padding:10px;border-radius:9px;background:#0E7490;color:#fff;font-weight:800;font-size:12.5px;text-decoration:none">Abrir ruta en Google Maps</a>':'')+
  '</div>';
}
// Alarma local 1 hora antes de que venza cada folio (aunque el portal esté cerrado)
const FM_ALARMA_ANTES_MIN=60;
function fmVigilarVence1h(){
  try{
    const avisados=JSON.parse(localStorage.getItem('fm_vence1h')||'{}'), ahora=Date.now();
    let cambio=false;
    misOpsServ.forEach(function(f){
      if(!fmEsFolioCliente(f)||f.fechaSolucion||f.cancelado===true)return;
      const v=fmVenceMs(f); if(!v)return;
      const falta=(v-ahora)/60000, clave=f.id+'|'+v;
      if(falta>0&&falta<=FM_ALARMA_ANTES_MIN&&!avisados[clave]){
        avisados[clave]=ahora; cambio=true;
        try{fmOpsAvisoSonoro({titulo:'Folio vence en '+Math.round(falta)+' min',texto:(f.folioClienteId||f.folioOS||'')+' · '+opsSvTitulo(f)});}catch(e){}
        if(!window.tcNotif) toast('Folio '+(f.folioClienteId||f.folioOS||'')+' en '+opsSvTitulo(f)+' vence en '+Math.round(falta)+' min','err');
      }
    });
    Object.keys(avisados).forEach(function(k){if(ahora-avisados[k]>2*86400000){delete avisados[k];cambio=true;}});
    if(cambio)localStorage.setItem('fm_vence1h',JSON.stringify(avisados));
  }catch(e){console.warn('[OPS vence 1h]',e);}
}
setInterval(fmVigilarVence1h,60000);

function fmOpsMiDiaHTML(hoyISO){
  const m=new Date(hoyISO+'T12:00:00'); m.setDate(m.getDate()+1);
  const mananaISO=m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0')+'-'+String(m.getDate()).padStart(2,'0');
  const del=function(d){return misOpsServ.filter(function(f){const a=String(f.fechaProgramada||'').slice(0,10);return a&&a<=d&&d<=opsSvDiaFin(f);});};
  const fila=function(f,d){
    const ini=String(f.fechaProgramada||'').slice(0,10), hora=ini===d&&String(f.fechaProgramada||'').length>10?String(f.fechaProgramada).slice(11,16):'08:00';
    const otros=(f.tecnicosAsignadosNombres||[]).filter(function(n){return n&&n!==opsSvMiNombre();});
    return '<div style="display:flex;gap:10px;padding:8px 0;border-top:1px solid #EEF2F7">'+
      '<div style="font-size:13px;font-weight:800;color:#1D2E73;min-width:44px">'+opsSvEsc(hora)+'</div>'+
      '<div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:800;color:#0A1628">'+opsSvEsc(opsSvTitulo(f))+'</div>'+
      '<div style="font-size:11.5px;color:#64748B">'+opsSvEsc(opsSvTipo(f))+(f.tiempoEjecucionHrs?' · '+f.tiempoEjecucionHrs+' h':'')+(otros.length?' · con '+opsSvEsc(otros.join(', ')):'')+(f.vehiculoPlaneado?' · '+opsSvEsc(f.vehiculoPlaneado):'')+'</div></div>'+
      (f.pausaActiva?'<span style="font-size:10px;font-weight:800;color:#9A3412;background:#FFEDD5;border-radius:6px;padding:2px 6px;align-self:center">PAUSA</span>':f.iniciadoEn?'<span style="font-size:10px;font-weight:800;color:#1E40AF;background:#DBEAFE;border-radius:6px;padding:2px 6px;align-self:center">EN PROCESO</span>':'')+
    '</div>';
  };
  const bloque=function(titulo,d){
    const l=del(d).sort(function(a,b){return String(a.fechaProgramada||'').localeCompare(String(b.fechaProgramada||''));});
    return '<div style="margin-top:8px"><div style="font-size:11px;font-weight:800;color:#64748B;text-transform:uppercase;letter-spacing:.4px">'+titulo+' · '+l.length+' servicio(s)</div>'+
      (l.length?l.map(function(f){return fila(f,d);}).join(''):'<div style="font-size:12px;color:#94A3B8;padding:6px 0">Sin servicios.</div>')+'</div>';
  };
  return '<div style="background:#fff;border:1.5px solid #C7D2FE;border-radius:12px;padding:12px 14px;margin-bottom:12px">'+
    '<div style="font-size:15px;font-weight:800;color:#0A1628">Mi día</div>'+
    '<div style="font-size:11.5px;color:#64748B">Revisa tu programación, pasa por tu material a Almacén y sal a tiempo. Abre cada servicio en "Ver todo" para ver herramienta y material.</div>'+
    bloque('Hoy',hoyISO)+bloque('Mañana',mananaISO)+
  '</div>';
}
const OPS_PAUSA_MOTIVOS=['Descarga de pipa','Esperando al encargado / cliente','Falta material o herramienta','Estación ocupada / surtiendo','Clima','Tráfico / traslado','Otro'];
window.fmOpsServPausa=function(id){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f)return;
  window.__fmEv=window.__fmEv||{orden_servicio:[],foto:[],pausa:[]}; window.__fmEv.pausa=[];
  const ov=document.createElement('div'); ov.id='fm-ops-pausa';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML=
    '<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px 22px">'+
      '<div style="font-size:15px;font-weight:800;color:#0A1628;margin-bottom:2px">Tiempo muerto / pausa</div>'+
      '<div style="font-size:11.5px;color:#64748B;margin-bottom:10px">'+opsSvEsc(opsSvTitulo(f))+' · se avisa a Operaciones con la hora exacta.</div>'+
      '<div style="font-size:12px;font-weight:700;color:#334155;margin-bottom:6px">¿Qué pasó?</div>'+
      '<div id="fm-pausa-motivos" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">'+OPS_PAUSA_MOTIVOS.map(function(m){return '<button type="button" onclick="fmOpsPausaMotivo(this)" data-m="'+opsSvEsc(m)+'" style="padding:8px 10px;border-radius:20px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12px;font-weight:700;color:#334155">'+opsSvEsc(m)+'</button>';}).join('')+'</div>'+
      '<div style="font-size:12px;font-weight:700;color:#334155;margin-bottom:6px">¿Cuánto calculas que tarda?</div>'+
      '<div id="fm-pausa-min" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px">'+[15,30,60,120].map(function(n){return '<button type="button" onclick="fmOpsPausaMin(this)" data-n="'+n+'" style="padding:9px 0;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12px;font-weight:800;color:#334155">'+(n<60?n+' min':(n/60)+' h')+'</button>';}).join('')+'</div>'+
      fmEvPickerHTML('pausa','Foto de evidencia <span style="color:#DC2626">*</span>','Lo que está deteniendo el trabajo: la pipa descargando, la estación ocupada, la lluvia…')+
      '<textarea id="fm-pausa-txt" rows="2" placeholder="Detalle (opcional). Ej. El encargado pidió esperar a que termine la descarga." style="width:100%;box-sizing:border-box;border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;font-family:inherit;font-size:14px"></textarea>'+
      '<div id="fm-pausa-msg" style="font-size:12px;color:#B91C1C;min-height:16px;margin:6px 0"></div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
        '<button onclick="document.getElementById(\'fm-ops-pausa\').remove()" style="padding:12px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:13px;font-weight:800;color:#334155">Cancelar</button>'+
        '<button id="fm-pausa-btn" onclick="fmOpsServGuardarPausa(\''+id+'\')" style="padding:12px;border-radius:10px;border:none;background:#EA580C;font-family:inherit;font-size:13px;font-weight:800;color:#fff">Registrar pausa</button>'+
      '</div>'+
    '</div>';
  document.body.appendChild(ov);
};
window.fmOpsPausaMotivo=function(b){document.querySelectorAll('#fm-pausa-motivos button').forEach(function(x){x.style.background='#fff';x.style.borderColor='#CBD5E1';x.removeAttribute('data-on');});b.style.background='#FFF7ED';b.style.borderColor='#EA580C';b.setAttribute('data-on','1');};
window.fmOpsPausaMin=function(b){document.querySelectorAll('#fm-pausa-min button').forEach(function(x){x.style.background='#fff';x.style.borderColor='#CBD5E1';x.removeAttribute('data-on');});b.style.background='#FFF7ED';b.style.borderColor='#EA580C';b.setAttribute('data-on','1');};
window.fmOpsServGuardarPausa=async function(id){
  const f=misOpsServ.find(function(x){return x.id===id;})||{};
  const mb=document.querySelector('#fm-pausa-motivos button[data-on]'), nb=document.querySelector('#fm-pausa-min button[data-on]');
  const msg=document.getElementById('fm-pausa-msg'), btn=document.getElementById('fm-pausa-btn');
  if(!mb){if(msg)msg.textContent='Elige qué pasó.';return;}
  if(!(window.__fmEv&&window.__fmEv.pausa.length)){if(msg)msg.textContent='Toma una foto de lo que está deteniendo el trabajo.';return;}
  const motivo=mb.getAttribute('data-m'), min=nb?Number(nb.getAttribute('data-n')):null;
  const det=(document.getElementById('fm-pausa-txt')?.value||'').trim();
  if(btn){btn.disabled=true;btn.textContent='Registrando…';}
  try{
    const ahora=new Date().toISOString(), quien=opsSvMiNombre();
    const pausa={motivo:motivo,detalle:det||null,minutosEstimados:min,desde:ahora,por:quien,porEmail:opsSvMiCorreo()};
    await fmEvGuardar(id,'pausa',window.__fmEv.pausa,'Tiempo muerto: '+motivo+(det?' · '+det:''));
    pausa.fotos=window.__fmEv.pausa.length; window.__fmEv.pausa=[];
    await opsDb().collection(OPS_COL_FOLIOS).doc(id).update({pausaActiva:pausa});
    await opsSvComentario(id,'[Pausa '+opsSvHora(ahora)+'] '+motivo+(min?' · ~'+min+' min':'')+(det?' · '+det:''),'pausa');
    await opsSvAvisarAdmins('ops_tiempo_muerto',quien+' pausó '+(f.id?opsSvTitulo(f):'un servicio')+': '+motivo+(min?' (~'+min+' min)':'')+(det?' · '+det:''),id);
    document.getElementById('fm-ops-pausa')?.remove();
    toast('Pausa registrada. Se avisó a Operaciones.','ok');
  }catch(e){
    console.error('[OPS pausa]',e);
    if(msg)msg.textContent='No se pudo registrar. Revisa tu conexión e intenta de nuevo.';
    if(btn){btn.disabled=false;btn.textContent='Registrar pausa';}
  }
};
// Al reanudar se guarda cuánto duró de verdad: con eso Operaciones aprende tiempos reales por servicio.
window.fmOpsServReanudar=async function(id,btn){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f||!f.pausaActiva)return;
  if(btn){btn.disabled=true;btn.textContent='Guardando…';}
  try{
    const ahora=new Date(), p=f.pausaActiva;
    const minutos=Math.max(1,Math.round((ahora-new Date(p.desde))/60000));
    const registro=Object.assign({},p,{hasta:ahora.toISOString(),minutosReales:minutos});
    const lista=(f.tiemposMuertos||[]).concat([registro]);
    const total=lista.reduce(function(a,x){return a+(Number(x.minutosReales)||0);},0);
    await opsDb().collection(OPS_COL_FOLIOS).doc(id).update({pausaActiva:null,tiemposMuertos:lista,tiempoMuertoMin:total});
    await opsSvComentario(id,'[Reanudado '+opsSvHora(ahora.toISOString())+'] Pausa por '+p.motivo+': '+minutos+' min.','reanudo');
    await opsSvAvisarAdmins('ops_tiempo_muerto_fin',opsSvMiNombre()+' reanudó '+opsSvTitulo(f)+' tras '+minutos+' min ('+p.motivo+').',id);
    toast('Servicio reanudado ('+minutos+' min de pausa).','ok');
  }catch(e){
    console.error('[OPS reanudar]',e);
    toast('No se pudo reanudar. Intenta de nuevo.','err');
    if(btn){btn.disabled=false;btn.textContent='Reanudar servicio';}
  }
};
async function opsSvComentario(folioId,texto,tipo){
  await opsDb().collection(OPS_COL_FOLIOS).doc(folioId).collection('comentarios').add({
    texto:texto, autor:opsSvMiNombre(), autorEmail:opsSvMiCorreo(), tipo:tipo||'tecnico', origen:'app_flotilla',
    createdAt:new Date().toISOString(),
  });
}
// Sin "para": la campanita del portal se la muestra (con alarma) a quien tenga Operaciones abierto.
async function opsSvAvisarAdmins(tipo,mensaje,folioId){
  try{
    await opsDb().collection(OPS_COL_NOTIF).add({tipo:tipo,mensaje:mensaje,folioId:folioId,de:opsSvMiCorreo(),deNombre:opsSvMiNombre(),leida:false,fecha:new Date().toISOString()});
  }catch(e){console.warn('[OPS] aviso a admins',e);}
}

window.fmOpsServIniciar=async function(id,btn){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f)return;
  if(!confirm('¿Confirmas que ya iniciaste el servicio en '+opsSvTitulo(f)+'?'))return;
  if(btn){btn.disabled=true;btn.textContent='Guardando…';btn.style.opacity='.7';}
  try{
    const ahora=new Date().toISOString(), quien=opsSvMiNombre();
    const ub=await herrObtenerUbicacion();
    const cambios={iniciadoEn:ahora,iniciadoPor:quien,iniciadoDesde:'app_flotilla'};
    // Primer arribo del técnico (para indicadores). OJO: NO es fechaAtencion — ese campo es la fecha
    // de compromiso que pone Operaciones y el semáforo la usa como límite.
    if(!f.primerArriboEn)cambios.primerArriboEn=ahora;
    if(ub)cambios.iniciadoUbicacion=ub;
    await opsDb().collection(OPS_COL_FOLIOS).doc(id).update(cambios);
    await opsSvComentario(id,'Servicio iniciado desde la app de Flotilla por '+quien+(ub?' · ubicación '+ub.lat.toFixed(5)+', '+ub.lng.toFixed(5):' · sin ubicación')+'.','inicio');
    await opsSvAvisarAdmins('ops_tecnico_inicio',quien+' inició el servicio en '+opsSvTitulo(f)+'.',id);
    toast('Inicio confirmado. Se avisó a Operaciones.','ok');
  }catch(e){
    console.error('[OPS iniciar]',e);
    toast('No se pudo confirmar el inicio. Intenta de nuevo.','err');
    if(btn){btn.disabled=false;btn.textContent='Iniciar servicio';btn.style.opacity='1';}
  }
};

// ── Evidencias desde la app (17-oct-2026, bloque 2) ──
// Todo en Supabase: la imagen (JPG comprimido) va a Supabase Storage, bucket privado
// "ops-evidencias", en la carpeta del servicio; en ops_docs (subcolección evidencias del folio)
// solo queda el registro: tipo, ruta del archivo, quién y cuándo. Nada de imágenes en la base.
// Documento (orden de servicio o lista de inspección) a más resolución para que se pueda leer.
// Reglas al terminar la visita:
//   · Quedó resuelto → foto de la orden de servicio o lista de inspección + al menos 1 foto del trabajo.
//     Excepción: calibración de sonda y alto flujo (no llevan orden de servicio) → solo fotos.
//   · Atendido sin finalizar → al menos 1 foto de lo que se hizo.
//   · No se realizó → sin fotos, con motivo.
const OPS_EV_MAX_BYTES=900000; // tope por foto (en caracteres del dataURL) antes de subirla a Storage
window.__fmEv={orden_servicio:[],foto:[],pausa:[]};
function fmEvLeer(file,maxW,q){
  return new Promise(function(res){
    const fr=new FileReader();
    fr.onload=async function(){
      let out=await comprimirBase64(fr.result,maxW,q);
      if(out.length>OPS_EV_MAX_BYTES)out=await comprimirBase64(fr.result,Math.round(maxW*0.7),0.6);
      if(out.length>OPS_EV_MAX_BYTES)out=await comprimirBase64(fr.result,900,0.5);
      // Foto de la galería en un formato que el teléfono no pudo convertir (ej. HEIC muy pesado): no se sube.
      if(!/^data:image\//.test(out)||out.length>OPS_EV_MAX_BYTES*1.5){res(null);return;}
      res(out);
    };
    fr.onerror=function(){res(null);};
    fr.readAsDataURL(file);
  });
}
window.fmEvAgregar=async function(input,tipo){
  const files=Array.from(input.files||[]); if(!files.length)return;
  const box=document.getElementById('fm-ev-'+tipo); if(box)box.insertAdjacentHTML('beforeend','<div class="fm-ev-cargando" style="font-size:11px;color:#64748B;padding:6px">Procesando…</div>');
  let fallas=0;
  for(const f of files){
    const b=await fmEvLeer(f,tipo==='orden_servicio'?1600:1100,tipo==='orden_servicio'?0.72:0.66);
    if(b)window.__fmEv[tipo].push(b); else fallas++;
  }
  input.value='';
  fmEvPintar(tipo);
  if(fallas&&typeof toast==='function')toast(fallas+' foto(s) no se pudieron leer (formato del teléfono). Elige otra o tómala con la cámara.','err');
};
window.fmEvQuitar=function(tipo,i){window.__fmEv[tipo].splice(i,1);fmEvPintar(tipo);};
function fmEvPintar(tipo){
  const box=document.getElementById('fm-ev-'+tipo); if(!box)return;
  box.innerHTML=window.__fmEv[tipo].map(function(b,i){
    return '<div style="position:relative;width:64px;height:64px"><img src="'+b+'" style="width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #E2E8F0">'+
      '<button type="button" onclick="fmEvQuitar(\''+tipo+'\','+i+')" style="position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;border:none;background:#DC2626;color:#fff;font-size:12px;line-height:20px;padding:0">×</button></div>';
  }).join('');
}
function fmEvPickerHTML(tipo,titulo,ayuda){
  return '<div style="margin-bottom:12px">'+
    '<div style="font-size:12px;font-weight:700;color:#334155;margin-bottom:2px">'+titulo+'</div>'+
    (ayuda?'<div style="font-size:11px;color:#64748B;margin-bottom:6px">'+ayuda+'</div>':'')+
    '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><div id="fm-ev-'+tipo+'" style="display:flex;flex-wrap:wrap;gap:8px"></div>'+
    '<label style="width:64px;height:64px;border:1.5px dashed #94A3B8;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#475569;cursor:pointer;text-align:center">'+
      '<span style="font-size:20px;line-height:1">+</span>Foto<input type="file" accept="image/*" multiple style="display:none" onchange="fmEvAgregar(this,\''+tipo+'\')"></label></div></div>';
}
const OPS_EV_BUCKET='ops-evidencias';
async function fmEvGuardar(folioId,tipo,lista,nota){
  const quien=opsSvMiNombre(), correo=opsSvMiCorreo(), ahora=new Date().toISOString();
  const sb=await fmvSb(), rutas=[];
  for(let i=0;i<lista.length;i++){
    const blob=await (await fetch(lista[i])).blob();
    const ruta=String(folioId).replace(/[^A-Za-z0-9_-]/g,'')+'/'+tipo+'_'+Date.now()+'_'+(i+1)+'.jpg';
    const up=await sb.storage.from(OPS_EV_BUCKET).upload(ruta,blob,{contentType:'image/jpeg',upsert:false});
    if(up.error)throw up.error;
    await opsDb().collection(OPS_COL_FOLIOS).doc(folioId).collection('evidencias').add({tipo:tipo,bucket:OPS_EV_BUCKET,ruta:ruta,bytes:blob.size,por:quien,porCorreo:correo,en:ahora,origen:'app_flotilla',nota:nota||null,orden:i+1});
    rutas.push(ruta);
  }
  return rutas; // 19-dic-2026: la hoja CHH usa estas rutas como su foto
}
// Servicios que no llevan orden de servicio (solo evidencia fotográfica)
const OPS_SIN_ORDEN_RE=/sonda|alto\s*flujo/i;
async function fmEvSinOrden(f){
  const r=await opsSvReceta(f.servicioCatalogoId);
  const txt=[f.categoriaServicio,r&&r.nombre,f.tipoServicioDemo,(f.serviciosProgramados||[]).map(function(x){return x&&x.nombre;}).join(' ')].filter(Boolean).join(' ');
  return OPS_SIN_ORDEN_RE.test(txt);
}

// ── Candado: servicios de días anteriores sin cerrar bloquean la app ──
// Junta Operaciones: "no puedes usar la plataforma ni subir checklists hasta que subas tus evidencias".
// Cuenta como cerrado: finalizado, o una visita registrada (sin finalizar / no se realizó) de su
// último día en adelante. Los turnos abiertos (Atención a folios, Guardia, Traslado…) no cuentan.
var OPS_CANDADO_VISTAS_LIBRES=['tareas','notif']; // var: setContent la lee y puede correr antes de esta línea
// 22-oct-2026: el candado que BLOQUEABA la app por servicios sin cerrar se quitó (autorizado por
// Paloma Pinedo e Idaly Ruiz). Los pendientes se siguen mostrando como aviso en Tareas, sin bloquear.
var OPS_CANDADO_ACTIVO=false;
function fmHoyLocal(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
// ── Material faltante desde el cierre "no se terminó" (25-oct-2026) ──
window.__fmMf=[]; let _fmMfT=null;
window.fmMfBuscar=function(v){
  clearTimeout(_fmMfT); const box=document.getElementById('fm-mf-res'); if(!box)return;
  if(!v||v.trim().length<2){box.innerHTML='';return;}
  _fmMfT=setTimeout(function(){
    if(!window.tcAspelBuscar){box.innerHTML='<div style="font-size:11.5px;color:#9A3412;padding:4px">Catálogo de Aspel no disponible; escribe la pieza y toca Agregar.</div>';return;}
    window.tcAspelBuscar(v,8).then(function(r){
      const libre='<div onclick="fmMfAgregar(null,\''+opsSvEsc(v).replace(/'/g,'')+'\')" style="padding:7px 9px;font-size:12px;color:#9A3412;cursor:pointer;border-top:1px dashed #FED7AA">+ Agregar "'+opsSvEsc(v)+'" (no está en Aspel)</div>';
      box.innerHTML='<div style="background:#fff;border:1px solid #FED7AA;border-radius:10px;margin-top:4px;max-height:220px;overflow:auto">'+r.map(function(p,i){return '<div onclick="fmMfAgregar('+i+')" style="padding:7px 9px;font-size:12px;cursor:pointer;border-bottom:1px solid #FFF7ED"><b>'+opsSvEsc(p.clave)+'</b> · '+opsSvEsc(p.desc)+'</div>';}).join('')+libre+'</div>';
      window.__fmMfRes=r;
    });
  },250);
};
window.fmMfAgregar=function(i,libre){
  const p=i==null?{clave:null,desc:String(libre||'').trim(),unidad:'pza'}:(window.__fmMfRes||[])[i]; if(!p||!p.desc)return;
  window.__fmMf.push({clave:p.clave,descripcion:p.desc,unidad:p.unidad||'pza',cantidad:1});
  document.getElementById('fm-mf-res').innerHTML=''; document.getElementById('fm-mf-busca').value=''; fmMfPintar();
};
window.fmMfPintar=function(){
  const el=document.getElementById('fm-mf-lista'); if(!el)return;
  el.innerHTML=window.__fmMf.map(function(m,i){return '<div style="display:flex;gap:6px;align-items:center;background:#fff;border:1px solid #FED7AA;border-radius:9px;padding:6px 8px;margin-bottom:4px;font-size:12px"><div style="flex:1">'+(m.clave?'<b>'+opsSvEsc(m.clave)+'</b> · ':'')+opsSvEsc(m.descripcion)+'</div><input type="number" min="1" value="'+m.cantidad+'" onchange="window.__fmMf['+i+'].cantidad=Math.max(1,Number(this.value)||1)" style="width:54px;padding:5px;border:1px solid #FDBA74;border-radius:7px"><button onclick="window.__fmMf.splice('+i+',1);fmMfPintar()" style="border:none;background:#FEE2E2;color:#B91C1C;border-radius:7px;padding:5px 8px;font-weight:900">×</button></div>';}).join('');
};
function fmOpsPendientesCierre(){
  const hoy=fmHoyLocal();
  return misOpsServ.filter(function(f){
    if(f.conceptoGeneral||f.fechaSolucion||f.cancelado===true)return false;
    const fin=opsSvDiaFin(f); if(!fin||fin>=hoy)return false;
    return !(f.atenciones||[]).some(function(a){return a&&String(a.fin||'').slice(0,10)>=fin;});
  }).sort(function(a,b){return String(a.fechaProgramada||'').localeCompare(String(b.fechaProgramada||''));});
}
function fmOpsCandadoHTML(p){
  return '<div style="padding:18px 6px">'+
    '<div style="background:#FEF2F2;border:1.5px solid #FCA5A5;border-radius:14px;padding:16px">'+
      '<div style="font-size:16px;font-weight:900;color:#B91C1C;margin-bottom:4px">Cierra tus servicios pendientes</div>'+
      '<div style="font-size:12.5px;color:#7F1D1D;line-height:1.45;margin-bottom:10px">Tienes '+p.length+' servicio(s) de días anteriores sin cerrar. Para usar el resto de la app primero termina cada visita con sus evidencias (orden de servicio y fotos), o indica por qué no se realizó.</div>'+
      p.slice(0,8).map(function(f){return '<div style="background:#fff;border-radius:9px;padding:8px 10px;margin-bottom:6px;font-size:12.5px"><b>'+opsSvEsc(opsSvTitulo(f))+'</b><div style="font-size:11px;color:#64748B">'+opsSvEsc(opsSvFecha(f.fechaProgramada))+' · '+opsSvEsc(opsSvTipo(f))+'</div></div>';}).join('')+
      '<button onclick="fmVista(\'tareas\')" style="width:100%;margin-top:6px;padding:12px;border:none;border-radius:10px;background:#B91C1C;color:#fff;font-family:inherit;font-size:13.5px;font-weight:800">Ir a cerrar mis servicios</button>'+
    '</div></div>';
}

// ── Terminar visita (17-oct-2026): resuelto o "atendido sin finalizar" con motivo obligatorio ──
// Cada visita queda en el folio (atenciones): con eso Operaciones calcula efectividad por técnico
// y reincidencia (el mismo folio trabajado en más de un día o por otro técnico).
const OPS_NO_FIN_MOTIVOS=['Falta refacción','Falta material o herramienta','Requiere otro técnico o especialidad','Falla mayor / requiere cotización','El cliente no permitió el trabajo','Estación ocupada / sin acceso','Clima','Se terminó la jornada','Otro'];
const OPS_NO_REAL_MOTIVOS=['Me mandaron a otro servicio','Se atendió una urgencia / folio','Lo reprogramó Operaciones','El cliente lo canceló o pospuso','Falta vehículo','Falta material o herramienta','No me dio tiempo','Clima','Otro'];
// ── Campos de SERVICIO TECNICO (reemplazo de Connecteam, 20-oct-2026) ──
// Técnico auxiliar, material de almacén (sí/no + cuál almacén), video opcional y firma de conformidad.
// Se piden al cerrar como "Quedó resuelto" o "Atendido, sin finalizar"; no en "No se realizó".
const FM_TERM_INP='width:100%;box-sizing:border-box;border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;margin-bottom:12px;background:#fff';
function fmTermTitTxt(n,t,ob){return '<span style="display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;border-radius:10px;background:#1D2E73;color:#fff;font-size:10.5px;font-weight:900;margin-right:6px">'+n+'</span>'+t+(ob?' <span style="color:#DC2626">*</span>':'');}
function fmTermTit(n,t,ob){return '<div style="font-size:12.5px;font-weight:800;color:#0A1628;margin-bottom:6px">'+fmTermTitTxt(n,t,ob)+'</div>';}
function fmTermMaterialHTML(){
  const chip='padding:9px 18px;border-radius:20px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12.5px;font-weight:800;color:#334155';
  return fmTermTit('8','¿Se utilizó material de almacén?',true)+
    '<div id="fm-term-mat" style="display:flex;gap:8px;margin-bottom:12px">'+
      '<button type="button" data-v="si" onclick="fmTermMatSel(this)" style="'+chip+'">Sí</button>'+
      '<button type="button" data-v="no" onclick="fmTermMatSel(this)" style="'+chip+'">No</button>'+
    '</div>'+
    '<div id="fm-term-mat-si" style="display:none">'+
      fmTermTit('9','¿De cuál almacén?',true)+
      '<select id="fm-term-alm" style="'+FM_TERM_INP+'"><option value="">Cargando almacenes…</option></select>'+
      '<input id="fm-term-alm-txt" type="text" placeholder="Escribe el almacén" style="'+FM_TERM_INP+';display:none">'+
      '<input id="fm-term-mat-det" type="text" placeholder="Material usado (ej. 2 mangueras 3/4, 1 breakaway)" style="'+FM_TERM_INP+'">'+
    '</div>';
}
window.fmTermMatSel=function(b){
  document.querySelectorAll('#fm-term-mat button').forEach(function(x){x.style.background='#fff';x.style.borderColor='#CBD5E1';});
  b.style.background='#EFF6FF';b.style.borderColor='#1D2E73';
  window.__fmTermMat=b.getAttribute('data-v');
  const box=document.getElementById('fm-term-mat-si'); if(box)box.style.display=window.__fmTermMat==='si'?'block':'none';
};
// ── Técnico auxiliar desde lista (02-dic-2026, Glen) ──
// Antes era texto libre ("Alejandro", "Ivan alejando"…) y las comisiones de Apoyo no se podían ligar a la
// ficha del técnico. Ahora se eligen de ops_tecnicos (activos). "Otro" solo para alguien que no está dado de alta.
// Sin señal o si falla la carga: vuelve el campo de texto de antes, para no bloquear el cierre.
async function fmTermCargarAuxiliares(f){
  const box=document.getElementById('fm-term-aux-box'), txt=document.getElementById('fm-term-aux');
  window.__fmTermAuxLista=null;
  try{
    const snap=await fmConTiempo(opsDb().collection(C.OPS_TEC).get(),12000);
    const yo=opsSvMiCorreo();
    const lista=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());})
      .filter(function(t){return (t.estatus||'activo')==='activo'&&t.nombre&&String(t.correo||'').toLowerCase().trim()!==yo;})
      .sort(function(a,b){return String(a.nombre).localeCompare(String(b.nombre),'es');});
    if(!lista.length)throw new Error('sin técnicos');
    window.__fmTermAuxLista=lista;
    const asig=new Set((f&&f.tecnicosAsignadosIds)||[]);
    if(!box)return;
    box.innerHTML='<input type="search" placeholder="Buscar técnico…" oninput="fmTermAuxFiltrar(this.value)" style="'+FM_TERM_INP+';margin-bottom:6px">'+
      '<div id="fm-term-aux-lista" style="max-height:190px;overflow-y:auto;border:1.5px solid #E2E8F0;border-radius:10px;padding:4px 8px;background:#fff">'+
      lista.map(function(t){return '<label data-n="'+opsSvEsc(String(t.nombre).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())+'" style="display:flex;align-items:center;gap:8px;padding:7px 2px;font-size:13px;color:#1E293B;border-bottom:1px solid #F1F5F9">'+
        '<input type="checkbox" class="fm-term-aux-chk" value="'+opsSvEsc(t.id)+'" '+(asig.has(t.id)?'checked':'')+' style="width:18px;height:18px">'+opsSvEsc(t.nombre)+'</label>';}).join('')+'</div>'+
      '<div style="font-size:11.5px;color:#64748B;margin:6px 0 2px">¿No está en la lista? Escribe su nombre completo (Operaciones lo dará de alta):</div>';
    if(txt){txt.value='';txt.placeholder='Otro (nombre completo)';txt.style.display='block';}
  }catch(e){
    console.warn('[OPS cierre auxiliares]',e);
    if(box)box.innerHTML='<div style="font-size:11.5px;color:#B45309">Sin señal para cargar la lista: escribe el nombre COMPLETO del técnico.</div>';
    if(txt)txt.style.display='block';
  }
}
window.fmTermAuxFiltrar=function(q){
  const k=String(q||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  document.querySelectorAll('#fm-term-aux-lista label').forEach(function(l){l.style.display=!k||l.getAttribute('data-n').indexOf(k)>=0?'flex':'none';});
};
function fmTermAuxElegidos(){
  const lista=window.__fmTermAuxLista||[], ids=[...document.querySelectorAll('.fm-term-aux-chk:checked')].map(function(c){return c.value;});
  return lista.filter(function(t){return ids.indexOf(t.id)>=0;}).map(function(t){return {id:t.id,nombre:t.nombre,correo:t.correo||null};});
}
async function fmTermCargarAlmacenes(){
  const sel=document.getElementById('fm-term-alm'), txt=document.getElementById('fm-term-alm-txt');
  try{
    const snap=await opsDb().collection(C.OPS_ALMACENES).get();
    const lista=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());}).filter(function(a){return a.activo!==false;})
      .sort(function(a,b){return ((a.tipo==='general'?-1:1)-(b.tipo==='general'?-1:1))||String(a.nombre||'').localeCompare(String(b.nombre||''));});
    if(!sel)return;
    if(!lista.length)throw new Error('sin almacenes');
    sel.innerHTML='<option value="">Elige el almacén</option>'+lista.map(function(a){return '<option value="'+opsSvEsc(a.id)+'">'+opsSvEsc(a.nombre||a.id)+'</option>';}).join('');
  }catch(e){
    console.warn('[OPS cierre almacenes]',e);
    if(sel)sel.style.display='none'; if(txt)txt.style.display='block';
  }
}
function fmTermVideoHTML(){
  const v=window.__fmTermVideo;
  if(v)return '<div style="display:flex;align-items:center;gap:10px;background:#F1F5F9;border-radius:10px;padding:8px 10px">'+
    '<video src="'+v.url+'" style="width:72px;height:54px;object-fit:cover;border-radius:6px;background:#000" muted playsinline></video>'+
    '<div style="flex:1;font-size:12px;color:#334155"><b>Video listo</b><div style="color:#64748B">'+_fmTamTxt(v.blob.size)+'</div></div>'+
    '<button type="button" onclick="fmTermVideoQuitar()" style="padding:7px 10px;border-radius:8px;border:none;background:#DC2626;color:#fff;font-family:inherit;font-size:11.5px;font-weight:800">Quitar</button></div>';
  return '<button type="button" onclick="fmTermVideoCapturar()" style="width:100%;padding:11px;border-radius:10px;border:1.5px dashed #94A3B8;background:#fff;font-family:inherit;font-size:12.5px;font-weight:800;color:#475569">+ Grabar o elegir video (opcional)</button>';
}
window.fmTermVideoCapturar=function(){
  const inp=document.createElement('input');
  inp.type='file';inp.accept='video/*';inp.style.display='none';
  document.body.appendChild(inp);
  inp.onchange=function(){
    const file=this.files&&this.files[0]; document.body.removeChild(inp); if(!file)return;
    if(file.size>VIDEO_MAX_BYTES){toast('El video pesa '+_fmTamTxt(file.size)+' — el máximo es '+VIDEO_MAX_TXT+'. Graba uno más corto.','err');return;}
    window.__fmTermVideo={blob:file,nombre:file.name,mime:file.type,url:URL.createObjectURL(file)};
    const box=document.getElementById('fm-term-video'); if(box)box.innerHTML=fmTermVideoHTML();
  };
  inp.click();
};
window.fmTermVideoQuitar=function(){
  const v=window.__fmTermVideo; if(v&&v.url){try{URL.revokeObjectURL(v.url);}catch(e){}}
  window.__fmTermVideo=null;
  const box=document.getElementById('fm-term-video'); if(box)box.innerHTML=fmTermVideoHTML();
};
// Sube el video al espacio de videos de Flotilla (subida por partes, hasta 1 GB) y lo registra en el folio
async function fmEvGuardarVideo(folioId,v,onPct){
  const tc=window.tcFlSb; if(!tc)throw new Error('Falta flotilla-supabase.js en la página');
  const ext=_fmExtVideo(v), mime=_fmMimeVideo(v);
  const ruta='operaciones/'+String(folioId).replace(/[^A-Za-z0-9_-]/g,'')+'/video_'+Date.now()+'.'+ext;
  await tc.subirArchivo(tc.BUCKET_VIDEOS,ruta,v.blob,mime,function(e){if(onPct)onPct(e);});
  await opsDb().collection(OPS_COL_FOLIOS).doc(folioId).collection('evidencias').add({tipo:'video',bucket:tc.BUCKET_VIDEOS,ruta:ruta,mime:mime,bytes:v.blob.size,por:opsSvMiNombre(),porCorreo:opsSvMiCorreo(),en:new Date().toISOString(),origen:'app_flotilla',nota:'Video de evidencia',orden:1});
}
// ── Cuadrilla (20-oct-2026, Glen): cuando dos o más técnicos van al MISMO servicio
// (ej. pólizas, que se hacen de dos) y Operaciones les programó un folio a cada uno,
// al finalizar uno se cierran también los de sus compañeros: se les quita de su
// programación en la app y en el calendario general queda como terminado.
// "Mismo servicio" = misma estación, mismo día programado y mismo tipo de servicio.
// (Si es un solo folio con varios técnicos, ya se cierra para todos al guardarlo.)
async function fmOpsCerrarCuadrilla(f,id,quien,ahora){
  if(!f||!f.estacionCatalogoId)return 0;
  const dia=String(f.fechaProgramada||'').slice(0,10); if(!dia)return 0;
  const snap=await opsDb().collection(OPS_COL_FOLIOS).where('estacionCatalogoId','==',f.estacionCatalogoId).get();
  const mismo=function(x){
    return (x.servicioCatalogoId||'')===(f.servicioCatalogoId||'')&&(x.tipoFolio||'')===(f.tipoFolio||'')&&
      (x.categoriaServicio||'')===(f.categoriaServicio||'')&&(x.conceptoGeneral||'')===(f.conceptoGeneral||'');
  };
  const gemelos=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());}).filter(function(x){
    return x.id!==id&&!x.fechaSolucion&&x.cancelado!==true&&String(x.fechaProgramada||'').slice(0,10)===dia&&mismo(x);
  });
  for(const x of gemelos){
    await opsDb().collection(OPS_COL_FOLIOS).doc(x.id).update({
      fechaSolucion:ahora,completadoPor:quien,finalizadoDesde:'app_flotilla_cuadrilla',evidenciaCompleta:true,
      iniciadoEn:null,pausaActiva:null,cerradoPorCuadrilla:{folioId:id,por:quien,en:ahora}
    });
    try{await fmComisionesAlTerminar(x.id,x,quien);}catch(ce){console.warn('[comisiones cuadrilla]',ce);}
    try{await opsSvComentario(x.id,'[Finalizado por cuadrilla] '+quien+' terminó este servicio en equipo. Las evidencias, la firma y el detalle están en el servicio que cerró '+quien+'.','finalizado');}catch(e){}
  }
  return gemelos.length;
}
// ── Pólizas (21-oct-2026, Glen): los servicios de póliza se llenan en la app de Pólizas
// (j2tecno-app). En Flotilla la tarjeta dice PÓLIZA o SERVICIO TÉCNICO, y la póliza trae
// un botón que abre esa app. Al terminar allá, el técnico cierra el servicio aquí marcando
// «Ya llené la póliza en la app de Pólizas» (no se le piden otra vez fotos ni firma).
const FM_POLIZAS_URL='https://j2tecno-app.expo.app/';
function fmOpsEsPoliza(f){
  if(!f)return false;
  if(f.tipoAlta==='poliza')return true;
  const txt=[f.categoriaServicio,f.tipoServicioDemo,f.conceptoGeneral,f.servicioNombre,f.tipoServicio,
    (f.serviciosProgramados||[]).map(function(x){return x&&x.nombre;}).join(' '),
    (function(){try{return opsSvTipo(f);}catch(e){return '';}})()].filter(Boolean).join(' ');
  return /p[oó]liza/i.test(txt);
}
window.fmOpsAbrirPolizas=async function(id){
  const f=misOpsServ.find(function(x){return x.id===id;});
  const url=FM_POLIZAS_URL+(f?('?folio='+encodeURIComponent(f.folioClienteId||f.folioOS||f.id)+'&estacion='+encodeURIComponent(f.estacionPermiso||opsSvTitulo(f)||'')):'');
  window.open(url,'_blank','noopener');
  if(f&&!f.polizaAbiertaEn){
    try{await opsDb().collection(OPS_COL_FOLIOS).doc(id).update({polizaAbiertaEn:new Date().toISOString(),polizaAbiertaPor:opsSvMiNombre()});}catch(e){}
  }
};
// ── Póliza detectada sola (21-oct-2026): la app de Pólizas guarda en el mismo Supabase.
// Se buscan las pólizas guardadas desde el día del servicio y se compara la estación y el
// técnico. Si aparece, se marca sola la casilla y se guarda la referencia en el servicio.
function fmPolNorm(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9 ]/g,' ');}
const FM_POL_IGNORAR=new Set(['OXXO','GAS','PETRO','SEVEN','PRONTO','ESTACION','SERVICIO','SERVICIOS','GASOLINERA','GASOLINEROS','MEXICO','DE','DEL','LA','LAS','LOS','EL','CUU','SA','CV','S','A','C','V']);
function fmPolTokens(t){return fmPolNorm(t).split(/\s+/).filter(function(x){return x.length>=3&&!FM_POL_IGNORAR.has(x);});}
async function fmOpsBuscarPolizaApp(f){
  const box=document.getElementById('fm-term-pol-auto');
  try{
    const sb=await fmvSb();
    const base=new Date(String(f.iniciadoEn||f.fechaProgramada||new Date().toISOString()).slice(0,10)+'T00:00:00');
    base.setDate(base.getDate()-1);
    const hasta=new Date(Date.now()+86400000);
    const r=await sb.rpc('flotilla_polizas_recientes',{p_desde:base.toISOString(),p_hasta:hasta.toISOString()});
    if(r.error)throw r.error;
    const ni=opsSvNombreInfo(f), e=ni.e||{};
    const tEst=new Set(fmPolTokens([ni.titulo,e.razonSocial,f.estacion].join(' ')));
    const yo=fmPolTokens(opsSvMiNombre());
    let mejor=null, mejorP=0;
    (r.data||[]).forEach(function(p){
      const te=fmPolTokens([p.estacion_nombre,p.cliente_razon_social].join(' '));
      let pts=te.filter(function(x){return tEst.has(x);}).length*3;
      const tt=fmPolTokens(p.tecnico_nombre); if(yo.length&&tt.filter(function(x){return yo.indexOf(x)>=0;}).length>=2)pts+=2;
      if(pts>mejorP){mejorP=pts;mejor=p;}
    });
    if(mejor&&mejorP>=3){
      window.__fmTermPolizaApp={id:mejor.id,folio:mejor.folio||null,estacion:mejor.estacion_nombre||null,tecnico:mejor.tecnico_nombre||null,fecha:mejor.fecha,estado:mejor.estado||null,puntos:mejor.total_puntos,hallazgos:mejor.total_hallazgos};
      const ck=document.getElementById('fm-term-pol-ok'); if(ck)ck.checked=true;
      if(box)box.innerHTML='<div style="background:#F0FDF4;border:1.5px solid #86EFAC;border-radius:8px;padding:8px 10px;color:#166534;margin-top:8px"><b>Póliza encontrada en la app de Pólizas.</b> '+opsSvEsc([mejor.folio?'Folio '+mejor.folio:'',mejor.estacion_nombre,mejor.tecnico_nombre,opsSvFecha(mejor.fecha)].filter(Boolean).join(' · '))+'. Ya quedó marcada la casilla.</div>';
    }else if(box)box.innerHTML='<div style="color:#92400E;margin-top:8px;font-size:11.5px">Todavía no aparece una póliza guardada para esta estación. Si ya la terminaste, marca la casilla tú mismo.</div>';
  }catch(er){console.warn('[pólizas]',er); if(box)box.innerHTML='';}
}

// ══ Mi agenda: semana y mes (21-oct-2026) ══
let _fmAg={vista:'semana',base:null};
function fmAgISO(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
window.fmAgendaAbrir=function(){_fmAg={vista:'semana',base:new Date()};fmAgendaPintar();};
window.fmAgendaMover=function(n){const b=new Date(_fmAg.base);if(_fmAg.vista==='semana')b.setDate(b.getDate()+7*n);else b.setMonth(b.getMonth()+n);_fmAg.base=b;fmAgendaPintar();};
window.fmAgendaVista=function(v){_fmAg.vista=v;fmAgendaPintar();};
function fmAgendaPintar(){
  document.getElementById('fm-agenda')?.remove();
  const b=new Date(_fmAg.base); b.setHours(12,0,0,0);
  let ini,fin;
  if(_fmAg.vista==='semana'){ini=new Date(b);ini.setDate(b.getDate()-((b.getDay()+6)%7));fin=new Date(ini);fin.setDate(ini.getDate()+6);}
  else{ini=new Date(b.getFullYear(),b.getMonth(),1,12);fin=new Date(b.getFullYear(),b.getMonth()+1,0,12);}
  const dias=[]; for(let d=new Date(ini);d<=fin;d.setDate(d.getDate()+1))dias.push(fmAgISO(d));
  const hoy=fmAgISO(new Date());
  const porDia={}; misOpsServ.forEach(function(f){const k=String(f.fechaProgramada||'').slice(0,10);if(k)(porDia[k]=porDia[k]||[]).push(f);});
  const titulo=_fmAg.vista==='semana'?('Semana del '+ini.toLocaleDateString('es-MX',{day:'numeric',month:'short'})+' al '+fin.toLocaleDateString('es-MX',{day:'numeric',month:'short'})):b.toLocaleDateString('es-MX',{month:'long',year:'numeric'});
  const cuerpo=dias.map(function(k){
    const l=(porDia[k]||[]).sort(function(a,c){return String(a.fechaProgramada).localeCompare(String(c.fechaProgramada));});
    if(_fmAg.vista==='mes'&&!l.length)return '';
    const d=new Date(k+'T12:00:00');
    return '<div style="border-bottom:1px solid #F1F5F9;padding:9px 0"><div style="font-size:12px;font-weight:900;color:'+(k===hoy?'#B91C1C':'#1D2E73')+';text-transform:capitalize;margin-bottom:5px">'+d.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'short'})+(k===hoy?' · HOY':'')+'</div>'+
      (l.length?l.map(function(f){const pol=fmOpsEsPoliza(f);return '<div onclick="document.getElementById(\'fm-agenda\').remove();fmOpsServDetalle(\''+f.id+'\')" style="display:flex;gap:8px;align-items:center;background:#F8FAFC;border-radius:10px;padding:8px 10px;margin-bottom:5px;cursor:pointer">'+
        '<span style="font-size:9.5px;font-weight:900;color:#fff;background:'+(pol?'#7C3AED':'#1D2E73')+';padding:2px 6px;border-radius:6px;flex-shrink:0">'+(pol?'PÓLIZA':'SERV. TÉC.')+'</span>'+
        '<div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:800;color:#0A1628;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+opsSvEsc(opsSvTitulo(f))+'</div><div style="font-size:11px;color:#64748B">'+opsSvEsc((String(f.fechaProgramada||'').slice(11,16)||'')+' · '+opsSvTipo(f))+'</div></div></div>';}).join('')
       :'<div style="font-size:11.5px;color:#94A3B8">Sin servicios</div>')+'</div>';
  }).join('')||'<div style="font-size:12.5px;color:#94A3B8;padding:14px 0">No tienes servicios programados en este mes.</div>';
  const ov=document.createElement('div'); ov.id='fm-agenda';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99998;display:flex;align-items:flex-end;justify-content:center';
  const tab=function(v,t){return '<button onclick="fmAgendaVista(\''+v+'\')" style="flex:1;padding:8px;border:none;border-radius:8px;font-family:inherit;font-size:12.5px;font-weight:800;background:'+(_fmAg.vista===v?'#1D2E73':'transparent')+';color:'+(_fmAg.vista===v?'#fff':'#475569')+'">'+t+'</button>';};
  ov.innerHTML='<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 18px);max-height:92vh;display:flex;flex-direction:column">'+
    '<div style="display:flex;align-items:center;margin-bottom:10px"><div style="flex:1;font-size:15px;font-weight:900;color:#0A1628">Mi agenda</div><button onclick="document.getElementById(\'fm-agenda\').remove()" style="border:none;background:#F1F5F9;border-radius:8px;padding:7px 11px;font-family:inherit;font-weight:800;color:#475569">Cerrar</button></div>'+
    '<div style="display:flex;gap:4px;background:#F1F5F9;padding:3px;border-radius:10px;margin-bottom:10px">'+tab('semana','Semana')+tab('mes','Mes')+'</div>'+
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><button onclick="fmAgendaMover(-1)" style="border:1.5px solid #CBD5E1;background:#fff;border-radius:8px;padding:6px 12px;font-weight:900">‹</button><div style="flex:1;text-align:center;font-size:13px;font-weight:800;color:#334155;text-transform:capitalize">'+titulo+'</div><button onclick="fmAgendaMover(1)" style="border:1.5px solid #CBD5E1;background:#fff;border-radius:8px;padding:6px 12px;font-weight:900">›</button></div>'+
    '<div style="font-size:11px;color:#64748B;margin-bottom:6px">Toca un servicio para ver todo. Las pólizas se llenan en la app de Pólizas; los servicios técnicos se cierran aquí.</div>'+
    '<div style="overflow-y:auto;flex:1">'+cuerpo+'</div></div>';
  document.body.appendChild(ov);
}

// ══════════════════════════════════════════════════════════════
// REPORTES DE OBRA (11-nov-2026)
// Los reportes de la página "Reportes de servicio" (dailyreport) que tienen al técnico
// asignado salen aquí con el botón "Subir evidencia de hoy", que abre esa página en modo
// campo con su misma sesión. Si alguien sube evidencia desde la computadora, Supabase le
// quita el reporte al técnico (trigger rs_desasignar_por_portal) y aquí desaparece solo.
// Tampoco salen los reportes de servicios cancelados.
// ══════════════════════════════════════════════════════════════
const FM_RS_URL='https://dailyreport-liart.vercel.app/';
let fmRepObra=[], fmRepObraHoy=new Set(), _fmRepObraCanal=null, _fmRepObraT=null, _fmRepTok=null, _fmRepTokInt=null;
function fmRepTokVigente(){
  if(!_fmRepTok)return null;
  try{let p=_fmRepTok.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');while(p.length%4)p+='=';const d=JSON.parse(atob(p));return d.exp*1000>Date.now()+5*60000?_fmRepTok:null;}catch(e){return null;}
}
async function fmRepTokRefrescar(){
  try{const u=window.auth&&window.auth.currentUser;_fmRepTok=u?await u.getIdToken():null;}catch(e){}
}
function fmRepEsMio(r){
  const correo=opsSvMiCorreo();
  return (r.tecnicos||[]).some(function(t){return t&&((_opsServTecId&&t.id===_opsServTecId)||(correo&&String(t.correo||'').toLowerCase()===correo));});
}
async function fmRepObraCargar(){
  if(!opsSvMiCorreo())return;
  try{
    await fmRepTokRefrescar();
    if(!_fmRepTokInt)_fmRepTokInt=setInterval(fmRepTokRefrescar,15*60000);
    const sb=await fmvSbSesion();
    const r=await sb.from('reportes_servicio').select('id,folio,titulo,estado,avance,estacion,servicio_id,tecnicos').eq('estado','en_proceso');
    if(r.error)throw r.error;
    const lista=(r.data||[]).filter(function(x){
      if(!fmRepEsMio(x))return false;
      const f=x.servicio_id&&_opsFoliosMapa?_opsFoliosMapa.get(x.servicio_id):null;
      return !(f&&f.cancelado===true);
    });
    fmRepObraHoy=new Set();
    if(lista.length){
      const a=await sb.from('reporte_actualizaciones').select('reporte_id').in('reporte_id',lista.map(function(x){return x.id;})).eq('fecha',fmvHoy());
      (a.data||[]).forEach(function(x){fmRepObraHoy.add(x.reporte_id);});
    }
    fmRepObra=lista.sort(function(a,b){return String((a.estacion||{}).nombre||'').localeCompare(String((b.estacion||{}).nombre||''),'es');});
    if(!_fmRepObraCanal){
      const avisar=function(){clearTimeout(_fmRepObraT);_fmRepObraT=setTimeout(fmRepObraCargar,1200);};
      _fmRepObraCanal=sb.channel('fm-reportes-obra')
        .on('postgres_changes',{event:'*',schema:'public',table:'reportes_servicio'},avisar)
        .on('postgres_changes',{event:'*',schema:'public',table:'reporte_actualizaciones'},avisar)
        .subscribe();
      document.addEventListener('visibilitychange',function(){if(!document.hidden)avisar();});
    }
  }catch(e){console.warn('[reportes de obra]',e);}
  if(vistaAct==='tareas')renderTareas();
}
window.fmRepObraHTML=function(){
  if(!fmRepObra.length)return '';
  const pend=fmRepObra.filter(function(r){return !fmRepObraHoy.has(r.id);}).length;
  return '<div class="fm-sec-hd"><div><div class="fm-sec-t">Reportes de obra</div><div class="fm-sec-s">'+(pend?pend+' sin evidencia de hoy':'Ya subiste la evidencia de hoy')+'</div></div></div>'+
    fmRepObra.map(function(r){
      const e=r.estacion||{}, ok=fmRepObraHoy.has(r.id), av=Math.max(0,Math.min(100,Number(r.avance)||0));
      return '<div style="border:1.5px solid '+(ok?'#BBF7D0':'#FCA5A5')+';border-radius:12px;padding:12px 13px;margin-bottom:10px;background:'+(ok?'#F0FDF4':'#FFF7F7')+'">'+
        '<div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:4px"><div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:800;color:#0A1628">'+opsSvEsc(e.nombre||'Estación')+'</div>'+
        '<div style="font-size:12px;color:#475569">'+opsSvEsc([r.titulo,r.folio].filter(Boolean).join(' · '))+'</div></div>'+
        '<span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:6px;flex-shrink:0;color:'+(ok?'#15803D':'#B91C1C')+';background:'+(ok?'#DCFCE7':'#FEE2E2')+'">'+(ok?'Hoy listo':'Falta hoy')+'</span></div>'+
        '<div style="height:6px;background:#E2E8F0;border-radius:6px;overflow:hidden;margin:8px 0 10px"><i style="display:block;height:100%;width:'+av+'%;background:#1D2E73"></i></div>'+
        '<button onclick="fmRepObraAbrir(\''+r.id+'\')" style="width:100%;padding:10px;border:none;border-radius:10px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;color:#fff;background:'+(ok?'#1D2E73':'#E7402B')+'">'+(ok?'Agregar más evidencia':'Subir evidencia de hoy')+'</button>'+
      '</div>';
    }).join('')+'<div style="height:6px"></div>';
};
window.fmRepObraAbrir=function(id){
  const t=fmRepTokVigente();
  if(t){window.open(FM_RS_URL+'#campo-'+id+'&t='+t,'_blank');return;}
  // Sin token fresco: se pide uno nuevo y se le pide al técnico tocar otra vez (los navegadores
  // bloquean abrir ventanas después de esperar).
  toast('Preparando tu acceso… toca el botón otra vez en un segundo.','info');
  fmRepTokRefrescar();
};

// ══ Mis servicios cerrados (últimos 45 días) + estatus de revisión de Operaciones ══
window.fmCerradosAbrir=async function(){
  document.getElementById('fm-cerrados')?.remove();
  const ov=document.createElement('div'); ov.id='fm-cerrados';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99998;display:flex;align-items:flex-end;justify-content:center';
  const marco=function(c){return '<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 18px);max-height:92vh;display:flex;flex-direction:column"><div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:15px;font-weight:900;color:#0A1628">Mis servicios cerrados</div><button onclick="document.getElementById(\'fm-cerrados\').remove()" style="border:none;background:#F1F5F9;border-radius:8px;padding:7px 11px;font-family:inherit;font-weight:800;color:#475569">Cerrar</button></div><div style="font-size:11px;color:#64748B;margin-bottom:8px">Últimos 45 días. "Revisado" quiere decir que Operaciones ya revisó tus evidencias.</div><div style="overflow-y:auto;flex:1">'+c+'</div></div>';};
  ov.innerHTML=marco('<div style="font-size:12.5px;color:#64748B;padding:12px 0">Cargando…</div>');
  document.body.appendChild(ov);
  try{
    const correo=opsSvMiCorreo(), desde=new Date(Date.now()-45*86400000).toISOString();
    const consultas=[opsDb().collection(OPS_COL_FOLIOS).where('tecnicoResponsableCorreo','==',correo).get()];
    if(_opsServTecId)consultas.push(opsDb().collection(OPS_COL_FOLIOS).where('tecnicosAsignadosIds','array-contains',_opsServTecId).get());
    const snaps=await fmConTiempo(Promise.all(consultas),25000);
    const mapa=new Map(); snaps.forEach(function(sn){sn.docs.forEach(function(d){mapa.set(d.id,Object.assign({id:d.id},d.data()));});});
    const lista=[...mapa.values()].map(function(f){
      const mias=(f.atenciones||[]).filter(function(v){return v&&(String(v.correo||'').toLowerCase()===correo||(_opsServTecId&&v.tecnicoId===_opsServTecId));});
      const v=mias[mias.length-1]; const cierre=f.fechaSolucion||(v&&v.fin)||'';
      return {f:f,v:v,cierre:cierre};
    }).filter(function(x){return x.f.cancelado!==true&&x.cierre&&x.cierre>=desde;}) // 11-nov-2026: los cancelados ya no salen en su historial.sort(function(a,b){return String(b.cierre).localeCompare(String(a.cierre));});
    const est={por_revisar:['Por revisar','#B45309','#FEF3C7'],en_revision:['En revisión','#1D4ED8','#DBEAFE'],revisado:['Revisado','#15803D','#DCFCE7']};
    const cola=_fmColaN?'<div style="background:#FFF7ED;border-radius:10px;padding:9px 11px;margin-bottom:8px;font-size:12px;color:#9A3412"><b>'+_fmColaN+'</b> cierre(s) siguen guardados en tu teléfono esperando señal.</div>':'';
    ov.innerHTML=marco(cola+(lista.length?lista.map(function(x){
      const f=x.f, v=x.v||{}, r=(f.revisionCierre||{}), e=est[r.estatus]||est.por_revisar, pol=fmOpsEsPoliza(f);
      const resTxt=f.fechaSolucion?'Terminado':v.resultado==='no_finalizado'?'Sin terminar':v.resultado==='no_realizado'?'No se realizó':'—';
      return '<div style="border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:8px">'+
        '<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><span style="font-size:9.5px;font-weight:900;color:#fff;background:'+(pol?'#7C3AED':'#1D2E73')+';padding:2px 6px;border-radius:6px">'+(pol?'PÓLIZA':'SERV. TÉC.')+'</span>'+(f.noProgramado?'<span style="font-size:9.5px;font-weight:900;color:#9A3412;background:#FFEDD5;padding:2px 6px;border-radius:6px">NO PROGRAMADO</span>':'')+'<span style="margin-left:auto;font-size:10.5px;font-weight:800;color:'+e[1]+';background:'+e[2]+';padding:2px 8px;border-radius:6px">'+e[0]+'</span></div>'+
        '<div style="font-size:13px;font-weight:800;color:#0A1628">'+opsSvEsc(f.estacion||'')+'</div>'+
        '<div style="font-size:11.5px;color:#475569">'+opsSvEsc([new Date(x.cierre).toLocaleDateString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),(f.osTecnico||f.folioOS)?'O.S. '+(f.osTecnico||f.folioOS):'',resTxt].filter(Boolean).join(' · '))+'</div>'+
        (v.detalle?'<div style="font-size:11.5px;color:#334155;margin-top:4px">'+opsSvEsc(v.detalle)+'</div>':'')+
        '<div style="font-size:11px;color:#64748B;margin-top:4px">Evidencias: '+((v.evidencias||{}).documentos||0)+' O.S., '+((v.evidencias||{}).fotos||0)+' fotos'+((v.evidencias||{}).videos?', video':'')+((v.evidencias||{}).firma?', firma':'')+'</div>'+
        (r.nota&&r.estatus!=='por_revisar'?'<div style="font-size:11px;color:#1D4ED8;margin-top:4px">Nota de Operaciones: '+opsSvEsc(r.nota)+'</div>':'')+
      '</div>';}).join(''):'<div style="font-size:12.5px;color:#94A3B8;padding:12px 0">No has cerrado servicios en los últimos 45 días.</div>'));
  }catch(e){console.warn('[cerrados]',e);ov.innerHTML=marco('<div style="font-size:12.5px;color:#B91C1C;padding:12px 0">No se pudo cargar. Revisa tu conexión.</div>');}
};

// ── Servicio NO programado (21-oct-2026): guardias, llamadas y visitas espontáneas.
// El técnico lo da de alta aquí mismo (como en Connecteam), llena el cierre completo y
// Operaciones lo ve en "Revisión de cierres" con la etiqueta NO PROGRAMADO.
let _fmNP=null, _fmNPCat=null;
// ── Evitar servicios duplicados (23-dic-2026, Glen) ──
// Muchos técnicos subían como «no programado» algo que sí estaba programado: el original se quedaba abierto y
// salía dos veces. Al elegir la estación se muestran sus servicios abiertos; si es uno de esos, se cierra ESE.
function fmFoliosDeTexto(t){
  const s=String(t||'').toUpperCase(), out=[];
  const resto=s.replace(/MC[\s-]*(\d{5,8})/g,function(_,n){out.push('MC'+n.replace(/^0+/,'').padStart(7,'0'));return ' ';});
  (resto.match(/(^|[^A-Z0-9])\d{6}(?![A-Z0-9])/g)||[]).forEach(function(x){out.push(x.replace(/\D/g,''));});
  return out.filter(function(x,i){return out.indexOf(x)===i;});
}
function fmEstClave(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/petro\s*(seven|siete|7)|oxxo\s*gas|estacion|servicio|cuu/g,'').replace(/[^a-z0-9]/g,'');}
function fmMismaEstacion(a,b){
  if(a.estacionCatalogoId&&b.estacionCatalogoId&&String(a.estacionCatalogoId)===String(b.estacionCatalogoId))return true;
  if(a.estacionPermiso&&b.estacionPermiso&&opsSvNorm(a.estacionPermiso)===opsSvNorm(b.estacionPermiso))return true;
  const x=fmEstClave(a.estacion), y=fmEstClave(b.estacion);
  return x.length>3&&y.length>3&&(x.indexOf(y)>=0||y.indexOf(x)>=0);
}
function fmHojaResuelta(f){return /^(RESUELTO|NO CORRESPONDE)$/i.test(String(f.hojaEstatus||'').trim());}
function fmNPAbiertosEn(e){
  if(!e||!_opsFoliosMapa)return [];
  const hoy=Date.now(), ref={estacionCatalogoId:e.id,estacionPermiso:e.permiso,estacion:''};
  return Array.from(_opsFoliosMapa.values()).filter(function(f){
    if(f.fechaSolucion||f.cancelado===true||f.esTareaExtra||fmHojaResuelta(f)||_fmColaIds.has(f.id))return false;
    if(f.tipoFolio==='inspeccion'||f.tipoFolio==='laboratorio'||f.conceptoGeneral==='Guardia'||f.conceptoGeneral==='Atención a folios')return false;
    if(!fmMismaEstacion(f,ref))return false;
    const d=(new Date(f.fechaProgramada||f.fechaSolicitud||f.creadoEn||0).getTime()-hoy)/86400000;
    return d>=-45&&d<=7;
  }).sort(function(a,b){
    const ma=opsSvEsMio(a,opsSvMiCorreo())?0:1, mb=opsSvEsMio(b,opsSvMiCorreo())?0:1;
    return ma-mb||String(b.fechaProgramada||b.fechaSolicitud||'').localeCompare(String(a.fechaProgramada||a.fechaSolicitud||''));
  }).slice(0,8);
}
function fmNPDupHTML(n){
  if(!n.dups||!n.dups.length)return '';
  if(n.dupOtro)return '<div style="font-size:12px;color:#166534;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px;padding:9px 11px;margin-bottom:12px">Marcaste que es otro trabajo. <button type="button" onclick="fmNPDupOtro(false)" style="border:none;background:none;color:#1D2E73;font-family:inherit;font-weight:800;text-decoration:underline">Ver los abiertos</button></div>';
  return '<div style="border:2px solid #EA580C;background:#FFF7ED;border-radius:12px;padding:11px;margin-bottom:12px"><div style="font-size:13.5px;font-weight:900;color:#9A3412">Esta estación ya tiene '+(n.dups.length===1?'un servicio abierto':n.dups.length+' servicios abiertos')+'</div><div style="font-size:12px;color:#7C2D12;margin:3px 0 9px">¿Vas a hacer uno de estos? Toca «Es este» para no registrarlo dos veces.</div>'+
    n.dups.map(function(f){
      const que=(f.serviciosProgramados||[]).length||f.categoriaServicio?opsSvTipo(f):'', det=String(f.queSeFueAHacer||f.tareaFolio||f.comentarios||'').replace(/\s+/g,' ').slice(0,110);
      const quien=(f.tecnicosAsignadosNombres||[]).filter(Boolean).join(', ')||f.tecnicoResponsableNombre||'Sin técnico';
      return '<div style="background:#fff;border:1px solid #FED7AA;border-radius:10px;padding:9px 11px;margin-bottom:7px"><div style="font-weight:800;color:#0A1628;font-size:13px">'+opsSvEsc(que||det||'Servicio')+'</div>'+(que&&det?'<div style="font-size:11.5px;color:#475569">'+opsSvEsc(det)+'</div>':'')+
        '<div style="font-size:11px;color:#64748B;margin:2px 0 7px">'+opsSvEsc([f.folioClienteId?'Folio '+f.folioClienteId:'',opsSvFecha(f.fechaProgramada||f.fechaSolicitud),quien].filter(Boolean).join(' · '))+'</div>'+
        '<button type="button" onclick="fmNPEsEste(\''+opsSvEsc(f.id)+'\',this)" style="width:100%;padding:10px;border:none;border-radius:9px;background:#EA580C;color:#fff;font-family:inherit;font-size:13px;font-weight:800">Es este</button></div>';
    }).join('')+
    '<button type="button" onclick="fmNPDupOtro(true)" style="width:100%;padding:10px;border:1.5px solid #CBD5E1;border-radius:9px;background:#fff;color:#334155;font-family:inherit;font-size:13px;font-weight:800">No, es otro trabajo</button></div>';
}
function fmNPRepintar(){const m=document.getElementById('fm-np-motivo');const v=m?m.value:'';fmNPPintar();const m2=document.getElementById('fm-np-motivo');if(m2)m2.value=v;}
window.fmNPDupOtro=function(si){if(!_fmNP)return;_fmNP.dupOtro=!!si;fmNPRepintar();};
window.fmNPEsEste=async function(id,btn){
  const f=_opsFoliosMapa&&_opsFoliosMapa.get(id); if(!f)return;
  if(f.fechaSolucion||f.cancelado===true){alert('Ese servicio ya se cerró o se canceló. Elige otro o toca «No, es otro trabajo».');if(_fmNP){_fmNP.dups=fmNPAbiertosEn(_fmNP.est);fmNPRepintar();}return;}
  if(btn){btn.disabled=true;btn.textContent='Abriendo…';}
  try{
    const ahora=new Date().toISOString(), quien=opsSvMiNombre(), correo=opsSvMiCorreo(), mio=opsSvEsMio(f,correo), c={};
    if(!f.iniciadoEn){c.iniciadoEn=ahora;c.iniciadoPor=quien;c.iniciadoDesde='app_flotilla';}
    if(!f.primerArriboEn)c.primerArriboEn=ahora;
    if(f.pendienteReasignar)c.pendienteReasignar=null;
    if(!mio){
      c.tecnicosAsignadosIds=(f.tecnicosAsignadosIds||[]).concat([_opsServTecId]);
      c.tecnicosAsignadosNombres=(f.tecnicosAsignadosNombres||[]).concat([quien]);
      if(!f.tecnicoResponsableId){c.tecnicoResponsableId=_opsServTecId;c.tecnicoResponsableNombre=quien;c.tecnicoResponsableCorreo=correo;}
      c.seSumoDesdeApp=(f.seSumoDesdeApp||[]).concat([{id:_opsServTecId,nombre:quien,en:ahora}]);
    }
    if(Object.keys(c).length)await opsDb().collection(OPS_COL_FOLIOS).doc(id).update(c);
    const g=Object.assign({},f,c); _opsFoliosMapa.set(id,g);
    misOpsServ=misOpsServ.filter(function(x){return x.id!==id;}).concat([g]);
    if(!mio){
      try{await opsSvComentario(id,quien+' lo tomó desde «Servicio no programado» de la app: ya estaba abierto y no se registró dos veces.','asignacion');}catch(x){}
      try{await opsSvAvisarAdmins('ops_tecnico_inicio',quien+' tomó el servicio abierto de '+opsSvTitulo(f)+' (no estaba asignado a él).',id);}catch(x){}
    }
    document.getElementById('fm-np')?.remove(); _fmNP=null;
    fmOpsServTerminar(id);
  }catch(x){console.error('[es este]',x);if(btn){btn.disabled=false;btn.textContent='Es este';}alert('No se pudo abrir ese servicio. Revisa tu señal e intenta de nuevo.');}
};
// Al terminar con un folio de cliente que ya existía abierto en otro registro de la MISMA estación, se cierra también ese.
async function fmLigarMismoFolio(f,id,P,quien,ahora){
  if(!_opsFoliosMapa)return 0;
  const ids=fmFoliosDeTexto([P.idFolio,f.folioClienteId].filter(Boolean).join(' ')); if(!ids.length)return 0;
  let n=0; const os=P.osNum||f.osTecnico||f.folioOS||null;
  for(const g of Array.from(_opsFoliosMapa.values())){
    if(g.id===id||g.fechaSolucion||g.cancelado===true||g.tipoFolio==='inspeccion')continue;
    const iguales=fmFoliosDeTexto([g.folioClienteId,g.folioClienteCapturado].filter(Boolean).join(' ')).filter(function(x){return ids.indexOf(x)>=0;});
    if(!iguales.length)continue;
    if(!fmMismaEstacion(f,g)){try{await opsSvAvisarAdmins('ops_revisar_folio','Revisar folio '+iguales[0]+': '+quien+' lo cerró en '+(f.estacion||'')+', pero está abierto en '+(g.estacion||'')+'. No se cerró solo.',g.id);}catch(x){} continue;}
    const at=f.iniciadoEn&&(!g.fechaSolicitud||new Date(f.iniciadoEn)>=new Date(g.fechaSolicitud))?f.iniciadoEn:ahora;
    const c={fechaSolucion:ahora,fechaAtencion:at,completadoEn:ahora,completadoPor:quien,finalizadoDesde:'ligado_mismo_folio_app',ligadoAServicio:{id:id,os:os,por:quien,en:ahora},iniciadoEn:null,pausaActiva:null,pendienteReasignar:null};
    if(!g.osTecnico&&os)c.osTecnico=os;
    if(!(g.tecnicosAsignadosIds||[]).length&&_opsServTecId){c.tecnicosAsignadosIds=[_opsServTecId];c.tecnicosAsignadosNombres=[quien];}
    if(!g.tecnicoResponsableId&&_opsServTecId){c.tecnicoResponsableId=_opsServTecId;c.tecnicoResponsableNombre=quien;}
    await opsDb().collection(OPS_COL_FOLIOS).doc(g.id).update(c); n++;
    try{await opsSvComentario(g.id,'Cerrado junto con el servicio que terminó '+quien+(os?' (O.S. '+os+')':'')+': es el mismo folio '+iguales.join(', ')+'.','finalizado');}catch(x){}
  }
  return n;
}
// ── Candado: una hoja de O.S. = un solo cierre (23-dic-2026, Glen) ──
// El aviso de arriba solo ve servicios ABIERTOS. Esto busca lo que el técnico YA CERRÓ (45 días): si es la misma
// O.S. en la misma estación, no se crea otro cierre; las evidencias nuevas se agregan al que ya existe.
// El mismo número en OTRA estación sí se permite. Dos servicios programados por Operaciones no se juntan.
function fmOsClave(v){
  const s=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^(OS|CHH|FOLIO|NO)+(?=\d)/,'').replace(/^0+/,'');
  return /\d{3,}/.test(s)?s:'';
}
async function fmBuscarOsCerrada(f,osNum){
  const clave=fmOsClave(osNum); if(!clave||!f)return null;
  const correo=opsSvMiCorreo(), desde=new Date(Date.now()-45*86400000).toISOString(), mapa=new Map();
  const qs=[opsDb().collection(OPS_COL_FOLIOS).where('tecnicoResponsableCorreo','==',correo).get()];
  if(_opsServTecId)qs.push(opsDb().collection(OPS_COL_FOLIOS).where('tecnicosAsignadosIds','array-contains',_opsServTecId).get());
  (await fmConTiempo(Promise.all(qs),25000)).forEach(function(sn){sn.docs.forEach(function(d){mapa.set(d.id,Object.assign({},d.data(),{id:d.id}));});});
  const nom=fmEstClave(f.estacion);
  return Array.from(mapa.values()).filter(function(g){
    if(g.id===f.id||!g.fechaSolucion||String(g.fechaSolucion)<desde||g.cancelado===true||g.esTareaExtra||g.ligadoAServicio)return false;
    if(!f.noProgramado&&!g.noProgramado)return false;
    if(fmOsClave(g.osTecnico||g.folioOS)!==clave)return false;
    return fmMismaEstacion(f,g)||(!!nom&&nom===fmEstClave(g.estacion));
  }).sort(function(a,b){return String(a.fechaSolucion).localeCompare(String(b.fechaSolucion));})[0]||null;
}
// El registro que sobraba: si lo dio de alta el técnico se cancela como duplicado; si lo programó Operaciones
// queda cerrado y ligado al cierre bueno.
async function fmCerrarSobrante(P,quien,ahora){
  if(!P.destinoId||P.destinoId===P.id||P.hecho.sobrante)return;
  const ref=opsDb().collection(OPS_COL_FOLIOS).doc(P.id), sn=await fmConTiempo(ref.get(),25000);
  const g=Object.assign({id:P.id},(sn&&sn.data&&sn.data())||{});
  if(!g.fechaSolucion&&g.cancelado!==true){
    const liga={id:P.destinoId,os:P.osNum||null,por:quien,en:ahora};
    if(g.noProgramado){
      await fmConTiempo(ref.update({cancelado:true,motivoCancelacion:'Duplicado: la O.S. '+P.osNum+' de esta estación ya estaba cerrada. Las evidencias se agregaron a ese cierre.',duplicadoDe:liga,iniciadoEn:null,pausaActiva:null}),30000);
    }else{
      await fmConTiempo(ref.update({fechaSolucion:ahora,fechaAtencion:g.iniciadoEn||ahora,completadoEn:ahora,completadoPor:quien,finalizadoDesde:'ligado_misma_os_app',ligadoAServicio:liga,osTecnico:P.osNum||null,iniciadoEn:null,pausaActiva:null,pendienteReasignar:null}),30000);
      try{await fmOpsCerrarCuadrilla(g,P.id,quien,ahora);}catch(e){console.warn('[OPS cuadrilla]',e);}
      try{await fmComisionesAlTerminar(P.id,g,quien);}catch(e){console.warn('[comisiones]',e);}
    }
  }
  P.hecho.sobrante=true; if(P.enCola){try{await fmColaGuardar(P);}catch(e){}}
}
function fmOpsNoProgBtnHTML(){
  if(!window.tcOpsCompat||!_opsServTecId)return '';
  const cola=_fmColaN?'<div style="background:#FFF7ED;border:1.5px solid #FDBA74;border-radius:12px;padding:11px 13px;margin-bottom:12px;font-size:12.5px;color:#9A3412;line-height:1.45"><b>'+_fmColaN+' cierre(s) guardado(s) en tu teléfono</b>, esperando señal para subirse. No borres la app ni sus datos.<button onclick="fmColaProcesar(true)" style="display:block;width:100%;margin-top:8px;padding:9px;border:none;border-radius:8px;background:#EA580C;color:#fff;font-family:inherit;font-size:12.5px;font-weight:800">Subir ahora</button></div>':'';
  return cola+'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">'+
    '<button onclick="fmAgendaAbrir()" style="padding:11px;background:#EEF2FF;border:1.5px solid #C7D2FE;border-radius:12px;font-family:inherit;font-size:12.5px;font-weight:800;color:#1D2E73">Mi agenda (semana / mes)</button>'+
    '<button onclick="fmCerradosAbrir()" style="padding:11px;background:#F0FDF4;border:1.5px solid #BBF7D0;border-radius:12px;font-family:inherit;font-size:12.5px;font-weight:800;color:#166534">Mis servicios cerrados</button></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px"><button onclick="fmComisionesAbrir()" style="padding:11px;background:#FFFBEB;border:1.5px solid #FDE68A;border-radius:12px;font-family:inherit;font-size:12.5px;font-weight:800;color:#92400E">Mis comisiones</button>'+
    '<button onclick="fmGarAbrir(null)" style="padding:11px;background:#FEF2F2;border:1.5px solid #FECACA;border-radius:12px;font-family:inherit;font-size:12.5px;font-weight:800;color:#B91C1C">Reportar garantía</button></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px"><button onclick="fmDanoAbrir()" style="padding:11px;background:#FEF2F2;border:1.5px solid #FECACA;border-radius:12px;font-family:inherit;font-size:12.5px;font-weight:800;color:#B91C1C">Reportar daño adicional</button>'+
    '<button onclick="fmHerrAbrir()" style="padding:11px;background:#EEF2FF;border:1.5px solid #C7D2FE;border-radius:12px;font-family:inherit;font-size:12.5px;font-weight:800;color:#3730A3">Pedir o reemplazar herramienta</button></div>'+
    '<button onclick="fmAmpliacionAbrir()" style="width:100%;padding:11px;margin-bottom:10px;background:#F0F9FF;border:1.5px solid #BAE6FD;border-radius:12px;font-family:inherit;font-size:12.5px;font-weight:800;color:#075985">Pedir más días (ampliar estancia)</button>'+
    '<button onclick="fmOpsNoProgAbrir()" style="width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;margin-bottom:14px;background:#fff;border:1.5px dashed #1D2E73;border-radius:12px;font-family:inherit;font-size:13px;font-weight:800;color:#1D2E73;cursor:pointer">+ Servicio no programado (guardia, llamada o visita)</button>';
}
async function fmNPCargarCatalogo(){
  if(_fmNPCat)return _fmNPCat;
  const sb=await fmvSb(); let todo=[], desde=0;
  for(let i=0;i<10;i++){
    const r=await sb.from('estaciones_servicio').select('id,nombre_comercial,razon_social,permiso,municipio,direccion_normalizada,lat,lng,cliente_id').order('id').range(desde,desde+999);
    if(r.error)throw r.error; todo=todo.concat(r.data||[]); if(!r.data||r.data.length<1000)break; desde+=1000;
  }
  _fmNPCat=todo.filter(function(e){return e.nombre_comercial||e.razon_social;});
  return _fmNPCat;
}
const FM_NP_TIPOS=['Guardia','Llamada de emergencia','Visita espontánea','Servicio correctivo','Otro'];
window.fmOpsNoProgAbrir=async function(){
  _fmNP={tipo:null,est:null,libre:false,busca:''};
  document.getElementById('fm-np')?.remove();
  const ov=document.createElement('div'); ov.id='fm-np';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML='<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px;font-size:13px;color:#475569">Cargando estaciones…</div>';
  document.body.appendChild(ov);
  try{await fmNPCargarCatalogo();}catch(e){ov.remove();toast('No se pudo cargar el catálogo de estaciones. Revisa tu conexión.','err');return;}
  fmNPPintar();
};
function fmNPPintar(){
  const ov=document.getElementById('fm-np'); if(!ov||!_fmNP)return;
  const n=_fmNP, e=n.est;
  const dupHTML=fmNPDupHTML(n);
  const chip=function(t){const on=n.tipo===t;return '<button type="button" onclick="fmNPTipo(\''+t+'\')" style="padding:9px 12px;border-radius:20px;border:1.5px solid '+(on?'#1D2E73':'#CBD5E1')+';background:'+(on?'#EEF2FF':'#fff')+';font-family:inherit;font-size:12px;font-weight:800;color:#1D2E73">'+t+'</button>';};
  ov.innerHTML='<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 22px);max-height:92vh;overflow-y:auto">'+
    '<div style="font-size:15px;font-weight:900;color:#0A1628">Servicio no programado</div>'+
    '<div style="font-size:11.5px;color:#64748B;margin:3px 0 12px;line-height:1.45">Para guardias, llamadas o visitas que no te programó Operaciones. Lo das de alta aquí y enseguida llenas el cierre con todas las evidencias, igual que en Connecteam.</div>'+
    fmTermTit('A','¿Qué tipo de servicio es?',true)+'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">'+FM_NP_TIPOS.map(chip).join('')+'</div>'+
    fmTermTit('B','Estación de servicio',true)+
    (e?'<div style="display:flex;gap:8px;align-items:center;background:#EEF2FF;border-radius:10px;padding:9px 11px;margin-bottom:12px"><div style="flex:1"><div style="font-weight:800;color:#1D2E73">'+opsSvEsc(e.nombre_comercial||e.razon_social)+'</div><div style="font-size:11px;color:#475569">'+opsSvEsc([e.permiso,e.razon_social,e.municipio].filter(Boolean).join(' · '))+'</div></div><button type="button" onclick="fmNPCambiar()" style="border:none;background:#fff;border-radius:8px;padding:6px 10px;font-weight:700;color:#475569">Cambiar</button></div>'
     :(n.libre?'<input id="fm-np-libre" type="text" placeholder="Nombre de la estación o del lugar" style="'+FM_TERM_INP+'"><input id="fm-np-libre-mun" type="text" placeholder="Ciudad o municipio" style="'+FM_TERM_INP+'"><div style="font-size:11px;color:#92400E;margin:-6px 0 12px">Operaciones la dará de alta en el catálogo con los datos completos.</div>'
      :'<input type="text" autocomplete="off" placeholder="Busca por nombre, razón social, PL o ciudad" oninput="fmNPBuscar(this.value)" style="'+FM_TERM_INP+';margin-bottom:4px"><div id="fm-np-res" style="border:1px solid #E2E8F0;border-radius:10px;max-height:240px;overflow-y:auto;margin-bottom:12px"></div>'))+
    dupHTML+
    fmTermTit('C','¿Qué se fue a hacer?',true)+
    '<input id="fm-np-motivo" type="text" placeholder="Ej. No despacha el dispensario 3 / alarma de sensor" style="'+FM_TERM_INP+'">'+
    '<div id="fm-np-msg" style="font-size:12.5px;color:#B91C1C;font-weight:700;min-height:16px;margin-bottom:6px"></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px">'+
      '<button onclick="document.getElementById(\'fm-np\').remove()" style="padding:12px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:13px;font-weight:800;color:#334155">Cancelar</button>'+
      '<button id="fm-np-btn" onclick="fmNPCrear()" style="padding:12px;border-radius:10px;border:none;background:#1D2E73;font-family:inherit;font-size:13px;font-weight:800;color:#fff">Continuar al cierre</button>'+
    '</div></div>';
}
window.fmNPTipo=function(t){const m=document.getElementById('fm-np-motivo');const v=m?m.value:'';_fmNP.tipo=t;fmNPPintar();const m2=document.getElementById('fm-np-motivo');if(m2)m2.value=v;};
window.fmNPCambiar=function(){_fmNP.est=null;_fmNP.libre=false;_fmNP.dups=null;_fmNP.dupOtro=false;fmNPPintar();};
window.fmNPBuscar=function(q){
  const box=document.getElementById('fm-np-res'); if(!box)return;
  const nq=fmPolNorm(q).replace(/\s+/g,'');
  if(nq.length<2){box.innerHTML='';return;}
  const res=(_fmNPCat||[]).filter(function(e){return fmPolNorm([e.nombre_comercial,e.razon_social,e.permiso,e.municipio].join(' ')).replace(/\s+/g,'').indexOf(nq)>=0;})
    .sort(function(a,b){return String(a.nombre_comercial||a.razon_social).localeCompare(String(b.nombre_comercial||b.razon_social),'es');}).slice(0,25);
  box.innerHTML=res.map(function(e){return '<div onclick="fmNPElegir(\''+opsSvEsc(e.id)+'\')" style="padding:9px 11px;border-bottom:1px solid #F1F5F9;cursor:pointer"><div style="font-weight:800;color:#1D2E73;font-size:13px">'+opsSvEsc(e.nombre_comercial||e.razon_social)+'</div><div style="font-size:11px;color:#64748B">'+opsSvEsc([e.permiso||'sin PL',e.municipio].filter(Boolean).join(' · '))+'</div></div>';}).join('')+
    '<div onclick="fmNPLibre()" style="padding:10px 11px;cursor:pointer;font-weight:800;color:#B45309;background:#FFFBEB;font-size:12.5px">No está en la lista</div>';
};
window.fmNPElegir=function(id){const m=document.getElementById('fm-np-motivo');const v=m?m.value:'';_fmNP.est=(_fmNPCat||[]).find(function(e){return e.id===id;})||null;_fmNP.dupOtro=false;_fmNP.dups=fmNPAbiertosEn(_fmNP.est);fmNPPintar();const m2=document.getElementById('fm-np-motivo');if(m2)m2.value=v;};
window.fmNPLibre=function(){_fmNP.libre=true;_fmNP.est=null;fmNPPintar();};
window.fmNPCrear=async function(){
  const n=_fmNP, msg=document.getElementById('fm-np-msg'), btn=document.getElementById('fm-np-btn');
  const err=function(t){if(msg)msg.textContent=t;};
  const motivo=(document.getElementById('fm-np-motivo')?.value||'').trim();
  const libre=(document.getElementById('fm-np-libre')?.value||'').trim(), libreMun=(document.getElementById('fm-np-libre-mun')?.value||'').trim();
  if(!n.tipo){err('Falta el punto A: tipo de servicio.');return;}
  if(!n.est&&!(n.libre&&libre)){err('Falta el punto B: estación de servicio.');return;}
  if(n.dups&&n.dups.length&&!n.dupOtro){err('Esta estación ya tiene servicios abiertos: toca «Es este» en el que corresponda o «No, es otro trabajo».');return;}
  if(motivo.length<4){err('Falta el punto C: qué se fue a hacer.');return;}
  if(btn){btn.disabled=true;btn.textContent='Creando…';}
  try{
    const e=n.est, ahora=new Date(), quien=opsSvMiNombre(), correo=opsSvMiCorreo();
    const loc=new Date(ahora.getTime()-ahora.getTimezoneOffset()*60000).toISOString().slice(0,16);
    let cliente=null;
    if(e&&e.cliente_id){try{const sb=await fmvSb();const r=await sb.from('clientes_catalogo').select('nombre_comercial,razon_social').eq('id',e.cliente_id).maybeSingle();if(r.data)cliente=r.data.nombre_comercial||r.data.razon_social;}catch(x){}}
    const datos={
      folioOS:'', estacion:e?(e.nombre_comercial||e.razon_social):libre, estacionCatalogoId:e?e.id:null,
      estacionRazonSocial:e?(e.razon_social||null):null, estacionPermiso:e?(e.permiso||null):null,
      estacionDireccion:e?([e.direccion_normalizada,e.municipio].filter(Boolean).join(', ')||null):(libreMun||null),
      estacionLat:e&&e.lat?e.lat:null, estacionLng:e&&e.lng?e.lng:null,
      clienteNombre:cliente||(e?(e.razon_social||null):null), tipoFolio:'servicio', categoriaServicio:n.tipo,
      comentarios:'Servicio no programado ('+n.tipo+'): '+motivo, queSeFueAHacer:motivo,
      fechaSolicitud:ahora.toISOString(), fechaProgramada:loc, fechaSolucion:null, iniciadoEn:ahora.toISOString(), primerArriboEn:ahora.toISOString(),
      tecnicoResponsableId:_opsServTecId, tecnicoResponsableNombre:quien, tecnicoResponsableCorreo:correo, responsable:quien,
      tecnicosAsignadosIds:[_opsServTecId], tecnicosAsignadosNombres:[quien],
      noProgramado:true, origen:'app_no_programado', creadoPor:quien, creadoEn:ahora.toISOString(),
      otroTrabajoQue:n.dupOtro&&n.dups&&n.dups.length?n.dups.map(function(x){return x.id;}):null,
      revisionCierre:{estatus:'por_revisar'}
    };
    const ref=await opsDb().collection(OPS_COL_FOLIOS).add(datos);
    const fid=ref.id||(ref&&ref.path&&ref.path.split('/').pop());
    if(!misOpsServ.some(function(x){return x.id===fid;}))misOpsServ.push(Object.assign({id:fid},datos));
    try{await opsSvAvisarAdmins('ops_no_programado',quien+' registró un servicio NO programado ('+n.tipo+') en '+datos.estacion+': '+motivo,fid);}catch(x){}
    document.getElementById('fm-np')?.remove();
    _fmNP=null;
    fmOpsServTerminar(fid);
  }catch(x){
    console.error('[no programado]',x);
    err('No se pudo crear. Revisa tu conexión e intenta de nuevo.');
    if(btn){btn.disabled=false;btn.textContent='Continuar al cierre';}
  }
};
// Servicio de VARIOS DÍAS (22-oct-2026, Glen): antes, al terminar el primer día de una
// programación de una semana, el servicio se cerraba completo y los días que faltaban se daban
// por terminados aunque no se hicieron. Ahora, si quedan días programados, el técnico elige
// «Terminé lo de HOY (sigue otro día)»: se guarda el avance y el servicio sigue abierto.
function fmDiaISO(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function fmOpsDiaFin(f){
  const dia=String(f.fechaProgramada||'').slice(0,10); if(!dia)return '';
  if(f.fechaFinProgramada&&String(f.fechaFinProgramada).slice(0,10)>dia)return String(f.fechaFinProgramada).slice(0,10);
  if(f.duracionUnidad==='dias'&&Number(f.duracionValor)>1){const dd=new Date(dia+'T12:00:00');dd.setDate(dd.getDate()+Math.ceil(Number(f.duracionValor))-1);return fmDiaISO(dd);}
  return dia;
}
function fmOpsQuedanDias(f){const fin=fmOpsDiaFin(f);return !!fin&&fin>fmDiaISO(new Date());}
// Tarea extra / favor (22-oct-2026): se cierra con "Listo, ya lo hice" y una nota opcional.
async function fmTareaExtraHecha(f){
  const nota=prompt('Tarea: '+(f.tareaFolio||f.categoriaServicio||'')+' · '+(f.estacion||'')+'\n\n¿Ya la hiciste? Escribe una nota si quieres (ej. lo recibió Laura).','');
  if(nota===null)return;
  const ahora=new Date().toISOString(), quien=opsSvMiNombre();
  try{
    await opsDb().collection(OPS_COL_FOLIOS).doc(f.id).update({fechaSolucion:ahora,completadoPor:quien,finalizadoDesde:'app_flotilla_tarea',iniciadoEn:null,pausaActiva:null,
      atenciones:(f.atenciones||[]).concat([{tecnicoId:_opsServTecId||null,nombre:quien,correo:opsSvMiCorreo(),inicio:f.iniciadoEn||null,fin:ahora,resultado:'finalizado',detalle:nota.trim()||'Tarea realizada',tareaExtra:true}])});
    try{await opsSvComentario(f.id,'[Tarea hecha] '+(nota.trim()||'Realizada')+'.','finalizado');}catch(e){}
    try{await opsSvAvisarAdmins('ops_tecnico_finalizado',quien+' terminó la tarea extra: '+(f.tareaFolio||'')+' ('+(f.estacion||'')+')'+(nota.trim()?' · '+nota.trim():''),f.id);}catch(e){}
    if(typeof toast==='function')toast('Tarea marcada como hecha','ok');
  }catch(e){alert('No se pudo guardar: '+(e.message||e)+'. Revisa tu señal.');}
}
window.fmOpsServTerminar=async function(id){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f)return;
  if(f.esTareaExtra)return fmTareaExtraHecha(f);
  window.__fmEv={orden_servicio:[],foto:[],pausa:[]}; window.__fmMf=[];
  window.__fmTermVideo=null; window.__fmTermMat=null;
  let sinOrden=false; try{sinOrden=await fmEvSinOrden(f);}catch(e){}
  window.__fmTermSinOrden=sinOrden;
  const esPol=fmOpsEsPoliza(f); window.__fmTermPoliza=esPol;
  document.getElementById('fm-ops-term')?.remove();
  const chips=function(lista,cont){return '<div id="'+cont+'" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">'+lista.map(function(m){return '<button type="button" onclick="fmOpsPausaMotivoSel(this,\''+cont+'\')" data-m="'+opsSvEsc(m)+'" style="padding:8px 10px;border-radius:20px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12px;font-weight:700;color:#334155">'+opsSvEsc(m)+'</button>';}).join('')+'</div>';};
  const ni=opsSvNombreInfo(f), e=ni.e||{};
  const cliente=f.clienteNombre||f.facturarA||e.razonSocial||f.estacionRazonSocial||'—';
  const fechaServ=f.iniciadoEn||f.fechaProgramada;
  const ro=function(n,t,v,ayuda){return fmTermTit(n,t,false)+'<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:9px 11px;font-size:13.5px;font-weight:700;color:#0A1628;margin-bottom:'+(ayuda?'3px':'12px')+'">'+opsSvEsc(v||'—')+'</div>'+(ayuda?'<div style="font-size:11px;color:#64748B;margin-bottom:12px">'+ayuda+'</div>':'');};
  const ov=document.createElement('div'); ov.id='fm-ops-term';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML=
    '<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 22px);max-height:92vh;overflow-y:auto">'+
      '<div style="font-size:15px;font-weight:900;color:#0A1628;margin-bottom:2px">Cerrar servicio · '+(esPol?'PÓLIZA':'SERVICIO TÉCNICO')+'</div>'+
      '<div style="font-size:11.5px;color:#64748B;margin-bottom:8px">'+opsSvEsc(opsSvTitulo(f))+' · '+opsSvEsc(opsSvTipo(f))+'</div>'+
      '<div style="font-size:11.5px;color:#1E3A8A;background:#EFF6FF;border-radius:10px;padding:9px 11px;margin-bottom:14px;line-height:1.45">Son los mismos datos que pedía Connecteam, en el mismo orden. <b>Nada se sube mientras llenas</b>: las fotos, el video y la firma se suben al expediente del servicio cuando tocas <b>«Guardar y cerrar servicio»</b>, al final.</div>'+
      (esPol?'<div style="font-size:12px;color:#5B21B6;background:#F5F3FF;border:1.5px solid #C4B5FD;border-radius:10px;padding:10px 11px;margin-bottom:14px;line-height:1.45"><b>Este servicio es PÓLIZA.</b> El checklist y las evidencias de la póliza se llenan en la app de Pólizas.<button type="button" onclick="fmOpsAbrirPolizas(\''+id+'\')" style="display:block;width:100%;margin-top:8px;padding:10px;border:none;border-radius:8px;background:#7C3AED;color:#fff;font-family:inherit;font-size:12.5px;font-weight:900">Abrir la app de Pólizas</button><label style="display:flex;gap:8px;align-items:center;margin-top:9px;font-weight:700"><input type="checkbox" id="fm-term-pol-ok" style="width:18px;height:18px"> Ya llené la póliza en la app de Pólizas</label><div id="fm-term-pol-auto"><div style="font-size:11.5px;color:#6D28D9;margin-top:8px">Buscando si ya guardaste la póliza en la app de Pólizas…</div></div></div>':'')+
      ro('1','Cliente',cliente)+
      ro('2','Fecha del servicio',opsSvFecha(fechaServ),f.iniciadoEn?'Hora real en que tocaste «Iniciar servicio».':'Fecha programada por Operaciones.')+
      ro('3','Razón social',e.razonSocial||f.estacionRazonSocial||cliente)+
      fmTermTit('4','No. folio / O.S.',true)+
      '<input id="fm-term-os" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" value="'+opsSvEsc(f.osTecnico||'')+'" oninput="fmOsVariasAviso(this)" placeholder="Código de UNA orden de servicio (ej. CHH-812/A)" style="'+FM_TERM_INP+'">'+
      '<div id="fm-term-os-aviso" style="display:'+(fmOsVarias(f.osTecnico)?'block':'none')+';font-size:11.5px;font-weight:700;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;border-radius:9px;padding:8px 10px;margin:-6px 0 12px;line-height:1.4">Solo va UNA orden de servicio por registro. Cada O.S. de otra estación se registra aparte con «Servicio no programado».</div>'+
      // 19-dic-2026: hoja CHH del talonario (flotilla-os.js): número rojo + piezas de su almacén, ligada a este servicio
      (window.flOsCierreHTML?window.flOsCierreHTML(f):'')+
      ((f.folioClienteId||f.folioOS)?'<div style="font-size:11px;color:#64748B;margin:-8px 0 12px">Folio de Operaciones: '+opsSvEsc([f.folioClienteId,f.folioOS].filter(Boolean).join(' · '))+'</div>':'')+
      (fmPideIdFolio(f)?'<div style="background:#FEF3C7;border:1.5px solid #FDE68A;border-radius:10px;padding:10px 12px;margin-bottom:12px">'+
        '<div style="font-size:12.5px;font-weight:900;color:#92400E;margin-bottom:4px">ID DEL FOLIO DEL CLIENTE — OBLIGATORIO</div>'+
        '<div style="font-size:11px;color:#92400E;margin-bottom:6px">Es el folio de ServiceNow, Fractal o el que te dio el cliente. Escríbelo aquí y también en la hoja de la orden de servicio. Sin este dato no se puede cerrar el servicio.'+(fmGrupoCliente(f)==='externos'?' Si de verdad este cliente no maneja folio, marca la casilla de abajo y explica por qué en el punto 7.':'')+'</div>'+
        '<input id="fm-term-idfolio" type="text" autocapitalize="characters" value="" placeholder="Ej. INC0012345" style="'+FM_TERM_INP+';margin-bottom:6px">'+
        '<label style="display:flex;gap:8px;align-items:flex-start;font-size:11.5px;color:#92400E"><input type="checkbox" id="fm-term-idexc" style="margin-top:2px"> Operaciones me autorizó un ID distinto al programado (queda registrado)</label>'+
        (fmGrupoCliente(f)==='externos'?'<label style="display:flex;gap:8px;align-items:flex-start;font-size:11.5px;color:#92400E;margin-top:6px"><input type="checkbox" id="fm-term-sinfolio" style="margin-top:2px"> Este cliente no maneja folio (lo explico en el punto 7)</label>':'')+'</div>':'')+
      ro('5','Estación de servicio',ni.titulo,'La ubicación GPS se toma sola cuando guardas, desde donde estás.')+
      '<div id="fm-term-bloq-fin">'+
        (sinOrden?fmTermTit('6','Orden de servicio',false)+'<div style="font-size:11.5px;color:#0E7490;background:#ECFEFF;border-radius:8px;padding:7px 10px;margin-bottom:12px">Este servicio no lleva orden de servicio: solo evidencia fotográfica.</div>'
          :fmEvPickerHTML('orden_servicio',fmTermTitTxt('6','Orden de servicio',!esPol),'Foto completa y clara de la orden de servicio en papel, ya firmada. Puedes subir varias si son varias hojas.'))+
      '</div>'+
      '<div style="font-size:12.5px;font-weight:800;color:#0A1628;margin-bottom:6px" id="fm-term-lbl">'+fmTermTitTxt('7','Descripción rápida del servicio realizado',false)+'</div>'+
      '<textarea id="fm-term-txt" rows="3" placeholder="Qué se hizo (ej. se cambió la tarjeta del dispensario 2 y se probó el despacho)." style="'+FM_TERM_INP+'"></textarea>'+
      '<div id="fm-term-mat-wrap">'+fmTermMaterialHTML()+'</div>'+
      fmTermTit('10','¿Se concluyó satisfactoriamente el servicio?',true)+
      (fmOpsQuedanDias(f)?'<div style="background:#EFF6FF;border:1.5px solid #BFDBFE;border-radius:10px;padding:9px 11px;margin-bottom:8px;font-size:12px;color:#1E3A8A;line-height:1.45"><b>Este servicio está programado hasta el '+opsSvEsc(fmOpsDiaFin(f).split('-').reverse().join('/'))+'.</b> Si solo terminaste el trabajo de hoy, elige <b>«Terminé lo de HOY»</b>: el servicio sigue abierto para los días que faltan.</div>'+
        '':'')+
      '<div id="fm-term-res" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:12px">'+
        (fmOpsQuedanDias(f)?'<button type="button" data-r="avance_dia" onclick="fmOpsTermRes(this)" style="grid-column:1/-1;padding:11px 4px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12.5px;font-weight:900;color:#1D4ED8">Terminé lo de HOY (sigue otro día)</button>':'')+
        '<button type="button" data-r="finalizado" onclick="fmOpsTermRes(this)" style="padding:11px 4px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12px;font-weight:800;color:#15803D">Sí</button>'+
        '<button type="button" data-r="no_finalizado" onclick="fmOpsTermRes(this)" style="padding:11px 4px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12px;font-weight:800;color:#B45309">No: se atendió, falta terminar</button>'+
        '<button type="button" data-r="no_realizado" onclick="fmOpsTermRes(this)" style="padding:11px 4px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12px;font-weight:800;color:#64748B">No: no se pudo realizar</button>'+
      '</div>'+
      '<div id="fm-term-nofin" style="display:none">'+fmTermTit('11','Si tu respuesta fue no, ¿por qué?',true)+chips(OPS_NO_FIN_MOTIVOS,'fm-term-motivos')+
        '<div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:10px 12px;margin:8px 0 12px">'+
          '<div style="font-size:12.5px;font-weight:900;color:#9A3412">¿Faltó material? Pídelo aquí (opcional)</div>'+
          '<div style="font-size:11.5px;color:#9A3412;margin:2px 0 6px">Busca la pieza por nombre o clave (catálogo real de Aspel). Operaciones la aprueba y se pide a Almacén. El servicio queda para reasignar: no te bloquea ni cuenta como atrasado.</div>'+
          '<input id="fm-mf-busca" placeholder="Ej. sensor de líquidos, regleta, 3433…" oninput="fmMfBuscar(this.value)" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #FDBA74;border-radius:10px;font-family:inherit;font-size:13px">'+
          '<div id="fm-mf-res"></div><div id="fm-mf-lista" style="margin-top:6px"></div>'+
          '<label style="display:block;margin-top:6px;font-size:12px;font-weight:800;color:#9A3412">Foto de la pieza (opcional) <input type="file" accept="image/*" id="fm-mf-foto" style="font-size:11.5px;margin-top:3px"></label>'+
        '</div></div>'+
      '<div id="fm-term-noreal" style="display:none">'+fmTermTit('11','Si tu respuesta fue no, ¿por qué?',true)+chips(OPS_NO_REAL_MOTIVOS,'fm-term-motivos2')+'</div>'+
      '<div id="fm-term-bloq-fotos">'+fmEvPickerHTML('foto',fmTermTitTxt('12','Evidencia del servicio realizado',!esPol),'Fotos del trabajo: antes y después, lo que se cambió o reparó, placas y precintos. Sube todas las que necesites.')+'</div>'+
      fmTermTit('13','Video de evidencia',false)+
      '<div id="fm-term-video" style="margin-bottom:12px">'+fmTermVideoHTML()+'</div>'+
      fmTermTit('14','Técnico auxiliar',false)+
      '<div id="fm-term-aux-box" style="margin-bottom:6px;font-size:12px;color:#64748B">Cargando técnicos…</div>'+
      '<input id="fm-term-aux" type="text" value="'+opsSvEsc(((f.tecnicosAsignadosNombres||[]).filter(function(n){return n&&n!==opsSvMiNombre();})).join(', '))+'" placeholder="Nombre del técnico que te apoyó (si aplica)" style="'+FM_TERM_INP+';display:none">'+
      fmTermTit('15','Firma de conformidad',!esPol)+
      '<input id="fm-term-firmante" type="text" placeholder="Nombre de quien firma (encargado de la estación)" style="'+FM_TERM_INP+'">'+
      '<div style="border:1.5px dashed #94A3B8;border-radius:10px;background:#F8FAFC;margin-bottom:6px"><canvas id="fm-term-firma" width="320" height="170" style="display:block;width:100%;height:170px;touch-action:none;border-radius:10px"></canvas></div>'+
      '<button type="button" onclick="limpiarFirma(\'fm-term-firma\')" style="padding:7px 14px;border-radius:8px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:12px;font-weight:700;color:#475569;margin-bottom:12px">Limpiar firma</button>'+
      '<div id="fm-term-msg" style="font-size:12.5px;color:#B91C1C;min-height:16px;margin:6px 0;font-weight:700"></div>'+
      '<div style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px">'+
        '<button onclick="document.getElementById(\'fm-ops-term\').remove()" style="padding:12px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:13px;font-weight:800;color:#334155">Cancelar</button>'+
        '<button id="fm-term-btn" onclick="fmOpsServGuardarTermino(\''+id+'\')" style="padding:12px;border-radius:10px;border:none;background:#1D2E73;font-family:inherit;font-size:13px;font-weight:800;color:#fff">Guardar y cerrar servicio</button>'+
      '</div>'+
    '</div>';
  document.body.appendChild(ov);
  initFirmaCanvas('fm-term-firma');
  fmTermCargarAlmacenes();
  fmTermCargarAuxiliares(f);
  if(window.flOsCierreIniciar){try{window.flOsCierreIniciar(f);}catch(e){console.warn('[O.S. CHH cierre]',e);}}
  window.__fmTermPolizaApp=null;
  if(esPol)fmOpsBuscarPolizaApp(f);
};
window.fmOpsPausaMotivoSel=function(b,cont){document.querySelectorAll('#'+cont+' button').forEach(function(x){x.style.background='#fff';x.style.borderColor='#CBD5E1';x.removeAttribute('data-on');});b.style.background='#FFF7ED';b.style.borderColor='#EA580C';b.setAttribute('data-on','1');};
window.fmOpsTermRes=function(b){
  document.querySelectorAll('#fm-term-res button').forEach(function(x){x.style.background='#fff';x.style.borderColor='#CBD5E1';x.removeAttribute('data-on');});
  const r=b.getAttribute('data-r');
  b.style.background=r==='finalizado'?'#F0FDF4':r==='no_finalizado'?'#FFF7ED':r==='avance_dia'?'#EFF6FF':'#F1F5F9'; b.style.borderColor=r==='finalizado'?'#15803D':r==='no_finalizado'?'#EA580C':r==='avance_dia'?'#1D4ED8':'#64748B'; b.setAttribute('data-on','1');
  const bt=document.getElementById('fm-term-btn'); if(bt)bt.textContent=r==='avance_dia'?'Guardar avance de hoy':'Guardar y cerrar servicio';
  const ver=function(idx,on){const e=document.getElementById(idx);if(e)e.style.display=on?'block':'none';};
  ver('fm-term-nofin',r==='no_finalizado'); ver('fm-term-noreal',r==='no_realizado');
};
// ¿El técnico escribió más de una O.S. en el punto 4? (comas, punto y coma, «y», diagonal entre
// números, o dos números de 3+ dígitos). Un código como «CHH-812/A» cuenta como una sola.
function fmOsVarias(v){
  const s=String(v||'').trim(); if(!s) return false;
  if(/\d\s*[,;\/]\s*\d|\d\s+y\s+\d|\d\s*-\s*\d{3,}/i.test(s)) return true;
  return (s.match(/\d{3,}/g)||[]).length>1;
}
window.fmOsVariasAviso=function(inp){
  const m=document.getElementById('fm-term-os-aviso'); if(!m) return;
  m.style.display=fmOsVarias(inp.value)?'block':'none';
};
window.fmOpsServGuardarTermino=async function(id){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f)return;
  const rb=document.querySelector('#fm-term-res button[data-on]');
  const txt=(document.getElementById('fm-term-txt')?.value||'').trim();
  const msg=document.getElementById('fm-term-msg'), btn=document.getElementById('fm-term-btn');
  const err=function(t){if(msg)msg.textContent=t;};
  const osNum=(document.getElementById('fm-term-os')?.value||'').trim();
  const esPol=!!window.__fmTermPoliza;
  if(!rb){err('Falta el punto 10: ¿Se concluyó satisfactoriamente el servicio?');return;}
  // 23-oct-2026 (Paloma e Idaly): la app se usa con libertad. Lo que falte ya NO bloquea el cierre:
  // se avisa, el técnico confirma y Operaciones ve en el servicio qué quedó pendiente.
  const faltan=[]; const blando=function(t){faltan.push(String(t).replace(/^Falta (el )?/,''));};
  const res=rb.getAttribute('data-r'), ev=window.__fmEv||{orden_servicio:[],foto:[]};
  // 26-nov-2026 (Glen): el No. de O.S. vuelve a ser OBLIGATORIO (bloquea). Revisión de cierres no podía
  // marcar DONE sin él y el servicio quedaba como «O.S. sin número».
  if(res!=='no_realizado'&&res!=='avance_dia'&&!osNum){err('Falta el punto 4: No. folio / O.S. Escribe el número de la orden de servicio en papel. Sin él no se puede cerrar.');document.getElementById('fm-term-os')?.focus();return;}
  // 19-nov-2026: UNA sola O.S. por servicio (esto sí bloquea). Antes se cerraban 15 O.S. de varias
  // estaciones en un solo registro y Operaciones tuvo que separarlas a mano.
  // 19-dic-2026: hoja CHH elegida en el punto 4 (flotilla-os.js). null = no es hoja CHH.
  const osChh=(res!=='no_realizado'&&res!=='avance_dia'&&window.flOsCierreDatos)?window.flOsCierreDatos():null;
  if(osChh&&osChh.error){err(osChh.error);return;}
  if(fmOsVarias(osNum)){err('En el punto 4 va UNA sola orden de servicio. Si hiciste varias, cierra aquí solo la de esta estación y registra cada una de las demás con «Servicio no programado» (una por O.S., con su hoja y sus fotos).');document.getElementById('fm-term-os')?.focus();return;}
  if(res==='finalizado'&&(ev.orden_servicio||[]).length>1){blando('Subiste '+ev.orden_servicio.length+' fotos de orden de servicio. Si son de O.S. distintas, cada una va en su propio servicio («Servicio no programado»). Si es una sola O.S. de varias hojas, está bien.');}
  // Candado del ID del folio (22-oct-2026, junta Operaciones): en folios de OXXO y Petro Seven el técnico
  // captura el ID de ServiceNow / Fractal que se publicó en WhatsApp y debe coincidir con el programado.
  let idFolio=null, idExc=false;
  if(res!=='no_realizado'&&res!=='avance_dia'&&fmPideIdFolio(f)){
    idFolio=(document.getElementById('fm-term-idfolio')?.value||'').trim().toUpperCase();
    idExc=!!document.getElementById('fm-term-idexc')?.checked;
    // 26-nov-2026 (Glen): el ID del folio del cliente es OBLIGATORIO (bloquea). En OXXO y Petro Seven
    // siempre; en otros clientes solo se libra marcando «no maneja folio» y explicándolo en el punto 7.
    if(!idFolio){
      const sinFolio=fmGrupoCliente(f)==='externos'&&!!document.getElementById('fm-term-sinfolio')?.checked;
      if(!sinFolio){err('Falta el ID del folio del cliente (ServiceNow / Fractal / cliente). Escríbelo igual que en la hoja de la O.S. Sin él no se puede cerrar.');document.getElementById('fm-term-idfolio')?.focus();return;}
      if(txt.length<10){err('Marcaste que el cliente no maneja folio: explica por qué en el punto 7.');return;}
      blando('Sin ID del folio: el técnico indica que el cliente no maneja folio.');
    }
    const norm=function(x){return String(x||'').toUpperCase().replace(/[^A-Z0-9]/g,'');};
    if(f.folioClienteId&&norm(idFolio)!==norm(f.folioClienteId)&&!idExc){blando('El ID '+idFolio+' no coincide con el folio programado ('+f.folioClienteId+'). Revisa la hoja. Si Operaciones autorizó otro, marca la casilla.');}
  }
  if(esPol&&res!=='no_realizado'&&res!=='avance_dia'&&!document.getElementById('fm-term-pol-ok')?.checked){blando('Es póliza: primero llénala en la app de Pólizas y marca «Ya llené la póliza en la app de Pólizas».');}
  const mb=document.querySelector(res==='no_realizado'?'#fm-term-motivos2 button[data-on]':'#fm-term-motivos button[data-on]');
  if(res==='finalizado'&&fmOpsQuedanDias(f)&&!confirm('Este servicio está programado hasta el '+fmOpsDiaFin(f).split('-').reverse().join('/')+'.\n\n¿Ya se terminó TODO el servicio?\n\nSi solo terminaste lo de hoy, cancela y elige «Terminé lo de HOY».'))return;
  if(res==='avance_dia'){
    if(!ev.foto.length){blando('Sube al menos una foto del avance de hoy.');}
    if(txt.length<10){blando('En el punto 7 explica qué se avanzó hoy y qué falta.');}
  }else if(res==='finalizado'){
    // 26-nov-2026 (Glen): la foto de la orden de servicio es OBLIGATORIA (bloquea).
    if(!esPol&&!window.__fmTermSinOrden&&!ev.orden_servicio.length){err('Falta el punto 6: foto de la Orden de servicio firmada. Sin ella no se puede cerrar.');return;}
    if(!esPol&&!ev.foto.length){blando('Falta el punto 12: Evidencia del servicio realizado (al menos una foto).');}
  }else if(res==='no_finalizado'){
    if(!mb){blando('Elige por qué no se finalizó.');}
    if(!esPol&&!ev.foto.length){blando('Falta el punto 12: Evidencia del servicio realizado (al menos una foto).');}
    if(txt.length<10){blando('En el punto 7 explica qué se hizo y qué falta (mínimo una frase).');}
  }else{
    if(!mb){blando('Elige por qué no se realizó.');}
    if(txt.length<5){blando('Escribe un detalle.');}
  }
  // Datos de SERVICIO TECNICO (antes en Connecteam): auxiliar, material, video y firma de conformidad
  let extra={auxiliar:null,material:null,firmante:null,firma:null};
  if(res!=='no_realizado'&&res!=='avance_dia'){
    const auxOtro=(document.getElementById('fm-term-aux')?.value||'').trim();
    const auxLista=fmTermAuxElegidos();
    const aux=auxLista.map(function(t){return t.nombre;}).concat(auxOtro?[auxOtro]:[]).join(', ');
    // Con hoja CHH, las piezas de su almacén contestan los puntos 8 y 9.
    const mat=osChh?(osChh.piezas.length?'chh':'no'):window.__fmTermMat;
    if(!esPol&&mat!=='si'&&mat!=='no'&&mat!=='chh'){blando('Falta el punto 8: ¿Se utilizó material de almacén?');}
    let almNom=null;
    if(mat==='si'){
      const sel=document.getElementById('fm-term-alm');
      almNom=sel&&sel.value?(sel.options[sel.selectedIndex].text||sel.value):(document.getElementById('fm-term-alm-txt')?.value||'').trim();
      if(!almNom){blando('Falta el punto 9: ¿De cuál almacén?');}
    }
    const matDet=(document.getElementById('fm-term-mat-det')?.value||'').trim();
    const firmante=(document.getElementById('fm-term-firmante')?.value||'').trim();
    const hayFirma=firmaTieneTrazo('fm-term-firma');
    if(!esPol&&!firmante){blando('Punto 15: escribe el nombre de quien firma de conformidad.');}
    if(!esPol&&!hayFirma){blando('Falta el punto 15: Firma de conformidad.');}
    const matChh=mat==='chh'?{usado:true,almacen:'Almacén Aspel '+(osChh.alm||'del técnico'),detalle:osChh.piezas.map(function(p){return p.cantidad+' × '+(p.descripcion||p.clave)+' ('+p.clave+')';}).join(', '),osChh:osChh.serie+' '+osChh.numero}:null;
    extra={auxiliar:aux||null,auxiliares:auxLista.length?auxLista:null,auxiliarOtro:auxOtro||null,material:matChh||((mat==='si'||mat==='no')?{usado:mat==='si',almacen:almNom,detalle:matDet||null}:null),firmante:firmante||null,firma:hayFirma?firmaExportar('fm-term-firma'):null};
  }
  if(faltan.length&&!confirm('Le falta esto al cierre:\n\n• '+faltan.join('\n• ')+'\n\n¿Cerrar de todos modos? Operaciones verá lo que faltó y te lo puede pedir después.'))return;
  // 23-dic-2026: ¿esta O.S. ya la cerró en esta estación? Si falla la búsqueda, se vuelve a revisar al subir.
  let destinoId=null, osRevisada=false;
  if(res==='finalizado'&&navigator.onLine&&fmOsClave(osNum)){
    const tBtn=btn?btn.textContent:''; if(btn){btn.disabled=true;btn.textContent='Revisando la O.S.…';}
    let ya=null; try{ya=await fmBuscarOsCerrada(f,osNum);osRevisada=true;}catch(e){console.warn('[O.S. repetida]',e);}
    if(btn){btn.disabled=false;btn.textContent=tBtn;}
    if(ya){
      if(!confirm('La O.S. '+osNum+' de '+(ya.estacion||'esta estación')+' ya está cerrada desde el '+opsSvFecha(ya.fechaSolucion)+'.\n\nNo se puede registrar dos veces.\n\n• ACEPTAR: agregar estas fotos y datos a ese cierre.\n• CANCELAR: corregir el número de O.S.')){err('La O.S. '+osNum+' ya está cerrada en esta estación. Revisa el número en tu hoja.');document.getElementById('fm-term-os')?.focus();return;}
      destinoId=ya.id;
    }
  }
  const P={destinoId:destinoId,osRevisada:osRevisada,id:id,res:res,motivo:mb?mb.getAttribute('data-m'):null,txt:txt,osNum:osNum,esPol:esPol,extra:extra,idFolio:idFolio,idExc:idExc,osChh:osChh||null,
    ev:{orden_servicio:(ev.orden_servicio||[]).slice(),foto:(ev.foto||[]).slice()},faltantes:faltan.slice(),materialFaltante:res==='no_finalizado'?(window.__fmMf||[]).slice():[],fotoMf:res==='no_finalizado'?((document.getElementById('fm-mf-foto')||{}).files||[])[0]||null:null,
    video:window.__fmTermVideo?{blob:window.__fmTermVideo.blob,nombre:window.__fmTermVideo.nombre,mime:window.__fmTermVideo.mime}:null,
    polizaApp:window.__fmTermPolizaApp||null,titulo:opsSvTitulo(f),capturadoEn:new Date().toISOString(),hecho:{},ub:null};
  if(btn){btn.disabled=true;btn.textContent='Leyendo ubicación…';}
  try{P.ub=await herrObtenerUbicacion();}catch(e){}
  const limpiar=function(){
    window.__fmEv={orden_servicio:[],foto:[],pausa:[]};
    if(window.__fmTermVideo&&window.__fmTermVideo.url){try{URL.revokeObjectURL(window.__fmTermVideo.url);}catch(e){}}
    window.__fmTermVideo=null; window.__fmTermMat=null;
    document.getElementById('fm-ops-term')?.remove();
  };
  const aCola=async function(texto){
    try{await fmColaGuardar(P);}catch(qe){console.error('[cola]',qe);err('No hay señal y tampoco se pudo guardar en el teléfono. No cierres esta ventana; intenta de nuevo en un momento.');if(btn){btn.disabled=false;btn.textContent='Guardar y cerrar servicio';}return;}
    limpiar(); toast(texto,'ok'); fmColaRefrescarUI();
  };
  if(!navigator.onLine){await aCola('Sin señal: el cierre quedó GUARDADO EN TU TELÉFONO y se sube solo en cuanto regrese la conexión.');return;}
  try{
    const r=await fmCierreSubir(P,function(t){if(btn)btn.textContent=t;});
    limpiar();
    if(r.osChhAviso)toast('El servicio se guardó. '+r.osChhAviso,'err');
    else if(r.videoFallo)toast('El servicio se guardó, pero el video no se pudo subir. Avisa a Operaciones.','err');
    else if(r.fusion)toast('Listo: tus evidencias se agregaron al cierre que ya existía. No se duplicó.','ok');
    else toast(res==='finalizado'?('Servicio finalizado con evidencias. Se avisó a Operaciones.'+(r.nCuadrilla?' También se cerró para tu compañero de cuadrilla.':'')):'Registrado. Se avisó a Operaciones.','ok');
  }catch(e){
    console.error('[OPS cerrar visita]',e);
    if(fmEsErrorRed(e)){await aCola('La señal está débil: el cierre quedó GUARDADO EN TU TELÉFONO y se sube solo en cuanto haya buena conexión.');return;}
    err(/bucket|row-level|policy|not found|mime/i.test(String(e&&e.message||''))?'No se pudieron subir las fotos (almacenamiento). Avisa a Sistemas.':'No se pudo guardar. Intenta de nuevo (las fotos siguen aquí).');
    if(btn){btn.disabled=false;btn.textContent='Guardar y cerrar servicio';}
  }
};

// ══ Subida del cierre (21-oct-2026) ══
// Se usa al cerrar con señal y también para subir después los cierres guardados en el teléfono.
// Cada paso queda marcado (P.hecho) para que un reintento nunca suba dos veces la misma foto,
// y la visita se identifica por su hora de captura para no duplicarla en el servicio.
function fmEsErrorRed(e){const m=String(e&&(e.message||e.code||e)||'');return !navigator.onLine||/failed to fetch|networkerror|network|timeout|tiempo|offline|unavailable|load failed|internet|ECONN|aborted/i.test(m);}
function fmConTiempo(pr,ms){return Promise.race([pr,new Promise(function(_,ko){setTimeout(function(){ko(new Error('timeout'));},ms);})]);}
async function fmCierreSubir(P,prog){
  prog=prog||function(){};
  const res=P.res, extra=P.extra||{}, quien=opsSvMiNombre(), correo=opsSvMiCorreo(), ahora=P.capturadoEn;
  let id=P.destinoId||P.id;
  const marcar=async function(k){P.hecho[k]=true; if(P.enCola){try{await fmColaGuardar(P);}catch(e){}}};
  prog('Revisando el servicio…');
  let snap=await fmConTiempo(opsDb().collection(OPS_COL_FOLIOS).doc(id).get(),25000);
  let f=Object.assign({id:id},(snap&&snap.data&&snap.data())||{});
  // Cierres guardados sin señal: la O.S. repetida se revisa aquí, antes de subir nada (una sola vez).
  if(res==='finalizado'&&!P.destinoId&&!P.osRevisada&&!f.fechaSolucion&&!P.hecho.orden&&!P.hecho.foto&&fmOsClave(P.osNum)){
    let ya=null; try{ya=await fmBuscarOsCerrada(f,P.osNum);P.osRevisada=true;}catch(e){if(fmEsErrorRed(e))throw e;console.warn('[O.S. repetida]',e);}
    if(ya){
      P.destinoId=id=ya.id; if(P.enCola){try{await fmColaGuardar(P);}catch(e){}}
      snap=await fmConTiempo(opsDb().collection(OPS_COL_FOLIOS).doc(id).get(),25000);
      f=Object.assign({id:id},(snap&&snap.data&&snap.data())||{});
    }
  }
  const fusion=!!P.destinoId&&P.destinoId!==P.id;
  if((f.atenciones||[]).some(function(v){return v&&v.fin===ahora&&String(v.correo||'').toLowerCase()===correo;})){
    if(fusion)await fmCerrarSobrante(P,quien,ahora);
    // El cierre ya estaba guardado; solo falta ligar la hoja CHH si se cortó la señal en ese paso.
    if(P.osChh&&!P.hecho.osChh&&window.flOsVincularCierre){
      const ni=opsSvNombreInfo(f), e=ni.e||{};
      await fmConTiempo(window.flOsVincularCierre(P.osChh,{servicioId:id,titulo:P.titulo||opsSvTitulo(f),estacion:ni.titulo||null,razonSocial:e.razonSocial||f.estacionRazonSocial||f.clienteNombre||null,fecha:f.iniciadoEn||ahora,trabajo:P.txt||null,auxiliar:extra.auxiliar||null,tecnico:quien,rutasOS:P.rutasOS||[]}),30000);
      await marcar('osChh');
    }
    return {ya:true,nCuadrilla:0,videoFallo:false};
  }
  if(!P.hecho.orden&&P.ev.orden_servicio.length&&res==='finalizado'){prog('Subiendo orden de servicio…');P.rutasOS=await fmConTiempo(fmEvGuardar(id,'orden_servicio',P.ev.orden_servicio,'Cierre de visita'),120000);await marcar('orden');}
  if(!P.hecho.foto&&P.ev.foto.length&&res!=='no_realizado'){prog('Subiendo evidencia…');await fmConTiempo(fmEvGuardar(id,'foto',P.ev.foto,res==='finalizado'?'Cierre de visita':'Visita sin finalizar'),180000);await marcar('foto');}
  if(!P.hecho.firma&&extra.firma){prog('Subiendo firma…');await fmConTiempo(fmEvGuardar(id,'firma',[extra.firma],'Firma de conformidad · '+extra.firmante),60000);await marcar('firma');}
  let nVid=P.hecho.video?1:0, videoFallo=false;
  if(!P.hecho.video&&res!=='no_realizado'&&P.video&&P.video.blob){
    try{await fmEvGuardarVideo(id,P.video,function(pct){prog('Subiendo video… '+Math.round(pct)+'%');});nVid=1;await marcar('video');}
    catch(ve){console.error('[OPS video cierre]',ve);if(fmEsErrorRed(ve))throw ve;videoFallo=true;}
  }
  prog('Guardando…');
  const ub=P.ub;
  const nDoc=res==='finalizado'?P.ev.orden_servicio.length:0, nFoto=res!=='no_realizado'?P.ev.foto.length:0;
  const visita={tecnicoId:_opsServTecId||null,nombre:quien,correo:correo,inicio:f.iniciadoEn||null,fin:ahora,resultado:res,motivo:P.motivo,detalle:P.txt||null,ubicacion:ub||null,tiempoMuertoMin:f.tiempoMuertoMin||0,evidencias:{documentos:nDoc,fotos:nFoto,videos:nVid,firma:!!extra.firma},
    tecnicoAuxiliar:extra.auxiliar||null,tecnicosAuxiliares:extra.auxiliares||null,tecnicoAuxiliarOtro:extra.auxiliarOtro||null,materialAlmacen:extra.material||null,firmante:extra.firmante||null,osTecnico:P.osNum||null,poliza:P.esPol||null,polizaLlenadaEnApp:P.esPol&&res!=='no_realizado'?true:null,
    subidoDesdeCola:P.enCola?true:null};
  const cambios={atenciones:(f.atenciones||[]).concat([visita]),pausaActiva:null,
    evidenciasDocumentos:(Number(f.evidenciasDocumentos)||0)+nDoc,evidenciasFotos:(Number(f.evidenciasFotos)||0)+nFoto,evidenciasVideos:(Number(f.evidenciasVideos)||0)+nVid,ultimaEvidenciaEn:nDoc+nFoto?ahora:(f.ultimaEvidenciaEn||null)};
  if(extra.firmante)cambios.firmaConformidad={nombre:extra.firmante,en:ahora,por:quien};
  if(P.osNum){cambios.osTecnico=P.osNum; if(!f.folioOS)cambios.folioOS=P.osNum;}
  if(P.faltantes&&P.faltantes.length)cambios.cierreFaltantes={lista:P.faltantes,por:quien,en:ahora};
  if(P.idFolio){
    cambios.folioClienteCapturado=P.idFolio;
    if(!f.folioClienteId)cambios.folioClienteId=P.idFolio;
    else if(String(f.folioClienteId).toUpperCase().replace(/[^A-Z0-9]/g,'')!==P.idFolio.replace(/[^A-Z0-9]/g,''))cambios.excepcionFolioId={capturado:P.idFolio,programado:f.folioClienteId,autorizadoSegunTecnico:!!P.idExc,por:quien,en:ahora};
  }
  if(P.esPol&&res!=='no_realizado'){cambios.polizaLlenadaEnApp=true;cambios.polizaLlenadaEn=ahora;if(P.polizaApp)cambios.polizaApp=P.polizaApp;}
  if(extra.auxiliar)cambios.tecnicoAuxiliar=extra.auxiliar;
  if(extra.auxiliares)cambios.tecnicosAuxiliares=extra.auxiliares;
  if(extra.auxiliarOtro)cambios.tecnicoAuxiliarOtro=extra.auxiliarOtro;
  if(extra.material)cambios.materialAlmacen=extra.material;
  if(fusion){
    // Se suma al cierre que ya existe: conserva su fecha, quién lo cerró y su revisión.
    if(cambios.cierreFaltantes)delete cambios.cierreFaltantes;
    else{cambios.cierreFaltantes=null;cambios.evidenciaCompleta=true;}
  }else if(res==='finalizado'){
    cambios.fechaSolucion=ahora; cambios.completadoPor=quien; cambios.finalizadoDesde=P.enCola?'app_flotilla_sin_senal':'app_flotilla'; cambios.evidenciaCompleta=!(P.faltantes&&P.faltantes.length);
    if(!f.primerArriboEn)cambios.primerArriboEn=f.iniciadoEn||ahora;
  }else if(res==='avance_dia'){
    // Avance de un día: el servicio sigue abierto para los días que faltan.
    cambios.iniciadoEn=null;
    cambios.avancesDia=(f.avancesDia||[]).concat([{dia:String(ahora).slice(0,10),por:quien,detalle:P.txt,fotos:nFoto,en:ahora}]);
    cambios.ultimoAvance={por:quien,detalle:P.txt,en:ahora};
  }else{
    cambios.iniciadoEn=null;
    cambios.ultimoNoFinalizado={resultado:res,motivo:visita.motivo,detalle:P.txt,por:quien,en:ahora};
    // 25-oct-2026: si no se terminó, el servicio queda "por reasignar": ya no aparece como pendiente del técnico
    // ni cuenta como atrasado; Operaciones decide quién y cuándo lo termina (puede ser el mismo técnico).
    if(res==='no_finalizado'){
      cambios.pendienteReasignar={motivo:visita.motivo||null,detalle:P.txt||null,por:quien,correo:correo,en:ahora,tecnicoId:_opsServTecId||null};
      if(P.materialFaltante&&P.materialFaltante.length){
        let fotoMf=null;
        try{ if(P.fotoMf&&window.tcSupabase){ const ruta='ops/material-faltante/'+id+'/'+Date.now()+'.jpg'; const up=await window.tcSupabase.storage.from('ops-evidencias').upload(ruta,P.fotoMf,{contentType:P.fotoMf.type||'image/jpeg'}); if(!up.error)fotoMf={bucket:'ops-evidencias',ruta:ruta}; } }catch(e){}
        cambios.materialFaltante=(f.materialFaltante||[]).concat([{items:P.materialFaltante,foto:fotoMf,por:quien,correo:correo,en:ahora,estatus:'por_aprobar'}]);
      }
    }
  }
  await fmConTiempo(opsDb().collection(OPS_COL_FOLIOS).doc(id).update(cambios),30000);
  await marcar('folio');
  // 19-dic-2026: la hoja CHH queda ligada a este servicio (flotilla-os.js). Si falla sin ser por señal,
  // el cierre ya quedó guardado: solo se avisa para que Operaciones la ligue.
  let osChhAviso=null;
  if(P.osChh&&!P.hecho.osChh&&res!=='no_realizado'&&res!=='avance_dia'&&window.flOsVincularCierre){
    prog('Ligando la hoja '+P.osChh.serie+' '+P.osChh.numero+'…');
    try{
      const ni=opsSvNombreInfo(f), e=ni.e||{};
      const rv=await fmConTiempo(window.flOsVincularCierre(P.osChh,{servicioId:id,titulo:P.titulo||opsSvTitulo(f),estacion:ni.titulo||null,razonSocial:e.razonSocial||f.estacionRazonSocial||f.clienteNombre||null,fecha:f.iniciadoEn||ahora,trabajo:P.txt||null,auxiliar:extra.auxiliar||null,tecnico:quien,rutasOS:P.rutasOS||[]}),30000);
      if(rv&&rv.aviso)osChhAviso=rv.aviso;
      await marcar('osChh');
    }catch(oe){console.warn('[O.S. CHH ligar]',oe);if(fmEsErrorRed(oe))throw oe;osChhAviso='No se pudo ligar la hoja '+P.osChh.serie+' '+P.osChh.numero+' con el servicio. Avisa a Operaciones.';}
  }
  if(fusion){
    await fmCerrarSobrante(P,quien,ahora);
    try{await opsSvComentario(id,'[Evidencias agregadas] '+quien+' volvió a capturar la O.S. '+P.osNum+'. No se creó otro cierre: se agregaron '+nDoc+' documento(s) y '+nFoto+' foto(s) a este.'+(P.txt?' '+P.txt:''),'finalizado');}catch(e){}
    try{await opsSvAvisarAdmins('ops_tecnico_finalizado',quien+' agregó evidencias a la O.S. '+P.osNum+' de '+opsSvTitulo(f)+', que ya estaba cerrada (no se duplicó).',id);}catch(e){}
    return {nCuadrilla:0,videoFallo:videoFallo,osChhAviso:osChhAviso,fusion:true};
  }
  let nCuadrilla=0;
  if(res==='finalizado'){try{nCuadrilla=await fmOpsCerrarCuadrilla(f,id,quien,ahora);}catch(ce){console.warn('[OPS cuadrilla]',ce);}}
  if(res==='finalizado'){try{await fmLigarMismoFolio(f,id,P,quien,ahora);}catch(ce){console.warn('[mismo folio]',ce);}}
  if(res==='finalizado'){try{await fmComisionesAlTerminar(id,f,quien);}catch(ce){console.warn('[comisiones]',ce);}}
  if(res==='no_finalizado'&&/falla mayor/i.test(String(visita.motivo||''))){try{await fmDerivadoPorCierre(f,id,P);}catch(ce){console.warn('[trabajo derivado]',ce);}}
  const etiqueta=res==='avance_dia'?'[Avance del día]':res==='finalizado'?'[Finalizado]':res==='no_finalizado'?'[Atendido sin finalizar] '+visita.motivo+' ·':'[No se realizó] '+visita.motivo+' ·';
  const resumenExtra=(P.osNum?' · O.S. '+P.osNum:'')+(P.esPol&&res!=='no_realizado'?' · Póliza llenada en la app de Pólizas':'')+(extra.auxiliar?' · Auxiliar: '+extra.auxiliar:'')+(extra.material?(extra.material.usado?' · Material de almacén: '+extra.material.almacen+(extra.material.detalle?' ('+extra.material.detalle+')':''):' · Sin material de almacén'):'')+(extra.firmante?' · Firmó de conformidad: '+extra.firmante:'')+(P.enCola?' · Cerrado sin señal a las '+new Date(ahora).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})+' y subido después':'');
  try{await opsSvComentario(id,etiqueta+' '+(P.txt||'Servicio terminado desde la app.')+(nDoc+nFoto+nVid?' ('+(nDoc?nDoc+' documento(s), ':'')+nFoto+' foto(s)'+(nVid?', 1 video':'')+')':'')+resumenExtra,res);}catch(e){}
  const verbo=res==='avance_dia'?' registró el avance del día en ':res==='finalizado'?' finalizó ':res==='no_finalizado'?' atendió SIN finalizar ':' NO realizó ';
  try{await opsSvAvisarAdmins('ops_tecnico_'+res,quien+verbo+(P.titulo||opsSvTitulo(f))+(res==='finalizado'?'.':res==='avance_dia'?': '+String(P.txt||'').slice(0,120):': '+(visita.motivo||'sin motivo')+' · '+(String(P.txt||'').slice(0,100)))+(P.faltantes&&P.faltantes.length?' · CERRÓ CON FALTANTES: '+P.faltantes.join(', '):''),id);}catch(e){}
  return {nCuadrilla:nCuadrilla,videoFallo:videoFallo,osChhAviso:osChhAviso};
}

// ── Comisiones al terminar desde la app (22-oct-2026) ──
// Antes las comisiones de servicios cerrados en la app se quedaban en "Servicio sin terminar"
// (solo el portal las pasaba a "Por autorizar"). Ahora el cierre en la app hace lo mismo y avisa a Paloma.
async function fmComisionesAlTerminar(id,f,quien){
  // 02-dic-2026: si el aviso falla (sin señal, sesión vencida) se reintenta una vez; si vuelve a fallar,
  // el portal las pasa solo a "Por autorizar" cuando alguien abre Operaciones → Comisiones.
  let r=null;
  for(let i=0;i<2;i++){
    try{const sb=await fmvSbSesion(); r=await sb.rpc('ops_comisiones_al_terminar',{p_folio:id}); if(!r.error)break;}catch(e){r={error:e};}
    await new Promise(function(ok){setTimeout(ok,1500);});
  }
  if(!r||r.error){console.warn('[comisiones] no se pudieron pasar a Por autorizar',r&&r.error);return;}
  const sb=await fmvSbSesion();
  const filas=(r&&r.data)||[]; if(!filas.length)return;
  const txt='Comisiones por autorizar · '+(f.estacion||'servicio')+' (cerrado por '+quien+' en la app): '+filas.map(function(x){return x.tecnico_nombre+' $'+Number(x.monto||0).toLocaleString('es-MX');}).join(', ')+'. Revísalas en Operaciones → Comisiones.';
  try{await sb.from('portal_notificaciones').insert({tipo:'ops_comisiones_por_pagar',para:'p.pinedo@tecnocontrol.com.mx',mensaje:txt,datos:{folioId:id,modulo:'Operaciones'}});}catch(e){}
}

// ¿Este servicio es un folio de OXXO o Petro Seven? (mismas reglas que el portal)
// 26-nov-2026 (Glen): grupo del cliente para el candado del ID del folio (misma regla que Operaciones).
function fmGrupoCliente(f){
  const t=[f&&f.clienteNombre,f&&f.estacionRazonSocial,f&&f.facturarA,f&&f.estacion,f&&f.estacionNombreComercial].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/petro\s*(seven|siete|7)\b|petro\s*-?\s*max/.test(t)) return 'petro';
  if(/oxxo|servicios gasolineros de mexico/.test(t)) return 'oxxo';
  return 'externos';
}
function fmPideIdFolio(f){
  // 9-nov-2026: aviso SIEMPRE, en todos los servicios (programados y no programados). Solo avisa, no bloquea.
  return !!f;
}

// Fotos/video que mandó Ventas con la petición de diagnóstico (22-oct-2026).
window.fmVerEvidCliente=async function(id,i){
  const f=misOpsServ.find(function(x){return x.id===id;}); const x=f&&(f.evidenciasCliente||[])[i]; if(!x)return;
  try{const sb=await fmvSb(); const r=await sb.storage.from(x.bucket).createSignedUrl(x.ruta,3600); if(r.error)throw r.error; window.open(r.data.signedUrl,'_blank');}
  catch(e){alert('No se pudo abrir: '+(e.message||e));}
};

// ══ Mis comisiones (22-oct-2026, Paloma): el técnico ve lo que lleva acumulado, lo autorizado,
// lo pagado y los descuentos por garantía, con la calificación de cada servicio. Solo las suyas.
window.fmComisionesAbrir=async function(){
  document.getElementById('fm-comis')?.remove();
  const ov=document.createElement('div'); ov.id='fm-comis';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99998;display:flex;align-items:flex-end;justify-content:center';
  const din=function(n){return '$'+(Number(n)||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});};
  const marco=function(c){return '<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 18px);max-height:92vh;display:flex;flex-direction:column"><div style="display:flex;align-items:center;margin-bottom:6px"><div style="flex:1;font-size:15px;font-weight:900;color:#0A1628">Mis comisiones</div><button onclick="document.getElementById(\'fm-comis\').remove()" style="border:none;background:#F1F5F9;border-radius:8px;padding:7px 11px;font-family:inherit;font-weight:800;color:#475569">Cerrar</button></div><div style="overflow-y:auto;flex:1">'+c+'</div></div>';};
  ov.innerHTML=marco('<div style="font-size:12.5px;color:#64748B;padding:12px 0">Cargando…</div>');
  document.body.appendChild(ov);
  try{
    const sb=await fmvSbSesion(), correo=opsSvMiCorreo();
    const desde=new Date(Date.now()-120*86400000).toISOString().slice(0,10);
    const qs=[sb.from('ops_comisiones').select('*').eq('tecnico_correo',correo).gte('fecha_servicio',desde)];
    if(_opsServTecId)qs.push(sb.from('ops_comisiones').select('*').eq('tecnico_id',_opsServTecId).gte('fecha_servicio',desde));
    const rs=await fmConTiempo(Promise.all(qs),25000);
    const mapa=new Map(); rs.forEach(function(r){((r&&r.data)||[]).forEach(function(c){mapa.set(c.id,c);});});
    const l=[...mapa.values()].filter(function(c){return c.estatus!=='rechazada';}).sort(function(a,b){return String(b.fecha_servicio||'').localeCompare(String(a.fecha_servicio||''));});
    const sum=function(f){return l.filter(f).reduce(function(a,c){return a+(Number(c.monto)||0);},0);};
    const est={pendiente:['Servicio sin cerrar','#64748B','#F1F5F9'],por_pagar:['En revisión de Gerencia','#B45309','#FEF3C7'],autorizada:['Autorizada · por depositar','#1D4ED8','#DBEAFE'],pagada:['Pagada','#15803D','#DCFCE7']};
    const tarj=function(t,m,c){return '<div style="flex:1;background:'+c+'14;border:1.5px solid '+c+'55;border-radius:12px;padding:9px 10px"><div style="font-size:15px;font-weight:900;color:'+c+'">'+din(m)+'</div><div style="font-size:10.5px;color:#475569;font-weight:700">'+t+'</div></div>';};
    ov.innerHTML=marco(
      '<div style="display:flex;gap:6px;margin-bottom:8px">'+tarj('En revisión',sum(function(c){return c.estatus==='por_pagar'||c.estatus==='pendiente';}),'#B45309')+tarj('Autorizado',sum(function(c){return c.estatus==='autorizada';}),'#1D4ED8')+tarj('Pagado',sum(function(c){return c.estatus==='pagada';}),'#15803D')+'</div>'+
      '<div style="background:#F8FAFD;border:1px solid #E8EDF5;border-radius:10px;padding:9px 11px;font-size:11.5px;color:#334155;line-height:1.45;margin-bottom:10px"><b>Para que se pague tu comisión</b> el servicio debe tener: <b>1)</b> información completa (O.S., descripción, firma del cliente y, en OXXO/Petro Seven, el ID del folio); <b>2)</b> cerrado en tiempo y forma (el mismo día o a más tardar el día siguiente); <b>3)</b> evidencia completa (foto de la O.S. y al menos 2 fotos). Si un servicio se tiene que volver a hacer por <b>garantía</b>, se descuenta de tu comisión.</div>'+
      (l.length?l.map(function(c){
        const e=est[c.estatus]||[c.estatus,'#334155','#F1F5F9'], k=c.checklist||{}, neg=Number(c.monto)<0, q=k.calificacion;
        return '<div style="border:1px solid '+(neg?'#FCA5A5':'#E2E8F0')+';background:'+(neg?'#FEF2F2':'#fff')+';border-radius:12px;padding:10px 12px;margin-bottom:8px">'+
          '<div style="display:flex;gap:6px;align-items:center;margin-bottom:3px"><span style="font-size:13px;font-weight:900;color:'+(neg?'#B91C1C':'#0A1628')+'">'+din(c.monto)+'</span><span style="margin-left:auto;font-size:10.5px;font-weight:800;color:'+e[1]+';background:'+e[2]+';padding:2px 8px;border-radius:6px">'+e[0]+'</span></div>'+
          '<div style="font-size:12px;color:#334155;font-weight:700">'+opsSvEsc(neg?'Descuento por garantía':(c.servicio_nombre||'Servicio'))+' · '+opsSvEsc(c.estacion||'')+'</div>'+
          '<div style="font-size:11px;color:#64748B">'+opsSvEsc(c.fecha_servicio||'')+(c.concepto?' · '+opsSvEsc(c.concepto):'')+'</div>'+
          (neg&&k.justificacion?'<div style="font-size:11px;color:#B91C1C;margin-top:3px">Motivo: '+opsSvEsc(k.justificacion)+'</div>':'')+
          (q&&q.criterios&&q.criterios.length?'<div style="font-size:11px;margin-top:4px;color:'+(q.cumple?'#15803D':'#B45309')+';font-weight:800">'+(q.cumple?'Cumplió la calificación':'No cumplió: '+q.criterios.filter(function(x){return !x.ok;}).map(function(x){return x.txt+' ('+x.det+')';}).join('; '))+'</div>':'')+
        '</div>';}).join(''):'<div style="font-size:12.5px;color:#94A3B8;padding:12px 0">Todavía no tienes comisiones registradas en los últimos 4 meses.</div>'));
  }catch(e){console.warn('[mis comisiones]',e);ov.innerHTML=marco('<div style="font-size:12.5px;color:#B91C1C;padding:12px 0">No se pudo cargar. Revisa tu conexión.</div>');}
};

// ══ Daño adicional (trabajo derivado) y pedido de herramienta desde la app (22-oct-2026, junta Operaciones) ══
// El técnico reporta un daño mayor que encontró (queda ligado al servicio y Operaciones lo cotiza y
// programa aparte) o pide herramienta que le falta / reemplazo por daño o desgaste, con foto.
// Operaciones lo ve en el portal: Operaciones → Trabajos derivados / Pedidos de herramienta.
const OPS_COL_DERIVADOS='ops_trabajos_derivados', OPS_COL_SOL_HERR='ops_solicitudes_herramienta';
async function fmSubirFotosA(carpeta,lista){
  const sb=await fmvSb(), out=[];
  for(let i=0;i<lista.length;i++){
    const blob=await (await fetch(lista[i])).blob();
    const ruta=carpeta+'/'+Date.now()+'_'+(i+1)+'.jpg';
    const up=await sb.storage.from(OPS_EV_BUCKET).upload(ruta,blob,{contentType:'image/jpeg',upsert:false});
    if(up.error)throw up.error;
    out.push({bucket:OPS_EV_BUCKET,ruta:ruta});
  }
  return out;
}
function fmServOpcionesHTML(){
  return '<option value="">Ninguno / no es para un servicio</option>'+misOpsServ.map(function(f){return '<option value="'+f.id+'">'+opsSvEsc((f.estacion||'Servicio')+' · '+opsSvFecha(f.fechaProgramada))+'</option>';}).join('');
}
function fmHojaModal(id,titulo,cuerpo){
  document.getElementById(id)?.remove();
  const ov=document.createElement('div'); ov.id=id;
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99998;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML='<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 18px);max-height:94vh;overflow-y:auto">'+
    '<div style="display:flex;align-items:center;margin-bottom:8px"><div style="flex:1;font-size:15px;font-weight:900;color:#0A1628">'+titulo+'</div><button onclick="document.getElementById(\''+id+'\').remove()" style="border:none;background:#F1F5F9;border-radius:8px;padding:7px 11px;font-family:inherit;font-weight:800;color:#475569">Cerrar</button></div>'+cuerpo+'</div>';
  document.body.appendChild(ov);
}
const FM_IN='width:100%;box-sizing:border-box;border:1.5px solid #E2E8F0;border-radius:10px;padding:10px 12px;font-family:inherit;font-size:14px;margin:4px 0 10px';
// ── Ampliar estancia (23-oct-2026): el técnico pide más días; Operaciones aprueba en el portal,
// se recorre la fecha final del servicio y se genera la solicitud de viáticos adicional.
window.fmAmpliacionAbrir=function(folioId){
  fmHojaModal('fm-amp','Pedir más días',
    '<div style="font-size:12px;color:#475569;line-height:1.45;margin-bottom:10px">Si el trabajo necesita más días de los programados, pídelo aquí. Operaciones lo aprueba y te genera los viáticos de los días extra.</div>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Qué servicio?</label><select id="fm-amp-folio" style="'+FM_IN+'">'+fmServOpcionesHTML()+'</select>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Cuántos días más? *</label><select id="fm-amp-dias" style="'+FM_IN+'">'+[1,2,3,4,5,6,7,10,14].map(function(n){return '<option value="'+n+'">'+n+' día'+(n>1?'s':'')+'</option>';}).join('')+'</select>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Por qué? *</label><textarea id="fm-amp-motivo" rows="3" style="'+FM_IN+'" placeholder="Ej. Falta terminar la instalación de 2 dispensarios; el material llegó tarde"></textarea>'+
    '<div id="fm-amp-msg" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px"></div>'+
    '<button id="fm-amp-btn" onclick="fmAmpliacionEnviar()" style="width:100%;padding:13px;border:none;border-radius:12px;background:#075985;color:#fff;font-family:inherit;font-size:14px;font-weight:900">Enviar a Operaciones</button>');
  if(folioId){const s=document.getElementById('fm-amp-folio'); if(s)s.value=folioId;}
};
window.fmAmpliacionEnviar=async function(){
  const msg=document.getElementById('fm-amp-msg'), btn=document.getElementById('fm-amp-btn');
  const folioId=document.getElementById('fm-amp-folio').value, dias=Number(document.getElementById('fm-amp-dias').value)||1, motivo=document.getElementById('fm-amp-motivo').value.trim();
  if(!folioId){msg.textContent='Elige el servicio.';return;}
  if(motivo.length<8){msg.textContent='Explica por qué necesitas más días.';return;}
  btn.disabled=true; btn.textContent='Enviando…';
  try{
    const ref=opsDb().collection(OPS_COL_FOLIOS).doc(folioId);
    const snap=await ref.get(); const f=Object.assign({id:folioId},(snap&&snap.data&&snap.data())||{});
    const quien=opsSvMiNombre(), correo=opsSvMiCorreo(), ahora=new Date().toISOString();
    const lista=(f.solicitudesAmpliacion||[]).concat([{dias:dias,motivo:motivo,por:quien,correo:correo,en:ahora,estatus:'pendiente'}]);
    await ref.update({solicitudesAmpliacion:lista});
    try{await opsSvComentario(folioId,'[Ampliación] '+quien+' pide '+dias+' día(s) más: '+motivo,'seguimiento');}catch(e){}
    try{await opsSvAvisarAdmins('ops_ampliacion_estancia',quien+' pide '+dias+' día(s) más en '+(opsSvTitulo(f)||f.estacion||'su servicio')+': '+motivo,folioId);}catch(e){}
    document.getElementById('fm-amp')?.remove();
    if(typeof toast==='function')toast('Listo: Operaciones recibió tu solicitud de '+dias+' día(s) más.','ok');
  }catch(e){msg.textContent='No se pudo enviar: '+(e.message||e)+'. Revisa tu señal.'; btn.disabled=false; btn.textContent='Enviar a Operaciones';}
};
window.fmDanoAbrir=function(folioId){
  window.__fmEv=window.__fmEv||{}; window.__fmEv.derivado=[];
  fmHojaModal('fm-dano','Reportar daño adicional',
    '<div style="font-size:12px;color:#475569;line-height:1.45;margin-bottom:10px">Úsalo cuando al atender un servicio encuentras <b>otro daño más grande</b> que hay que cotizar o programar aparte. El servicio que estás atendiendo lo cierras normal.</div>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿En qué servicio lo encontraste?</label><select id="fm-dano-folio" style="'+FM_IN+'">'+fmServOpcionesHTML()+'</select>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Qué encontraste? *</label><textarea id="fm-dano-desc" rows="3" style="'+FM_IN+'" placeholder="Ej. El dispensario 3 tiene la tubería primaria fisurada, gotea en la unión."></textarea>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Qué tan urgente es?</label><select id="fm-dano-prio" style="'+FM_IN+'"><option value="urgente">Urgente: hay riesgo o la estación no puede vender</option><option value="alta">Alta: hay que atenderlo esta semana</option><option value="normal" selected>Normal: se puede programar</option></select>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">Material o herramienta que crees que se necesita</label><input id="fm-dano-mat" style="'+FM_IN+'" placeholder="Ej. 3 m de tubería 2&quot;, conector flexible">'+
    fmEvPickerHTML('derivado','Fotos del daño *','Al menos una foto donde se vea el daño.')+
    '<div id="fm-dano-msg" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px"></div>'+
    '<button id="fm-dano-btn" onclick="fmDanoEnviar()" style="width:100%;padding:13px;border:none;border-radius:12px;background:#1D2E73;color:#fff;font-family:inherit;font-size:14px;font-weight:900">Enviar a Operaciones</button>');
  if(folioId){const s=document.getElementById('fm-dano-folio'); if(s)s.value=folioId;}
};
window.fmDanoEnviar=async function(){
  const msg=document.getElementById('fm-dano-msg'), btn=document.getElementById('fm-dano-btn');
  const folioId=document.getElementById('fm-dano-folio').value, desc=document.getElementById('fm-dano-desc').value.trim();
  const fotos=(window.__fmEv&&window.__fmEv.derivado)||[];
  if(desc.length<8){msg.textContent='Describe el daño (qué, dónde).';return;}
  if(!fotos.length){msg.textContent='Agrega al menos una foto del daño.';return;}
  btn.disabled=true; btn.textContent='Enviando…';
  try{
    const f=misOpsServ.find(function(x){return x.id===folioId;})||{};
    const id='TD'+Date.now().toString(36);
    const subidas=await fmSubirFotosA('derivados/'+id,fotos);
    const prio=document.getElementById('fm-dano-prio').value;
    await opsDb().collection(OPS_COL_DERIVADOS).doc(id).set({
      folioOrigenId:folioId||null, folioOrigenTxt:[f.estacion,f.osTecnico||f.folioOS,f.folioClienteId].filter(Boolean).join(' · ')||null,
      estacion:f.estacion||null, estacionCatalogoId:f.estacionCatalogoId||null, clienteNombre:f.clienteNombre||f.estacionRazonSocial||null,
      descripcion:desc, prioridad:prio, materialProbable:document.getElementById('fm-dano-mat').value.trim()||null, fotos:subidas,
      estatus:'reportado', origen:'app_flotilla', reportadoPor:opsSvMiNombre(), reportadoCorreo:opsSvMiCorreo(), reportadoTecnicoId:_opsServTecId||null, reportadoEn:new Date().toISOString(),
      historial:[{accion:'reportado',nota:desc,por:opsSvMiNombre(),correo:opsSvMiCorreo(),en:new Date().toISOString()}]
    });
    if(folioId){try{await opsSvComentario(folioId,'[Daño adicional] '+desc+' ('+prio+'). Se reportó como trabajo derivado; este servicio se cierra por su lado.','comentario');}catch(e){}}
    try{await opsSvAvisarAdmins('ops_trabajo_derivado',opsSvMiNombre()+' reportó un daño adicional'+(f.estacion?' en '+f.estacion:'')+' ('+prio+'): '+desc.slice(0,120),folioId||null);}catch(e){}
    document.getElementById('fm-dano')?.remove(); window.__fmEv.derivado=[];
    if(typeof toast==='function')toast('Daño reportado a Operaciones','ok');
  }catch(e){console.warn('[daño adicional]',e); msg.textContent='No se pudo enviar ('+(e.message||e)+'). Revisa tu señal.'; btn.disabled=false; btn.textContent='Enviar a Operaciones';}
};
window.fmHerrAbrir=function(folioId){
  window.__fmEv=window.__fmEv||{}; window.__fmEv.herr=[]; window.__fmEv.herrvieja=[]; window.__fmEv.herrnueva=[]; window.__fmEv.herrticket=[];
  const LB='font-size:12px;font-weight:800;color:#334155';
  fmHojaModal('fm-herr','Pedir o reemplazar herramienta',
    '<label style="'+LB+'">¿Qué necesitas?</label><select id="fm-herr-tipo" onchange="fmHerrTipoCambio()" style="'+FM_IN+'"><option value="faltante">Me falta una herramienta</option><option value="reemplazo">Reemplazo: se dañó o se desgastó</option><option value="compra_campo">Ya la compré en campo (cambia una mía)</option></select>'+
    '<div id="fm-herr-cc-ayuda" style="display:none;font-size:12px;color:#475569;line-height:1.45;background:#FFF7ED;border:1px solid #FED7AA;border-radius:10px;padding:9px 11px;margin-bottom:10px">Úsalo cuando en un servicio tu herramienta dejó de servir y <b>tuviste que comprar otra</b>. No va a Compras ni a Almacén: Operaciones revisa tus fotos y el ticket, da de baja la vieja y la nueva queda en tu almacén con folio nuevo.</div>'+
    '<div id="fm-herr-cc-vieja-box" style="display:none"><label style="'+LB+'">¿Cuál de tus herramientas cambiaste? *</label><select id="fm-herr-vieja" style="'+FM_IN+'"><option value="">Cargando tus herramientas…</option></select></div>'+
    '<label id="fm-herr-desc-lb" style="'+LB+'">Herramienta *</label><input id="fm-herr-desc" style="'+FM_IN+'" placeholder="Ej. Llave de cadena 18&quot;">'+
    '<label style="'+LB+'">Características (marca, medida, modelo)</label><input id="fm-herr-car" style="'+FM_IN+'" placeholder="Ej. Truper, 18 pulgadas">'+
    '<div id="fm-herr-cant-box" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label style="'+LB+'">Cantidad</label><input id="fm-herr-cant" type="number" min="1" value="1" style="'+FM_IN+'"></div><div><label style="'+LB+'">¿Para cuándo?</label><input id="fm-herr-fecha" type="date" style="'+FM_IN+'"></div></div>'+
    '<div id="fm-herr-cc-pago" style="display:none">'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label style="'+LB+'">¿Cuánto costó? *</label><input id="fm-herr-monto" type="number" min="0" step="0.01" inputmode="decimal" style="'+FM_IN+'" placeholder="$"></div><div><label style="'+LB+'">¿Dónde la compraste? *</label><input id="fm-herr-prov" style="'+FM_IN+'" placeholder="Ej. Home Depot"></div></div>'+
      '<label style="'+LB+'">¿Con qué la pagaste? *</label><select id="fm-herr-pago" style="'+FM_IN+'"><option value="">Elige…</option><option value="propio">Con mi dinero (me la tienen que reembolsar)</option><option value="viaticos">Con mis viáticos</option><option value="tarjeta_empresa">Con tarjeta de la empresa</option></select>'+
    '</div>'+
    '<label style="'+LB+'">¿Para qué servicio?</label><select id="fm-herr-folio" style="'+FM_IN+'">'+fmServOpcionesHTML()+'</select>'+
    '<label style="'+LB+'">¿Por qué? *</label><input id="fm-herr-motivo" style="'+FM_IN+'" placeholder="Ej. Se rompió la mordaza / el servicio la pide y no la traigo">'+
    '<div id="fm-herr-foto-normal">'+fmEvPickerHTML('herr','Foto','En un reemplazo es obligatoria: foto de la herramienta dañada. Si es nueva, foto de referencia (opcional).')+'</div>'+
    '<div id="fm-herr-foto-cc" style="display:none">'+
      fmEvPickerHTML('herrvieja','1. Foto de la herramienta vieja *','Que se vea el daño o la falla.')+
      fmEvPickerHTML('herrnueva','2. Foto de la herramienta nueva *','Que se vea la marca y el modelo.')+
      fmEvPickerHTML('herrticket','3. Foto del ticket o factura *','Que se lea el total, la fecha y la tienda.')+
    '</div>'+
    '<div id="fm-herr-msg" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px"></div>'+
    '<button id="fm-herr-btn" onclick="fmHerrEnviar()" style="width:100%;padding:13px;border:none;border-radius:12px;background:#1D2E73;color:#fff;font-family:inherit;font-size:14px;font-weight:900">Enviar a Operaciones</button>');
  if(folioId){const s=document.getElementById('fm-herr-folio'); if(s)s.value=folioId;}
};
// Compra en campo (9-nov-2026): lista de las herramientas que el técnico tiene a su nombre.
window.__fmHerrMias=null;
async function fmHerrCargarMias(){
  const sel=document.getElementById('fm-herr-vieja'); if(!sel)return;
  try{
    if(!_opsServTecId){sel.innerHTML='<option value="">No encontramos tu ficha de técnico; avisa a Operaciones</option>';return;}
    const snap=await opsDb().collection(C.OPS_HERR).where('tecnicoActualId','==',_opsServTecId).get();
    window.__fmHerrMias=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());}).filter(function(h){return h.estado!=='baja';})
      .sort(function(a,b){return String(a.descripcion||'').localeCompare(String(b.descripcion||''),'es');});
    sel.innerHTML='<option value="">Elige la herramienta…</option>'+window.__fmHerrMias.map(function(h){return '<option value="'+opsSvEsc(h.id)+'">'+opsSvEsc((h.descripcion||'Herramienta')+(h.marca?' '+h.marca:'')+' · '+(h.folio||h.id))+'</option>';}).join('')+'<option value="__no_esta">No está en la lista</option>';
  }catch(e){sel.innerHTML='<option value="">No se pudo cargar tu lista (revisa tu señal)</option><option value="__no_esta">No está en la lista</option>';}
}
window.fmHerrTipoCambio=function(){
  const cc=(document.getElementById('fm-herr-tipo')||{}).value==='compra_campo';
  const ver=function(id,si){const e=document.getElementById(id); if(e)e.style.display=si?'':'none';};
  ver('fm-herr-cc-ayuda',cc); ver('fm-herr-cc-vieja-box',cc); ver('fm-herr-cc-pago',cc); ver('fm-herr-foto-cc',cc);
  ver('fm-herr-foto-normal',!cc); ver('fm-herr-cant-box',!cc);
  const lb=document.getElementById('fm-herr-desc-lb'); if(lb)lb.textContent=cc?'Herramienta nueva que compraste *':'Herramienta *';
  const btn=document.getElementById('fm-herr-btn'); if(btn)btn.textContent=cc?'Enviar a validación':'Enviar a Operaciones';
  if(cc&&!window.__fmHerrMias)fmHerrCargarMias();
};
window.fmHerrEnviar=async function(){
  const g=function(id){return (document.getElementById(id)||{}).value||'';};
  const msg=document.getElementById('fm-herr-msg'), btn=document.getElementById('fm-herr-btn');
  const tipo=g('fm-herr-tipo'), desc=g('fm-herr-desc').trim(), motivo=g('fm-herr-motivo').trim(), fotos=(window.__fmEv&&window.__fmEv.herr)||[];
  const cc=tipo==='compra_campo';
  if(desc.length<3){msg.textContent=cc?'Escribe qué herramienta compraste.':'Escribe qué herramienta necesitas.';return;}
  if(motivo.length<4){msg.textContent=cc?'Escribe por qué tuviste que comprarla.':'Escribe por qué la necesitas.';return;}
  if(tipo==='reemplazo'&&!fotos.length){msg.textContent='En un reemplazo agrega la foto de la herramienta dañada.';return;}
  let vieja=null, monto=0;
  if(cc){
    const vId=g('fm-herr-vieja'); if(!vId){msg.textContent='Elige cuál de tus herramientas cambiaste.';return;}
    vieja=vId==='__no_esta'?null:((window.__fmHerrMias||[]).find(function(h){return h.id===vId;})||null);
    monto=Number(g('fm-herr-monto'))||0; if(monto<=0){msg.textContent='Escribe cuánto costó.';return;}
    if(g('fm-herr-prov').trim().length<2){msg.textContent='Escribe dónde la compraste.';return;}
    if(!g('fm-herr-pago')){msg.textContent='Elige con qué la pagaste.';return;}
    const E=window.__fmEv||{};
    if(!(E.herrvieja||[]).length){msg.textContent='Falta la foto de la herramienta vieja.';return;}
    if(!(E.herrnueva||[]).length){msg.textContent='Falta la foto de la herramienta nueva.';return;}
    if(!(E.herrticket||[]).length){msg.textContent='Falta la foto del ticket o factura.';return;}
  }
  btn.disabled=true; btn.textContent='Enviando…';
  try{
    const folioId=g('fm-herr-folio'), f=misOpsServ.find(function(x){return x.id===folioId;})||{};
    const id='SH'+Date.now().toString(36);
    let subidas=[], extra={};
    if(cc){
      const E=window.__fmEv;
      const fv=await fmSubirFotosA('herramienta/'+id+'/vieja',E.herrvieja), fn=await fmSubirFotosA('herramienta/'+id+'/nueva',E.herrnueva), ft=await fmSubirFotosA('herramienta/'+id+'/ticket',E.herrticket);
      subidas=fv.map(function(x){return Object.assign({etiqueta:'vieja'},x);}).concat(fn.map(function(x){return Object.assign({etiqueta:'nueva'},x);}),ft.map(function(x){return Object.assign({etiqueta:'ticket'},x);}));
      extra={monto:monto, proveedor:g('fm-herr-prov').trim(), formaPago:g('fm-herr-pago'),
        herramientaAnteriorId:vieja?vieja.id:null, herramientaAnteriorTxt:vieja?((vieja.descripcion||'')+(vieja.marca?' '+vieja.marca:'')+' · '+(vieja.folio||vieja.id)):'No estaba en su lista (lo indicó el técnico)'};
    }else{
      subidas=fotos.length?await fmSubirFotosA('herramienta/'+id,fotos):[];
    }
    await opsDb().collection(OPS_COL_SOL_HERR).doc(id).set(Object.assign({
      tipo:tipo, descripcion:desc, caracteristicas:g('fm-herr-car').trim()||null, cantidad:cc?1:Math.max(1,Number(g('fm-herr-cant'))||1),
      fechaRequerida:cc?null:(g('fm-herr-fecha')||(f.fechaProgramada?String(f.fechaProgramada).slice(0,10):null)), motivo:motivo, fotos:subidas,
      folioId:folioId||null, servicioTxt:f.estacion?(f.estacion+' · '+opsSvFecha(f.fechaProgramada)):null,
      tecnicoId:_opsServTecId||null, tecnicoNombre:opsSvMiNombre(), tecnicoCorreo:opsSvMiCorreo(),
      estatus:cc?'por_validar':'solicitada', creadoEn:new Date().toISOString(), origen:'app_flotilla',
      historial:[{accion:cc?'compra_en_campo':'solicitada',nota:motivo,por:opsSvMiNombre(),correo:opsSvMiCorreo(),en:new Date().toISOString()}]
    },extra));
    try{await opsSvAvisarAdmins('ops_pedido_herramienta',cc?(opsSvMiNombre()+' compró en campo '+desc+' ($'+monto.toFixed(2)+') para sustituir '+(extra.herramientaAnteriorTxt||'una herramienta')+'. Falta validarlo en Operaciones → Pedidos de herramienta.'):(opsSvMiNombre()+' pide '+(tipo==='reemplazo'?'REEMPLAZO de ':'')+desc+(f.estacion?' para '+f.estacion:'')+': '+motivo),folioId||null);}catch(e){}
    document.getElementById('fm-herr')?.remove(); window.__fmEv.herr=[]; window.__fmEv.herrvieja=[]; window.__fmEv.herrnueva=[]; window.__fmEv.herrticket=[]; window.__fmHerrMias=null;
    if(typeof toast==='function')toast(cc?'Enviado. Operaciones valida tu compra y la nueva queda en tu almacén.':'Pedido de herramienta enviado','ok');
  }catch(e){console.warn('[pedido herramienta]',e); msg.textContent='No se pudo enviar ('+(e.message||e)+'). Revisa tu señal.'; btn.disabled=false; btn.textContent=cc?'Enviar a validación':'Enviar a Operaciones';}
};
// Al cerrar "sin terminar" por falla mayor, se crea solo el trabajo derivado (sin fotos nuevas:
// las evidencias quedaron en el servicio).
async function fmDerivadoPorCierre(f,id,P){
  const nid='TD'+Date.now().toString(36);
  await opsDb().collection(OPS_COL_DERIVADOS).doc(nid).set({
    folioOrigenId:id, folioOrigenTxt:[f.estacion,P.osNum||f.osTecnico||f.folioOS,f.folioClienteId].filter(Boolean).join(' · ')||null,
    estacion:f.estacion||null, estacionCatalogoId:f.estacionCatalogoId||null, clienteNombre:f.clienteNombre||f.estacionRazonSocial||null,
    descripcion:P.txt||'Falla mayor: requiere cotización', prioridad:'alta', fotos:[], estatus:'reportado', origen:'cierre_falla_mayor',
    reportadoPor:opsSvMiNombre(), reportadoCorreo:opsSvMiCorreo(), reportadoTecnicoId:_opsServTecId||null, reportadoEn:new Date().toISOString(),
    historial:[{accion:'reportado',nota:'Cerró el servicio como Falla mayor / requiere cotización',por:opsSvMiNombre(),en:new Date().toISOString()}]
  });
}

// ══ Cola de cierres guardados en el teléfono (IndexedDB) ══
let _fmColaIds=new Set(), _fmColaN=0, _fmColaSubiendo=false;
function fmColaDB(){return new Promise(function(ok,ko){const r=indexedDB.open('fm-cola-cierres',1);r.onupgradeneeded=function(){r.result.createObjectStore('cierres',{keyPath:'clave'});};r.onsuccess=function(){ok(r.result);};r.onerror=function(){ko(r.error);};});}
async function fmColaGuardar(P){
  P.enCola=true; P.clave=P.clave||(P.id+'|'+P.capturadoEn); P.correo=opsSvMiCorreo();
  const db=await fmColaDB();
  await new Promise(function(ok,ko){const tx=db.transaction('cierres','readwrite');tx.objectStore('cierres').put(P);tx.oncomplete=ok;tx.onerror=function(){ko(tx.error);};});
  _fmColaIds.add(P.id);
  misOpsServ=misOpsServ.filter(function(x){return x.id!==P.id;});
}
async function fmColaListar(){
  const db=await fmColaDB();
  return new Promise(function(ok,ko){const tx=db.transaction('cierres','readonly');const r=tx.objectStore('cierres').getAll();r.onsuccess=function(){ok((r.result||[]).filter(function(x){return x.correo===opsSvMiCorreo();}));};r.onerror=function(){ko(r.error);};});
}
async function fmColaBorrar(clave){const db=await fmColaDB();await new Promise(function(ok){const tx=db.transaction('cierres','readwrite');tx.objectStore('cierres').delete(clave);tx.oncomplete=ok;tx.onerror=ok;});}
async function fmColaRefrescarUI(){
  try{const l=await fmColaListar();_fmColaIds=new Set(l.map(function(x){return x.id;}));_fmColaN=l.length;}catch(e){}
  actualizarBadges&&actualizarBadges();
  if(vistaAct==='tareas')renderTareas();
}
window.fmColaProcesar=async function(manual){
  if(_fmColaSubiendo)return; if(!navigator.onLine){if(manual)toast('Todavía no hay señal. Se subirá solo cuando regrese.','err');return;}
  let lista=[]; try{lista=await fmColaListar();}catch(e){return;}
  if(!lista.length){if(manual)toast('No hay cierres pendientes de subir.','ok');return;}
  _fmColaSubiendo=true; let ok=0;
  try{
    for(const P of lista){
      try{await fmCierreSubir(P,null);await fmColaBorrar(P.clave);ok++;}
      catch(e){console.warn('[cola] no se pudo subir',P.clave,e);if(fmEsErrorRed(e))break;P.ultimoError=String(e&&e.message||e);try{await fmColaGuardar(P);}catch(x){}}
    }
  }finally{_fmColaSubiendo=false;}
  if(ok)toast(ok===1?'Se subió el cierre que estaba guardado en tu teléfono.':'Se subieron '+ok+' cierres que estaban guardados en tu teléfono.','ok');
  fmColaRefrescarUI();
};
window.addEventListener('online',function(){setTimeout(function(){fmColaProcesar(false);},3000);});
setInterval(function(){if(navigator.onLine&&_fmColaN)fmColaProcesar(false);},90000);
setTimeout(function(){fmColaRefrescarUI().then(function(){if(_fmColaN)fmColaProcesar(false);});},4000);

window.fmOpsServComentar=function(id){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f)return;
  const ov=document.createElement('div'); ov.id='fm-ops-coment';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML=
    '<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;padding:16px 16px 22px">'+
      '<div style="font-size:15px;font-weight:800;color:#0A1628;margin-bottom:2px">Comentario para Operaciones</div>'+
      '<div style="font-size:11.5px;color:#64748B;margin-bottom:10px">'+opsSvEsc(opsSvTitulo(f))+' · '+opsSvEsc(opsSvFecha(f.fechaProgramada))+'</div>'+
      '<textarea id="fm-ops-coment-txt" rows="4" placeholder="Ej. Falta material, el encargado no está, llegué a la estación…" style="width:100%;box-sizing:border-box;border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;resize:vertical"></textarea>'+
      '<div id="fm-ops-coment-msg" style="font-size:12px;color:#B91C1C;min-height:16px;margin:6px 0"></div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
        '<button onclick="document.getElementById(\'fm-ops-coment\').remove()" style="padding:12px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:13px;font-weight:800;color:#334155">Cancelar</button>'+
        '<button id="fm-ops-coment-btn" onclick="fmOpsServEnviarComentario(\''+id+'\')" style="padding:12px;border-radius:10px;border:none;background:#1D2E73;font-family:inherit;font-size:13px;font-weight:800;color:#fff">Enviar</button>'+
      '</div>'+
    '</div>';
  document.body.appendChild(ov);
  setTimeout(function(){const t=document.getElementById('fm-ops-coment-txt');if(t)t.focus();},50);
};
window.fmOpsServEnviarComentario=async function(id){
  const f=misOpsServ.find(function(x){return x.id===id;})||{};
  const txt=(document.getElementById('fm-ops-coment-txt')?.value||'').trim();
  const msg=document.getElementById('fm-ops-coment-msg'), btn=document.getElementById('fm-ops-coment-btn');
  if(!txt){if(msg)msg.textContent='Escribe el comentario.';return;}
  if(btn){btn.disabled=true;btn.textContent='Enviando…';}
  try{
    await opsSvComentario(id,txt,'tecnico');
    await opsSvAvisarAdmins('ops_tecnico_comentario',opsSvMiNombre()+' comentó en '+(f.id?opsSvTitulo(f):'un servicio')+': '+(txt.length>120?txt.slice(0,120)+'…':txt),id);
    document.getElementById('fm-ops-coment')?.remove();
    toast('Comentario enviado a Operaciones.','ok');
  }catch(e){
    console.error('[OPS comentario]',e);
    if(msg)msg.textContent='No se pudo enviar. Revisa tu conexión e intenta de nuevo.';
    if(btn){btn.disabled=false;btn.textContent='Enviar';}
  }
};

// ── Detalle completo del servicio para el técnico (oct-2026) ──
// Todo lo indispensable para hacer el trabajo: estación, contacto, equipo, vehículo,
// herramienta, equipo de seguridad, material, requisitos e historial.
// NUNCA muestra información delicada: precio, costos, comisiones, viáticos ni facturación.
const _opsRecetasCache=new Map();
async function opsSvReceta(id){
  if(!id)return null;
  if(_opsRecetasCache.has(id))return _opsRecetasCache.get(id);
  try{const d=await opsDb().collection('ops_servicios_catalogo').doc(id).get();const r=d.exists?d.data():null;_opsRecetasCache.set(id,r);return r;}
  catch(e){console.warn('[OPS receta]',e);return null;}
}
const OPS_SV_ROLES={lider:'Líder',tecnico:'Técnico',obra_civil:'Obra civil',ayudante:'Ayudante',electrico:'Eléctrico',soldador:'Soldador'};
const OPS_SV_DELICADO=/comisi|precio|costo|utilidad|margen|factur|vi[aá]tico|\$\s?\d/i;
window.fmOpsServDetalle=async function(id){
  const f=misOpsServ.find(function(x){return x.id===id;}); if(!f)return;
  document.getElementById('fm-ops-det')?.remove();
  window.__fmOpsDetId=id;
  const ov=document.createElement('div'); ov.id='fm-ops-det';
  ov.style.cssText='position:fixed;inset:0;background:#F4F6F9;z-index:99998;display:flex;flex-direction:column';
  ov.innerHTML='<div style="background:#1D2E73;color:#fff;padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 14px;display:flex;align-items:center;gap:10px">'+
      '<button onclick="document.getElementById(\'fm-ops-det\').remove()" style="background:rgba(255,255,255,.15);border:none;color:#fff;border-radius:8px;padding:8px 12px;font-family:inherit;font-size:13px;font-weight:800">Cerrar</button>'+
      '<div style="font-size:15px;font-weight:800;flex:1;line-height:1.2">'+opsSvEsc(opsSvTitulo(f))+'</div></div>'+
    '<div id="fm-ops-det-body" style="flex:1;overflow-y:auto;padding:14px 14px calc(env(safe-area-inset-bottom,0px) + 30px)"><div style="text-align:center;color:#94A3B8;font-size:13px;padding:30px">Cargando…</div></div>';
  document.body.appendChild(ov);

  const r=await opsSvReceta(f.servicioCatalogoId);
  let coms=[];
  try{
    const sn=await opsDb().collection(OPS_COL_FOLIOS).doc(id).collection('comentarios').get();
    coms=sn.docs.map(function(d){return d.data();}).filter(function(c){return c&&c.texto;})
      .sort(function(a,b){return String(a.createdAt||'').localeCompare(String(b.createdAt||''));});
  }catch(e){console.warn('[OPS comentarios]',e);}

  const sec=function(t,h){return h?'<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;margin-bottom:10px"><div style="font-size:11px;font-weight:900;color:#1D2E73;letter-spacing:.5px;text-transform:uppercase;margin-bottom:8px">'+t+'</div>'+h+'</div>':'';};
  const fila=function(k,v){return (v===0||v)?'<div style="display:flex;gap:10px;padding:5px 0;border-bottom:1px solid #F1F5F9;font-size:13px"><div style="width:112px;color:#64748B;flex-shrink:0">'+k+'</div><div style="color:#0A1628;font-weight:700;word-break:break-word">'+v+'</div></div>':'';};
  const lista=function(items){return items.length?'<div>'+items.map(function(x){return '<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid #F1F5F9;font-size:13px"><div style="color:#0A1628">'+x[0]+'</div><div style="color:#1D2E73;font-weight:800;white-space:nowrap">'+(x[1]||'')+'</div></div>';}).join('')+'</div>':'';};
  const e=opsSvEsc;
  const cant=Math.max(1,Number(f.cantidadUnidades)||1);
  const tel=f.contactoWhatsapp||f.contactoTelefono||'';
  const wa=f.contactoWhatsapp?String(f.contactoWhatsapp).replace(/\D/g,''):'';
  const mapa=opsSvMapaUrl(f);

  // Herramienta: la confirmada en el alta (con palomita) o, si no hay, la de la receta
  const herrFolio=(f.herramientaChecklist||[]);
  const herr=(herrFolio.length?herrFolio:(r?.herramientaRequerida||[])).slice().sort(function(a,b){return String(a.descripcion||'').localeCompare(String(b.descripcion||''),'es');});
  const herrHTML=herr.length?'<div>'+herr.map(function(h){
    return '<div style="display:flex;gap:9px;align-items:flex-start;padding:7px 0;border-bottom:1px solid #F1F5F9;font-size:13px">'+
      '<span style="flex-shrink:0;width:18px;height:18px;border-radius:5px;margin-top:1px;display:inline-flex;align-items:center;justify-content:center;'+(h.confirmada?'background:#DCFCE7;color:#15803D':'background:#F1F5F9;color:#94A3B8')+'">'+(h.confirmada?'<span style="width:12px;height:12px;display:inline-flex">'+IC.check+'</span>':'')+'</span>'+
      '<div style="flex:1;color:#0A1628">'+e(h.descripcion)+(h.etapa?' <span style="color:#94A3B8;font-size:11px">· '+e(OPS_SV_ROLES[h.etapa]||h.etapa)+'</span>':'')+'</div>'+
      '<div style="color:#1D2E73;font-weight:800">'+(h.cantidad>1?'× '+e(h.cantidad):'')+'</div></div>';
  }).join('')+(herrFolio.length?'<div style="font-size:11px;color:#64748B;margin-top:6px">Con palomita: confirmada por Operaciones al programar.</div>':'')+'</div>':'';

  const seg=(r?.equipoSeguridad||[]).slice().sort(function(a,b){return String(a.nombre||'').localeCompare(String(b.nombre||''),'es');}).map(function(x){return [e(x.nombre),e(x.cantidad)];});
  const mat=(r?.materiales||[]).slice().sort(function(a,b){return String(a.nombre||'').localeCompare(String(b.nombre||''),'es');}).map(function(m){
    const q=(Number(m.cantidadBase)||0)*(m.reglaConsumo==='fijo'?1:cant);
    const qq=(m.unidad==='pza'||m.unidad==='lata')?Math.ceil(q):Math.round(q*100)/100;
    return [e(m.nombre)+(m.nota?' <span style="color:#94A3B8;font-size:11px">· '+e(m.nota)+'</span>':''), qq?e(qq+' '+(m.unidad||'')):''];
  });
  const personal=(r?.personal||[]).map(function(p){return [e(OPS_SV_ROLES[p.rol]||p.rol),e(p.cantidad||1)];});
  const requisitos=[r?.requiereObraCivil?'Requiere obra civil':'',r?.requiereRemolque?'Requiere remolque':'',r?.vehiculos?.duracionNota||''].filter(Boolean);
  const scfi=[['Hologramas',f.hologramas],['Precintos',f.precintos],['Distintivos',f.distintivos],['Mangueras',f.mangueras]].filter(function(x){return x[1]!=null&&x[1]!=='';});

  const body=document.getElementById('fm-ops-det-body'); if(!body)return;
  const ni=opsSvNombreInfo(f);
  body.innerHTML=
    sec('Servicio',
      fila('Tipo',e(opsSvTipo(f)))+fila('Servicio',r?e(r.nombre):'')+fila('Cantidad',r&&cant>1?e(cant+' unidades'):'')+
      fila('Fecha',e(opsSvFecha(f.fechaProgramada)))+fila('Duración',f.tiempoEjecucionHrs?e(f.tiempoEjecucionHrs+' h'):'')+fila('Traslado',f.tiempoTrasladoHrs?e(f.tiempoTrasladoHrs+' h'):'')+
      fila('Folio O.S.',e(f.folioOS||''))+fila('Folio cliente',e(f.folioClienteId||''))+fila('Cliente',e(f.clienteNombre||''))+fila('Prioridad',e(f.prioridad||''))+
      fila('Vence',f.vencimiento?e(opsSvFecha(f.vencimiento)):''))+
    sec('Indicaciones de Operaciones',f.comentarios?'<div style="font-size:13.5px;color:#0A1628;line-height:1.5;white-space:pre-wrap">'+e(f.comentarios)+'</div>':'')+
    sec('Estación',
      fila('Nombre',ni.sinNombre?'<span style="color:#92400E">Sin nombre comercial</span><div style="font-size:11px;color:#64748B;font-weight:600">Si sabes cómo se le conoce (ej. Cumbres), díselo a Operaciones con "Comentar".</div>':e(ni.titulo))+
      fila('Razón social',e(ni.e.razonSocial))+fila('Permiso (PL)',e(ni.e.permiso))+fila('CR',e(f.estacionCR||''))+
      fila('Dirección',e(ni.e.direccion))+fila('Zona',e(f.estacionZona||f.plaza||''))+fila('Encargado',e(f.estacionEncargado||''))+
      fila('Dispensarios',e(f.numeroDispensarios||f.estacionNumeroDispensarios||''))+fila('Tanques',e(f.estacionNumeroTanques||''))+fila('Sondas',e(f.estacionNumeroSondas||''))+
      (f.estacionCatalogoId?'<div style="font-size:11.5px;margin-top:8px;font-weight:700;'+(ni.e.verificada?'color:#15803D">Ubicación confirmada en sitio':'color:#B45309">Ubicación aproximada (por dirección)')+'</div>':'')+
      (mapa?'<a href="'+mapa+'" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:10px;padding:10px;border-radius:8px;background:#EEF2FF;color:#1D2E73;font-weight:800;font-size:13px;text-decoration:none">Abrir en el mapa</a>':'')+
      (f.estacionCatalogoId&&!ni.e.verificada&&_opsEstConVerif?'<button onclick="fmOpsEstGuardarUbic(\''+f.id+'\',this)" style="display:block;width:100%;margin-top:8px;padding:10px;border-radius:8px;border:1.5px solid #FDBA74;background:#FFF7ED;color:#9A3412;font-family:inherit;font-weight:800;font-size:13px">Estoy en la estación: guardar ubicación</button>'+
        '<div style="font-size:11px;color:#64748B;margin-top:4px">Úsalo solo estando dentro de la estación. Corrige el mapa para todos los servicios.</div>':''))+
    sec('Contacto en la estación',f.contactoNombre||tel?
      fila('Nombre',e(f.contactoNombre||''))+fila('Puesto',e(f.contactoPuesto||''))+
      fila('Teléfono',tel?'<a href="tel:'+e(tel)+'" style="color:#1D4ED8">'+e(tel)+'</a>':'')+
      fila('WhatsApp',wa?'<a href="https://wa.me/52'+e(wa.slice(-10))+'" target="_blank" rel="noopener" style="color:#15803D">Enviar mensaje</a>':'')+
      fila('Correo',f.contactoCorreo?'<a href="mailto:'+e(f.contactoCorreo)+'" style="color:#1D4ED8">'+e(f.contactoCorreo)+'</a>':''):'')+
    sec('Equipo',
      fila('Técnicos',e((f.tecnicosAsignadosNombres||[]).join(', ')))+fila('Responsable',e(f.tecnicoResponsableNombre||f.responsable||''))+
      fila('Encargado interno',e(f.encargadoInterno||''))+fila('Vehículo',e(f.vehiculoPlaneado||''))+
      (personal.length?'<div style="font-size:11.5px;color:#64748B;margin:8px 0 2px">Personal que pide el servicio</div>'+lista(personal):''))+
    sec('Inspección',f.tipoFolio==='inspeccion'?fila('Norma',e(f.normaInspeccion||''))+scfi.map(function(x){return fila(x[0],e(x[1]));}).join(''):'')+
    sec('Herramienta ('+herr.length+')',herrHTML)+
    sec('Equipo de seguridad',lista(seg))+
    sec('Material'+(r&&cant>1?' para '+cant+' unidades':''),lista(mat))+
    sec('Requisitos',requisitos.length?requisitos.map(function(t){return '<div style="font-size:13px;color:#92400E;background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;padding:7px 10px;margin-bottom:6px">'+e(t)+'</div>';}).join(''):'')+
    sec('Seguimiento',coms.length?coms.map(function(c){return '<div style="padding:7px 0;border-bottom:1px solid #F1F5F9"><div style="font-size:10.5px;color:#64748B;font-weight:700">'+e(c.autor||'')+(c.createdAt?' · '+e(opsSvFecha(String(c.createdAt).slice(0,16))):'')+'</div><div style="font-size:12.5px;color:#0A1628;line-height:1.4">'+e(c.texto)+'</div></div>';}).join(''):'')+
    (!herr.length&&!mat.length&&!seg.length?'<div style="font-size:12px;color:#64748B;text-align:center;padding:6px 10px 14px">Este servicio no tiene herramienta ni material capturados. Si te falta algo, usa "Comentar" para avisar a Operaciones.</div>':'')+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px">'+
      (f.iniciadoEn?'<button onclick="document.getElementById(\'fm-ops-det\').remove();fmOpsServTerminar(\''+f.id+'\')" style="padding:12px;background:#1E40AF;border:none;border-radius:10px;font-family:inherit;font-size:13px;font-weight:800;color:#fff">Cerrar servicio</button>'
        :'<button onclick="document.getElementById(\'fm-ops-det\').remove();fmOpsServIniciar(\''+f.id+'\',null)" style="padding:12px;background:#15803D;border:none;border-radius:10px;font-family:inherit;font-size:13px;font-weight:800;color:#fff">Iniciar servicio</button>')+
      '<button onclick="fmOpsServComentar(\''+f.id+'\')" style="padding:12px;background:#fff;border:1.5px solid #CBD5E1;border-radius:10px;font-family:inherit;font-size:13px;font-weight:800;color:#334155">Comentar</button>'+
    '</div>'+
    '<button onclick="fmGarAbrir(\''+f.id+'\')" style="width:100%;margin-top:8px;padding:12px;background:#FEF2F2;border:1.5px solid #FECACA;border-radius:10px;font-family:inherit;font-size:13px;font-weight:800;color:#B91C1C">Reportar garantía de pieza</button>';
};

// ══════════════════════════════════════════════════════════════
// GARANTÍAS DESDE LA APP (02-dic-2026)
// El técnico reporta la pieza con fotos de ANTES (pieza dañada) y DESPUÉS (pieza nueva
// instalada). Se guarda en ops_garantias, la misma colección de Operaciones › Garantías del
// portal, así que allá aparece como "Reportada" y sigue su flujo normal (Almacén, Compras…).
// Ligero: nada se carga hasta que tocan el botón; fotos comprimidas a 1600 px y subidas a
// Storage (bucket ops-externos, carpeta garantias/{id}/), nunca en base64 dentro del registro.
// ══════════════════════════════════════════════════════════════
const FM_GAR_BUCKET='ops-externos', FM_GAR_MAX_FOTOS=6;
let _fmGar=null; // {folioId, antes:[File], despues:[File]}
// folioId vacío = garantía suelta (sin servicio programado): se elige la estación del catálogo.
window.fmGarAbrir=async function(folioId){
  const f=folioId?misOpsServ.find(function(x){return x.id===folioId;}):null;
  if(folioId&&!f){toast('No encontré el servicio.','err');return;}
  if(!f){try{await fmNPCargarCatalogo();}catch(e){toast('No se pudo cargar el catálogo de estaciones. Revisa tu conexión.','err');return;}}
  _fmGar={folioId:folioId||null,antes:[],despues:[],est:null};
  document.getElementById('fm-gar')?.remove();
  const IN='width:100%;box-sizing:border-box;border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;margin:4px 0 10px';
  const fotos=function(g,t,a){return '<div style="margin-bottom:12px"><div style="font-size:12px;font-weight:800;color:#334155">'+t+' <span style="color:#B91C1C">*</span></div>'+
    '<div style="font-size:11px;color:#64748B;margin-bottom:6px">'+a+'</div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><div id="fm-gar-'+g+'" style="display:flex;flex-wrap:wrap;gap:8px"></div>'+
    '<label style="width:64px;height:64px;border:1.5px dashed #94A3B8;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#475569;cursor:pointer;text-align:center"><span style="font-size:20px;line-height:1">+</span>Foto'+
    '<input type="file" accept="image/*" multiple style="display:none" onchange="fmGarFotos(this,\''+g+'\')"></label></div></div>';};
  const ov=document.createElement('div'); ov.id='fm-gar';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML='<div style="background:#fff;border-radius:16px 16px 0 0;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;padding:16px 16px 22px">'+
    '<div style="font-size:15px;font-weight:800;color:#B91C1C;margin-bottom:2px">Garantía de pieza</div>'+
    '<div style="font-size:11.5px;color:#64748B;margin-bottom:12px">'+(f?opsSvEsc(opsSvTitulo(f))+' · ':'Sin servicio programado · ')+'Llega a Operaciones › Garantías del portal</div>'+
    (f?'':'<label style="font-size:12px;font-weight:800;color:#334155">Estación <span style="color:#B91C1C">*</span></label><div id="fm-gar-est"></div>')+
    '<label style="font-size:12px;font-weight:800;color:#334155">Pieza <span style="color:#B91C1C">*</span></label><input id="fm-gar-pieza" placeholder="Ej. Motor sumergible 1.5 HP" style="'+IN+'">'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label style="font-size:12px;font-weight:800;color:#334155">No. de parte</label><input id="fm-gar-parte" style="'+IN+'"></div>'+
    '<div><label style="font-size:12px;font-weight:800;color:#334155">Marca</label><input id="fm-gar-marca" style="'+IN+'"></div></div>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Qué falló y por qué es de fábrica? <span style="color:#B91C1C">*</span></label><textarea id="fm-gar-just" rows="3" placeholder="Ej. Se quemó a los 10 días de instalado; conexiones correctas." style="'+IN+';resize:vertical"></textarea>'+
    fotos('antes','ANTES · pieza dañada','La pieza con la falla, su placa o número de serie.')+
    fotos('despues','DESPUÉS · pieza nueva instalada','Cómo quedó ya trabajando.')+
    '<div id="fm-gar-msg" style="font-size:12px;color:#B91C1C;min-height:16px;margin:4px 0 8px"></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
      '<button onclick="fmGarCerrar()" style="padding:12px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;font-family:inherit;font-size:13px;font-weight:800;color:#334155">Cancelar</button>'+
      '<button id="fm-gar-btn" onclick="fmGarEnviar()" style="padding:12px;border-radius:10px;border:none;background:#B91C1C;font-family:inherit;font-size:13px;font-weight:800;color:#fff">Enviar garantía</button>'+
    '</div></div>';
  document.body.appendChild(ov);
  if(!f)fmGarEstPintar();
};
// Selector de estación (mismo catálogo que "Servicio no programado")
function fmGarEstPintar(){
  const box=document.getElementById('fm-gar-est'); if(!box||!_fmGar)return;
  const e=_fmGar.est;
  box.innerHTML=e
    ?'<div style="display:flex;gap:8px;align-items:center;background:#EEF2FF;border-radius:10px;padding:9px 11px;margin:4px 0 10px"><div style="flex:1"><div style="font-weight:800;color:#1D2E73;font-size:13px">'+opsSvEsc(e.nombre_comercial||e.razon_social)+'</div><div style="font-size:11px;color:#475569">'+opsSvEsc([e.permiso,e.razon_social,e.municipio].filter(Boolean).join(' · '))+'</div></div><button type="button" onclick="fmGarEstElegir(-1)" style="border:none;background:#fff;border-radius:8px;padding:6px 10px;font-weight:700;color:#475569">Cambiar</button></div>'
    :'<input type="text" autocomplete="off" placeholder="Busca por nombre, razón social, PL o ciudad" oninput="fmGarEstBuscar(this.value)" style="width:100%;box-sizing:border-box;border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;margin:4px 0 4px"><div id="fm-gar-est-res" style="border:1px solid #E2E8F0;border-radius:10px;max-height:200px;overflow-y:auto;margin-bottom:10px"></div>';
}
window.fmGarEstBuscar=function(q){
  const res=document.getElementById('fm-gar-est-res'); if(!res)return;
  const n=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');};
  const t=n(q).trim(); if(t.length<2){res.innerHTML='';return;}
  const cat=_fmNPCat||[], hits=[];
  for(let i=0;i<cat.length&&hits.length<15;i++){const e=cat[i]; if(n([e.nombre_comercial,e.razon_social,e.permiso,e.municipio].join(' ')).indexOf(t)>=0)hits.push(i);}
  res.innerHTML=hits.length?hits.map(function(i){const e=cat[i];return '<div onclick="fmGarEstElegir('+i+')" style="padding:9px 11px;border-bottom:1px solid #F1F5F9;cursor:pointer"><div style="font-weight:800;font-size:13px;color:#0A1628">'+opsSvEsc(e.nombre_comercial||e.razon_social)+'</div><div style="font-size:11px;color:#64748B">'+opsSvEsc([e.permiso,e.razon_social,e.municipio].filter(Boolean).join(' · '))+'</div></div>';}).join('')
    :'<div style="padding:10px;font-size:12px;color:#94A3B8">Sin resultados. Revisa el nombre o el PL.</div>';
};
window.fmGarEstElegir=function(i){ if(!_fmGar)return; _fmGar.est=i>=0?(_fmNPCat||[])[i]||null:null; fmGarEstPintar(); };
window.fmGarCerrar=function(){
  if(_fmGar){[].concat(_fmGar.antes,_fmGar.despues).forEach(function(x){try{URL.revokeObjectURL(x.url);}catch(e){}});}
  _fmGar=null; document.getElementById('fm-gar')?.remove();
};
window.fmGarFotos=function(input,g){
  if(!_fmGar)return;
  const files=[].slice.call(input.files||[]); input.value='';
  files.forEach(function(file){ if(_fmGar[g].length<FM_GAR_MAX_FOTOS)_fmGar[g].push({file:file,url:URL.createObjectURL(file)}); });
  if(files.length&&_fmGar[g].length>=FM_GAR_MAX_FOTOS)toast('Máximo '+FM_GAR_MAX_FOTOS+' fotos por sección.','warn');
  fmGarPintar(g);
};
window.fmGarQuitar=function(g,i){
  if(!_fmGar)return; const x=_fmGar[g].splice(i,1)[0]; try{URL.revokeObjectURL(x.url);}catch(e){} fmGarPintar(g);
};
function fmGarPintar(g){
  const box=document.getElementById('fm-gar-'+g); if(!box||!_fmGar)return;
  box.innerHTML=_fmGar[g].map(function(x,i){return '<div style="position:relative;width:64px;height:64px"><img src="'+x.url+'" style="width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #E2E8F0">'+
    '<button type="button" onclick="fmGarQuitar(\''+g+'\','+i+')" style="position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;border:none;background:#DC2626;color:#fff;font-size:12px;line-height:20px;padding:0">×</button></div>';}).join('');
}
async function fmGarFolio(){
  try{
    const sb=await fmvSb();
    const r=await sb.rpc('ops_siguiente_contador_min',{nombre_contador:'garantias',minimo:0});
    if(r.error)throw r.error;
    return 'GAR-'+String(r.data).padStart(5,'0');
  }catch(e){ console.warn('[garantía] folio',e); return 'GAR-APP-'+Date.now().toString(36).toUpperCase(); }
}
window.fmGarEnviar=async function(){
  const G=_fmGar; if(!G)return;
  const f=G.folioId?(misOpsServ.find(function(x){return x.id===G.folioId;})||(_opsFoliosMapa&&_opsFoliosMapa.get(G.folioId))||{}):{};
  const est=G.est; // solo en garantía sin servicio
  const val=function(id){return (document.getElementById(id)?.value||'').trim();};
  const pieza=val('fm-gar-pieza'), just=val('fm-gar-just');
  const msg=document.getElementById('fm-gar-msg'), btn=document.getElementById('fm-gar-btn');
  if(!G.folioId&&!est){msg.textContent='Elige la estación.';return;}
  if(!pieza){msg.textContent='Escribe qué pieza es.';return;}
  if(!just){msg.textContent='Explica qué falló.';return;}
  if(!G.antes.length){msg.textContent='Falta al menos una foto de ANTES (pieza dañada).';return;}
  if(!G.despues.length){msg.textContent='Falta al menos una foto de DESPUÉS (pieza nueva).';return;}
  if(!navigator.onLine){msg.textContent='Sin internet. Intenta cuando tengas señal (no cierres esta ventana).';return;}
  btn.disabled=true;
  const id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'gar_'+Date.now()+'_'+Math.random().toString(36).slice(2,8);
  const quien=opsSvMiNombre(), correo=opsSvMiCorreo(), ahora=new Date().toISOString();
  try{
    const sb=await fmvSb(), fotos={pieza:[],danada:[],cambio:[]};
    const total=G.antes.length+G.despues.length; let n=0;
    const subir=async function(lista,grupo){
      for(const x of lista){
        n++; btn.textContent='Subiendo foto '+n+' de '+total+'…';
        const blob=await (await fetch(await comprimirBase64(x.url,1600,0.8))).blob();
        const ruta='garantias/'+id+'/'+grupo+'_'+Date.now()+'_'+Math.random().toString(36).slice(2,6)+'.jpg';
        const up=await sb.storage.from(FM_GAR_BUCKET).upload(ruta,blob,{contentType:'image/jpeg',upsert:false});
        if(up.error)throw up.error;
        fotos[grupo].push({ruta:ruta,fecha:ahora,por:quien});
      }
    };
    await subir(G.antes,'danada');   // ANTES  → "Evidencias de la pieza dañada" en el portal
    await subir(G.despues,'cambio'); // DESPUÉS → "Evidencias del cambio" en el portal
    btn.textContent='Guardando…';
    const e=G.folioId?(opsSvEst(f)||{}):{};
    const folio=await fmGarFolio();
    const datos=est?{
      razonSocial:est.razon_social||'', estacion:est.nombre_comercial||est.razon_social||'', estacionId:est.id!=null?String(est.id):null,
      permisoPL:est.permiso||'', direccion:est.direccion_normalizada||est.municipio||'',
      lat:est.lat!=null?est.lat:null, lng:est.lng!=null?est.lng:null,
      clienteNombre:'', folioOrigenId:null, folioOrigenTxt:'Sin servicio programado',
    }:{
      razonSocial:f.estacionRazonSocial||f.razonSocial||f.clienteNombre||'',
      estacion:f.estacion||opsSvTitulo(f)||'', estacionId:f.estacionCatalogoId||null,
      permisoPL:f.estacionPermiso||'', direccion:e.direccion||f.estacionDireccion||f.destino||'',
      lat:e.lat!=null?e.lat:(f.estacionLat!=null?f.estacionLat:null), lng:e.lng!=null?e.lng:(f.estacionLng!=null?f.estacionLng:null),
      clienteNombre:f.clienteNombre||'', folioOrigenId:G.folioId, folioOrigenTxt:f.folioOS||f.folioClienteId||f.folio||'',
    };
    Object.assign(datos,{
      folio:folio, estado:'reportada',
      tecnicoNombre:quien, piezaClave:'', piezaDesc:pieza, numeroParte:val('fm-gar-parte'), marcaProveedor:val('fm-gar-marca'),
      fechaPrimerCambio:'', fechaSegundoCambio:ahora.slice(0,10), remision:'', factura:'',
      justificacion:just, notas:'Reportada desde la app de Flotilla.', origenPrimerCambio:'',
      fotos:fotos, origen:'app_flotilla',
      historial:[{estado:'reportada',fecha:ahora,por:quien,nota:'Garantía reportada desde la app de Flotilla'}],
      creadoEn:ahora, creadoPor:quien, creadoPorEmail:correo, actualizadoEn:ahora, actualizadoPor:quien,
    });
    await opsDb().collection('ops_garantias').doc(id).set(datos,{merge:true});
    // Aviso igual al del portal → la campana de Operaciones abre la garantía directamente
    try{ await opsDb().collection(OPS_COL_NOTIF).add({tipo:'ops_garantia',accion:'garantias',garantiaId:id,folio:folio,folioId:G.folioId,
      mensaje:'Nueva garantía '+folio+' (app): '+pieza+' en '+datos.estacion+'. Reporta '+quien+'.',de:correo,deNombre:quien,creadoPor:quien,leida:false,fecha:ahora}); }catch(e2){console.warn('[garantía] aviso',e2);}
    if(G.folioId)try{ await opsSvComentario(G.folioId,'[Garantía '+folio+'] '+pieza+': '+just+' ('+total+' foto(s) antes/después).','comentario'); }catch(e3){}
    fmGarCerrar();
    toast('Garantía '+folio+' enviada a Operaciones.','ok');
  }catch(err){
    console.error('[garantía]',err);
    msg.textContent='No se pudo enviar: '+(err&&err.message||err)+'. Revisa tu señal e intenta de nuevo.';
    btn.disabled=false; btn.textContent='Enviar garantía';
  }
};


// ══════════════════════════════════════════════════════════════
// VIÁTICOS — COMPROBACIÓN DESDE LA APP (oct-2026)
// · El técnico ve sus viáticos entregados: cuánto recibió, cuánto lleva comprobado,
//   cuánto le falta y su fecha límite. La app le sugiere el viático (y folio) pendiente.
// · Sube el XML de cada factura (más PDF o foto opcional). La app lee el XML y aplica el
//   candado: viático por tarjeta de nómina = forma de pago 28 (débito); en efectivo = 01.
//   La base de datos repite la misma revisión (trigger), así que no hay forma de saltarla.
// · Sin factura: vale no deducible con foto del ticket, queda pendiente de autorización.
// · Alertas en Avisos y en Tareas: por vencer, vencido, por comprobar, rechazado, comprobado.
// Tablas: ops_solicitudes_viaticos, ops_viaticos_comprobantes, ops_viaticos_formas
// (Supabase). Archivos: bucket privado viaticos-comprobantes.
// ══════════════════════════════════════════════════════════════
const FMV_SB_URL='https://vlbyjoqessxcmkejcujp.supabase.co';
const FMV_SB_KEY='sb_publishable_18A7j06AwZqdw3gmqUDJHQ_Twu0t2a8';
const FMV_BUCKET='viaticos-comprobantes';
// 7-dic-2026: botones grandes y fáciles; se agregó Taxi / Uber / Autobús (categoría «transporte» del portal).
const FMV_CATS={alimentos:'Comida',hospedaje:'Hotel',transporte:'Taxi / Uber / Autobús',gasolina:'Gasolina',casetas:'Casetas',otros:'Otro gasto'};
const FMV_ICO={alimentos:'M3 2v7a3 3 0 0 0 6 0V2M6 2v20M17 2c-2 2-3 5-3 8h6V22',hospedaje:'M2 20V8M22 20v-6a3 3 0 0 0-3-3H10v6M2 14h20M6 11a2 2 0 1 0 0-.01',transporte:'M5 17h14M6 17l1.5-6h9L18 17M7 17v3M17 17v3M9 7h6',gasolina:'M3 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18M3 10h12M15 8h2a2 2 0 0 1 2 2v7a2 2 0 0 0 4 0V9l-3-3',casetas:'M4 20V9l8-5 8 5v11M9 20v-6h6v6',otros:'M12 5v14M5 12h14'};
function fmvIco(k,c){ return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="'+(c||'currentColor')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(FMV_ICO[k]||FMV_ICO.otros)+'"/></svg>'; }
// Lectura del QR de la factura (CFDI) desde la foto: llena solo el total, el RFC y el folio fiscal (UUID).
let _fmvJsQR=null;
function fmvCargarJsQR(){ if(window.jsQR) return Promise.resolve(window.jsQR); if(_fmvJsQR) return _fmvJsQR;
  _fmvJsQR=new Promise(function(ok,ko){ const sc=document.createElement('script'); sc.src='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; sc.onload=function(){ok(window.jsQR);}; sc.onerror=function(){_fmvJsQR=null;ko(new Error('No se pudo cargar el lector de QR'));}; document.head.appendChild(sc); });
  return _fmvJsQR; }
function fmvParseQR(t){ const g=function(k){ const m=String(t||'').match(new RegExp('[?&]'+k+'=([^&]+)','i')); return m?decodeURIComponent(m[1]).trim():''; };
  const uuid=g('id').toUpperCase(); if(!/^[0-9A-F-]{30,40}$/.test(uuid)) return null;
  return {uuid:uuid,emisorRfc:g('re').toUpperCase(),receptorRfc:g('rr').toUpperCase(),total:Number(String(g('tt')).replace(/[^0-9.]/g,''))||0}; }
async function fmvLeerQR(file){
  try{ const jsQR=await fmvCargarJsQR(); const url=URL.createObjectURL(file);
    const img=await new Promise(function(ok,ko){const i=new Image(); i.onload=function(){ok(i);}; i.onerror=ko; i.src=url;});
    const tams=[1800,1200,800];
    for(let i=0;i<tams.length;i++){ const k=Math.min(1,tams[i]/Math.max(img.width,img.height)), w=Math.round(img.width*k), h=Math.round(img.height*k);
      const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const cx=cv.getContext('2d'); cx.drawImage(img,0,0,w,h);
      const q=jsQR(cx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'attemptBoth'}); if(q&&q.data){ const r=fmvParseQR(q.data); if(r){ URL.revokeObjectURL(url); return r; } } }
    URL.revokeObjectURL(url);
  }catch(e){ console.warn('[Viáticos app] QR',e); }
  return null; }
async function fmvRevisarQR(){ const u=fmvUI, q=u.qr; if(!q) return; u.qrDup=''; u.qrAviso='';
  const rfcs=(fmvCfg.rfcsReceptor||[]).map(function(x){return String(x).toUpperCase();});
  if(rfcs.length&&q.receptorRfc&&rfcs.indexOf(q.receptorRfc)<0) u.qrAviso='Ojo: la factura está a nombre de '+q.receptorRfc+', no de la empresa. Pide que la corrijan.';
  try{ const sb=await fmvSb(); const r=await sb.from('ops_viaticos_comprobantes').select('id,viatico_folio,tecnico_nombre').eq('uuid',q.uuid).neq('estatus','Rechazado').limit(1);
    if(r.data&&r.data.length) u.qrDup='Esta factura ya se subió en '+(r.data[0].viatico_folio||'otro viático')+(r.data[0].tecnico_nombre?' ('+r.data[0].tecnico_nombre+')':'')+'. No se puede comprobar dos veces.';
  }catch(e){}
  if(fmvUI===u&&u.modo==='nuevo') renderFlotViaticos(); }
// El viático que corresponde a la fecha del gasto (un día de margen antes y después del viaje).
function fmvPorFecha(f){ if(!f) return null; const mas=function(d,n){const x=new Date(d+'T12:00:00'); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10);};
  return fmvActivos().find(function(s){ return s.fecha_salida&&f>=mas(s.fecha_salida,-1)&&f<=mas(s.fecha_regreso||s.fecha_salida,1); })||null; }
function fmvFueraDeViaje(s,f){ if(!s||!f||!s.fecha_salida) return false; const mas=function(d,n){const x=new Date(d+'T12:00:00'); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10);};
  return f<mas(s.fecha_salida,-2)||f>mas(s.fecha_regreso||s.fecha_salida,2); }
const FMV_SAT={'01':'Efectivo','02':'Cheque','03':'Transferencia','04':'Tarjeta de crédito','05':'Monedero electrónico','28':'Tarjeta de débito','29':'Tarjeta de servicios','99':'Por definir'};
const FMV_FORMAS_DEF=[{forma_entrega:'tarjeta_nomina',etiqueta:'Tarjeta de nómina (débito)',formas_pago:['28']},{forma_entrega:'efectivo',etiqueta:'Efectivo',formas_pago:['01']}];
let _fmvSbP=null, _fmvCli=null;
let fmvLista=[], fmvComps=[], fmvFormas=FMV_FORMAS_DEF, fmvCfg={}, fmvNotifs=[], _fmvUnsubNotif=null, _fmvCargando=null;
let fmvUI={modo:'lista'};

function fmvSb(){
  if(_fmvCli) return Promise.resolve(_fmvCli);
  if(_fmvSbP) return _fmvSbP;
  _fmvSbP=import('https://esm.sh/@supabase/supabase-js@2').then(function(m){_fmvCli=m.createClient(FMV_SB_URL,FMV_SB_KEY);return _fmvCli;})
    .catch(function(e){_fmvSbP=null;throw e;});
  return _fmvSbP;
}
// Cliente de Supabase con la sesión real del técnico (Firebase → Supabase), para tablas protegidas
// como las comisiones: cada técnico solo puede ver las suyas (22-oct-2026).
let _fmvSesCli=null,_fmvSesP=null;
function fmvSbSesion(){
  if(_fmvSesCli) return Promise.resolve(_fmvSesCli);
  if(_fmvSesP) return _fmvSesP;
  _fmvSesP=import('https://esm.sh/@supabase/supabase-js@2').then(function(m){
    _fmvSesCli=m.createClient(FMV_SB_URL,FMV_SB_KEY,{accessToken:function(){const u=window.auth&&window.auth.currentUser;return u?u.getIdToken():Promise.resolve(null);}});
    return _fmvSesCli;
  }).catch(function(e){_fmvSesP=null;throw e;});
  return _fmvSesP;
}
function fmvNum(v){const n=Number(v);return isNaN(n)?0:n;}
function fmvDin(n){return '$'+fmvNum(n).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});}
function fmvHoy(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function fmvFecha(iso){if(!iso)return '—';const d=new Date(String(iso).slice(0,10)+'T12:00:00');return isNaN(d)?iso:d.toLocaleDateString('es-MX',{day:'numeric',month:'short'});}
function fmvForma(clave){return fmvFormas.find(function(f){return f.forma_entrega===clave;})||null;}
function fmvPermitidas(clave){const f=fmvForma(clave);return f?(f.formas_pago||[]):[];}
function fmvFormaTxt(clave){
  const f=fmvForma(clave); if(!f) return '';
  return f.etiqueta+': solo facturas con forma de pago '+(f.formas_pago||[]).map(function(c){return c+' ('+(FMV_SAT[c]||'')+')';}).join(' o ');
}

function fmvEstado(s){
  const comps=fmvComps.filter(function(c){return c.viatico_id===s.id;});
  const sum=function(st){return comps.filter(function(c){return c.estatus===st;}).reduce(function(a,c){return a+fmvNum(c.total);},0);};
  const ent=fmvNum(s.monto_entregado), acept=sum('Aceptado'), rev=sum('Por revisar');
  const falta=Math.max(0,ent-acept-rev);
  const lim=s.fecha_limite_comprobacion;
  const dias=lim?Math.round((new Date(lim+'T12:00:00')-new Date(fmvHoy()+'T12:00:00'))/86400000):null;
  let estado;
  if(s.cierre)estado='Cerrada';
  else if(!s.entregado_en)estado='En trámite';
  else if(ent>0&&acept>=ent-0.5)estado='Comprobada';
  else if(falta<=0.5&&rev>0)estado='En revisión';
  else if(dias!==null&&dias<0)estado='Vencida';
  else if(acept+rev>0)estado='Parcial';
  else estado='Por comprobar';
  return {comps:comps,ent:ent,acept:acept,rev:rev,falta:falta,dias:dias,estado:estado};
}
const FMV_COL={'En trámite':['#64748B','#F1F5F9'],'Por comprobar':['#B45309','#FEF3C7'],'Parcial':['#1D4ED8','#DBEAFE'],'En revisión':['#6D28D9','#EDE9FE'],'Vencida':['#B91C1C','#FEE2E2'],'Comprobada':['#15803D','#DCFCE7'],'Cerrada':['#334155','#E2E8F0'],'Por revisar':['#6D28D9','#EDE9FE'],'Aceptado':['#15803D','#DCFCE7'],'Rechazado':['#B91C1C','#FEE2E2']};
function fmvChip(t){const c=FMV_COL[t]||['#334155','#F1F5F9'];return '<span style="background:'+c[1]+';color:'+c[0]+';font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;white-space:nowrap">'+esc(t)+'</span>';}
function fmvActivos(){return fmvLista.filter(function(s){return s.entregado_en&&!s.cierre&&fmvEstado(s).estado!=='Comprobada';});}

// Carga lo del técnico: viáticos donde es responsable o va en la solicitud.
async function fmViaCargar(){
  const correo=opsSvMiCorreo(); if(!correo) return;
  if(_fmvCargando) return _fmvCargando;
  _fmvCargando=(async function(){
    try{
      const sb=await fmvSb();
      const r=await Promise.all([
        sb.from('ops_solicitudes_viaticos').select('*').eq('responsable_email',correo).order('id',{ascending:false}).limit(60),
        sb.from('ops_solicitudes_viaticos').select('*').contains('tarifas',{tecnicos:[{correo:correo}]}).order('id',{ascending:false}).limit(60),
        sb.from('ops_viaticos_formas').select('*'),
        sb.from('ops_config_viaticos_solicitud').select('datos').eq('id','general').maybeSingle(),
      ]);
      const mapa={};
      (r[0].data||[]).concat(r[1].data||[]).forEach(function(s){mapa[s.id]=s;});
      fmvLista=Object.values(mapa).filter(function(s){return s.estatus!=='Rechazada';});
      if(!r[2].error&&r[2].data&&r[2].data.length) fmvFormas=r[2].data;
      fmvCfg=(r[3].data&&r[3].data.datos)||{};
      const ids=fmvLista.map(function(s){return s.id;});
      if(ids.length){
        const c=await sb.from('ops_viaticos_comprobantes').select('*').in('viatico_id',ids).order('creado_en',{ascending:false});
        fmvComps=c.data||[];
      }else fmvComps=[];
    }catch(e){console.warn('[Viáticos app] carga',e);}
    finally{_fmvCargando=null;}
    actualizarBadges();
    if(vistaAct==='tareas')renderTareas();
    if(vistaAct==='notif')renderNotif();
  })();
  fmvEscucharAvisos(correo);
  return _fmvCargando;
}
// Avisos que manda el portal (entrega registrada, rechazo, comprobada, cierre).
function fmvEscucharAvisos(correo){
  if(_fmvUnsubNotif||!window.tcOpsCompat) return;
  try{
    _fmvUnsubNotif=opsDb().collection('ops_notificaciones').where('para','==',correo).where('leida','==',false).onSnapshot(function(snap){
      const antes=new Set(fmvNotifs.map(function(n){return n.id;}));
      fmvNotifs=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());})
        .filter(function(n){return /^(viat|perm)_tec_/.test(String(n.tipo||''));})
        .sort(function(a,b){return String(b.fecha||'').localeCompare(String(a.fecha||''));});
      // Solo tras la primera carga: un aviso nuevo muestra toast y refresca montos/estatus.
      const nuevo=fmvNotifs.find(function(n){return !antes.has(n.id);});
      if(_fmvBaseNotif&&nuevo){ const esPerm=/^perm_/.test(String(nuevo.tipo||''));
        if(window.tcNotif) window.tcNotif.agregar({titulo:esPerm?'Permisos':'Viáticos', texto:(nuevo.mensaje||'Nuevo aviso'), nivel:/rechaz/.test(nuevo.tipo)?'urgente':'normal', modulo:esPerm?'Permisos':'Viáticos', ir:{tipo:'fn',fn:'fmVista',args:['notif']}});
        else toast((esPerm?'Permisos: ':'Viáticos: ')+(nuevo.mensaje||'nuevo aviso').slice(0,70),esPerm&&/rechaz/.test(nuevo.tipo)?'err':'info');
        if(!esPerm) fmViaCargar(); }
      _fmvBaseNotif=true;
      actualizarBadges();
      if(vistaAct==='notif')renderNotif();
    },function(err){console.warn('[Viáticos app] avisos',err);});
  }catch(e){console.warn('[Viáticos app] avisos',e);}
}
let _fmvBaseNotif=false;
window.fmViaMarcarLeidas=async function(){
  const ls=fmvNotifs.slice();
  for(const n of ls){ try{ await opsDb().collection('ops_notificaciones').doc(n.id).update({leida:true}); }catch(e){} }
};
window.fmViaNumAvisos=function(){
  const urg=fmvActivos().filter(function(s){const E=fmvEstado(s);return E.estado==='Vencida'||(E.dias!==null&&E.dias<=1);}).length;
  return urg+fmvNotifs.length;
};
// Elementos para la pestaña Avisos (mismo formato que renderNotif).
window.fmViaItemsNotif=function(){
  const it=[];
  const ICV='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>';
  fmvActivos().forEach(function(s){
    const E=fmvEstado(s);
    if(E.estado==='Vencida') it.push({ico:'err',bg:'#FEE2E2',icoSvg:ICV,t:'Comprobación VENCIDA · '+s.folio,s:'Faltan '+fmvDin(E.falta)+' por facturar · venció el '+fmvFecha(s.fecha_limite_comprobacion),time:'Viáticos',unread:true,link:'#viaticos'});
    else if(E.dias!==null&&E.dias<=1&&E.falta>0.5) it.push({ico:'warn',bg:'#FEF3C7',icoSvg:ICV,t:(E.dias===0?'Hoy vence':'Mañana vence')+' la comprobación de '+s.folio,s:'Faltan '+fmvDin(E.falta)+' por facturar',time:'Viáticos',unread:true,link:'#viaticos'});
    else if(E.falta>0.5) it.push({ico:'msg',bg:'#EDE9FE',icoSvg:ICV,t:'Viáticos por facturar · '+s.folio,s:fmvDin(E.falta)+' pendientes · límite '+fmvFecha(s.fecha_limite_comprobacion),time:'Viáticos',unread:false,link:'#viaticos'});
    else if(E.estado==='En revisión') it.push({ico:'msg',bg:'#EDE9FE',icoSvg:ICV,t:s.folio+' en revisión',s:'Ya subiste todo; Pagos lo está revisando',time:'Viáticos',unread:false,link:'#viaticos'});
  });
  const ICP='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  fmvNotifs.forEach(function(n){
    const esPerm=/^perm_/.test(String(n.tipo||''));
    const t=/rechaz/.test(n.tipo)?'err':/(comprobada|cerrada|aprobada)$/.test(n.tipo)?'ok':'msg';
    it.push({ico:t,bg:t==='err'?'#FEE2E2':t==='ok'?'#DCFCE7':'#EDE9FE',icoSvg:esPerm?ICP:ICV,t:n.mensaje||'Aviso',s:(esPerm?'Permisos':'Viáticos')+(n.folio?' · '+n.folio:''),time:typeof hF==='function'?hF(n.fecha):'',unread:true,link:esPerm?'#permisos':'#viaticos'});
  });
  return it;
};

// Tarjeta en Tareas
window.fmViaticosHTML=function(){
  const act=fmvActivos();
  const tram=fmvLista.filter(function(s){return !s.entregado_en&&!s.cierre;});
  if(!act.length&&!tram.length) return '';
  const venc=act.filter(function(s){return fmvEstado(s).estado==='Vencida';});
  const falta=act.reduce(function(a,s){return a+fmvEstado(s).falta;},0);
  const borde=venc.length?'#FCA5A5':'#C7D2FE', fondo=venc.length?'#FFF7F7':'#F5F7FF';
  return '<div style="border:1.5px solid '+borde+';background:'+fondo+';border-radius:14px;padding:13px;margin-bottom:14px">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">'+
      '<div><div style="font-size:14px;font-weight:800;color:#0A1628">Mis viáticos</div>'+
      '<div style="font-size:11.5px;color:'+(venc.length?'#B91C1C':'#475569')+';font-weight:700">'+
        (act.length?fmvDin(falta)+' por facturar'+(venc.length?' · '+venc.length+' vencido(s)':''):'')+(tram.length?(act.length?' · ':'')+tram.length+' en trámite':'')+'</div></div>'+
      '<button onclick="fmAbrirFlotante(\'viaticos\')" style="padding:9px 12px;background:#1D2E73;border:none;border-radius:10px;color:#fff;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;flex-shrink:0">Comprobar</button>'+
    '</div>'+
    act.slice().sort(function(a,b){return String(a.fecha_limite_comprobacion||'9').localeCompare(String(b.fecha_limite_comprobacion||'9'));}).slice(0,3).map(function(s){
      const E=fmvEstado(s);
      return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid rgba(0,0,0,.05);font-size:12px">'+
        '<div style="min-width:0"><b style="color:#1D2E73">'+esc(s.folio)+'</b> <span style="color:#64748B">'+esc((s.destino||'').slice(0,28))+'</span></div>'+
        '<div style="flex-shrink:0">'+fmvChip(E.estado)+'</div></div>';
    }).join('')+
  '</div>';
};

// ── Flotante: lista y alta de comprobantes ──
window.renderFlotViaticos=function(){
  const body=document.getElementById('fm-flot-body'); if(!body) return;
  if(fmvUI.modo==='nuevo') return fmvRenderNuevo(body);
  body.innerHTML='<p style="text-align:center;color:#94A3B8;font-size:13px;padding:24px">Cargando tus viáticos…</p>';
  fmViaCargar().then(function(){ if(fmvUI.modo==='lista') fmvRenderLista(body); });
};
function fmvRenderLista(body){
  const orden=function(a,b){return String(a.fecha_limite_comprobacion||'9').localeCompare(String(b.fecha_limite_comprobacion||'9'));};
  const act=fmvLista.filter(function(s){return s.entregado_en&&!s.cierre;}).sort(orden);
  const tram=fmvLista.filter(function(s){return !s.entregado_en&&!s.cierre;});
  const cerr=fmvLista.filter(function(s){return s.cierre;}).slice(0,5);
  const card=function(s){
    const E=fmvEstado(s);
    const pct=E.ent>0?Math.min(100,Math.round(E.acept/E.ent*100)):0, pctR=E.ent>0?Math.min(100-pct,Math.round(E.rev/E.ent*100)):0;
    const lim=E.dias===null?'':E.dias<0?'<span style="color:#B91C1C;font-weight:800">Venció hace '+(-E.dias)+' día(s)</span>':E.dias===0?'<span style="color:#B45309;font-weight:800">Vence hoy</span>':'Límite '+fmvFecha(s.fecha_limite_comprobacion)+' ('+E.dias+' día(s))';
    const docs=E.comps.map(function(c){
      return '<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #F1F5F9">'+
        '<div style="min-width:0"><div style="font-size:12px;font-weight:700;color:#0A1628">'+esc(FMV_CATS[c.categoria]||'Gasto')+' · '+fmvDin(c.total)+'</div>'+
        '<div style="font-size:10.5px;color:#64748B;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(c.tipo==='cfdi'?(c.emisor_nombre||'Factura'):c.tipo==='factura_archivo'?('Factura'+(c.emisor_nombre?' · '+c.emisor_nombre:'')):'No deducible: '+(c.concepto||''))+'</div>'+
        (c.estatus==='Rechazado'&&c.motivo_rechazo?'<div style="font-size:10.5px;color:#B91C1C;font-weight:700">Motivo: '+esc(c.motivo_rechazo)+'</div>':'')+
        ((c.validacion||{}).comentario?'<div style="font-size:10.5px;color:#475569;font-style:italic">“'+esc(c.validacion.comentario)+'”</div>':'')+
        (((c.validacion||{}).comentarios||[]).length?'<div style="font-size:10.5px;color:#6D28D9">Contabilidad: '+esc(c.validacion.comentarios[c.validacion.comentarios.length-1].texto||'')+'</div>':'')+'</div>'+
        '<div style="flex-shrink:0">'+fmvChip(c.estatus)+'</div></div>';
    }).join('');
    return '<div style="background:#fff;border:1.5px solid '+(E.estado==='Vencida'?'#FCA5A5':'#E2E8F0')+';border-radius:14px;padding:13px;margin-bottom:12px">'+
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">'+
        '<div><div style="font-size:14px;font-weight:900;color:#1D2E73">'+esc(s.folio)+'</div>'+
        '<div style="font-size:11.5px;color:#475569">'+esc(s.destino||'')+(s.folio_servicio?' · Servicio '+esc(s.folio_servicio):'')+'</div>'+
        '<div style="font-size:10.5px;color:#94A3B8">'+fmvFecha(s.fecha_salida)+' → '+fmvFecha(s.fecha_regreso)+'</div></div>'+fmvChip(E.estado)+'</div>'+
      (s.forma_entrega?'<div style="font-size:11px;color:#1D2E73;background:#EEF2FF;border-radius:8px;padding:6px 9px;margin:9px 0;font-weight:600">'+esc(fmvFormaTxt(s.forma_entrega))+'</div>':'')+
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;margin:8px 0">'+
        '<div style="background:#F8FAFD;border-radius:9px;padding:7px"><div style="font-size:9.5px;color:#64748B;font-weight:700">RECIBISTE</div><div style="font-size:13px;font-weight:900;color:#0A1628">'+fmvDin(E.ent)+'</div></div>'+
        '<div style="background:#F0FDF4;border-radius:9px;padding:7px"><div style="font-size:9.5px;color:#15803D;font-weight:700">COMPROBADO</div><div style="font-size:13px;font-weight:900;color:#15803D">'+fmvDin(E.acept+E.rev)+'</div></div>'+
        '<div style="background:'+(E.falta>0.5?'#FEF2F2':'#F8FAFD')+';border-radius:9px;padding:7px"><div style="font-size:9.5px;color:#B91C1C;font-weight:700">FALTA</div><div style="font-size:13px;font-weight:900;color:'+(E.falta>0.5?'#B91C1C':'#64748B')+'">'+fmvDin(E.falta)+'</div></div>'+
      '</div>'+
      fmvDesglose(s,false)+
      '<div style="height:7px;background:#F1F5F9;border-radius:9px;overflow:hidden;display:flex"><div style="width:'+pct+'%;background:#15803D"></div><div style="width:'+pctR+'%;background:#A78BFA"></div></div>'+
      '<div style="font-size:10.5px;color:#64748B;margin:5px 0 4px">'+lim+(E.rev?' · '+fmvDin(E.rev)+' en revisión':'')+'</div>'+
      fmvLoQueFalta(s,E)+
      docs+
      (!s.cierre?'<button onclick="fmvExtraAbrir('+s.id+')" style="width:100%;margin-top:10px;padding:10px;background:#fff;border:1.5px solid #EA580C;border-radius:10px;color:#C2410C;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer">Me falta dinero o me quedo más días: pedir más viático</button>':'')+
      (!s.cierre&&E.estado!=='Comprobada'?'<button onclick="fmViaNuevo('+s.id+')" style="width:100%;margin-top:10px;padding:11px;background:#15803D;border:none;border-radius:10px;color:#fff;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer">+ Subir foto de un gasto</button>':'')+
    '</div>';
  };
  body.innerHTML=
    '<div style="font-size:12px;color:#475569;line-height:1.45;margin-bottom:12px">Comprueba cada gasto subiendo <b>fotos o PDF de la factura</b> (o del ticket, si no hubo factura). Que se lean bien el total, la fecha y el negocio.</div>'+
    (act.length?act.map(card).join(''):'<div style="text-align:center;color:#94A3B8;font-size:13px;padding:18px 10px;background:#fff;border-radius:12px;margin-bottom:12px">No tienes viáticos pendientes de comprobar.</div>')+
    (tram.length?'<div style="font-size:12px;font-weight:800;color:#64748B;margin:14px 0 6px">EN TRÁMITE (aún no se registra la entrega)</div>'+tram.map(function(s){return '<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:12px"><b style="color:#1D2E73">'+esc(s.folio)+'</b> · '+esc(s.destino||'')+' · '+(s.deposito!=null?'<b style="color:#15803D">te depositan '+fmvDin(s.deposito)+'</b>':'<span style="color:#64748B">monto por confirmar</span>')+' <span style="float:right">'+fmvChip(s.estatus==='Aprobada'?'En trámite':s.estatus)+'</span>'+fmvDesglose(s,true)+'</div>';}).join(''):'')+
    (cerr.length?'<div style="font-size:12px;font-weight:800;color:#64748B;margin:14px 0 6px">CERRADOS RECIENTES</div>'+cerr.map(function(s){return '<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:12px"><b style="color:#1D2E73">'+esc(s.folio)+'</b> · '+esc((s.cierre&&s.cierre.resultadoTxt)||'Cerrado')+'</div>';}).join(''):'')+
    '<button onclick="fmvRecargar()" style="width:100%;margin-top:6px;padding:10px;background:#fff;border:1.5px solid #CBD5E1;border-radius:10px;font-family:inherit;font-size:12px;font-weight:700;color:#475569;cursor:pointer">Actualizar</button>';
}
// ── Pedir más viático (29-oct-2026): urgente. Llega como alarma a la gerencia de Operaciones;
// cuando la autorizan, le avisa a Pagos para depositar. Tabla ops_viaticos_extra (Supabase).
// Rediseño (21-dic-2026): varios conceptos en la misma petición (comida, hotel, gasolina…), cada uno con su
// monto, y «¿Te quedas más días?» que calcula solo comidas y hotel con las tarifas autorizadas.
// Se guarda con partidas (igual que el Viático extra de Operaciones) y sale en el mismo PDF «VIÁTICO EXTRA».
// Operaciones lo autoriza (puede cambiar el monto) y Pagos deposita.
const FMV_EXTRA_CONCEPTOS=['Alimentos','Hospedaje','Gasolina','Casetas','Transporte','Material o refacción','Otro'];
const FMV_TARIFA={desayuno:120,comida:150,cena:110};
let fmvExtraPart=[];
function fmvExtraTotal(){return Math.round(fmvExtraPart.reduce(function(a,p){return a+(Number(p.monto)||0);},0)*100)/100;}
function fmvExtraPintar(){
  const box=document.getElementById('fmv-extra-filas'); if(!box) return;
  box.innerHTML=fmvExtraPart.map(function(p,i){
    return '<div style="background:#F8FAFD;border:1px solid #E2E8F0;border-radius:10px;padding:8px;margin-bottom:8px">'+
      '<div style="display:flex;gap:6px">'+
        '<select onchange="fmvExtraSet('+i+',\'concepto\',this.value)" style="'+FM_IN+'flex:1;margin:0">'+FMV_EXTRA_CONCEPTOS.map(function(c){return '<option'+(c===p.concepto?' selected':'')+'>'+c+'</option>';}).join('')+'</select>'+
        '<input type="number" inputmode="decimal" min="0" step="1" value="'+(p.monto||'')+'" oninput="fmvExtraSet('+i+',\'monto\',this.value)" placeholder="$" style="'+FM_IN+'width:96px;margin:0;text-align:right">'+
        '<button type="button" onclick="fmvExtraQuitar('+i+')" title="Quitar" style="background:#FEE2E2;border:none;border-radius:8px;width:38px;color:#B91C1C;font-weight:900;font-size:16px">×</button>'+
      '</div>'+
      '<input value="'+esc(p.detalle||'')+'" oninput="fmvExtraSet('+i+',\'detalle\',this.value)" placeholder="Detalle (ej. 1 día más en San Luis Potosí)" style="'+FM_IN+'margin:6px 0 0">'+
    '</div>';
  }).join('');
  const t=document.getElementById('fmv-extra-total'); if(t) t.textContent=fmvDin(fmvExtraTotal());
}
window.fmvExtraSet=function(i,k,v){if(!fmvExtraPart[i])return; fmvExtraPart[i][k]=k==='monto'?(Number(v)||0):v; const t=document.getElementById('fmv-extra-total'); if(t) t.textContent=fmvDin(fmvExtraTotal());};
window.fmvExtraQuitar=function(i){fmvExtraPart.splice(i,1); if(!fmvExtraPart.length) fmvExtraPart.push({concepto:'Alimentos',detalle:'',monto:0}); fmvExtraPintar();};
window.fmvExtraAgregar=function(){fmvExtraPart.push({concepto:'Alimentos',detalle:'',monto:0}); fmvExtraPintar();};
window.fmvExtraDias=function(){
  const dias=Math.max(0,Number((document.getElementById('fmv-extra-dias')||{}).value)||0);
  const noches=Math.max(0,Number((document.getElementById('fmv-extra-noches')||{}).value)||0);
  const tarifa=Math.max(0,Number((document.getElementById('fmv-extra-tarifa')||{}).value)||0);
  if(!dias&&!noches){alert('Escribe cuántos días o noches más te quedas.');return;}
  const porDia=FMV_TARIFA.desayuno+FMV_TARIFA.comida+FMV_TARIFA.cena;
  fmvExtraPart=fmvExtraPart.filter(function(p){return Number(p.monto)>0||String(p.detalle||'').trim();});
  if(dias) fmvExtraPart.push({concepto:'Alimentos',detalle:dias+' día(s) más · desayuno, comida y cena ('+fmvDin(porDia)+' por día)',monto:dias*porDia});
  if(noches) fmvExtraPart.push({concepto:'Hospedaje',detalle:noches+' noche(s) más · '+fmvDin(tarifa)+' por noche',monto:noches*tarifa});
  fmvExtraPintar();
};
window.fmvExtraAbrir=function(id){
  const s=fmvLista.find(function(x){return x.id===id;})||{};
  fmvExtraPart=[{concepto:'Alimentos',detalle:'',monto:0}];
  const n='width:100%;box-sizing:border-box;';
  fmHojaModal('fmv-extra','Pedir más viático',
    '<div style="font-size:12px;color:#475569;line-height:1.45;margin-bottom:10px">Úsalo cuando ya no te alcanza lo que te depositaron o te vas a quedar más días. Le llega como <b>alarma urgente</b> a la gerencia de Operaciones; cuando lo autorizan, Pagos te deposita. Lo compruebas con factura igual que tu viático.</div>'+
    '<div style="font-size:12px;color:#1D2E73;background:#EEF2FF;border-radius:8px;padding:7px 9px;margin-bottom:10px"><b>'+esc(s.folio||'')+'</b> · '+esc(s.destino||'')+'</div>'+
    '<div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:10px;margin-bottom:12px">'+
      '<div style="font-size:12.5px;font-weight:900;color:#9A3412;margin-bottom:6px">¿Te quedas más días? Se calcula solo</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">'+
        '<label style="font-size:11px;font-weight:700;color:#475569">Días más<input id="fmv-extra-dias" type="number" inputmode="numeric" min="0" value="0" style="'+FM_IN+n+'margin:3px 0 0"></label>'+
        '<label style="font-size:11px;font-weight:700;color:#475569">Noches más<input id="fmv-extra-noches" type="number" inputmode="numeric" min="0" value="0" style="'+FM_IN+n+'margin:3px 0 0"></label>'+
        '<label style="font-size:11px;font-weight:700;color:#475569">Hotel x noche<input id="fmv-extra-tarifa" type="number" inputmode="decimal" min="0" value="1500" style="'+FM_IN+n+'margin:3px 0 0"></label>'+
      '</div>'+
      '<button type="button" onclick="fmvExtraDias()" style="width:100%;margin-top:8px;padding:9px;border:none;border-radius:9px;background:#C2410C;color:#fff;font-family:inherit;font-size:12.5px;font-weight:800">Agregar comidas y hotel</button>'+
      '<div style="font-size:10.5px;color:#9A3412;margin-top:5px">Comidas: desayuno $120, comida $150, cena $110 por día.</div>'+
    '</div>'+
    '<div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:6px">¿Para qué necesitas el dinero? *</div>'+
    '<div id="fmv-extra-filas"></div>'+
    '<button type="button" onclick="fmvExtraAgregar()" style="width:100%;padding:9px;background:#fff;border:1.5px dashed #94A3B8;border-radius:10px;color:#1D2E73;font-family:inherit;font-size:12.5px;font-weight:800;margin-bottom:8px">+ Agregar otro concepto</button>'+
    '<div style="text-align:right;font-size:15px;font-weight:900;color:#C2410C;margin-bottom:10px">Total que pides: <span id="fmv-extra-total">$0.00</span></div>'+
    '<label style="font-size:12px;font-weight:800;color:#334155">¿Por qué te faltó? *</label><textarea id="fmv-extra-motivo" rows="3" style="'+FM_IN+'" placeholder="Ej. Nos quedamos un día más porque no llegó la refacción"></textarea>'+
    '<div id="fmv-extra-msg" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px"></div>'+
    '<button id="fmv-extra-btn" onclick="fmvExtraEnviar('+id+')" style="width:100%;padding:13px;border:none;border-radius:12px;background:#C2410C;color:#fff;font-family:inherit;font-size:14px;font-weight:900">Enviar urgente</button>');
  fmvExtraPintar();
};
window.fmvExtraEnviar=async function(id){
  const s=fmvLista.find(function(x){return x.id===id;})||{};
  const msg=document.getElementById('fmv-extra-msg'), btn=document.getElementById('fmv-extra-btn');
  const motivo=document.getElementById('fmv-extra-motivo').value.trim();
  const hoy=new Date().toISOString().slice(0,10);
  const partidas=fmvExtraPart.filter(function(p){return Number(p.monto)>0;}).map(function(p){return {fecha:hoy,concepto:p.concepto,detalle:String(p.detalle||'').trim()||p.concepto,monto:Number(p.monto)};});
  const monto=fmvExtraTotal();
  const conceptos=partidas.map(function(p){return p.concepto;}).filter(function(c,i,a){return a.indexOf(c)===i;});
  const concepto=conceptos.length>1?'Viático extra: '+conceptos.join(', '):(conceptos[0]||'Otro');
  if(!partidas.length||!(monto>0)){msg.textContent='Escribe cuánto necesitas en al menos un concepto.';return;}
  if(motivo.length<8){msg.textContent='Explica por qué te faltó.';return;}
  btn.disabled=true; btn.textContent='Enviando…';
  try{
    const sb=await fmvSb(), quien=opsSvMiNombre(), correo=opsSvMiCorreo();
    const desglose=partidas.map(function(p){return p.fecha+' · '+p.concepto+' · '+p.detalle+': '+fmvDin(p.monto);}).join('\n');
    const base={viatico_id:s.id||null,viatico_folio:s.folio||null,folio_servicio_id:s.folio_servicio||null,servicio_txt:s.destino||null,tecnico_nombre:quien,tecnico_correo:correo,monto:monto,concepto:concepto,motivo:motivo+'\n\nDesglose:\n'+desglose+'\n\nLo pidió desde la app: '+quien};
    let r=await sb.from('ops_viaticos_extra').insert(Object.assign({},base,{tipo:'extra',evidencias:[],partidas:partidas})).select().single();
    if(r.error&&/column|schema cache/i.test(r.error.message||'')) r=await sb.from('ops_viaticos_extra').insert(base).select().single();
    if(r.error) throw r.error;
    const texto='URGENTE: '+quien+' pide '+fmvDin(monto)+' más de viático ('+concepto+') en '+(s.folio||'')+' · '+(s.destino||'')+'. Motivo: '+motivo+'. Autorízalo en Operaciones → Viáticos.';
    try{
      const m=await sb.from('notif_matriz').select('destinatarios,activo').eq('evento','viatico_extra_urgente').maybeSingle();
      const dest=(m.data&&m.data.activo!==false&&m.data.destinatarios)||['p.pinedo@tecnocontrol.com.mx'];
      await sb.from('portal_notificaciones').insert(dest.map(function(d){return {tipo:'viatico_extra_urgente',para:String(d).toLowerCase(),mensaje:texto,leido:false,creada_en:new Date().toISOString(),datos:{modulo:'Operaciones',evento:'viatico_extra_urgente',viaticoExtraId:r.data.id,voz:'Urgente: '+quien+' pide más viático.'}};}));
    }catch(e){console.warn('[viático extra] aviso',e);}
    try{await opsSvAvisarAdmins('viatico_extra_urgente',texto,null);}catch(e){}
    document.getElementById('fmv-extra')?.remove();
    if(typeof toast==='function')toast('Listo: se envió como urgente a la gerencia de Operaciones.','ok');
  }catch(e){msg.textContent='No se pudo enviar: '+(e.message||e)+'. Revisa tu señal.'; btn.disabled=false; btn.textContent='Enviar urgente';}
};
window.fmvRecargar=function(){fmViaCargar().then(function(){renderFlotViaticos();});};

// Desglose del viaje para el técnico: cuánto es de cada concepto y qué porcentaje del viaje representa (14-dic-2026, pedido por Contabilidad).
function fmvDesglose(s,abierto){
  const t=s.tarifas||{}, total=fmvNum(s.total), dep=s.deposito!=null?fmvNum(s.deposito):total;
  const pct=function(m){return total>0?Math.round(fmvNum(m)/total*100):0;};
  const det={
    alimentos:[s.desayunos?s.desayunos+' desayuno(s)':'',s.comidas?s.comidas+' comida(s)':'',s.cenas?s.cenas+' cena(s)':''].filter(Boolean).join(', '),
    hospedaje:t.noches?t.noches+' noche(s)':'',
    gasolina:s.km_sencillo?s.km_sencillo+' km sencillo'+(s.rendimiento?' · '+s.rendimiento+' km/L':'')+(s.precio_litro?' · '+fmvDin(s.precio_litro)+'/L':''):'',
    casetas:'', otros:''};
  const conceptos=[['alimentos','Alimentos'],['hospedaje','Hospedaje'],['gasolina','Gasolina'],['casetas','Casetas'],['otros','Otros']].filter(function(c){return fmvNum(s[c[0]])>0;});
  if(!conceptos.length||total<=0) return '';
  const noDep=Math.max(0,total-dep);
  const filas=conceptos.map(function(c){ const m=fmvNum(s[c[0]]), p=pct(m);
    return '<div style="padding:5px 0;border-top:1px solid #F1F5F9">'+
      '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px"><span style="font-weight:700;color:#0A1628">'+c[1]+(det[c[0]]?' <span style="font-weight:500;color:#94A3B8;font-size:10.5px">· '+esc(det[c[0]])+'</span>':'')+'</span>'+
      '<span style="white-space:nowrap"><b style="color:#0A1628">'+fmvDin(m)+'</b> <span style="color:#1D2E73;font-weight:800;font-size:11px">'+p+'%</span></span></div>'+
      '<div style="height:5px;background:#F1F5F9;border-radius:9px;overflow:hidden;margin-top:3px"><div style="width:'+p+'%;height:100%;background:#1D2E73"></div></div></div>'; }).join('');
  return '<details'+(abierto?' open':'')+' style="background:#F8FAFD;border-radius:10px;padding:8px 10px;margin:8px 0">'+
    '<summary style="font-size:11px;font-weight:800;color:#1D2E73;cursor:pointer">DESGLOSE DEL VIAJE (de dónde sale lo que te depositan)</summary>'+
    '<div style="margin-top:6px">'+filas+
      '<div style="display:flex;justify-content:space-between;font-size:12px;padding:6px 0 2px;border-top:1.5px solid #E2E8F0;margin-top:2px"><b>Costo total del viaje</b><b>'+fmvDin(total)+' <span style="font-size:11px;color:#1D2E73">100%</span></b></div>'+
      '<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:2px 0;color:#15803D"><b>A depositar al técnico</b><b>'+fmvDin(dep)+' <span style="font-size:11px">'+pct(dep)+'%</span></b></div>'+
      (noDep>0.5?'<div style="display:flex;justify-content:space-between;font-size:11.5px;padding:2px 0;color:#9A3412"><span>No se te deposita (lo paga la empresa directo, ej. casetas o hotel)</span><b style="white-space:nowrap">'+fmvDin(noDep)+' <span style="font-size:11px">'+pct(noDep)+'%</span></b></div>':'')+
    '</div></details>';
}
// Lista de palomitas: qué te falta por cada concepto que te depositaron (7-dic-2026).
function fmvLoQueFalta(s,E){ if(s.cierre) return '';
  const comp=function(cats){ return E.comps.filter(function(c){return c.estatus!=='Rechazado'&&cats.indexOf(c.categoria)>=0;}).reduce(function(a,c){return a+fmvNum(c.total);},0); };
  const filas=[['alimentos','Comida',fmvNum(s.alimentos),comp(['alimentos'])],['hospedaje','Hotel',fmvNum(s.hospedaje),comp(['hospedaje'])]].filter(function(x){return x[2]>0||x[3]>0;});
  const tr=comp(['transporte','gasolina','casetas','otros']); if(tr>0) filas.push(['transporte','Traslados y otros',0,tr]);
  if(!filas.length) return '';
  return '<div style="background:#F8FAFD;border-radius:10px;padding:8px 10px;margin:6px 0 4px"><div style="font-size:10.5px;font-weight:800;color:#475569;margin-bottom:4px">LO QUE TE FALTA</div>'+filas.map(function(x){
    const falta=Math.max(0,x[2]-x[3]), ok=x[2]>0?falta<=0.5:true;
    return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:12px;padding:3px 0"><span style="display:flex;gap:7px;align-items:center;font-weight:700;color:#0A1628">'+
      '<span style="width:18px;height:18px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;background:'+(ok?'#15803D':'#fff')+';border:2px solid '+(ok?'#15803D':'#CBD5E1')+'">'+(ok?'<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>':'')+'</span>'+x[1]+'</span>'+
      '<span style="color:'+(ok?'#15803D':'#B91C1C')+';font-weight:800">'+(x[2]>0?(ok?'Listo · '+fmvDin(x[3]):'Te faltan '+fmvDin(falta)):fmvDin(x[3])+' subidos')+'</span></div>'; }).join('')+'</div>'; }
// Sugerencia: el viático con la fecha límite más próxima que aún tenga saldo por comprobar.
function fmvSugerido(){
  const c=fmvActivos().filter(function(s){return fmvEstado(s).falta>0.5;}).sort(function(a,b){return String(a.fecha_limite_comprobacion||'9').localeCompare(String(b.fecha_limite_comprobacion||'9'));});
  return c[0]||fmvActivos()[0]||null;
}
window.fmViaNuevo=function(id){
  const sug=id?fmvLista.find(function(s){return s.id===id;}):fmvSugerido();
  fmvUI={modo:'nuevo',viaticoId:sug?sug.id:null,sugeridoAuto:!id,tipo:'factura_archivo',archivos:[],fa:{monto:'',fecha:fmvHoy(),negocio:''},xml:null,xmlData:null,val:null,pdf:null,foto:null,categoria:'',nd:{monto:'',fecha:fmvHoy(),concepto:'',motivo:''},enviando:false,error:'',qr:null,qrDup:'',qrAviso:'',qrLeyendo:0,comentario:''};
  const t=document.getElementById('fm-flot-title'); if(t)t.textContent='Nuevo comprobante';
  renderFlotViaticos();
};
window.fmvVolver=function(){fmvUI={modo:'lista'};const t=document.getElementById('fm-flot-title');if(t)t.textContent='Comprobar viáticos';renderFlotViaticos();};
window.fmvSet=function(k,v){fmvUI[k]=v; if(k==='viaticoId'){fmvUI.viaticoId=Number(v); fmvUI.sugeridoAuto=false; if(fmvUI.xmlData) fmvRevalidar();} renderFlotViaticos();};
window.fmvSetND=function(k,v){fmvUI.nd[k]=v;};
window.fmvSetCom=function(v){fmvUI.comentario=v;};

function fmvRenderNuevo(body){
  const u=fmvUI;
  const opciones=fmvActivos().sort(function(a,b){return String(a.fecha_limite_comprobacion||'9').localeCompare(String(b.fecha_limite_comprobacion||'9'));});
  const s=fmvLista.find(function(x){return x.id===u.viaticoId;});
  if(!opciones.length||!s){ body.innerHTML='<p style="text-align:center;color:#94A3B8;padding:24px">No tienes viáticos entregados pendientes de comprobar.</p><button onclick="fmvVolver()" class="fm-btn" style="width:100%">Volver</button>'; return; }
  const E=fmvEstado(s);
  const lbl=function(t){return '<div style="font-size:11px;font-weight:800;color:#475569;margin:12px 0 5px;text-transform:uppercase">'+t+'</div>';};
  const inp='width:100%;box-sizing:border-box;border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;background:#fff';
  const tabB=function(v,t){return '<button onclick="fmvSet(\'tipo\',\''+v+'\')" style="flex:1;padding:10px;border:none;border-radius:9px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;background:'+(u.tipo===v?'#1D2E73':'transparent')+';color:'+(u.tipo===v?'#fff':'#475569')+'">'+t+'</button>';};
  const cats='<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+Object.keys(FMV_CATS).map(function(k){const on=u.categoria===k; return '<button onclick="fmvSet(\'categoria\',\''+k+'\')" style="padding:12px 4px;border-radius:14px;border:2px solid '+(on?'#1D2E73':'#E2E8F0')+';background:'+(on?'#1D2E73':'#fff')+';color:'+(on?'#fff':'#334155')+';font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;line-height:1.15">'+fmvIco(k)+FMV_CATS[k]+'</button>';}).join('')+'</div>';
  let h='<button onclick="fmvVolver()" style="background:none;border:none;color:#1D4ED8;font-family:inherit;font-size:12.5px;font-weight:700;padding:0;margin-bottom:8px;cursor:pointer">← Mis viáticos</button>';
  h+=lbl('¿A qué viático corresponde?')+'<select onchange="fmvSet(\'viaticoId\',this.value)" style="'+inp+'">'+opciones.map(function(o){const Eo=fmvEstado(o);return '<option value="'+o.id+'" '+(o.id===u.viaticoId?'selected':'')+'>'+esc(o.folio+' · '+(o.destino||'').slice(0,26)+' · falta '+fmvDin(Eo.falta))+'</option>';}).join('')+'</select>';
  if(u.sugeridoAuto) h+='<div style="font-size:11px;color:#15803D;font-weight:700;margin-top:4px">Sugerido: es el que vence primero'+(s.folio_servicio?' (servicio '+esc(s.folio_servicio)+')':'')+'.</div>';
  h+='<div style="font-size:11px;color:#1D2E73;background:#EEF2FF;border-radius:8px;padding:7px 9px;margin-top:8px;font-weight:600">'+esc(fmvFormaTxt(s.forma_entrega)||'Aún no se registra cómo se entregó.')+' · Falta '+fmvDin(E.falta)+'</div>';
  h+=lbl('1. ¿Qué pagaste?')+cats;
  h+=lbl('2. ¿Te dieron factura?')+'<div style="display:flex;gap:4px;background:#E2E8F0;padding:3px;border-radius:11px">'+tabB('factura_archivo','Sí, tengo factura')+tabB('no_deducible','No, solo ticket')+'</div>';
  // 29-oct-2026: el técnico ya no sube XML; sube fotos o PDF de la factura. Contabilidad baja el XML del SAT.
  if(u.tipo==='factura_archivo'){
    const n=(u.archivos||[]).length;
    h+=lbl('3. Tómale foto a la factura')+'<label style="display:block;border:2px dashed '+(n?'#86EFAC':'#CBD5E1')+';background:'+(n?'#F0FDF4':'#fff')+';border-radius:12px;padding:14px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:700;color:#334155">'+
      (n?n+' archivo(s) listo(s) · toca para agregar más':'Toca para tomar foto o elegir PDF')+'<input type="file" accept="image/*,application/pdf" multiple style="display:none" onchange="fmvAgregarArchivos(this)"></label>'+
      (n?'<div style="margin-top:6px">'+u.archivos.map(function(f,i){return '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#334155;padding:5px 2px;border-bottom:1px solid #F1F5F9"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(f.name||('Foto '+(i+1)))+'</span><button onclick="fmvQuitarArchivo('+i+')" style="border:none;background:#FEF2F2;color:#B91C1C;border-radius:7px;padding:3px 9px;font-family:inherit;font-weight:800">Quitar</button></div>';}).join('')+'</div>':'')+
      '<div style="font-size:10.5px;color:#94A3B8;margin-top:4px">Que se vea bien el <b>código QR</b> (el cuadrito de la factura): la app lee solita el total. Si tiene varias hojas, sube todas.</div>'+
      (u.qrLeyendo?'<div style="font-size:12px;color:#1D4ED8;font-weight:700;margin-top:8px">Leyendo el código QR…</div>':'')+
      (u.qr?'<div style="font-size:12px;color:#15803D;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px;padding:8px 10px;margin-top:8px;font-weight:700">Leímos la factura: total '+fmvDin(u.qr.total)+(u.qr.emisorRfc?' · RFC '+esc(u.qr.emisorRfc):'')+'</div>':(n&&!u.qrLeyendo?'<div style="font-size:11px;color:#B45309;margin-top:6px">No se pudo leer el QR. No pasa nada: escribe el total abajo.</div>':''))+
      (u.qrAviso?'<div style="font-size:12px;color:#B45309;font-weight:700;margin-top:6px">'+esc(u.qrAviso)+'</div>':'')+
      (u.qrDup?'<div style="font-size:12.5px;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:8px 10px;margin-top:8px;font-weight:800">'+esc(u.qrDup)+'</div>':'');
    h+=lbl('4. Total que pagaste')+'<input type="number" inputmode="decimal" min="0" step="0.01" value="'+esc(u.fa.monto)+'" oninput="fmvSetFA(\'monto\',this.value)" style="'+inp+'">';
    h+=lbl('5. ¿Qué día fue?')+'<input type="date" value="'+esc(u.fa.fecha)+'" onchange="fmvSetFA(\'fecha\',this.value)" style="'+inp+'">'+
      '<div id="fmv-fecha-aviso" style="display:'+(fmvFueraDeViaje(s,u.fa.fecha)?'block':'none')+';font-size:11.5px;color:#B45309;font-weight:700;margin-top:4px">Esa fecha no cae en las fechas de este viaje. Revisa que sea el viático correcto.</div>';
    h+=lbl('Negocio (opcional)')+'<input type="text" value="'+esc(u.fa.negocio)+'" oninput="fmvSetFA(\'negocio\',this.value)" placeholder="Ej. Hotel Plaza, Gasolinera Pemex" style="'+inp+'">';
  }else if(u.tipo==='cfdi'){
    h+=lbl('XML de la factura (obligatorio)')+'<label style="display:block;border:2px dashed '+(u.xml?'#86EFAC':'#CBD5E1')+';background:'+(u.xml?'#F0FDF4':'#fff')+';border-radius:12px;padding:14px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:700;color:#334155">'+
      (u.xml?esc(u.xml.name):'Toca para elegir el archivo .xml')+'<input type="file" accept=".xml,text/xml,application/xml" style="display:none" onchange="fmvElegirXML(this)"></label>'+
      '<div style="font-size:10.5px;color:#94A3B8;margin-top:4px">Viene junto con el PDF en el correo de la factura. Si solo tienes el PDF, pídele el XML al negocio.</div>';
    if(u.xmlData) h+=fmvTarjetaXML(u.xmlData,u.val);
    h+=lbl('PDF o foto de la factura (opcional)')+'<label style="display:block;border:1.5px solid #CBD5E1;border-radius:12px;padding:11px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:700;color:#334155;background:#fff">'+(u.pdf?esc(u.pdf.name):'Adjuntar PDF o tomar foto')+'<input type="file" accept="application/pdf,image/*" style="display:none" onchange="fmvElegirArchivo(this,\'pdf\')"></label>';
  }else{
    h+='<div style="font-size:11.5px;color:#92400E;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:9px 11px;margin-top:10px;line-height:1.4">Solo para gastos donde no se pudo facturar. Queda como <b>vale no deducible</b> y Pagos decide si lo acepta.</div>';
    h+=lbl('Monto')+'<input type="number" inputmode="decimal" min="0" step="0.01" value="'+esc(u.nd.monto)+'" oninput="fmvSetND(\'monto\',this.value)" style="'+inp+'">';
    h+=lbl('Fecha del gasto')+'<input type="date" value="'+esc(u.nd.fecha)+'" onchange="fmvSetND(\'fecha\',this.value)" style="'+inp+'">';
    h+=lbl('¿En qué se gastó?')+'<input type="text" value="'+esc(u.nd.concepto)+'" oninput="fmvSetND(\'concepto\',this.value)" placeholder="Ej. comida en fonda carretera" style="'+inp+'">';
    h+=lbl('¿Por qué no hay factura?')+'<input type="text" value="'+esc(u.nd.motivo)+'" oninput="fmvSetND(\'motivo\',this.value)" placeholder="Ej. el negocio no factura" style="'+inp+'">';
    h+=lbl('Foto del ticket o nota (obligatoria)')+'<label style="display:block;border:2px dashed '+(u.foto?'#86EFAC':'#CBD5E1')+';background:'+(u.foto?'#F0FDF4':'#fff')+';border-radius:12px;padding:14px;text-align:center;cursor:pointer;font-size:12.5px;font-weight:700;color:#334155">'+(u.foto?esc(u.foto.name||'Foto lista'):'Tomar o elegir foto')+'<input type="file" accept="image/*" style="display:none" onchange="fmvElegirArchivo(this,\'foto\')"></label>';
  }
  h+=lbl('Comentario (opcional)')+'<textarea rows="2" oninput="fmvSetCom(this.value)" placeholder="Ej. dormimos 2 en el mismo cuarto; el taxi fue del aeropuerto al hotel" style="'+inp+';resize:vertical">'+esc(u.comentario||'')+'</textarea>';
  const bloq=(u.tipo==='cfdi'&&(!u.xmlData||(u.val&&u.val.bloq.length)||!u.val))||(u.tipo==='factura_archivo'&&(!(u.archivos||[]).length||!(fmvNum(u.fa.monto)>0)||!!u.qrDup));
  h+=(u.error?'<div style="font-size:12px;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:9px 11px;margin-top:12px">'+esc(u.error)+'</div>':'');
  h+='<button onclick="fmvEnviar()" '+(bloq||u.enviando?'disabled':'')+' style="width:100%;margin-top:16px;padding:14px;background:'+(bloq?'#94A3B8':'#15803D')+';border:none;border-radius:12px;color:#fff;font-family:inherit;font-size:14px;font-weight:900;cursor:'+(bloq?'not-allowed':'pointer')+'">'+(u.enviando?'Enviando…':u.tipo==='cfdi'&&u.val&&u.val.bloq.length?'No se puede enviar esta factura':'Enviar comprobante')+'</button>';
  body.innerHTML=h;
}
function fmvTarjetaXML(d,v){
  const fila=function(k,val){return '<div style="display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:3px 0"><span style="color:#64748B">'+k+'</span><span style="color:#0A1628;font-weight:700;text-align:right">'+esc(val)+'</span></div>';};
  let h='<div style="background:#fff;border:1.5px solid #E2E8F0;border-radius:12px;padding:11px 12px;margin-top:10px">'+
    fila('Emisor',d.emisorNombre||d.emisorRfc)+fila('RFC emisor',d.emisorRfc)+fila('A nombre de',d.receptorRfc)+fila('Fecha',fmvFecha(d.fecha))+
    fila('Forma de pago',(d.formaPago||'—')+' '+(FMV_SAT[d.formaPago]||''))+fila('Total',fmvDin(d.total)+(d.moneda&&d.moneda!=='MXN'?' '+d.moneda:''));
  if(!v) h+='<div style="font-size:12px;color:#64748B;margin-top:6px">Revisando…</div>';
  else{
    const ico=function(c,d){return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="'+c+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px">'+d+'</svg>';};
    v.ok.forEach(function(t){h+='<div style="display:flex;gap:6px;font-size:12px;color:#15803D;font-weight:700;margin-top:4px">'+ico('#15803D','<polyline points="20 6 9 17 4 12"/>')+'<span>'+esc(t)+'</span></div>';});
    v.avisos.forEach(function(t){h+='<div style="display:flex;gap:6px;font-size:12px;color:#B45309;font-weight:600;margin-top:4px">'+ico('#B45309','<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>')+'<span>'+esc(t)+'</span></div>';});
    v.bloq.forEach(function(t){h+='<div style="font-size:12px;color:#B91C1C;font-weight:800;margin-top:6px;background:#FEF2F2;border-radius:8px;padding:7px 9px">'+esc(t)+'</div>';});
  }
  return h+'</div>';
}

// Lectura del CFDI (3.3 y 4.0) directo en el teléfono.
function fmvParseCFDI(texto){
  const doc=new DOMParser().parseFromString(texto,'application/xml');
  if(doc.getElementsByTagName('parsererror').length) throw new Error('El archivo no es un XML válido.');
  const by=function(n){const l=doc.getElementsByTagNameNS('*',n);return l&&l.length?l[0]:null;};
  const comp=by('Comprobante'); if(!comp) throw new Error('El XML no es una factura (CFDI).');
  const a=function(el,k){return el?(el.getAttribute(k)||''):'';};
  const em=by('Emisor'), re=by('Receptor'), tfd=by('TimbreFiscalDigital');
  let iva=0; for(let i=0;i<comp.childNodes.length;i++){const n=comp.childNodes[i]; if(n.localName==='Impuestos'){iva=Number(a(n,'TotalImpuestosTrasladados'))||0;}}
  const conceptos=Array.prototype.map.call(doc.getElementsByTagNameNS('*','Concepto'),function(c){return a(c,'Descripcion');}).filter(Boolean);
  return {version:a(comp,'Version'),tipo:a(comp,'TipoDeComprobante'),formaPago:a(comp,'FormaPago'),metodoPago:a(comp,'MetodoPago'),
    fecha:a(comp,'Fecha').slice(0,10),serieFolio:[a(comp,'Serie'),a(comp,'Folio')].filter(Boolean).join('-'),subtotal:Number(a(comp,'SubTotal'))||0,
    total:Number(a(comp,'Total'))||0,moneda:a(comp,'Moneda'),emisorRfc:a(em,'Rfc').toUpperCase(),emisorNombre:a(em,'Nombre'),
    receptorRfc:a(re,'Rfc').toUpperCase(),uuid:a(tfd,'UUID').toUpperCase(),iva:iva,conceptos:conceptos};
}
function fmvSugerirCat(d){
  const t=((d.emisorNombre||'')+' '+(d.conceptos||[]).join(' ')).toUpperCase();
  if(/HOTEL|HOSPEDAJE|MOTEL|SUITES|POSADA|\bINN\b|HABITACI/.test(t))return 'hospedaje';
  if(/CASETA|PEAJE|CAPUFE|AUTOPISTA|CUOTA/.test(t))return 'casetas';
  if(/GASOLIN|COMBUSTIBLE|MAGNA|PREMIUM|DIESEL|PEMEX|LITROS?\b/.test(t))return 'gasolina';
  if(/RESTAUR|ALIMENTO|COMIDA|CONSUMO|BEBIDA|CAFE|TACO|BURGER|POLLO|PIZZA|BUFFET|DESAYUNO|CENA/.test(t))return 'alimentos';
  return '';
}
async function fmvValidar(d,s){
  const bloq=[],avisos=[],ok=[];
  if(d.tipo&&d.tipo!=='I') bloq.push('Es un comprobante tipo "'+d.tipo+'"; tiene que ser una factura de ingreso (tipo I).');
  if(!d.uuid) bloq.push('No tiene UUID: la factura no está timbrada.');
  const perm=fmvPermitidas(s.forma_entrega);
  if(!s.forma_entrega) avisos.push('Todavía no se registra cómo te entregaron este viático; Pagos revisará la forma de pago.');
  else if(perm.indexOf(d.formaPago)<0) bloq.push('Forma de pago '+(d.formaPago||'vacía')+' ('+(FMV_SAT[d.formaPago]||'desconocida')+'). Como este viático fue '+((fmvForma(s.forma_entrega)||{}).etiqueta||s.forma_entrega).toLowerCase()+', la factura debe decir forma de pago '+perm.map(function(c){return c+' ('+(FMV_SAT[c]||'')+')';}).join(' o ')+'. Pide al negocio que la corrija.');
  else ok.push('Forma de pago correcta: '+d.formaPago+' '+(FMV_SAT[d.formaPago]||''));
  if(d.metodoPago==='PPD') avisos.push('Método de pago PPD (en parcialidades); normalmente debe ser PUE.');
  const rfcs=(fmvCfg.rfcsReceptor||[]).map(function(x){return String(x).toUpperCase();});
  if(rfcs.length){ if(rfcs.indexOf(d.receptorRfc)<0) bloq.push('La factura está a nombre de '+(d.receptorRfc||'—')+'; debe venir a nombre de '+rfcs.join(' o ')+'.'); else ok.push('A nombre de la empresa correcta'); }
  if(d.moneda&&d.moneda!=='MXN') avisos.push('La factura está en '+d.moneda+'.');
  const ini=s.fecha_salida?new Date(s.fecha_salida+'T12:00:00'):null, fin=new Date(((s.fecha_limite_comprobacion||s.fecha_regreso||fmvHoy()))+'T12:00:00');
  const fd=d.fecha?new Date(d.fecha+'T12:00:00'):null;
  if(fd&&ini&&(fd<new Date(ini.getTime()-2*86400000)||fd>fin)) avisos.push('La fecha de la factura ('+fmvFecha(d.fecha)+') no cae dentro del viaje.');
  const E=fmvEstado(s); if(d.total>E.falta+0.5&&E.falta>0) avisos.push('Es más de lo que te falta comprobar ('+fmvDin(E.falta)+'); el excedente se revisa como reembolso.');
  if(d.uuid){
    try{
      const sb=await fmvSb();
      const r=await sb.from('ops_viaticos_comprobantes').select('id,viatico_folio,estatus').eq('uuid',d.uuid).neq('estatus','Rechazado').limit(1);
      if(r.data&&r.data.length) bloq.push('Esta factura ya se usó en '+(r.data[0].viatico_folio||'otro viático')+'. No se puede comprobar dos veces.');
    }catch(e){}
  }
  return {bloq:bloq,avisos:avisos,ok:ok};
}
async function fmvRevalidar(){
  const s=fmvLista.find(function(x){return x.id===fmvUI.viaticoId;}); if(!s||!fmvUI.xmlData) return;
  fmvUI.val=null; renderFlotViaticos();
  fmvUI.val=await fmvValidar(fmvUI.xmlData,s);
  if(fmvUI.modo==='nuevo') renderFlotViaticos();
}
window.fmvAgregarArchivos=function(input){
  const fs=[].slice.call(input.files||[]); input.value='';
  const grandes=fs.filter(function(f){return f.size>10*1024*1024;});
  fmvUI.archivos=(fmvUI.archivos||[]).concat(fs.filter(function(f){return f.size<=10*1024*1024;}));
  fmvUI.error=grandes.length?'Algún archivo pesa más de 10 MB; tómale otra foto o sube un PDF más ligero.':'';
  // Lee el QR de la foto para llenar el total solo y detectar facturas repetidas.
  const fotos=fs.filter(function(f){return f.size<=10*1024*1024&&/^image\//.test(f.type||'');});
  if(fotos.length&&!fmvUI.qr){ const u=fmvUI; u.qrLeyendo=(u.qrLeyendo||0)+fotos.length;
    fotos.forEach(function(f){ fmvLeerQR(f).then(function(q){ u.qrLeyendo=Math.max(0,(u.qrLeyendo||1)-1);
      if(q&&!u.qr){ u.qr=q; if(!(fmvNum(u.fa.monto)>0)&&q.total) u.fa.monto=String(q.total); fmvRevisarQR(); }
      else if(fmvUI===u&&u.modo==='nuevo') renderFlotViaticos(); }); }); }
  renderFlotViaticos();
};
window.fmvQuitarArchivo=function(i){ (fmvUI.archivos||[]).splice(i,1); renderFlotViaticos(); };
window.fmvSetFA=function(k,v){ fmvUI.fa[k]=v; if(k==='fecha'){ const p=fmvPorFecha(v); if(p&&fmvUI.sugeridoAuto&&p.id!==fmvUI.viaticoId){ fmvUI.viaticoId=p.id; renderFlotViaticos(); return; } const w=document.getElementById('fmv-fecha-aviso'); if(w){ const s=fmvLista.find(function(x){return x.id===fmvUI.viaticoId;}); w.style.display=fmvFueraDeViaje(s,v)?'block':'none'; } } const b=document.querySelector('button[onclick="fmvEnviar()"]'); if(b){ const ok=(fmvUI.archivos||[]).length&&fmvNum(fmvUI.fa.monto)>0; b.disabled=!ok; b.style.background=ok?'#15803D':'#94A3B8'; b.style.cursor=ok?'pointer':'not-allowed'; } };
window.fmvElegirXML=function(input){
  const f=input.files&&input.files[0]; if(!f) return;
  fmvUI.error=''; fmvUI.xml=f; fmvUI.xmlData=null; fmvUI.val=null;
  const rd=new FileReader();
  rd.onload=function(){
    try{
      fmvUI.xmlData=fmvParseCFDI(String(rd.result||''));
      if(!fmvUI.categoria) fmvUI.categoria=fmvSugerirCat(fmvUI.xmlData);
      fmvRevalidar();
    }catch(e){ fmvUI.xml=null; fmvUI.error=e.message||String(e); renderFlotViaticos(); }
  };
  rd.onerror=function(){fmvUI.error='No se pudo leer el archivo.';renderFlotViaticos();};
  rd.readAsText(f);
};
window.fmvElegirArchivo=async function(input,campo){
  let f=input.files&&input.files[0]; if(!f) return;
  // Fotos: se reducen para que suban rápido con señal débil (los PDF van tal cual).
  if(/^image\//.test(f.type)){
    try{
      const url=await new Promise(function(ok,ko){const r=new FileReader();r.onload=function(){ok(r.result);};r.onerror=ko;r.readAsDataURL(f);});
      const red=await comprimirBase64(url,1600,0.8);
      const blob=await (await fetch(red)).blob();
      f=new File([blob],(f.name||'foto').replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
    }catch(e){}
  }
  fmvUI[campo]=f; renderFlotViaticos();
};
async function fmvSubirArchivo(sb,viaticoId,file,etiqueta){
  const ext=(String(file.name||'').split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||'bin';
  const ruta='viaticos/'+viaticoId+'/'+Date.now()+'_'+etiqueta+'.'+ext;
  const r=await sb.storage.from(FMV_BUCKET).upload(ruta,file,{contentType:file.type||(ext==='xml'?'application/xml':undefined),upsert:false});
  if(r.error) throw r.error;
  return ruta;
}
window.fmvEnviar=async function(){
  const u=fmvUI; if(u.enviando) return;
  const s=fmvLista.find(function(x){return x.id===u.viaticoId;}); if(!s) return;
  u.error='';
  if(!u.categoria){u.error='Elige el concepto del gasto (alimentos, hospedaje, gasolina…).';renderFlotViaticos();return;}
  if(u.tipo==='factura_archivo'){
    if(!(u.archivos||[]).length){u.error='Sube al menos una foto o PDF de la factura.';renderFlotViaticos();return;}
    if(!(fmvNum(u.fa.monto)>0)){u.error='Escribe el total de la factura.';renderFlotViaticos();return;}
  }else if(u.tipo==='cfdi'){
    if(!u.xmlData||!u.val||u.val.bloq.length) return;
  }else{
    if(!(fmvNum(u.nd.monto)>0)){u.error='Captura el monto.';renderFlotViaticos();return;}
    if(!u.nd.concepto.trim()||!u.nd.motivo.trim()){u.error='Escribe en qué se gastó y por qué no hay factura.';renderFlotViaticos();return;}
    if(!u.foto){u.error='La foto del ticket es obligatoria.';renderFlotViaticos();return;}
  }
  if(!navigator.onLine){u.error='Sin conexión. Intenta cuando tengas señal; no se pierde nada de lo que ya tienes en el teléfono.';renderFlotViaticos();return;}
  u.enviando=true; renderFlotViaticos();
  try{
    const sb=await fmvSb();
    const fila={viatico_id:s.id,viatico_folio:s.folio,folio_servicio:s.folio_servicio||null,tecnico_email:opsSvMiCorreo(),tecnico_nombre:opsSvMiNombre(),categoria:u.categoria,tipo:u.tipo,estatus:'Por revisar'};
    if(u.tipo==='factura_archivo'){
      const rutas=[];
      for(let i=0;i<u.archivos.length;i++){ rutas.push(await fmvSubirArchivo(sb,s.id,u.archivos[i],'factura'+(i+1))); }
      const pdfI=u.archivos.findIndex(function(f){return !/^image\//.test(f.type||'');}), fotoI=u.archivos.findIndex(function(f){return /^image\//.test(f.type||'');});
      Object.assign(fila,{total:fmvNum(u.fa.monto),fecha_comprobante:u.fa.fecha||null,emisor_nombre:String(u.fa.negocio||'').trim()||null,concepto:FMV_CATS[u.categoria]||null,
        pdf_path:pdfI>=0?rutas[pdfI]:null,foto_path:fotoI>=0?rutas[fotoI]:null,validacion:{archivos:rutas,avisos:['Factura en foto o PDF: Contabilidad descarga el XML del SAT.'],ok:[]}});
    }else if(u.tipo==='cfdi'){
      const d=u.xmlData;
      fila.xml_path=await fmvSubirArchivo(sb,s.id,u.xml,'xml');
      if(u.pdf) fila[/^image\//.test(u.pdf.type)?'foto_path':'pdf_path']=await fmvSubirArchivo(sb,s.id,u.pdf,'factura');
      Object.assign(fila,{uuid:d.uuid,serie_folio:d.serieFolio||null,emisor_rfc:d.emisorRfc,emisor_nombre:d.emisorNombre,receptor_rfc:d.receptorRfc,forma_pago:d.formaPago,metodo_pago:d.metodoPago,
        fecha_comprobante:d.fecha||null,subtotal:d.subtotal,iva:d.iva,total:d.total,concepto:(d.conceptos||[]).slice(0,3).join(' | ').slice(0,300),
        validacion:{avisos:u.val.avisos,ok:u.val.ok,version:d.version}});
    }else{
      fila.foto_path=await fmvSubirArchivo(sb,s.id,u.foto,'ticket');
      Object.assign(fila,{total:fmvNum(u.nd.monto),fecha_comprobante:u.nd.fecha||null,concepto:u.nd.concepto.trim(),validacion:{avisos:['Sin factura: '+u.nd.motivo.trim()],ok:[]}});
    }
    if(u.tipo==='factura_archivo'&&u.qr){
      if(u.qrDup) throw new Error(u.qrDup);
      Object.assign(fila,{uuid:u.qr.uuid,emisor_rfc:u.qr.emisorRfc||null,receptor_rfc:u.qr.receptorRfc||null});
      fila.validacion=Object.assign({},fila.validacion||{},{qr:{uuid:u.qr.uuid,total:u.qr.total,emisorRfc:u.qr.emisorRfc,receptorRfc:u.qr.receptorRfc}});
      if(u.qr.total&&Math.abs(u.qr.total-fmvNum(fila.total))>0.5) fila.validacion.avisos=(fila.validacion.avisos||[]).concat(['El QR dice '+fmvDin(u.qr.total)+' y se capturó '+fmvDin(fila.total)+'.']);
    }
    if(String(u.comentario||'').trim()) fila.validacion=Object.assign({},fila.validacion||{},{comentario:String(u.comentario).trim()});
    const r=await sb.from('ops_viaticos_comprobantes').insert(fila).select().single();
    if(r.error){
      const m=String(r.error.message||'');
      if(String(r.error.code)==='23505') throw new Error('Esta factura ya se había subido. No se puede comprobar dos veces.');
      if(m.indexOf('VIAT_FORMA_PAGO')>=0) throw new Error('La forma de pago de la factura no corresponde a cómo recibiste el viático.');
      if(m.indexOf('VIAT_SIN_UUID')>=0) throw new Error('La factura no está timbrada (sin UUID).');
      throw r.error;
    }
    fmvComps.unshift(r.data);
    // Aviso a quien autoriza y a Pagos (campanita del portal).
    const correos=(fmvCfg.correosNotificar&&fmvCfg.correosNotificar.length)?fmvCfg.correosNotificar:['c.acosta@tecnocontrol.com.mx','pagos@tecnocontrol.com.mx'];
    const msg=opsSvMiNombre()+' subió un comprobante de '+(FMV_CATS[u.categoria]||'gasto')+' por '+fmvDin(fila.total)+' ('+(u.tipo==='no_deducible'?'sin factura':'factura')+') a '+s.folio+'.';
    correos.forEach(function(para){ sb.from('portal_notificaciones').insert({tipo:'viaticos_comprobante',para:para,mensaje:msg,datos:{modulo:'Operaciones',viaticoId:s.id}}).then(function(){},function(){}); });
    toast('Comprobante enviado','ok');
    fmvUI={modo:'lista'};
    const t=document.getElementById('fm-flot-title'); if(t)t.textContent='Comprobar viáticos';
    fmViaCargar().then(function(){renderFlotViaticos();});
  }catch(e){
    console.error('[Viáticos app] enviar',e);
    u.enviando=false; u.error=e.message||String(e); renderFlotViaticos();
  }
};

// Aviso grande al abrir la app si hay comprobaciones vencidas o que vencen hoy (una vez por sesión).
function fmvAlertaInicio(){
  try{ if(sessionStorage.getItem('fmv_alerta_vista')) return; }catch(e){}
  const urg=fmvActivos().filter(function(s){const E=fmvEstado(s);return E.falta>0.5&&(E.estado==='Vencida'||(E.dias!==null&&E.dias<=0));});
  if(!urg.length) return;
  try{ sessionStorage.setItem('fmv_alerta_vista','1'); }catch(e){}
  const venc=urg.filter(function(s){return fmvEstado(s).estado==='Vencida';}).length;
  const falta=urg.reduce(function(a,s){return a+fmvEstado(s).falta;},0);
  const ov=document.createElement('div');
  ov.style.cssText='position:fixed;inset:0;z-index:5500;background:rgba(10,22,40,.55);display:flex;align-items:flex-end;justify-content:center';
  ov.innerHTML='<div style="background:#fff;width:100%;max-width:480px;border-radius:18px 18px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom,0px))">'+
    '<div style="font-size:16px;font-weight:900;color:#B91C1C;margin-bottom:6px">'+(venc?'Tienes viáticos con la comprobación vencida':'Hoy vence la comprobación de tus viáticos')+'</div>'+
    '<div style="font-size:13px;color:#334155;line-height:1.45;margin-bottom:14px">Faltan <b>'+fmvDin(falta)+'</b> por facturar en '+urg.map(function(s){return esc(s.folio);}).join(', ')+'.</div>'+
    '<button id="fmv-al-ok" style="width:100%;padding:13px;background:#1D2E73;border:none;border-radius:12px;color:#fff;font-family:inherit;font-size:14px;font-weight:900;margin-bottom:8px">Comprobar ahora</button>'+
    '<button id="fmv-al-luego" style="width:100%;padding:11px;background:#fff;border:1.5px solid #CBD5E1;border-radius:12px;color:#475569;font-family:inherit;font-size:13px;font-weight:700">Después</button></div>';
  document.body.appendChild(ov);
  ov.querySelector('#fmv-al-ok').onclick=function(){ov.remove();fmAbrirFlotante('viaticos');};
  ov.querySelector('#fmv-al-luego').onclick=function(){ov.remove();};
}
window.fmViaArranque=function(){ fmViaCargar().then(fmvAlertaInicio).catch(function(e){console.warn('[Viáticos app] arranque',e);}); fmGtelCargar(); };


// ══════════════════════════════════════════════════════════════
// PERMISOS, VACACIONES Y AUSENCIAS (oct-2026)
// El formulario y las reglas viven en permisos.js (el mismo que usan Operaciones y RH):
// bloqueo si alguien del área ya pidió esas fechas (solo pasa como urgente), aviso a RH y
// aprobadores, y respuesta del aprobador como aviso en esta app.
// ══════════════════════════════════════════════════════════════
let _permModP=null;
function _permModulo(){
  if(window.tcPermisos) return Promise.resolve();
  if(_permModP) return _permModP;
  _permModP=new Promise(function(ok,ko){
    const s=document.createElement('script'); s.src='permisos.js?v=1';
    s.onload=function(){ok();}; s.onerror=function(){_permModP=null;ko(new Error('No se pudo cargar permisos.js'));};
    document.head.appendChild(s);
  });
  return _permModP;
}
window.renderFlotPermisos=function(){
  const body=document.getElementById('fm-flot-body'); if(!body) return;
  body.innerHTML='<p style="text-align:center;color:#94A3B8;font-size:13px;padding:24px">Cargando…</p>';
  _permModulo().then(function(){
    window.tcPermisos.movil(body,{correo:opsSvMiCorreo(),nombre:opsSvMiNombre(),departamento:miPerfil&&miPerfil.departamento||'',toast:toast});
  }).catch(function(e){
    body.innerHTML='<p style="text-align:center;color:#B91C1C;font-size:13px;padding:24px">No se pudo abrir: '+esc(e&&e.message||e)+'. Revisa tu conexión.</p>';
  });
};
window.fmPermisosHTML=function(){
  return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border:1.5px solid #E2E8F0;background:#fff;border-radius:14px;padding:11px 13px;margin-bottom:14px">'+
    '<div style="display:flex;gap:10px;align-items:center;min-width:0"><div style="width:34px;height:34px;border-radius:10px;background:#EEF2FF;color:#1D2E73;display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/></svg></div>'+
    '<div><div style="font-size:13.5px;font-weight:800;color:#0A1628">Permisos y vacaciones</div><div style="font-size:11px;color:#64748B">Pide días y revisa si ya te los aprobaron</div></div></div>'+
    '<button onclick="fmAbrirFlotante(\'permisos\')" style="padding:9px 12px;background:#1D2E73;border:none;border-radius:10px;color:#fff;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;flex-shrink:0">Solicitar</button></div>';
};


// ══════════════════════════════════════════════════════════════
// GUARDIA TELEFÓNICA (oct-2026)
// Si la persona está de guardia esta semana (calendario de rotación de Operaciones), en
// Tareas le sale una tarjeta para anotar cada llamada o mensaje atendido. Lo anotado aparece
// en Operaciones > Guardias, donde también se generan sus vales de pago.
// ══════════════════════════════════════════════════════════════
let fmGtel={deGuardia:false,semana:null,tecId:null,nombre:'',lista:[]};
function _gtelLunes(){const d=new Date();const dia=d.getDay();d.setDate(d.getDate()+(dia===0?-6:1-dia));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
async function fmGtelCargar(){
  const correo=opsSvMiCorreo(); if(!correo) return;
  try{
    const sb=await fmvSb();
    // El portal guarda técnicos y rotación de guardias en ops_docs (puente de Operaciones), no en
    // las tablas viejas: antes esta consulta nunca encontraba la guardia (22-oct-2026).
    const t=await sb.from('ops_docs').select('doc_id,datos').eq('coleccion','ops_tecnicos').ilike('datos->>correo',correo).limit(3);
    const filas=(t.data||[]).map(function(x){return {id:x.doc_id,nombre:(x.datos||{}).nombre,estatus:(x.datos||{}).estatus};});
    const tec=filas.find(function(x){return x.estatus!=='baja';})||filas[0];
    if(!tec) return;
    const lunes=_gtelLunes();
    const g=await sb.from('ops_docs').select('datos').eq('coleccion','ops_guardias_programadas').eq('datos->>tecnicoId',tec.id).eq('datos->>semanaInicio',lunes).limit(2);
    const reg=(g.data||[])[0];
    fmGtel={deGuardia:!!reg,tipo:reg&&reg.datos&&reg.datos.tipo==='administrativa'?'administrativa':'tecnica',semana:lunes,tecId:tec.id,nombre:tec.nombre,lista:fmGtel.lista};
    if(vistaAct==='tareas')renderTareas();
  }catch(e){console.warn('[Guardia app]',e);}
}
window.fmGuardiaHTML=function(){
  if(!fmGtel.deGuardia) return '';
  return '<div style="border:1.5px solid #FDE68A;background:#FFFBEB;border-radius:14px;padding:12px 13px;margin-bottom:14px">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">'+
      '<div><div style="font-size:14px;font-weight:900;color:#92400E">'+(fmGtel.tipo==='administrativa'?'Estás de guardia administrativa':'Estás de guardia telefónica')+'</div>'+
      '<div style="font-size:11.5px;color:#92400E">Semana del '+esc(opsSvFecha(fmGtel.semana))+'. Anota cada llamada o mensaje que atiendas.</div></div>'+
      '<button onclick="fmAbrirFlotante(\'guardia\')" style="padding:9px 12px;background:#B45309;border:none;border-radius:10px;color:#fff;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;flex-shrink:0">Anotar</button>'+
    '</div></div>';
};
const _GTEL_ACC={resuelto_telefono:'Se resolvió por teléfono',se_genero_folio:'Se generó folio',se_envio_tecnico:'Se envió técnico',pendiente:'Queda pendiente',plataforma:'Se atendió en plataforma (ServiceNow / Fractal)',publico_folio:'Se publicó / asignó el folio',gestion_admin:'Gestión administrativa'};
window.renderFlotGuardia=async function(){
  const body=document.getElementById('fm-flot-body'); if(!body) return;
  body.innerHTML='<p style="text-align:center;color:#94A3B8;font-size:13px;padding:24px">Cargando…</p>';
  try{
    const sb=await fmvSb();
    const r=await sb.from('ops_guardia_tel_bitacora').select('*').eq('tecnico_id',fmGtel.tecId).gte('fecha',fmGtel.semana||_gtelLunes()).order('creado_en',{ascending:false}).limit(50);
    fmGtel.lista=r.data||[];
  }catch(e){fmGtel.lista=[];}
  const inp='width:100%;box-sizing:border-box;border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;background:#fff;margin-bottom:10px';
  const lbl=function(t){return '<div style="font-size:11px;font-weight:800;color:#475569;margin:2px 0 5px;text-transform:uppercase">'+t+'</div>';};
  body.innerHTML=
    '<div style="background:#fff;border:1.5px solid #E2E8F0;border-radius:14px;padding:13px;margin-bottom:14px">'+
      '<div style="font-size:14px;font-weight:900;color:#0A1628;margin-bottom:10px">Nueva atención</div>'+
      lbl('Canal')+'<select id="gt-canal" style="'+inp+'"><option>Llamada</option><option>WhatsApp</option><option>Mensaje</option></select>'+
      lbl('Estación')+'<input id="gt-est" style="'+inp+'" placeholder="Ej. Santa Rita">'+
      lbl('Cliente / quién reportó')+'<input id="gt-cli" style="'+inp+'" placeholder="Ej. encargado de turno, OXXO GAS">'+
      lbl('¿Qué reportaron y qué hiciste?')+'<textarea id="gt-desc" rows="3" style="'+inp+'"></textarea>'+
      lbl('Resultado')+'<select id="gt-acc" style="'+inp+'">'+Object.keys(_GTEL_ACC).map(function(k){return '<option value="'+k+'">'+_GTEL_ACC[k]+'</option>';}).join('')+'</select>'+
      lbl('Folio (si se generó)')+'<input id="gt-fol" style="'+inp+'">'+
      '<button id="gt-btn" onclick="fmGtelGuardar()" style="width:100%;padding:13px;background:#B45309;border:none;border-radius:12px;color:#fff;font-family:inherit;font-size:14px;font-weight:900;cursor:pointer">Guardar</button>'+
    '</div>'+
    '<div style="font-size:12px;font-weight:800;color:#64748B;margin:0 0 6px">LO QUE LLEVAS ESTA SEMANA ('+fmGtel.lista.length+')</div>'+
    (fmGtel.lista.map(function(b){return '<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:12px">'+
      '<div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(b.estacion||b.cliente||'Sin estación')+'</b><span style="color:#94A3B8">'+esc(opsSvFecha(b.fecha))+' '+esc(b.hora||'')+'</span></div>'+
      '<div style="color:#334155;margin-top:3px">'+esc(b.descripcion)+'</div><div style="color:#64748B;font-size:11px;margin-top:2px">'+esc(_GTEL_ACC[b.accion]||'')+(b.folio_ref?' · '+esc(b.folio_ref):'')+' · '+esc(b.canal||'')+'</div></div>';}).join('')||'<div style="text-align:center;color:#94A3B8;font-size:13px;padding:12px">Todavía no anotas nada esta semana.</div>');
};
window.fmGtelGuardar=async function(){
  const g=function(id){return (document.getElementById(id).value||'').trim();};
  if(!g('gt-desc')){toast('Escribe qué reportaron','err');return;}
  const btn=document.getElementById('gt-btn'); if(btn){btn.disabled=true;btn.textContent='Guardando…';}
  const d=new Date();
  try{
    const sb=await fmvSb();
    const r=await sb.from('ops_guardia_tel_bitacora').insert({fecha:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),hora:d.toTimeString().slice(0,5),
      tecnico_id:fmGtel.tecId,tecnico_nombre:fmGtel.nombre||opsSvMiNombre(),tecnico_email:opsSvMiCorreo(),canal:g('gt-canal'),estacion:g('gt-est')||null,cliente:g('gt-cli')||null,
      descripcion:g('gt-desc'),accion:g('gt-acc'),folio_ref:g('gt-fol')||null,origen:'app',tipo_guardia:fmGtel.tipo||'tecnica'});
    if(r.error) throw r.error;
    toast('Atención guardada','ok');
    window.renderFlotGuardia();
  }catch(e){toast('No se pudo guardar','err');if(btn){btn.disabled=false;btn.textContent='Guardar';}}
};

})();
