// Guardado en el teléfono con IndexedDB. "kv" = rutina, ajustes y sesión en curso. "sesiones" = terminadas.
let base;
const abrirDB = () => new Promise((ok, mal) => {
  const r = indexedDB.open('mi-entrenamiento', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('kv');
    r.result.createObjectStore('sesiones', { keyPath: 'id' });
  };
  r.onsuccess = () => { base = r.result; ok(); };
  r.onerror = () => mal(r.error);
});
// Ejecuta una operación y espera a que quede escrita.
const tx = (almacenes, modo, fn) => new Promise((ok, mal) => {
  const t = base.transaction(almacenes, modo);
  const r = fn(t);
  t.oncomplete = () => ok(r && r.result);
  t.onerror = t.onabort = () => mal(t.error);
});
const leer = k => tx('kv', 'readonly', t => t.objectStore('kv').get(k));
const guardar = (k, v) => tx('kv', 'readwrite', t => t.objectStore('kv').put(v, k));
const borrar = k => tx('kv', 'readwrite', t => t.objectStore('kv').delete(k));
const leerSesiones = () => tx('sesiones', 'readonly', t => t.objectStore('sesiones').getAll());
const guardarSesion = s => tx('sesiones', 'readwrite', t => t.objectStore('sesiones').put(s));
const borrarSesion = id => tx('sesiones', 'readwrite', t => t.objectStore('sesiones').delete(id));
