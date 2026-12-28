// Rutina original. Cada ejercicio tiene un id: si se repite en dos días, comparte historial.
const RUTINA_ORIGINAL = (() => {
  const ej = (nombre, grupo, descanso) => ({ nombre, grupo, descanso });
  const ejercicios = {
    'sentadilla': ej('Sentadilla con barra', 'Cuádriceps y glúteos', 150),
    'prensa': ej('Prensa de piernas', 'Cuádriceps y glúteos', 120),
    'extension': ej('Extensión de cuádriceps', 'Cuádriceps', 75),
    'press-maquina': ej('Press de pecho en máquina', 'Pecho', 90),
    'remo-polea': ej('Remo sentado en polea', 'Espalda', 90),
    'jalon': ej('Jalón al pecho', 'Espalda (dorsales)', 90),
    'press-banca': ej('Press de banca', 'Pecho', 150),
    'remo-maquina': ej('Remo en máquina', 'Espalda', 90),
    'press-incl-manc': ej('Press inclinado con mancuernas', 'Pecho superior', 90),
    'laterales': ej('Elevaciones laterales', 'Hombros', 60),
    'curl-biceps': ej('Curl de bíceps', 'Bíceps', 60),
    'triceps': ej('Extensión de tríceps en polea', 'Tríceps', 60),
    'rumano': ej('Peso muerto rumano', 'Femorales y glúteos', 150),
    'curl-femoral': ej('Curl femoral en máquina', 'Femorales', 90),
    'hip-thrust': ej('Hip thrust', 'Glúteos', 120),
    'bulgara': ej('Sentadilla búlgara', 'Cuádriceps y glúteos', 90),
    'gemelos': ej('Gemelos en máquina', 'Gemelos', 60),
    'aperturas': ej('Aperturas de pecho en máquina', 'Pecho', 60),
    'face-pull': ej('Face pull en polea', 'Hombro posterior', 60),
    'press-incl-maq': ej('Press inclinado en máquina', 'Pecho superior', 90),
  };
  for (const id in ejercicios) ejercicios[id].fotos = [`img/${id}-0.jpg`, `img/${id}-1.jpg`];
  const d = (id, nombre, lista, opcional = false) => ({
    id, nombre, opcional,
    items: lista.map(([e, series, reps]) => ({ ej: e, series, reps })),
  });
  return {
    ejercicios,
    dias: [
      d('d1', 'Cuádriceps y pecho', [['sentadilla',4,'8–10'],['prensa',3,'10–12'],['extension',3,'12–15'],['press-maquina',3,'8–12'],['remo-polea',3,'10–12']]),
      d('d2', 'Torso completo', [['jalon',3,'10–12'],['press-banca',3,'8–10'],['remo-maquina',3,'10–12'],['press-incl-manc',2,'10–12'],['laterales',3,'12–15'],['curl-biceps',2,'10–12'],['triceps',2,'10–12']]),
      d('d3', 'Femorales, glúteos y cuádriceps', [['rumano',3,'8–10'],['curl-femoral',3,'10–12'],['hip-thrust',3,'10–12'],['bulgara',2,'10 por pierna'],['gemelos',3,'12–15'],['aperturas',2,'12–15'],['face-pull',2,'12–15']]),
      d('d4', 'Opcional', [['press-incl-maq',3,'10–12'],['jalon',3,'10–12'],['remo-polea',3,'10–12'],['laterales',3,'12–15'],['curl-biceps',3,'10–12'],['triceps',3,'10–12'],['gemelos',3,'15–20']], true),
    ],
  };
})();
const GRAFICOS_PRINCIPALES = ['sentadilla','prensa','extension','rumano','curl-femoral','hip-thrust','press-banca','remo-polea','remo-maquina'];
