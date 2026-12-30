// Catálogo de ejercicios: id|músculo|nombre. Las alternativas son los del mismo músculo.
const CATALOGO = `
sentadilla|Cuádriceps|Sentadilla con barra
sentadilla-frontal|Cuádriceps|Sentadilla frontal
sentadilla-smith|Cuádriceps|Sentadilla en máquina Smith
hack|Cuádriceps|Sentadilla hack
prensa|Cuádriceps|Prensa de piernas
extension|Cuádriceps|Extensión de cuádriceps
bulgara|Cuádriceps|Sentadilla búlgara
estocadas|Cuádriceps|Estocadas con mancuernas
goblet|Cuádriceps|Sentadilla goblet
peso-muerto|Femorales y glúteos|Peso muerto
rumano|Femorales y glúteos|Peso muerto rumano
curl-femoral|Femorales y glúteos|Curl femoral acostado
curl-femoral-sentado|Femorales y glúteos|Curl femoral sentado
hip-thrust|Femorales y glúteos|Hip thrust
sumo|Femorales y glúteos|Sentadilla sumo
buenos-dias|Femorales y glúteos|Buenos días
puente|Femorales y glúteos|Puente de glúteos
patada-gluteo|Femorales y glúteos|Patada de glúteo
gemelos-sentado|Pantorrillas|Pantorrillas sentado
gemelos|Pantorrillas|Pantorrillas parado
gemelos-prensa|Pantorrillas|Pantorrillas en prensa
gemelos-manc|Pantorrillas|Pantorrillas con mancuernas
press-banca|Pecho|Press banco plano
press-manc|Pecho|Press plano con mancuernas
press-maquina|Pecho|Press de pecho en máquina
press-inclinado|Pecho|Press banco inclinado
press-incl-manc|Pecho|Press inclinado con mancuernas
press-incl-maq|Pecho|Press inclinado en máquina
aperturas|Pecho|Aperturas en máquina
aperturas-manc|Pecho|Aperturas con mancuernas
aperturas-cable|Pecho|Aperturas con cable
pullover|Pecho|Pullover con mancuerna
fondos|Pecho|Fondos en paralelas
flexiones|Pecho|Flexiones de brazos
jalon|Espalda|Jalones abiertos
jalon-cerrado|Espalda|Jalón agarre cerrado
dominadas|Espalda|Dominadas
remo-polea|Espalda|Remo bajo en polea
remo-maquina|Espalda|Remo en máquina
serrucho|Espalda|Serrucho (remo con mancuerna)
remo-barra|Espalda|Remo con barra
remo-t|Espalda|Remo en T
pullover-polea|Espalda|Pullover en polea
hiperext|Espalda|Hiperextensiones
triceps-soga|Tríceps|Tríceps con soga
triceps|Tríceps|Tríceps en polea con barra
tras-nuca|Tríceps|Tríceps tras la nuca
al-hombro|Tríceps|Tríceps con mancuerna al hombro
frances|Tríceps|Press francés
press-cerrado|Tríceps|Press de banca agarre cerrado
fondos-banco|Tríceps|Fondos en banco
patada-triceps|Tríceps|Patada de tríceps
press-hombro|Hombros|Press de hombros con mancuernas
press-militar|Hombros|Press militar con barra
press-hombro-maq|Hombros|Press de hombros en máquina
arnold|Hombros|Press Arnold
laterales|Hombros|Vuelos laterales
laterales-cable|Hombros|Vuelos laterales en polea
frontales|Hombros|Vuelos frontales
posteriores|Hombros|Vuelos posteriores
face-pull|Hombros|Face pull en polea
remo-menton|Hombros|Remo al mentón
trapecios|Trapecios|Encogimientos con mancuernas
trapecios-barra|Trapecios|Encogimientos con barra
trapecios-polea|Trapecios|Encogimientos en polea
curl-parado|Bíceps|Curl de bíceps parado con barra
curl-biceps|Bíceps|Curl con mancuernas
curl-alternado|Bíceps|Curl alternado con mancuernas
concentrado|Bíceps|Curl concentrado
martillo|Bíceps|Curl martillo
predicador|Bíceps|Curl predicador
curl-inclinado|Bíceps|Curl en banco inclinado
curl-polea|Bíceps|Curl en polea
antebrazos|Antebrazos|Curl de muñeca
antebrazos-inv|Antebrazos|Curl de muñeca invertido
curl-inverso|Antebrazos|Curl inverso con barra
granjero|Antebrazos|Caminata del granjero`.trim().split('\n').map(l => l.split('|'));

const DESCANSOS = { sentadilla:150, 'peso-muerto':150, rumano:150, 'press-banca':150, prensa:120, 'hip-thrust':120 };
const EJERCICIOS_BASE = Object.fromEntries(CATALOGO.map(([id, grupo, nombre]) => [id, { nombre, grupo, descanso: DESCANSOS[id] || 75 }]));

// La rutina de Bruno. Todo se puede cambiar desde la app.
const RUTINA_NUEVA = (() => {
  const d = (id, nombre, lista, opcional = false) => ({ id, nombre, opcional,
    items: lista.map(([ej, series, reps]) => ({ ej, series, reps })) });
  return [
    d('n1', 'Piernas y pecho', [['sentadilla',4,'8–10'],['prensa',3,'10–12'],['bulgara',3,'10 por pierna'],['extension',3,'12–15'],['gemelos-sentado',3,'15–20'],['press-banca',3,'8–10'],['aperturas',3,'12–15'],['pullover',3,'10–12']]),
    d('n2', 'Espalda y tríceps', [['jalon',3,'10–12'],['remo-polea',3,'10–12'],['remo-maquina',3,'10–12'],['serrucho',3,'10–12'],['triceps-soga',3,'10–12'],['tras-nuca',3,'10–12'],['al-hombro',3,'10–12']]),
    d('n3', 'Piernas, hombros y trapecios', [['peso-muerto',3,'8–10'],['sumo',3,'10–12'],['gemelos',3,'12–15'],['press-hombro',3,'8–12'],['laterales',3,'12–15'],['frontales',3,'12–15'],['trapecios',3,'12–15']]),
    d('n4', 'Pecho, bíceps y antebrazos', [['press-inclinado',3,'8–12'],['aperturas-cable',3,'12–15'],['fondos',3,'8–12'],['curl-parado',3,'10–12'],['curl-alternado',3,'10–12'],['concentrado',3,'10–12'],['antebrazos',3,'15–20']], true),
  ];
})();
const GRAFICOS_PRINCIPALES = ['sentadilla','prensa','extension','rumano','curl-femoral','hip-thrust','press-banca','remo-polea','remo-maquina','peso-muerto'];
